// LOLO KINGDOMS — SiegeView: shows a castle siege. It runs the SAME simulator as the server (js/siege-sim.js) and draws
// it: the castle (walls, gate, towers, keep — Kenney castle kit + KayKit pieces), your camp and army on the left, the
// defenders inside. Nothing here decides the result. The child's only inputs are catapult targets (tap a catapult, then
// a wall / tower / the gate — or tap a part to send all catapults) and "charge the gate"; they are recorded with the
// tick they happened at, so the server can replay exactly the same siege.
// Damage shows in steps: cracks and fallen stones (below 2/3), a lower, tilted, smoking part (below 1/3), then it
// crumbles into rubble you can walk over (a breach). One hit never makes a part disappear.
import * as THREE from 'three';
import { createSiege, tick, progress, summarize, SIEGE } from './siege-sim.js';
import { createBattle, tick as tickField, summarize as sumField } from './battle-sim.js';
import { PARTS, CASTLES } from './data/sieges.js';
import { loadModel, fitModel } from './models.js';
import { animTo } from './pack.js';
import { textSprite } from './sprites.js';
import { sfx } from './audio.js';

// sim +x → screen right (a little up, so the outside of the front wall and the gate face the camera), sim +z → down
const ANG = 62 * Math.PI / 180, F = [Math.cos(ANG), -Math.sin(ANG)], RR = [Math.sin(ANG), Math.cos(ANG)], O = [-12 * F[0], -12 * F[1]];
const K = (n) => 'assets/castle/' + n + '.glb', H = (n) => 'assets/hex/' + n + '.gltf';
const TOWER_H = { archerTower: 6.2, guardTower: 5.2 };

