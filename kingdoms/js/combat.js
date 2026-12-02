// LOLO KINGDOMS — CombatSystem: real-time fights between two teams (your army and a practice squad).
// Orders:  attack (go to the target, stop at attack range, hit on every cooldown), defend (hold a post and hit any
// enemy that comes near, never chase far), retreat (run to the castle and ignore fights), move, stop.
// States:  idle · moving · attacking · defending · dead.   All numbers come from data/combat.js.
//
// Rules (kept simple so a child can predict them):
//  • A new order always replaces the old one (no two orders at once). Dead units ignore orders.
//  • attack: when the target dies → the unit takes the nearest enemy within 6 m (archers / catapult: within their
//            range), otherwise it stops (idle).
//            when the target gets farther than max(sight, distance when it was chosen + 4 m) → it gives up (idle).
//  • idle units hit back at an enemy that hits them, only if it is already inside their range (they don't chase).
//  • retreat: no fighting until the unit reaches the castle.
//  • One swing / one shot = one hit at most: every attack has an id and is applied once (melee on impact, ranged when
//    the projectile lands). The cooldown starts when the swing starts, so frame rate never changes the attack speed.
//  • Buildings are never damaged in this phase.
import * as THREE from 'three';
import { COMBAT, hitDamage } from './data/combat.js';
import { findPath } from './path.js';
import { worldToTile, tileToWorld } from './world.js';
import { sfx } from './audio.js';
import { textSprite } from './sprites.js';

const RETARGET = 6;
const edge = (a, b) => Math.hypot(a.g.position.x - b.g.position.x, a.g.position.z - b.g.position.z) - a.d.size.r - b.d.size.r;
const enemiesOf = (army, u) => (u.team === 'foe' ? army.units : army.foes);
const alive = (u) => u && u.state !== 'dead' && u.hp > 0;

