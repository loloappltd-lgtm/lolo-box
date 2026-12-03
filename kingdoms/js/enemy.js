// LOLO KINGDOMS — EnemyDirector: the enemy side of the campaign.
//  • Camps (one per territory): red soldiers guard their spot. When your soldiers step inside the red circle (or hit one
//    of them) the whole camp wakes up and attacks; they chase up to `leash` metres, then walk back and heal.
//    Free a camp (no camp soldier left) → the territory is yours: reward, small income per minute, next territory opens.
//  • Raids: after your first free territory, bandits sometimes come in from the edge of the map (with a warning) and
//    hunt your soldiers who are OUTSIDE the safe zone (near the castle or the hospital). If nobody is outside they wait
//    at the edge of the safe zone, then leave. They never damage buildings and take nothing. Beat them all: a reward.
// Target choice uses the counters in data/combat.js (a rider prefers archers, a spearman prefers riders …), so the
// enemy plays fair but smart, and every rule is readable for a child.
// Saved: which territories are free, where the camps are, and the raid timer. Not saved: enemy soldiers (a camp is
// back at full strength after reopening the game, a raid in progress is gone) — so no fight resumes half-way.
import * as THREE from 'three';
import { TERRITORIES, CAMP, RAID } from './data/campaign.js';
import { COMBAT } from './data/combat.js';
import { XP } from './progress.js';
import { tileToWorld, worldToTile } from './world.js';
import { findPath, nearestFree } from './path.js';
import { putModel } from './models.js';
import { packLoad, rigged } from './pack.js';
import { textSprite } from './sprites.js';
import { t, L, lang } from './i18n.js';
import { BUILDINGS } from './data/buildings.js';
import { sfx } from './audio.js';

const ORC = new Set(['swordsman', 'spearman']); // bandits' foot soldiers are orcs (archers, horsemen and catapults stay as they are)
const alive = (u) => u && u.state !== 'dead' && u.hp > 0;
const dist = (a, x, z) => Math.hypot(a.g.position.x - x, a.g.position.z - z);