export class SiegeView {
  // battle: { seed, A, D, castle, region }; teams: your army is blue ('player'), the castle's is red ('foe')
  constructor(game, battle) {
    this.g = game; this.army = game.army; this.combat = game.combat; this.data = battle; this.speed = 1; this.acc = 0; this.done = false; this.started = false;
    this.root = new THREE.Group(); this.root.position.set(O[0], 0, O[1]); this.root.rotation.y = ANG; game.scene.add(this.root); // sim space
    this.fxRoot = new THREE.Group(); game.scene.add(this.fxRoot); this.shots = []; this.orders = []; this.sel = -1; this.smokeT = 0;
    this.mat = { arrow: new THREE.MeshStandardMaterial({ color: '#7a4a22' }), rock: new THREE.MeshStandardMaterial({ color: '#8f8a82', roughness: 1 }) };
    this.field = !!battle.field; this.ground(); this.reset(battle.A); if (!this.field) this.castle(); else this.pv = []; this.camp();
  }
  w(x, z) { return [O[0] + F[0] * x + RR[0] * z, O[1] + F[1] * x + RR[1] * z]; }            // sim → world
  s(wx, wz) { const dx = wx - O[0], dz = wz - O[1]; return [dx * F[0] + dz * F[1], dx * RR[0] + dz * RR[1]]; } // world → sim
  // a new simulator + soldiers for this army (the "prepare the army" button can change it before the start)
  reset(A) {
    if (this.vis) for (const u of this.vis) if (u) { this.army.root.remove(u.g); const L = u.team === 'foe' ? this.army.foes : this.army.units, k = L.indexOf(u); if (k >= 0) L.splice(k, 1); }
    this.data.A = A; if (this.data.field) { this.B = createBattle(this.data.seed, A, this.data.D, this.data.stance ? { stance: { ...this.data.stance } } : undefined); this.B.parts = []; this.B.flag = [14, 0]; this.B.hold = 0; } else this.B = createSiege(this.data.seed, A, this.data.D, this.data.castle, this.data.orders || []); this.ev = 0; this.orders = []; this.sel = -1;
    this.vis = this.B.units.map((s) => { const [x, z] = this.w(s.x, s.z), u = this.army.spawn(s.type, x, z, s.hp, null, s.side === (this.data.mine || 'A') ? 'player' : 'foe'); if (u) { u.raid = true; u.yaw = s.side === 'A' ? Math.atan2(F[0], F[1]) : Math.atan2(-F[0], -F[1]); u.g.rotation.y = u.yaw; u.maxHp = s.maxHp; u.hp = s.hp; this.army.setHp(u); } return u; });
    this.prev = this.B.units.map((s) => [s.x, s.z]); if (this.pv) for (const p of this.pv) this.stage(p, true);
  }
  get seconds() { return this.B.t * SIEGE.dt; }
  totals() { const t = { A: [0, 0, 0, 0], D: [0, 0, 0, 0] }; for (const s of this.B.units) { const k = t[s.side]; k[0] += s.hp; k[1] += s.maxHp; k[2] += s.alive ? 1 : 0; k[3]++; } return t; }
  progress() { if (this.field) { const D = this.B.units.filter((u) => u.side === 'D'), tot = D.reduce((n, u) => n + u.maxHp, 0) || 1; return Math.round(100 * D.reduce((n, u) => n + u.maxHp - u.hp, 0) / tot); } return progress(this.B); }
  summary() { if (this.field) { const S = sumField(this.B); return { ...S, parts: [], breaches: [] }; } return summarize(this.B); }
  // ---------- the scene ----------
  ground() {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(130, 100), new THREE.MeshStandardMaterial({ color: '#e3bf7f', roughness: 1 })); g.rotation.x = -Math.PI / 2; g.position.set(12, -0.02, 0); g.receiveShadow = true; this.root.add(g);
    // a grassy field in front of the castle and a dirt road from the camp to the gate
    const grass = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: '#8fc95b', roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.scale.set(34, 22, 1); grass.position.set(14, 0, 0); grass.receiveShadow = true; this.root.add(grass);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(40, 3.4), new THREE.MeshStandardMaterial({ color: '#c99a5b', roughness: 1 })); road.rotation.x = -Math.PI / 2; road.position.set(-2, 0.01, 0); road.receiveShadow = true; this.root.add(road);
    const court = new THREE.Mesh(new THREE.PlaneGeometry(20, 24), new THREE.MeshStandardMaterial({ color: '#d8c39a', roughness: 1 })); court.rotation.x = -Math.PI / 2; court.position.set(30, 0.015, 0); court.receiveShadow = true; this.root.add(court);
    let s = this.data.seed >>> 0; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 26; k++) { const x = -26 + r() * 76, z = (r() < 0.5 ? -1 : 1) * (17 + r() * 7); this.put(this.root, H(r() < 0.6 ? 'tree_single_A' : 'rock_single_B'), x, z, r() * 6, { h: 2 + r() * 2.5 }); }
  }
  put(parent, file, x, z, ry, fit, done) { loadModel(file).then((gl) => { const m = fitModel(gl.scene, fit); m.position.set(x, 0, z); m.rotation.y = ry || 0; parent.add(m); if (done) done(m); }).catch(() => {}); }
  // a model stretched to a box (w along x, d along z, height h) — used for wall blocks, towers, the gate
  box(parent, file, x, z, w, d, h, done) { loadModel(file).then((gl) => { const o = gl.scene.clone(true), b = new THREE.Box3().setFromObject(gl.scene), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    o.scale.set(w / (sz.x || 1), h / (sz.y || 1), d / (sz.z || 1)); o.position.set(x - c.x * o.scale.x, -b.min.y * o.scale.y, z - c.z * o.scale.z); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.material = m.material.clone(); } }); parent.add(o); if (done) done(o); }).catch(() => {}); }
  castle() {
    const C = CASTLES[this.data.castle] || CASTLES.test; this.pv = [];
    for (const p of this.B.parts) {
      const g = new THREE.Group(), body = new THREE.Group(), rubble = new THREE.Group(); g.add(body); g.add(rubble); rubble.visible = false; this.root.add(g);
      const w = p.x1 - p.x0, d = p.z1 - p.z0, pv = { p, g, body, rubble, stage: 0, hp: p.hp, shake: 0, fall: 0 }; this.pv.push(pv);
      if (p.kind === 'keep') { this.put(body, H('building_castle_red'), p.cx, p.cz, -Math.PI / 4 + Math.PI, { w: 7.5 }); continue; }
      this.build(body, p, w, d);
      // cracks on the outside face (shown with damage) — dark zig-zag lines
      { const cr = new THREE.Group(), dark = new THREE.MeshBasicMaterial({ color: '#4a2c16' }); let s2 = (p.k + 5) * 48271; const r2 = () => ((s2 = (s2 * 16807) % 2147483647) / 2147483647); const hh = (TOWER_H[p.kind] || 3.6) * 0.85;
        for (let n = 0; n < 6; n++) { let z0 = p.z0 + 0.4 + r2() * (d - 0.8), y0 = 0.4 + r2() * hh * 0.7; const seg = new THREE.Group(); for (let k = 0; k < 3; k++) { const L2 = 0.5 + r2() * 0.6, a = (r2() - 0.5) * 1.6, m = new THREE.Mesh(new THREE.BoxGeometry(0.05, L2, 0.09), dark); m.position.set(0, y0 + L2 / 2 * Math.cos(a), z0 + L2 / 2 * Math.sin(a)); m.rotation.x = -a; seg.add(m); y0 += L2 * Math.cos(a); z0 += L2 * Math.sin(a); }
          seg.position.x = p.x0 - 0.04; seg.visible = false; seg.userData.n = n; cr.add(seg); } body.add(cr); pv.cracks = cr; }
      // hit points bar above the part (shown after its first hit)
      const bh = (TOWER_H[p.kind] || 4.2) + 1.4, bar = new THREE.Group(), bg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.32), new THREE.MeshBasicMaterial({ color: '#2a1f5c', depthTest: false })), fg = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.22), new THREE.MeshBasicMaterial({ color: '#36e07a', depthTest: false }));
      fg.position.z = 0.01; bar.add(bg); bar.add(fg); bar.position.set(p.cx, bh, p.cz); bar.visible = false; bar.renderOrder = 9; bg.renderOrder = 9; fg.renderOrder = 10; this.root.add(bar); pv.bar = bar; pv.fg = fg; pv.bh = bh;
      // the rubble it turns into (low enough to walk over)
      let s = (p.k + 3) * 7919; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const n = Math.max(3, Math.round(w * d / 3));
      for (let k = 0; k < n; k++) this.put(rubble, K(r() < 0.5 ? 'rocks-large' : 'rocks-small'), p.x0 + 0.4 + r() * (w - 0.8), p.z0 + 0.4 + r() * (d - 0.8), r() * 6, { h: 0.45 + r() * 0.45 });
    }
    // the flag in the courtyard: red now, your blue one goes up when you win
    this.flag = new THREE.Group(); this.flag.position.set(C.flag[0], 0, C.flag[1]); this.root.add(this.flag); this.put(this.flag, H('flag_red'), 0, 0, 0, { h: 3.4 }, (m) => { this.flagRed = m; });
    this.put(this.flag, H('flag_blue'), 0, 0, 0, { h: 3.4 }, (m) => { this.flagBlue = m; m.visible = false; });
    const ring = new THREE.Mesh(new THREE.RingGeometry(SIEGE.flagR - 0.25, SIEGE.flagR, 40), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.55, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; this.flag.add(ring); this.flagRing = ring;
  }
  // your camp outside the walls, and a big arrow that shows where the army will attack
  camp() {
    const [cx, cz] = SIEGE.camp; this.put(this.root, H('tent'), cx - 1, cz - 4.5, 0.4, { w: 3.4 }); this.put(this.root, H('tent'), cx + 0.5, cz + 4.5, -0.3, { w: 3 }); this.put(this.root, H('flag_blue'), cx + 2.5, cz, 0, { h: 3.2 });
    this.put(this.root, H('weaponrack'), cx - 2.5, cz + 1, Math.PI / 2, { w: 1.4 }); this.put(this.root, K('siege-tower-demolished'), cx - 4, cz - 1.5, 0.3, { h: 2.2 });
    const shape = new THREE.Shape(); shape.moveTo(0, -0.9); shape.lineTo(10, -0.9); shape.lineTo(10, -2.2); shape.lineTo(14, 0); shape.lineTo(10, 2.2); shape.lineTo(10, 0.9); shape.lineTo(0, 0.9); shape.lineTo(0, -0.9);
    const arrow = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.75, depthWrite: false })); arrow.rotation.x = -Math.PI / 2; arrow.position.set(-4, 0.06, 0); this.root.add(arrow); this.arrow = arrow;
  }
  // ---------- damage steps ----------
  stage(pv, quiet) {
    const p = pv.p, k = p.hp / p.maxHp, st = p.hp <= 0 ? 3 : k < 1 / 3 ? 2 : k < 2 / 3 ? 1 : 0; if (pv.bar) { pv.bar.visible = p.hp < p.maxHp && p.hp > 0; pv.fg.scale.x = Math.max(0.01, k); pv.fg.position.x = -1.25 * (1 - k); pv.fg.material.color.set(k > 0.66 ? '#36e07a' : k > 0.33 ? '#ffd23f' : '#ff4b4b'); }
    if (st === pv.stage) return; const was = pv.stage; pv.stage = st;
    if (st === 0) { pv.body.visible = true; pv.body.scale.set(1, 1, 1); pv.body.rotation.set(0, 0, 0); pv.rubble.visible = false; this.tint(pv, 1); if (pv.cracks) for (const c of pv.cracks.children) c.visible = false; pv.body.traverse((m) => { if (m.userData.merlon) m.visible = true; }); if (pv.chunks) { pv.g.remove(pv.chunks); pv.chunks = null; } return; }
    if (st >= 1 && !pv.chunks) { pv.chunks = new THREE.Group(); pv.g.add(pv.chunks); let s = (p.k + 11) * 104729; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); // stones fallen off, in front of it
      for (let n = 0; n < 4; n++) this.put(pv.chunks, K('rocks-small'), p.x0 - 0.6 - r() * 1.2, p.z0 + r() * (p.z1 - p.z0), r() * 6, { h: 0.3 + r() * 0.25 }); }
    const crack = (k) => { if (pv.cracks) for (const c of pv.cracks.children) c.visible = c.userData.n < k; }, merlons = (share) => { let i = 0; pv.body.traverse((m) => { if (m.userData.merlon) m.visible = ((i++ * 7) % 10) / 10 >= share; }); };
    if (st === 1) { this.tint(pv, 0.8); pv.target = { sy: 0.92, rz: 0 }; crack(3); merlons(0.4); }
    if (st === 2) { this.tint(pv, 0.62); pv.target = { sy: 0.7, rz: (p.k % 2 ? 1 : -1) * 0.06 }; crack(6); merlons(0.85); }
    if (st === 3) { pv.fall = 0.01; pv.rubble.visible = true; if (pv.bar) pv.bar.visible = false; if (!quiet) { const [x, z] = this.w(p.cx, p.cz); for (let n = 0; n < 3; n++) this.combat.dust({ x: x + (n - 1) * 1.2, z: z + (n - 1) * 0.6 }, 1.6); sfx('boom'); } }
    if (quiet && pv.target) { pv.body.scale.y = pv.target.sy; pv.body.rotation.z = pv.target.rz; }
    if (quiet && st === 3) { pv.body.visible = false; pv.fall = 0; } if (!quiet && was < st) pv.shake = 0.35;
  }
  // simple stone castle pieces (sandstone walls with battlements, red roofs) — easy to show damage on
  mats() { return this._m || (this._m = { stone: new THREE.MeshStandardMaterial({ color: '#e2ad72', roughness: 0.95 }), top: new THREE.MeshStandardMaterial({ color: '#c98d55', roughness: 1 }), dark: new THREE.MeshStandardMaterial({ color: '#8a5a33', roughness: 1 }),
    roof: new THREE.MeshStandardMaterial({ color: '#d8343a', roughness: 0.8 }), wood: new THREE.MeshStandardMaterial({ color: '#7a4a22', roughness: 1 }), iron: new THREE.MeshStandardMaterial({ color: '#5b5f6b', roughness: 0.6, metalness: 0.3 }) }); }
  cube(parent, mat, w, h, d, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat.clone()); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
  battlements(parent, x0, x1, z0, z1, y) { const M = this.mats(), along = z1 - z0 > x1 - x0, len = along ? z1 - z0 : x1 - x0, n = Math.max(2, Math.round(len / 1.1));
    for (let k = 0; k < n; k++) { const t = (along ? z0 : x0) + (k + 0.5) * len / n; if (k % 2) continue;
      for (const side of [0, 1]) { const e = side ? (along ? x1 - 0.25 : z1 - 0.25) : (along ? x0 + 0.25 : z0 + 0.25); this.cube(parent, M.stone, along ? 0.5 : len / n, 0.7, along ? len / n : 0.5, along ? e : t, y + 0.35, along ? t : e).userData.merlon = true; } } }
  build(body, p, w, d) {
    const M = this.mats(), x = p.cx, z = p.cz;
    if (p.kind === 'wall') { const h = 3.6; this.cube(body, M.stone, w, h, d, x, h / 2, z); this.cube(body, M.top, w - 0.3, 0.12, d - 0.3, x, h + 0.02, z); this.battlements(body, p.x0, p.x1, p.z0, p.z1, h);
      for (let k = 0; k < 3; k++) this.cube(body, M.top, w + 0.04, 0.08, d + 0.04, x, 0.9 + k * 1.05, z); return; } // stone courses
    if (p.kind === 'gate') { const h = 4.6, pw = 0.9; for (const sz of [-1, 1]) this.cube(body, M.stone, w + 0.2, h, pw, x, h / 2, z + sz * (d / 2 - pw / 2)); this.cube(body, M.stone, w + 0.2, 1.3, d, x, h - 0.65, z); this.battlements(body, p.x0, p.x1, p.z0, p.z1, h);
      const door = new THREE.Group(); body.add(door); this.cube(door, M.wood, 0.35, 3.3, d - 2 * pw, p.x0 + 0.2, 1.65, z); for (let k = 0; k < 3; k++) this.cube(door, M.iron, 0.42, 0.18, d - 2 * pw + 0.04, p.x0 + 0.2, 0.6 + k * 1.1, z); return; }
    if (p.kind === 'archerTower') { const h = TOWER_H.archerTower; this.cube(body, M.stone, w, h, d, x, h / 2, z); this.cube(body, M.top, w + 0.3, 0.3, d + 0.3, x, h + 0.15, z); this.battlements(body, p.x0 - 0.15, p.x1 + 0.15, p.z0 - 0.15, p.z1 + 0.15, h + 0.3);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.62, 2.6, 4), M.roof.clone()); roof.rotation.y = Math.PI / 4; roof.position.set(x, h + 1.9, z); roof.castShadow = true; body.add(roof); for (const y of [2.2, 4.2]) this.cube(body, M.dark, 0.1, 0.8, 0.35, p.x0 - 0.02, y, z); return; }
    if (p.kind === 'guardTower') { const h = TOWER_H.guardTower, r = Math.min(w, d) / 2; const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r, h, 10), M.stone.clone()); c.position.set(x, h / 2, z); c.castShadow = true; c.receiveShadow = true; body.add(c);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.08, r * 1.08, 0.5, 10), M.top.clone()); rim.position.set(x, h + 0.2, z); body.add(rim);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.15, 2.4, 10), M.roof.clone()); roof.position.set(x, h + 1.65, z); roof.castShadow = true; body.add(roof); return; }
  }
  tint(pv, k) { pv.body.traverse((m) => { if (m.isMesh) { if (!m.userData.c0) m.userData.c0 = m.material.color.clone(); m.material.color.copy(m.userData.c0).multiplyScalar(k); } }); }
  // ---------- running ----------
  start() { this.started = true; if (this.arrow) this.arrow.visible = false; sfx('horn'); }
  order(u, p) { if (this.done) return; const o = { t: this.B.t, u, p }; this.orders.push(o); this.B.orders.push(o); } // applied at the start of the next step (same as the server)
  update(dt) {
    if (this.started && !this.done) { this.acc += dt * this.speed; if (this.maxT != null && this.maxT - this.B.t > 8) this.acc += SIEGE.dt * 2; /* live war: catch up with the server */ while (this.acc >= SIEGE.dt && !this.B.over) { if (this.maxT != null && this.B.t >= this.maxT) { this.acc = Math.min(this.acc, SIEGE.dt); break; } this.acc -= SIEGE.dt; this.prev = this.B.units.map((s) => [s.x, s.z]); if (this.field) tickField(this.B); else tick(this.B); this.events(); } if (this.B.over) { this.done = true; this.acc = SIEGE.dt; this.win(); } }
    const k = this.started ? Math.min(1, this.acc / SIEGE.dt) : 1, cam = this.g.cam.cam;
    this.B.units.forEach((s, i) => { const u = this.vis[i]; if (!u || u.state === 'dead') return; const [px, pz] = this.prev[i], x = px + (s.x - px) * k, z = pz + (s.z - pz) * k, [wx, wz] = this.w(x, z);
      const mx = wx - u.g.position.x, mz = wz - u.g.position.z, sp = Math.hypot(mx, mz) / Math.max(dt, 1e-3); u.g.position.set(wx, 0, wz);
      if (sp > 0.4) { u.yaw = Math.atan2(mx, mz); u.g.rotation.y = u.yaw; } else if (s.tgt >= 0 && this.vis[s.tgt]) { const t = this.vis[s.tgt].g.position; u.yaw = Math.atan2(t.x - wx, t.z - wz); u.g.rotation.y = u.yaw; }
      else if (s.tp >= 0) { const P = this.B.parts[s.tp], [tx, tz] = this.w(P.cx, P.cz); u.yaw = Math.atan2(tx - wx, tz - wz); u.g.rotation.y = u.yaw; }
      if (u.oneT > 0) u.oneT -= dt; this.army.play(u, sp > 1 ? 'walk' : 'idle'); if (u.mixer) u.mixer.update(dt); u.hb.quaternion.copy(cam.quaternion);
      if (u.horse && u.horse.rig) { animTo(u.horse.rig, sp > 5 ? 'run' : sp > 0.6 ? 'walk' : 'idle'); u.horse.rig.mixer.update(dt); }
      else if (u.horse) { u.gait += dt * sp * 1.9; const a = Math.min(1, sp / 2) * 0.75, L = u.horse.legs; L[0].rotation.x = L[3].rotation.x = Math.sin(u.gait) * a; L[1].rotation.x = L[2].rotation.x = -Math.sin(u.gait) * a; }
      if (u.wheels && sp > 0.05) for (const wl of u.wheels) wl.rotation.z -= sp * dt / u.wheelR;
      if (u.fx > 0) { u.fx = Math.max(0, u.fx - dt); u.body.position.z = (u.fxKind === 'lunge' ? 0.35 : -0.15) * Math.sin((u.fx / 0.35) * Math.PI); }
      if (u.flashT != null) { u.flashT -= dt; const f = Math.max(0, u.flashT / 0.16) * 0.7; for (const m of u.mats) m.emissive.setRGB(f, f, f); if (u.flashT <= 0) u.flashT = null; }
      if (u.arm) { u.armT = Math.max(0, (u.armT || 0) - dt); u.arm.rotation.z = u.armT > 0 ? -1.3 * Math.min(1, u.armT / 0.3) : 0; }
      if (u.ring) { u.ring.visible = i === this.sel; }
      if (u.mats && !u.flashT) { const fz = (s.frz || 0) > 0; if (fz !== !!u.iced) { for (const m of u.mats) m.emissive.setRGB(fz ? 0.12 : 0, fz ? 0.35 : 0, fz ? 0.7 : 0); u.iced = fz; } } }); // frozen by a strike: icy blue
    this.army.tickDying(dt); this.combat.tickFx(dt);
    // castle parts: shake when hit, sink / tilt with damage, crumble at 0; smoke from badly damaged parts
    this.smokeT -= dt; const smoke = this.smokeT <= 0; if (smoke) this.smokeT = 0.7;
    for (const pv of this.pv) { if (pv.shake > 0) { pv.shake = Math.max(0, pv.shake - dt); pv.g.position.x = Math.sin(pv.shake * 60) * 0.12 * pv.shake / 0.35; } else pv.g.position.x = 0;
      if (pv.target && pv.stage < 3) { pv.body.scale.y += (pv.target.sy - pv.body.scale.y) * Math.min(1, dt * 4); pv.body.rotation.z += (pv.target.rz - pv.body.rotation.z) * Math.min(1, dt * 4); }
      if (pv.fall > 0) { pv.fall += dt; const q = Math.min(1, pv.fall / 0.7); pv.body.scale.y = Math.max(0.02, (pv.target ? pv.target.sy : 1) * (1 - q)); if (q >= 1) { pv.body.visible = false; pv.fall = 0; } }
      if (pv.bar) pv.bar.quaternion.copy(cam.quaternion).premultiply(this.root.quaternion.clone().invert());
      if (smoke && pv.stage === 2) { const [x, z] = this.w(pv.p.cx, pv.p.cz); this.combat.dust({ x, z }, 0.5); } }
    if (this.flagRing) this.flagRing.material.opacity = 0.35 + 0.25 * Math.sin(this.g.t * 4) + (this.B.hold ? 0.3 : 0);
    if (this.flagUp != null && this.flagBlue) { this.flagUp = Math.min(1, this.flagUp + dt * 0.8); this.flagBlue.position.y = -3.4 * (1 - this.flagUp); }
    this.shots = this.shots.filter((p) => { p.t += dt * this.speed; const q = Math.min(1, p.t / p.T); if (p.follow != null) { const tu = this.vis[p.follow]; if (tu && tu.state !== 'dead') p.to.set(tu.g.position.x, 0.9, tu.g.position.z); }
      const P = new THREE.Vector3().lerpVectors(p.from, p.to, q); P.y += Math.sin(q * Math.PI) * p.arc; if (!p.rock) p.m.lookAt(P.clone().add(P.clone().sub(p.m.position))); else p.m.rotation.x += dt * 6; p.m.position.copy(P);
      if (q >= 1) { this.fxRoot.remove(p.m); return false; } return true; });
  }
  shoot(from, to, rock, fly, follow) { const m = new THREE.Mesh(rock ? new THREE.DodecahedronGeometry(0.38) : new THREE.CylinderGeometry(0.04, 0.04, 0.9, 5).rotateX(Math.PI / 2), rock ? this.mat.rock : this.mat.arrow);
    m.position.copy(from); this.fxRoot.add(m); this.shots.push({ m, rock, from: from.clone(), to, T: fly, t: 0, arc: rock ? Math.max(3.5, fly * 4) : 0.9, follow }); }
  partWorld(p, y) { const [x, z] = this.w(p.cx, p.cz); return new THREE.Vector3(x, y, z); }
  // the simulator's events → animations, effects, sounds and short messages
  events() {
    const E = this.B.events; for (; this.ev < E.length; this.ev++) { const e = E[this.ev], a = e.a >= 0 ? this.vis[e.a] : null, d = e.d >= 0 ? this.vis[e.d] : null;
      if (e.k === 'aim' && a) { const ty = this.B.units[e.a].type; if (ty === 'catapult') a.armT = 0.9; else if (ty === 'archer') { a.oneT = 0; this.army.once(a, 'shoot', 0.6); } else { a.oneT = 0; this.army.once(a, 'attack', 0.55); a.fx = 0.35; a.fxKind = 'lunge'; } }
      else if (e.k === 'swing' && a) { this.combat.slash(a); if (e.p >= 0) { const pv = this.pv[e.p]; pv.shake = Math.max(pv.shake, 0.15); } }
      else if (e.k === 'shot' && a) { const rock = e.kind === 'rock', [tx, tz] = this.w(e.x, e.z); this.shoot(new THREE.Vector3(a.g.position.x, rock ? 2.2 : 1.25, a.g.position.z), new THREE.Vector3(tx, e.p >= 0 ? 2.4 : 0.8, tz), rock, e.fly, rock || e.p >= 0 ? null : e.d); if (rock) sfx('launch'); }
      else if (e.k === 'tshot') { const p = this.B.parts[e.tw]; this.shoot(this.partWorld(p, (TOWER_H[p.kind] || 5) + 0.6), new THREE.Vector3(), false, e.fly, e.d); this.shots[this.shots.length - 1].to.set(d ? d.g.position.x : 0, 0.9, d ? d.g.position.z : 0); sfx('shoot'); }
      else if (e.k === 'land') { const [x, z] = this.w(e.x, e.z); this.combat.dust({ x, z }); sfx('boom'); }
      else if (e.k === 'phit') { const p = this.B.parts[e.p], pv = this.pv[e.p], at = this.partWorld(p, 0); pv.shake = 0.3; this.combat.burst({ x: at.x, z: at.z }, 2.4, 1.3); this.num(at, e.dmg, (TOWER_H[p.kind] || 3.4) + 0.8); this.stage(pv); }
      else if (e.k === 'breach') { const p = this.B.parts[e.p]; this.stage(this.pv[e.p]); this.g.ui.siegeToast && this.g.ui.siegeToast(p.kind === 'gate' ? 'siegeGateDown' : p.kind === 'wall' ? 'siegeBreach' : 'siegeTowerDown'); }
      else if (e.k === 'open') { this.g.ui.siegeToast && this.g.ui.siegeToast('siegeOpen'); }
      else if (e.k === 'charge') { this.g.ui.siegeToast && this.g.ui.siegeToast('siegeCharge'); }
      else if (e.k === 'hit' && d) { const s = this.B.units[e.d]; d.hp = s.hp; this.army.setHp(d); this.combat.burst(d.g.position, d.d.size.h * 0.6, 1); this.combat.number(d, e.dmg, e.strong); d.flashT = 0.16; d.fx = 0.25; d.fxKind = 'hit'; }
      else if (e.k === 'die' && d) this.army.kill(d);
      else if (e.k === 'heal' && d) { const s = this.B.units[e.d]; d.hp = s.hp; this.army.setHp(d); if (this.combat.plus) this.combat.plus(d, e.n); }
      else if (e.k === 'strike' && this.g.live && this.g.live.fx) this.g.live.fx(e, this); } // live war special strikes (Dec 2026)
  }
  num(at, dmg, h) { const s = textSprite('-' + dmg, 1.2, '#ffffff', '#2a1f5c'); s.position.set(at.x, h, at.z); this.combat.root.add(s); this.combat.fx.push({ g: s, parts: [], t: 0, T: 0.85, spr: s, y0: s.position.y, sc: s.scale.clone() }); }
  win() { if (this.B.over === 'win') { if (this.flagRed) this.flagRed.visible = false; if (this.flagBlue) { this.flagBlue.visible = true; this.flagUp = 0; } const at = this.partWorld({ cx: this.B.flag[0], cz: this.B.flag[1] }, 0); this.combat.poof(at, 3); } }
  // ---------- taps: a catapult, then a castle part ----------
  tap(wx, wz, sx, sy) {
    if (this.done || this.watch) return null; const [x, z] = this.s(wx, wz), U = this.B.units;
    const cat = this.army.pick(this.g.cam, sx, sy, this.vis.filter((u, i) => u && U[i].alive && U[i].side === 'A' && U[i].type === 'catapult'));
    if (cat) { this.sel = this.vis.indexOf(cat); sfx('click'); return 'catSel'; }
    // the part under the finger: the one whose middle is nearest on screen (parts are tall, so the ground point alone is not enough)
    let part = -1, bd = 70; for (const p of this.B.parts) { if (!p.alive || p.kind === 'keep') continue; const h = (TOWER_H[p.kind] || 3.8) * 0.5, [wx2, wz2] = this.w(p.cx, p.cz), [px, py] = this.g.cam.toScreen(new THREE.Vector3(wx2, h, wz2));
      let d = Math.hypot(px - sx, py - sy); if (x >= p.x0 - 0.3 && x <= p.x1 + 0.3 && z >= p.z0 - 0.3 && z <= p.z1 + 0.3) d = Math.min(d, 20); if (d < bd) { bd = d; part = p.k; } }
    if (part < 0) { if (this.sel >= 0) { this.sel = -1; return 'catOff'; } return null; }
    const cats = this.sel >= 0 ? [this.sel] : U.filter((u) => u.alive && u.side === 'A' && u.type === 'catapult').map((u) => u.id); if (!cats.length) return 'noCat';
    for (const u of cats) this.order(u, part); this.mark(part); this.sel = -1; sfx('click'); return 'aimed';
  }
  charge() { if (this.B.charge || this.done) return false; this.order(-1, -1); return true; }
  mark(part) { const p = this.B.parts[part], m = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.9, 32), new THREE.MeshBasicMaterial({ color: '#ff4b4b', transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(p.cx, 0.08, p.cz); this.root.add(m);
    let t = 0; const f = () => { t += 0.03; m.material.opacity = 1 - t; m.scale.setScalar(1 + t * 0.4); if (t < 1) requestAnimationFrame(f); else this.root.remove(m); }; f(); }
  // little castle map for the HUD: parts by health, your soldiers blue, defenders red
  drawMini(cv) {
    const c = cv.getContext('2d'), W = cv.width, Hh = cv.height, x0 = -26, x1 = 46, z0 = -18, z1 = 18, X = (x) => (x - x0) / (x1 - x0) * W, Z = (z) => (z - z0) / (z1 - z0) * Hh;
    c.clearRect(0, 0, W, Hh); c.fillStyle = '#e8cf98'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#b6dd84'; c.fillRect(X(-6), Z(-11), X(18) - X(-6), Z(11) - Z(-11));
    for (const p of this.B.parts) { const k = p.hp / (p.maxHp || 1); c.fillStyle = p.kind === 'keep' ? '#8a6ad8' : !p.alive ? 'rgba(120,110,100,.45)' : k > 0.66 ? '#5a4a8a' : k > 0.33 ? '#e0a020' : '#e04040'; c.fillRect(X(p.x0), Z(p.z0), Math.max(2, X(p.x1) - X(p.x0)), Math.max(2, Z(p.z1) - Z(p.z0))); }
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(X(this.B.flag[0]), Z(this.B.flag[1]), 3, 0, 7); c.fill();
    for (const u of this.B.units) if (u.alive) { c.fillStyle = u.side === 'A' ? '#2f8fd6' : '#e0322a'; c.beginPath(); c.arc(X(u.x), Z(u.z), u.type === 'catapult' ? 3 : 2.2, 0, 7); c.fill(); }
  }
  dispose() { this.g.scene.remove(this.root); this.g.scene.remove(this.fxRoot); }
}