export class CombatSystem {
  constructor(scene, army) {
    this.scene = scene; this.army = army; this.fx = []; this.shots = []; this.t = 0; this.seq = 0;
    this.log = []; this.stats = { swings: 0, hits: 0, applied: new Set(), dup: 0 }; // for tests: every applied attack id is recorded once
    this.root = new THREE.Group(); scene.add(this.root);
    army.onPoof = (u) => this.poof(u.g.position, u.d.size.h);
    // red target marker shown over the enemy your selected soldiers attack
    const tm = new THREE.Group(), r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 32), new THREE.MeshBasicMaterial({ color: '#ff2a2a', transparent: true, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.07; tm.add(r);
    const ar = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 4), new THREE.MeshBasicMaterial({ color: '#ff2a2a', depthTest: false })); ar.rotation.x = Math.PI; ar.renderOrder = 15; tm.add(ar); tm.visible = false; tm.userData = { r, ar }; this.tmark = tm; scene.add(tm);
    this.mats = { arrow: new THREE.MeshStandardMaterial({ color: '#7a4a22' }), tip: new THREE.MeshStandardMaterial({ color: '#d8dde3' }), fl: new THREE.MeshStandardMaterial({ color: '#ffffff' }), rock: new THREE.MeshStandardMaterial({ color: '#8f8a82', roughness: 1 }) };
  }
  // ---------- orders ----------
  order(list, k, arg) {
    let n = 0;
    for (const u of list) {
      if (!alive(u)) continue; n++; u.steer = null; u.face = null; u.target = null; u.sw = null; // a new order cancels a swing that hasn't landed
      if (k === 'attack') { u.order = { k, t: arg }; u.target = arg; u.path = null; u.run = 0; u.rp = 0; }
      else if (k === 'defend') { u.order = { k, post: [u.g.position.x, u.g.position.z] }; u.path = null; u.goal = null; u.state = 'defending'; }
      else if (k === 'stop') { u.order = null; u.path = null; u.goal = null; u.state = 'idle'; }
      else u.order = { k, to: arg || u.goal }; // 'retreat' / 'move': the caller already gave the path (to = where it ends)
    }
    return n;
  }
  attack(list, target) { if (!alive(target)) return 0; const n = this.order(list.filter((u) => u.team !== target.team), 'attack', target); if (n) sfx('click'); return n; }
  // ---------- per frame ----------
  tick(dt) {
    this.t += dt; const A = this.army;
    for (const u of A.all()) { for (const k of ['shieldT', 'speedT', 'weakT']) if (u[k] > 0) u[k] -= dt; if (u.frozenT > 0) { u.frozenT -= dt; continue; } u.cd = Math.max(0, (u.cd || 0) - dt); this.swing(u, dt); this.think(u, dt); } // special strikes: a frozen unit does nothing
    this.tickShots(dt); this.tickFx(dt); this.mark(); this.extras(dt);
  }
  // what a unit does this frame, from its order
  think(u, dt) {
    if (!alive(u)) return; const c = u.cs, o = u.order;
    if (o && o.k === 'attack') {
      let t = u.target;
      if (!alive(t)) { t = this.nearest(u, u.g.position, Math.max(RETARGET, c.range + 2)); if (!t) return this.idle(u); u.target = o.t = t; u.rp = 0; } // target died → nearest enemy within 6 m, or stop
      const e = edge(u, t);
      if (o.lim == null || t !== o.limT) { o.lim = Math.max(c.sight, e + 4); o.limT = t; } // the limit is set when the target is chosen
      if (e > o.lim) return this.idle(u); // it ran away farther than that: give up
      this.engage(u, t, e, dt, true); return;
    }
    if (o && o.k === 'defend') {
      const post = o.post, fromPost = (x) => Math.hypot(x.g.position.x - post[0], x.g.position.z - post[1]);
      let t = u.target; if (!alive(t) || fromPost(t) > c.guard + c.range + 3) t = u.target = null;
      if (!t) { t = this.nearest(u, { x: post[0], z: post[1] }, c.guard + c.range + 2, (x) => edge(u, x) <= c.range + c.guard + 1); u.target = t; }
      u.state = 'defending';
      if (t) { const e = edge(u, t); if (fromPost(u) > c.guard + 0.5 && e > c.range) { u.target = null; this.goTo(u, post[0], post[1], dt); return; } this.engage(u, t, e, dt, c.guard > 0); return; }
      if (fromPost(u) > 1) this.goTo(u, post[0], post[1], dt); else { u.path = null; u.steer = null; }
      return;
    }
    if (o && o.k === 'retreat') { // keep running home until there, even if pushed off the path; never fights on the way
      const to = o.to; u.state = 'moving'; u.face = null; if (!to || Math.hypot(u.g.position.x - to[0], u.g.position.z - to[1]) < 2.2) { u.order = null; u.path = null; u.steer = null; u.state = 'idle'; return; }
      if (!u.path) this.goTo(u, to[0], to[1], dt); return; }
    if (o && o.k === 'move') { if (!u.path) { u.order = null; u.state = 'idle'; } else { u.state = 'moving'; u.face = null; } return; }
    // idle: hit back at an attacker who is already in range (no chasing)
    const a = u.lastBy; u.state = 'idle';
    if (alive(a) && this.t - (u.lastHitT || -9) < 4 && a.team !== u.team) { const e = edge(u, a); if (e <= c.range + 0.2 && (!c.minRange || e >= c.minRange)) { u.state = 'attacking'; u.target = a; this.strike(u, a); return; } }
    u.target = null; u.face = null;
  }
  idle(u) { u.order = null; u.target = null; u.path = null; u.steer = null; u.goal = null; u.state = 'idle'; u.face = null; }
  // get into range of t (path when far, direct steering when close), then strike
  engage(u, t, e, dt, chase) {
    const c = u.cs, p = u.g.position, q = t.g.position;
    if (c.minRange && e < c.minRange) { // catapult too close: back off
      const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1; u.path = null; u.steer = [p.x + dx / d * 4, p.z + dz / d * 4]; u.state = 'moving'; u.face = null; return; }
    if (e <= c.range + 0.2) { u.path = null; u.steer = null; u.goal = null; if (u.state !== 'defending') u.state = 'attacking'; this.strike(u, t); return; }
    if (!chase) { u.path = null; u.steer = null; return; }
    if (u.state !== 'defending') u.state = 'moving'; u.face = null; u.run = (u.run || 0) + Math.hypot(u.vx, u.vz) * dt;
    if (e < 5) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1, k = u.d.size.r + t.d.size.r + c.range * 0.5; u.path = null; u.steer = [q.x + dx / d * k, q.z + dz / d * k]; return; } // stop at reach, not inside the target
    u.rp = (u.rp || 0) - dt; if (u.rp <= 0 || !u.path) { u.rp = 0.6; this.pathTo(u, q.x, q.z); }
  }
  goTo(u, x, z, dt) { if (Math.hypot(u.g.position.x - x, u.g.position.z - z) < 5) { u.path = null; u.steer = [x, z]; return; } u.rp = (u.rp || 0) - dt; if (u.rp <= 0 || !u.path) { u.rp = 0.8; this.pathTo(u, x, z); } }
  pathTo(u, x, z) { const [si, sj] = worldToTile(u.g.position.x, u.g.position.z), [gi, gj] = worldToTile(x, z), p = findPath(this.army.world, si, sj, gi, gj, 3000); u.steer = null; if (p && p.length > 1) { u.path = p.slice(1, -1).map(([i, j]) => tileToWorld(i, j)); u.path.push([x, z]); u.goal = [x, z]; } else { u.path = null; u.steer = [x, z]; } }
  nearest(u, at, maxD, ok) { let best = null, bd = maxD; for (const x of enemiesOf(this.army, u)) { if (!alive(x) || (ok && !ok(x))) continue; const d = Math.hypot(x.g.position.x - at.x, x.g.position.z - at.z); if (d < bd) { bd = d; best = x; } } return best; }
  // start a swing / shot when the cooldown allowed it; the hit itself lands later (windup) — exactly once
  strike(u, t) {
    u.face = Math.atan2(t.g.position.x - u.g.position.x, t.g.position.z - u.g.position.z);
    if (u.cd > 0 || u.sw) return; const c = u.cs; u.cd = 1 / c.attackSpeed; this.stats.swings++;
    u.sw = { id: ++this.seq, t: c.windup, tgt: t, ao: u.order ? u.order.k : 'idle' };
    if (c.projectile === 'rock') { u.armT = 0.9; sfx('launch'); } else if (c.projectile === 'arrow') { u.oneT = 0; this.army.once(u, 'shoot', 0.6); } else { u.oneT = 0; this.army.once(u, 'attack', 0.55); u.fx = 0.35; u.fxKind = 'lunge'; }
  }
  swing(u, dt) {
    const s = u.sw; if (!s) return; s.t -= dt; if (s.t > 0) return; u.sw = null; if (!alive(u)) return; const c = u.cs, t = s.tgt;
    if (c.projectile) { if (alive(t)) this.fire(u, t, s.id, s.ao); return; }
    if (alive(t) && edge(u, t) <= c.range + 0.8) { this.slash(u); this.hit(u, t, s.id, this.mult(u, t), 0, s.ao); } // melee: lands only if still in reach
  }
  mult(u, t) {
    const c = u.cs; let m = 1;
    if (c.charge && (u.run || 0) >= c.chargeRun) { m *= c.charge; u.charged = true; } u.run = 0;
    if (c.flank && t.state === 'attacking' && t.target && t.target !== u) m *= c.flank;
    if (c.closePenalty && edge(u, t) < 2) m *= c.closePenalty;
    return m;
  }
  // apply one attack (id) to one target — the only place where health goes down
  hit(u, t, id, m, splash, ao) {
    const key = id + ':' + (t.team === 'foe' ? 'f' : 'p') + t.uid; if (this.stats.applied.has(key)) { this.stats.dup++; return 0; } this.stats.applied.add(key);
    if (!alive(t)) return 0; const dmg = hitDamage(u.type, t.type, m * (u.team === 'player' && this.army.pw ? this.army.pw(u.type) : 1)) * (splash || 1) * (t.shieldT > 0 ? 0.3 : 1) * (u.weakT > 0 ? 0.5 : 1) | 0 || 1; // golden shield / chaos (special strikes) if (u.team === 'player' || t.team === 'player') this.lastFightT = this.t;
    t.hp = Math.max(0, t.hp - dmg); this.army.setHp(t); t.lastBy = u; t.lastHitT = this.t; this.stats.hits++;
    this.log.push({ t: +this.t.toFixed(2), id, ao, a: u.type, aTeam: u.team, au: u.uid, d: t.type, du: t.uid, dmg, hp: t.hp, m: +m.toFixed(2) }); if (this.log.length > 400) this.log.shift();
    this.burst(t.g.position, t.d.size.h * 0.6, u.cs.projectile === 'rock' ? 1.4 : 1); this.number(t, dmg, m >= 1.5); t.flashT = 0.16; sfx(u.cs.projectile === 'rock' ? 'boom' : 'hit');
    if (t.hp <= 0) { this.army.kill(t); sfx('poof'); }
    else { if (!t.sw && t.state !== 'attacking' && t.act && t.act.hit && !t.ride) { t.oneT = 0; this.army.once(t, 'hit', 0.4); } t.fx = 0.25; t.fxKind = 'hit'; }
    return dmg;
  }
  // ---------- projectiles ----------
  fire(u, t, id, ao) {
    const c = u.cs, p = u.g.position, q = t.g.position, from = new THREE.Vector3(p.x, c.projectile === 'rock' ? 2.2 : 1.25, p.z), to = new THREE.Vector3(q.x, 0.8, q.z), d = from.distanceTo(to);
    const m = new THREE.Group();
    if (c.projectile === 'arrow') { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), this.mats.arrow); sh.rotation.x = Math.PI / 2; m.add(sh); const tp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 5), this.mats.tip); tp.rotation.x = Math.PI / 2; tp.position.z = 0.5; m.add(tp); const fl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.16), this.mats.fl); fl.position.z = -0.4; m.add(fl); sfx('shoot'); }
    else { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32), this.mats.rock); r.castShadow = true; m.add(r); }
    m.position.copy(from); this.root.add(m);
    let mark = null, shadow = null; if (c.projectile === 'rock') { // where the rock will land, and its shadow on the ground
      mark = new THREE.Mesh(new THREE.RingGeometry(c.splash.r * 0.85, c.splash.r, 32), new THREE.MeshBasicMaterial({ color: '#ff9a3b', transparent: true, opacity: 0.7, depthWrite: false })); mark.rotation.x = -Math.PI / 2; mark.position.set(to.x, 0.06, to.z); this.root.add(mark);
      shadow = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.set(from.x, 0.05, from.z); this.root.add(shadow); }
    this.shots.push({ mark, shadow, u, t, id, ao, m, from, to, T: d / c.projSpeed, k: 0, arc: c.projectile === 'rock' ? Math.max(3, d * 0.35) : Math.max(0.6, d * 0.08), rock: c.projectile === 'rock', mult: this.mult(u, t) });
  }
  tickShots(dt) {
    this.shots = this.shots.filter((s) => {
      if (!s.rock && alive(s.t)) s.to.set(s.t.g.position.x, 0.8, s.t.g.position.z); // arrows follow their target (kid-friendly: they don't miss)
      s.k = Math.min(1, s.k + dt / s.T); const P = new THREE.Vector3().lerpVectors(s.from, s.to, s.k); P.y += Math.sin(s.k * Math.PI) * s.arc;
      const prev = s.m.position.clone(); s.m.position.copy(P); if (!s.rock) s.m.lookAt(P.clone().add(P.clone().sub(prev))); else s.m.rotation.x += dt * 6;
      if (s.shadow) { s.shadow.position.x = P.x; s.shadow.position.z = P.z; s.shadow.scale.setScalar(0.6 + s.k * 0.8); s.mark.material.opacity = 0.45 + Math.sin(this.t * 14) * 0.25; s.mark.scale.setScalar(1.15 - s.k * 0.15); }
      if (s.k < 1) return true;
      this.root.remove(s.m); if (s.mark) { this.root.remove(s.mark, s.shadow); for (const o of [s.mark, s.shadow]) { o.geometry.dispose(); o.material.dispose(); } }
      if (s.rock) { // rock lands where the target WAS: full damage there, a share to enemies around (never to your own team)
        this.dust(s.to); sfx('boom'); const sp = s.u.cs.splash;
        for (const x of enemiesOf(this.army, s.u).slice()) { if (!alive(x)) continue; const d = Math.hypot(x.g.position.x - s.to.x, x.g.position.z - s.to.z) - x.d.size.r; if (d <= 0.4) this.hit(s.u, x, s.id, s.mult, 0, s.ao); else if (d <= sp.r) this.hit(s.u, x, s.id, s.mult, sp.share, s.ao); }
      } else if (alive(s.t)) this.hit(s.u, s.t, s.id, s.mult, 0, s.ao);
      return false;
    });
  }
  // ---------- effects (stars and puffs, no blood) ----------
  burst(at, h, big = 1) {
    const g = new THREE.Group(); g.position.set(at.x, h, at.z); const parts = [];
    for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 * big), new THREE.MeshBasicMaterial({ color: k % 2 ? '#fff6b0' : '#ffd23f', transparent: true })); const a = k / 7 * 6.283; m.userData.v = [Math.cos(a) * 2.6 * big, 1.5 + Math.random() * 1.5, Math.sin(a) * 2.6 * big]; g.add(m); parts.push(m); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.3, 20), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, side: THREE.DoubleSide, depthWrite: false })); g.add(ring);
    this.root.add(g); this.fx.push({ g, parts, ring, t: 0, T: 0.4 });
  }
  // floating damage number: yellow for your hits, pink for hits on your soldiers, bigger with "!" for a strong hit (counter / charge)
  number(t, dmg, strong) {
    const mine = t.team === 'foe', s = textSprite((strong ? '-' + dmg + '!' : '-' + dmg), strong ? 1.35 : 1.0, mine ? (strong ? '#ffd23f' : '#ffffff') : '#ff7ab8', '#2a1f5c');
    s.position.set(t.g.position.x + (Math.random() - 0.5) * 0.5, t.d.size.h + 0.9, t.g.position.z); this.root.add(s); this.fx.push({ g: s, parts: [], t: 0, T: 0.85, spr: s, y0: s.position.y, sc: s.scale.clone() });
  }
  // white sword arc in front of a melee attacker when its hit lands
  slash(u) {
    const g = new THREE.Group(), r = u.d.size.r, a = new THREE.Mesh(new THREE.RingGeometry(r + 0.25, r + 0.55, 20, 1, -1.1, 2.2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
    a.rotation.x = -Math.PI / 2; g.add(a); g.position.set(u.g.position.x, u.d.size.h * 0.55, u.g.position.z); g.rotation.y = u.yaw - Math.PI / 2; this.root.add(g); this.fx.push({ g, parts: [], arc: a, t: 0, T: 0.22 });
  }
  // little things each frame: dust behind galloping horses, the shield over defenders, the white flash on a hit
  extras(dt) {
    for (const u of this.army.all()) {
      if (u.horse) { const sp = Math.hypot(u.vx, u.vz); u.dustT = (u.dustT || 0) - dt; if (sp > 4 && u.dustT <= 0) { u.dustT = 0.12; this.dust(u.g.position, 0.4, -Math.sin(u.yaw) * 0.9, -Math.cos(u.yaw) * 0.9); } }
      const def = u.team === 'player' && u.order && u.order.k === 'defend'; if (def && !u.shield) { u.shield = textSprite('🛡️', 0.75); u.shield.position.y = u.d.size.h + 1.0; u.g.add(u.shield); } if (u.shield) u.shield.visible = def;
    }
  }
  dust(at, big = 1, ox = 0, oz = 0) {
    const g = new THREE.Group(); g.position.set(at.x + ox, 0.1, at.z + oz); const parts = [];
    for (let k = 0; k < (big < 1 ? 3 : 9); k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35 * big, 8, 6), new THREE.MeshBasicMaterial({ color: '#e9d2a3', transparent: true })); const a = k / 9 * 6.283; m.position.set(Math.cos(a) * 0.4, 0.2, Math.sin(a) * 0.4); m.userData.v = [Math.cos(a) * 3, 1.2, Math.sin(a) * 3]; g.add(m); parts.push(m); }
    this.root.add(g); this.fx.push({ g, parts, t: 0, T: big < 1 ? 0.45 : 0.7, grow: true });
  }
  poof(at, h) {
    const g = new THREE.Group(); g.position.set(at.x, h * 0.5, at.z); const parts = [];
    for (let k = 0; k < 10; k++) { const star = k % 2 === 0, m = new THREE.Mesh(star ? new THREE.OctahedronGeometry(0.16) : new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: star ? '#ffd23f' : '#ffffff', transparent: true })); const a = k / 10 * 6.283; m.userData.v = [Math.cos(a) * 2, 1 + (k % 3) * 0.6, Math.sin(a) * 2]; g.add(m); parts.push(m); }
    this.root.add(g); this.fx.push({ g, parts, t: 0, T: 0.8, grow: true }); sfx('poof');
  }
  tickFx(dt) {
    this.fx = this.fx.filter((f) => { f.t += dt; const k = f.t / f.T;
      for (const m of f.parts) { const v = m.userData.v; m.position.x += v[0] * dt; m.position.y += v[1] * dt; m.position.z += v[2] * dt; v[1] -= 6 * dt; m.material.opacity = 1 - k; if (f.grow) m.scale.setScalar(1 + k * 1.5); m.rotation.y += dt * 8; }
      if (f.spr) { f.spr.position.y = f.y0 + Math.min(1, k * 2.2) * 0.9; f.spr.material.opacity = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4; const pop = k < 0.15 ? 0.6 + k / 0.15 * 0.55 : 1.15 - Math.min(0.15, (k - 0.15)); f.spr.scale.set(f.sc.x * pop, f.sc.y * pop, 1); }
      if (f.arc) { f.arc.material.opacity = 0.9 * (1 - k); f.g.rotation.y += dt * 9; }
      if (f.ring) { f.ring.scale.setScalar(1 + k * 5); f.ring.material.opacity = 1 - k; f.ring.lookAt(f.g.position.clone().add(new THREE.Vector3(1, 1.4, 1))); }
      if (k >= 1) { this.root.remove(f.g); if (f.spr) f.spr.material.dispose(); else f.g.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); return false; } return true; });
  }
  // red marker over the enemy that the selected soldiers are attacking
  mark() {
    let t = null; for (const u of this.army.sel) if (alive(u.target) && u.target.team === 'foe') { t = u.target; break; }
    const m = this.tmark; m.visible = !!t; if (!t) return; const p = t.g.position, s = t.d.size.r / 0.55, k = 1 + Math.sin(this.t * 8) * 0.1;
    m.position.set(p.x, 0, p.z); m.userData.r.scale.setScalar(s * k); m.userData.ar.position.y = t.d.size.h + 1.35 + Math.sin(this.t * 6) * 0.15; m.userData.ar.rotation.y += 0.05;
  }
  // hospital: your wounded soldiers heal while they stand near it and nobody hit them for a few seconds (they are not fighting)
  heal(dt, hospitals, center, mul) {
    for (const u of this.army.units) u.healing = false; if (!hospitals.length) return;
    for (const u of this.army.units) {
      if (!alive(u) || u.hp >= u.maxHp) continue; if (u.state === 'attacking' || u.sw || (u.order && u.order.k === 'attack')) continue;
      for (const b of hospitals) { const H = b.def.heal, [x, z] = center(b); if (Math.hypot(u.g.position.x - x, u.g.position.z - z) > H.radius + u.d.size.r || this.t - (u.lastHitT || -99) < H.calm) continue;
        const add = H.rate * mul(b.level) * dt, before = u.hp; u.hp = Math.min(u.maxHp, u.hp + add); u.healing = true; this.army.setHp(u);
        u.healAcc = (u.healAcc || 0) + (u.hp - before); if (u.healAcc >= 10 || u.hp >= u.maxHp) { this.plus(u, Math.round(u.healAcc)); u.healAcc = 0; }
        if (u.hp >= u.maxHp) { u.healing = false; this.onHealed && this.onHealed(u); } break; }
    }
  }
  plus(u, n) { if (n < 1) return; const s = textSprite('+' + n, 0.95, '#5dff9a', '#1d5a35'); s.position.set(u.g.position.x, u.d.size.h + 0.9, u.g.position.z); this.root.add(s); this.fx.push({ g: s, parts: [], t: 0, T: 0.9, spr: s, y0: s.position.y, sc: s.scale.clone() });
    const g = new THREE.Group(); g.position.set(u.g.position.x, 0.6, u.g.position.z); const parts = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), new THREE.MeshBasicMaterial({ color: k % 2 ? '#ff8ac4' : '#5dff9a', transparent: true })); const a = k / 4 * 6.283; m.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); m.userData.v = [0, 2.2, 0]; g.add(m); parts.push(m); } this.root.add(g); this.fx.push({ g, parts, t: 0, T: 0.8 }); }
  // practice squad: red soldiers that DEFEND where they stand (no enemy AI — they only fight back / guard)
  spawnPractice(types, x, z) { const out = []; types.forEach((ty, k) => { const col = k % 4, row = (k / 4) | 0, u = this.army.spawn(ty, x + (col - 1.5) * 2.4, z + row * 2.6 + (ty === 'catapult' ? 2 : 0), null, null, 'foe'); if (u) { u.group = 'practice'; u.yaw = Math.PI; u.g.rotation.y = u.yaw; out.push(u); } }); this.order(out, 'defend'); return out; }
  // removes only the practice squad (camp soldiers and raiders stay); arrows / rocks of that fight disappear too
  clearPractice() { const A = this.army; for (const u of A.foes.filter((u) => u.group === 'practice')) A.root.remove(u.g); A.foes = A.foes.filter((u) => u.group !== 'practice'); this.shots = this.shots.filter((s) => { if (s.u.group !== 'practice' && s.t.group !== 'practice') return true; this.root.remove(s.m); if (s.mark) this.root.remove(s.mark, s.shadow); return false; }); }
}