export class EnemyDirector {
  constructor(game) {
    this.g = game; this.army = game.army; this.combat = game.combat; this.camps = []; this.raid = null; this.root = new THREE.Group(); game.scene.add(this.root); this.thinkT = 0;
    const s = game.state; s.camp = s.camp || {}; this.st = s.camp; this.st.captured = this.st.captured || []; this.st.pos = this.st.pos || {}; if (this.st.raidIn == null) this.st.raidIn = RAID.interval;
    this.place(); for (const d of TERRITORIES) this.makeCamp(d);
  }
  // ---------- territories ----------
  status(id) { const k = TERRITORIES.findIndex((d) => d.id === id); if (this.st.captured.includes(id)) return 'free'; return k === 0 || this.st.captured.includes(TERRITORIES[k - 1].id) ? 'open' : 'locked'; }
  // find (once) an open, reachable spot for each camp, away from the castle and from each other; saved so it never moves
  place() {
    const W = this.g.world, [gx, gz] = this.g.gate(), [si, sj] = worldToTile(gx, gz), [cx, cz] = this.g.bm.center(this.g.castle), used = TERRITORIES.map((d) => this.st.pos[d.id]).filter(Boolean), cand = [];
    if (TERRITORIES.every((d) => this.st.pos[d.id])) return;
    for (let j = 4; j < 52; j += 2) for (let i = 4; i < 52; i += 2) { const [x, z] = tileToWorld(i, j), dc = Math.hypot(x - cx, z - cz); if (dc < CAMP.minFromCastle || dc > 50) continue; let open = 0; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (W.walkable(i + a, j + b)) open++; if (open < 46) continue; cand.push({ i, j, x, z, dc, open }); }
    cand.sort((a, b) => a.dc - b.dc || b.open - a.open);
    for (const d of TERRITORIES) { if (this.st.pos[d.id]) continue;
      const c = cand.find((c) => used.every((u) => Math.hypot(u[0] - c.x, u[1] - c.z) >= CAMP.minApart) && findPath(W, si, sj, c.i, c.j, 6000));
      if (c) { this.st.pos[d.id] = [c.x, c.z]; used.push([c.x, c.z]); } }
  }
  makeCamp(d) {
    const at = this.st.pos[d.id]; if (!at) return; const [x, z] = at, free = this.st.captured.includes(d.id), g = new THREE.Group(); g.position.set(x, 0, z); this.root.add(g);
    putModel(g, 'p:drum_stand', 2.9, 1.4, 0, { h: 1.7 }); if (d.id === 'fort') putModel(g, 'p:drum_cart', -3.9, 0.4, 0.3, { h: 2.6 }); // war drums (the bandit fort gets the big one)
    putModel(g, 'tent', -1.6, -1.2, 0.5, { w: 2.6 }); putModel(g, 'tent', 1.8, -0.6, -0.4, { w: 2.2 }); putModel(g, 'weaponrack', 0.2, 1.8, 0, { w: 1.4 }); putModel(g, 'barrel', -2.4, 1.4, 0, { h: 0.8 });
    const flag = new THREE.Group(); flag.position.set(0.2, 0, -2.4); g.add(flag); putModel(flag, free ? 'flag_blue' : 'flag_red', 0, 0, 0, { h: 3.2 });
    // campfire (only while the enemy is there)
    const fire = new THREE.Group(); fire.position.set(0, 0, 0.2); for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 6), new THREE.MeshStandardMaterial({ color: '#6b3d1f' })); l.rotation.z = Math.PI / 2; l.rotation.y = k * 2.1; l.position.y = 0.08; fire.add(l); }
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 8), new THREE.MeshBasicMaterial({ color: '#ffb02e' })); fl.position.y = 0.4; fire.add(fl); fire.userData.fl = fl; fire.visible = !free; g.add(fire);
    // danger circle (red) while the camp is enemy; a name label above
    const ring = new THREE.Mesh(new THREE.RingGeometry(CAMP.aggro - 0.3, CAMP.aggro, 64), new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0.4, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; ring.visible = !free; g.add(ring);
    const label = textSprite(d.i + ' ' + L(d), 1.1, free ? '#bfe3ff' : '#ffffff', free ? '#2f6fd6' : '#b3232b'); label.position.y = 5.2; g.add(label);
    const camp = { d, x, z, g, flag, fire, ring, label, units: [], alert: false, lastAlarm: -99 }; this.camps.push(camp);
    if (d.id === 'fort') packLoad('daimyo_lord').then((gl) => { const R = rigged(gl, { height: 1.95, front: ['LeftFoot', 'LeftToeBase'] }); R.g.position.set(-1.0, 0, 2.9); g.add(R.g); camp.chief = R; }).catch(() => {}); // the bandit chief stands by the fire (decoration; leaves when the fort is freed)
    if (!free && this.status(d.id) === 'open') this.spawnCamp(camp); else if (!free) { ring.visible = false; fire.visible = false; this.relabel(camp); } // a locked camp shows only its tents and a 🔒 name; its soldiers come when it opens
  }
  spawnCamp(camp) {
    const n = camp.d.army.length; camp.units = camp.d.army.map((ty, k) => { const a = k / n * 6.283 + 0.4, r = ty === 'catapult' ? 2.2 : 3.4, [ti, tj] = worldToTile(camp.x + Math.cos(a) * r, camp.z + Math.sin(a) * r), f = nearestFree(this.g.world, ti, tj, 4) || [ti, tj], [px, pz] = tileToWorld(...f);
      const u = this.army.spawn(ty, px, pz, null, null, 'foe', ORC.has(ty) ? 'orc' : null); if (!u) return null; u.group = 'camp:' + camp.d.id; u.post = [px, pz]; u.yaw = Math.atan2(px - camp.x, pz - camp.z); u.g.rotation.y = u.yaw; return u; }).filter(Boolean);
  }
  relabel(camp) { camp.g.remove(camp.label); const free = this.st.captured.includes(camp.d.id), lock = !free && this.status(camp.d.id) === 'locked'; camp.label = textSprite((lock ? '🔒 ' : camp.d.i + ' ') + L(camp.d), 1.1, free ? '#bfe3ff' : '#ffffff', free ? '#2f6fd6' : '#b3232b'); camp.label.position.y = 5.2; camp.g.add(camp.label); }
  // ---------- per frame ----------
  tick(dt) {
    const T = this.combat.t; for (const c of this.camps) { if (c.chief) { c.chief.g.visible = c.fire.visible; if (c.fire.visible) c.chief.mixer.update(dt); } if (c.fire.visible) { const k = 1 + Math.sin(T * 13 + c.x) * 0.15; c.fire.userData.fl.scale.set(k, 1 + Math.sin(T * 9) * 0.2, k); } c.ring.material.opacity = c.alert ? 0.55 + Math.sin(T * 8) * 0.2 : 0.35; }
    this.thinkT -= dt; if (this.thinkT > 0) return; const step = 0.25 - this.thinkT; this.thinkT = 0.25; // decisions 4× per second; movement / attacks run every frame in army.js / combat.js
    for (const c of this.camps) this.thinkCamp(c, step);
    this.thinkRaid(step);
  }
  // best target for an enemy unit: the nearest of your soldiers, but a type it is strong against counts as closer (the stronger, the closer: a 2× counter counts as half the distance)
  pick(u, near, maxD, outside) { let best = null, bs = 1e9; const bonus = COMBAT[u.type].bonus || {};
    for (const p of this.army.units) { if (!alive(p) || (outside && this.safe(p.g.position))) continue; const d = dist(p, near[0], near[1]); if (d > maxD) continue; const s = dist(p, u.g.position.x, u.g.position.z) / Math.max(1, bonus[p.type] || 1); if (s < bs) { bs = s; best = p; } } return best; }
  thinkCamp(c, dt) {
    if (this.st.captured.includes(c.d.id)) return; const live = c.units.filter(alive);
    if (!live.length && c.units.length) return this.capture(c);
    const T = this.combat.t, intruder = this.army.units.some((p) => alive(p) && dist(p, c.x, c.z) <= CAMP.aggro), hit = live.some((u) => T - (u.lastHitT || -99) < 2);
    if (intruder || hit) { if (!c.alert) { c.alert = true; if (T - c.lastAlarm > 8) { c.lastAlarm = T; sfx('horn'); this.g.ui.toast(t('campAlert', { n: L(c.d) })); } } c.calmT = 0; }
    else if (c.alert) { c.calmT = (c.calmT || 0) + dt; if (c.calmT > 2) c.alert = false; }
    for (const u of live) {
      if (c.alert) { const cur = u.order && u.order.k === 'attack' && alive(u.target) && dist(u.target, c.x, c.z) <= CAMP.leash ? u.target : null; const tg = cur || this.pick(u, [c.x, c.z], CAMP.leash);
        if (tg) { if (tg !== cur) this.combat.order([u], 'attack', tg); continue; } }
      // nothing to fight: walk back to the post, then rest and heal
      if (u.order && u.order.k === 'attack') this.combat.order([u], 'stop');
      const home = dist(u, u.post[0], u.post[1]);
      if (home > 1.2 && !(u.order && u.order.k === 'move')) this.army.moveGroup([u], u.post[0], u.post[1]);
      if (home <= 1.5 && T - (u.lastHitT || -99) > CAMP.calm && u.hp < u.maxHp) { u.hp = Math.min(u.maxHp, u.hp + CAMP.heal * dt); this.army.setHp(u); }
    }
  }
  capture(c) {
    const s = this.st; if (s.captured.includes(c.d.id)) return; s.captured.push(c.d.id); c.units = []; c.alert = false;
    for (const k in c.d.reward) this.g.eco.add(k, c.d.reward[k]); this.g.victory(); // the battle-reward hook: +1 win, victory XP (achievement "first victory")
    c.ring.visible = false; c.fire.visible = false; c.flag.clear(); putModel(c.flag, 'flag_blue', 0, 0, 0, { h: 3.2 }); this.relabel(c); this.combat.poof({ x: c.x, z: c.z }, 6);
    const next = TERRITORIES[TERRITORIES.indexOf(c.d) + 1]; if (next) { const nc = this.camps.find((x) => x.d.id === next.id); if (nc) { nc.ring.visible = true; nc.fire.visible = true; this.relabel(nc); this.spawnCamp(nc); } }
    if (s.captured.length === RAID.afterCaptured) s.raidIn = Math.min(s.raidIn, 120); // first raid comes a bit after the first win
    sfx('level'); this.g.ui.toast(t('captured', { n: L(c.d) })); this.g.ui.captured && this.g.ui.captured(c.d); this.g.save();
  }
  // income from free territories (per second), added like production: respects storage
  income(dt) { for (const id of this.st.captured) { const d = TERRITORIES.find((x) => x.id === id); if (d) for (const k in d.income) this.g.eco.add(k, d.income[k] / 60 * dt); } }
  incomeTotal() { const o = {}; for (const id of this.st.captured) { const d = TERRITORIES.find((x) => x.id === id); if (d) for (const k in d.income) o[k] = (o[k] || 0) + d.income[k]; } return o; }
  // ---------- raids ----------
  thinkRaid(dt) {
    const s = this.st; if (!this.raid && (s.captured.length < RAID.afterCaptured || this.g.practice)) return; if (!this.raid && s.truce > 0) return; // diplomacy: peace treaty — the raid timer waits
    if (!this.raid) { s.raidIn -= dt; if (s.raidIn <= RAID.warn && !this.warned) { this.warned = this.edge(); if (this.warned) { sfx('horn'); this.g.ui.toast(t('raidWarn', { s: Math.ceil(Math.max(0, s.raidIn)) })); } } if (s.raidIn <= 0) this.startRaid(); return; }
    const r = this.raid, live = r.units.filter(alive), [gx, gz] = this.g.gate(), T = this.combat.t;
    if (!live.length) { this.raid = null; if (r.war && this.g.war) this.g.war.raidDone(r.war, !r.left); if (!r.left) { for (const k in RAID.reward) this.g.eco.add(k, RAID.reward[k]); this.st.raidsWon = (this.st.raidsWon || 0) + 1; this.g.progress.add(XP.raid, 'raid'); sfx('coin'); /* a raid gives less XP than freeing land, and isn't a land victory */ this.g.ui.toast(t('raidWon')); this.g.save(); } return; }
    if (r.leaving) { for (const u of live) if (dist(u, r.from[0], r.from[1]) < 3 || !u.order) { this.army.root.remove(u.g); const k = this.army.foes.indexOf(u); if (k >= 0) this.army.foes.splice(k, 1); u.hp = 0; u.state = 'dead'; } if (!this.army.foes.some((u) => u.group === 'raid')) { this.raid = null; } return; }
    this.raidStrike(r, live, dt); // Dec 2026: the raiders' captain throws special strikes at your buildings
    let waiting = 0;
    for (const u of live) {
      // hunt the nearest of your soldiers who is OUTSIDE the safe zone; a target that reaches the safe zone is let go
      const cur = u.order && u.order.k === 'attack' && alive(u.target) && !this.safe(u.target.g.position) ? u.target : null, tg = cur || this.pick(u, [u.g.position.x, u.g.position.z], RAID.hunt, true);
      if (tg) { if (tg !== cur) this.combat.order([u], 'attack', tg); continue; }
      if (u.order && u.order.k === 'attack') this.combat.order([u], 'stop');
      if (dist(u, r.rally[0], r.rally[1]) < 4) { waiting++; continue; } // nobody outside: wait at the border of the safe zone
      if (!(u.order && u.order.k === 'move')) this.army.moveGroup([u], r.rally[0], r.rally[1]);
    }
    if (waiting && waiting === live.length) { r.wait += dt; if (r.wait >= RAID.wait) this.leave(r); } else r.wait = 0;
  }
  // Dec 2026: every ~14 s of a raid the bandits' captain throws a special strike (lightning or a falling boulder) at the
  // building nearest to the raiders (never the Royal Castle). The building loses health and can break; the player
  // repairs it with iron and bricks from the building panel (js/damage.js). The first hit of a raid shows a message.
  raidStrike(r, live, dt) {
    const g = this.g; if (!g.damage || !g.strikeFx) return; r.strikeIn = (r.strikeIn == null ? 9 : r.strikeIn) - dt; if (r.strikeIn > 0) return; r.strikeIn = 12 + Math.random() * 6;
    let best = null, bd = 42; for (const b of g.state.buildings) { if (b.type === 'castle' || b.progress < 1 || b.hp <= 0) continue; const [x, z] = g.bm.center(b); for (const u of live) { const d = Math.hypot(u.g.position.x - x, u.g.position.z - z); if (d < bd) { bd = d; best = b; } } }
    if (!best) return; const [x, z] = g.bm.center(best), mh = BUILDINGS[best.type].hp, dmg = mh * (0.32 + Math.random() * 0.22), boulder = Math.random() < 0.45;
    const go = () => { if (!best || best.hp <= 0) return; const broke = g.damage.hit(best, dmg); const n = L(BUILDINGS[best.type]);
      if (broke) g.ui.toast(lang() === 'en' ? `💥 The raiders broke your ${n}! Repair it with ⛓️ iron and 🧱 bricks` : `💥 الأعداء كسروا ${n}! صلّحه بالحديد ⛓️ والطوب 🧱`);
      else if (!r.warnedHit) { r.warnedHit = true; g.ui.toast(lang() === 'en' ? `⚡ The raiders hit your ${n}! Tap it, then 🔧 Repair` : `⚡ الأعداء ضربوا ${n}! دوس عليه واختار 🔧 تصليح`); }
      if (g.ui.infoB === best) { if (g.ui.bp) g.ui.bp.lastHtml = ''; g.ui.renderInfo(best); } g.save(); };
    if (boulder) { g.strikeFx.boulder(x, z); setTimeout(go, 560); } else { g.strikeFx.bolt(x, z); go(); } sfx('boom');
  }
  // safe zone: around the castle and around the hospital — raiders never go after soldiers there
  safe(p) { const [cx, cz] = this.g.bm.center(this.g.castle); if (Math.hypot(p.x - cx, p.z - cz) < RAID.safeCastle) return true; const h = this.g.hospitals()[0]; if (h) { const [hx, hz] = this.g.bm.center(h); if (Math.hypot(p.x - hx, p.z - hz) < RAID.safeHospital) return true; } return false; }
  // the raiders found nobody outside for a while: they go back the way they came (they take nothing)
  leave(r) { r.leaving = true; r.left = true; for (const u of r.units.filter(alive)) { this.combat.order([u], 'stop'); this.army.moveGroup([u], r.from[0], r.from[1]); this.combat.order([u], 'retreat', r.from); } this.g.ui.toast(t('raidLeft')); }
  // spawn point for the next raid: a walkable spot at the map edge that has a path to the gate
  edge() { const W = this.g.world, [gx, gz] = this.g.gate(), [si, sj] = worldToTile(gx, gz), opts = [];
    for (let k = 3; k < 53; k += 3) for (const [i, j] of [[2, k], [53, k], [k, 2], [k, 53]]) if (W.walkable(i, j)) opts.push([i, j]);
    for (let n = 0; n < 12 && opts.length; n++) { const [i, j] = opts.splice(Math.floor(Math.random() * opts.length), 1)[0]; if (findPath(W, i, j, si, sj, 8000)) return tileToWorld(i, j); } return null; }
  startRaid(warList, war) { // warList: soldiers sent by a war-map kingdom (war = its march)
    const s = this.st; if (!warList) s.raidIn = RAID.interval + (Math.random() * 2 - 1) * RAID.jitter; const from = this.warned || this.edge(); this.warned = null; if (!from) return;
    const list = warList || RAID.army[Math.min(RAID.army.length - 1, Math.max(0, s.captured.length - 1))], [gx, gz] = this.g.gate();
    const units = list.map((ty, k) => { const f = nearestFree(this.g.world, ...worldToTile(from[0] + (k % 3) * 2 - 2, from[1] + ((k / 3) | 0) * 2), 4); if (!f) return null; const [x, z] = tileToWorld(...f), u = this.army.spawn(ty, x, z, null, null, 'foe', ORC.has(ty) ? 'orc' : null); if (u) u.group = 'raid'; return u; }).filter(Boolean);
    // rally point: just outside the safe zone, on the side the raid comes from
    const [cx, cz] = this.g.bm.center(this.g.castle), dx = from[0] - cx, dz = from[1] - cz, dd = Math.hypot(dx, dz) || 1, rf = nearestFree(this.g.world, ...worldToTile(cx + dx / dd * (RAID.safeCastle + 6), cz + dz / dd * (RAID.safeCastle + 6)), 6), rally = rf ? tileToWorld(...rf) : [gx, gz + 8];
    if (!units.length) return; this.army.moveGroup(units, rally[0], rally[1]); this.raid = { units, from, rally, wait: 0, war }; sfx('horn'); this.g.ui.toast(t('raidHere'));
  }
  // ---------- helpers for UI / minimap / tests ----------
  campOf(id) { return this.camps.find((c) => c.d.id === id); }
  goTo(id) { const c = this.campOf(id); if (!c) return; this.g.setArmyMode(true); this.g.cam.focus(c.x, c.z + 6); }
}
