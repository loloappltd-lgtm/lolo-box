// LOLO KINGDOMS — RaidView: shows a kingdom raid. It runs the SAME simulator as the server (js/battle-sim.js) with the
// seed and armies the server gave, and draws it: your soldiers (blue) come from the field, the defenders (red) guard the
// castle gate. Nothing here decides the result — when the battle ends (or the child retreats) the server re-runs it and
// sends the official result. Effects are the same kid-friendly ones as the practice battles (stars, puffs, no blood).
import * as THREE from 'three';
import { createBattle, tick, SIM } from './battle-sim.js';
import { animTo } from './pack.js';

export class RaidView {
  // origin: world point of the sim's (0,0); the sim's +x points toward the castle (direction `toCastle`)
  constructor(game, battle, origin, toCastle) {
    this.g = game; this.army = game.army; this.combat = game.combat; this.data = battle; this.speed = 1; this.acc = 0; this.done = false;
    this.B = createBattle(battle.seed, battle.A, battle.D); this.ev = 0; this.o = origin; this.f = toCastle; this.r = [toCastle[1], -toCastle[0]]; // r = sideways
    this.vis = this.B.units.map((s) => { const [x, z] = this.w(s.x, s.z), u = this.army.spawn(s.type, x, z, s.hp, null, s.side === 'A' ? 'player' : 'foe'); if (u) { u.raid = true; u.yaw = Math.atan2(this.f[0] * (s.side === 'A' ? 1 : -1), this.f[1] * (s.side === 'A' ? 1 : -1)); u.g.rotation.y = u.yaw; u.maxHp = s.maxHp; u.hp = s.hp; this.army.setHp(u); } return u; });
    this.prev = this.B.units.map((s) => [s.x, s.z]); this.shots = []; this.root = new THREE.Group(); game.scene.add(this.root);
    this.mat = { arrow: new THREE.MeshStandardMaterial({ color: '#7a4a22' }), rock: new THREE.MeshStandardMaterial({ color: '#8f8a82', roughness: 1 }) };
  }
  w(x, z) { return [this.o[0] + this.f[0] * x + this.r[0] * z, this.o[1] + this.f[1] * x + this.r[1] * z]; } // sim → world
  totals() { const t = { A: [0, 0, 0, 0], D: [0, 0, 0, 0] }; for (const s of this.B.units) { const k = t[s.side]; k[0] += s.hp; k[1] += s.maxHp; k[2] += s.alive ? 1 : 0; k[3]++; } return t; }
  get seconds() { return this.B.t * SIM.dt; }
  // advance in real time; the simulator steps every 0.1 s, positions are blended between steps
  update(dt) {
    if (!this.done) { this.acc += dt * this.speed; while (this.acc >= SIM.dt && !this.B.over) { this.acc -= SIM.dt; this.prev = this.B.units.map((s) => [s.x, s.z]); tick(this.B); this.events(); } if (this.B.over) { this.done = true; this.acc = SIM.dt; } }
    const k = Math.min(1, this.acc / SIM.dt), cam = this.g.cam.cam;
    this.B.units.forEach((s, i) => { const u = this.vis[i]; if (!u || u.state === 'dead') return; const [px, pz] = this.prev[i], x = px + (s.x - px) * k, z = pz + (s.z - pz) * k, [wx, wz] = this.w(x, z);
      const mx = wx - u.g.position.x, mz = wz - u.g.position.z, sp = Math.hypot(mx, mz) / Math.max(dt, 1e-3); u.g.position.set(wx, 0, wz);
      if (sp > 0.4) { u.yaw = Math.atan2(mx, mz); u.g.rotation.y = u.yaw; } else if (s.tgt >= 0 && this.vis[s.tgt]) { const t = this.vis[s.tgt].g.position; u.yaw = Math.atan2(t.x - wx, t.z - wz); u.g.rotation.y = u.yaw; }
      if (u.oneT > 0) u.oneT -= dt; this.army.play(u, sp > 1 ? 'walk' : 'idle'); if (u.mixer) u.mixer.update(dt); u.hb.quaternion.copy(cam.quaternion);
      if (u.horse && u.horse.rig) { animTo(u.horse.rig, sp > 5 ? 'run' : sp > 0.6 ? 'walk' : 'idle'); u.horse.rig.mixer.update(dt); }
      else if (u.horse) { u.gait += dt * sp * 1.9; const a = Math.min(1, sp / 2) * 0.75, L = u.horse.legs; L[0].rotation.x = L[3].rotation.x = Math.sin(u.gait) * a; L[1].rotation.x = L[2].rotation.x = -Math.sin(u.gait) * a; }
      if (u.wheels && sp > 0.05) for (const wl of u.wheels) wl.rotation.z -= sp * dt / u.wheelR;
      if (u.fx > 0) { u.fx = Math.max(0, u.fx - dt); u.body.position.z = (u.fxKind === 'lunge' ? 0.35 : -0.15) * Math.sin((u.fx / 0.35) * Math.PI); }
      if (u.flashT != null) { u.flashT -= dt; const f = Math.max(0, u.flashT / 0.16) * 0.7; for (const m of u.mats) m.emissive.setRGB(f, f, f); if (u.flashT <= 0) u.flashT = null; }
      if (u.arm) { u.armT = Math.max(0, (u.armT || 0) - dt); u.arm.rotation.z = u.armT > 0 ? -1.3 * Math.min(1, u.armT / 0.3) : 0; } });
    this.army.tickDying(dt); this.combat.tickFx(dt);
    this.shots = this.shots.filter((p) => { p.t += dt * this.speed; const q = Math.min(1, p.t / p.T); if (p.follow) { const tu = this.vis[p.follow]; if (tu && tu.state !== 'dead') p.to.set(tu.g.position.x, 0.9, tu.g.position.z); }
      const P = new THREE.Vector3().lerpVectors(p.from, p.to, q); P.y += Math.sin(q * Math.PI) * p.arc; if (!p.rock) p.m.lookAt(P.clone().add(P.clone().sub(p.m.position))); else p.m.rotation.x += dt * 6; p.m.position.copy(P);
      if (q >= 1) { this.root.remove(p.m); return false; } return true; });
  }
  // turn the simulator's events into animations and effects
  events() {
    const E = this.B.events; for (; this.ev < E.length; this.ev++) { const e = E[this.ev], a = this.vis[e.a], d = this.vis[e.d];
      if (e.k === 'aim' && a) { const ty = this.B.units[e.a].type; if (ty === 'catapult') a.armT = 0.9; else if (ty === 'archer') { a.oneT = 0; this.army.once(a, 'shoot', 0.6); } else { a.oneT = 0; this.army.once(a, 'attack', 0.55); a.fx = 0.35; a.fxKind = 'lunge'; } }
      else if (e.k === 'swing' && a) this.combat.slash(a);
      else if (e.k === 'shot' && a) { const rock = e.kind === 'rock', m = new THREE.Mesh(rock ? new THREE.DodecahedronGeometry(0.32) : new THREE.CylinderGeometry(0.04, 0.04, 0.9, 5).rotateX(Math.PI / 2), rock ? this.mat.rock : this.mat.arrow), [tx, tz] = this.w(e.x, e.z);
        m.position.set(a.g.position.x, rock ? 2.2 : 1.25, a.g.position.z); this.root.add(m); this.shots.push({ m, rock, from: m.position.clone(), to: new THREE.Vector3(tx, 0.8, tz), T: e.fly, t: 0, arc: rock ? Math.max(3, e.fly * 4) : 0.8, follow: rock ? null : e.d }); }
      else if (e.k === 'land') { const [x, z] = this.w(e.x, e.z); this.combat.dust({ x, z }); }
      else if (e.k === 'hit' && d) { const s = this.B.units[e.d]; d.hp = s.hp; this.army.setHp(d); this.combat.burst(d.g.position, d.d.size.h * 0.6, 1); this.combat.number(d, e.dmg, e.strong); d.flashT = 0.16; d.fx = 0.25; d.fxKind = 'hit'; }
      else if (e.k === 'die' && d) this.army.kill(d); }
  }
  dispose() { this.g.scene.remove(this.root); }
}
