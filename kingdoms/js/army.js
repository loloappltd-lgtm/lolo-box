// LOLO KINGDOMS — ArmyManager: soldiers as animated KayKit characters that really walk on the map.
// Tap/drag selection, group move orders with formations, A* paths around buildings, separation so they don't overlap,
// health bars, selection rings. Five unit types: foot soldiers (animated characters), cavalry (a rider on a code-built
// horse with moving legs) and the catapult (Kenney siege model whose wheels roll). Every unit has a stable uid.
// (Combat, enemies and training come in later phases.)
import * as THREE from 'three';
import { clone as skClone } from './lib/utils/SkeletonUtils.js';
import { loadModel, assetFile } from './models.js';
import { UNITS, isReady } from './data/units.js';
import { tileToWorld, worldToTile } from './world.js';
import { findPath, formation, nearestFree } from './path.js';

const H = 1.6; // foot soldier height in world units (1 unit = 1 m)
const CHAR = { Knight: 'char.soldier', Ranger: 'char.archer', Barbarian: 'char.spearman' }; // model -> manifest id
const VEH = { catapult: 'unit.catapult' }; // vehicle unit -> manifest id
const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0 });
const part = (parent, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
// low-poly horse (placeholder until a real horse model is added). Faces +Z. Returns { g, legs:[pivots], saddleY }
function makeHorse() {
  const g = new THREE.Group(), coat = mat('#9a5b2e'), dark = mat('#4a2a16'), hoof = mat('#2b1b12'), cloth = mat('#7a3fe0'), gold = mat('#ffd23f');
  part(g, new THREE.BoxGeometry(0.62, 0.55, 1.45), coat, 0, 1.05, 0);
  const neck = part(g, new THREE.BoxGeometry(0.34, 0.75, 0.36), coat, 0, 1.45, 0.66); neck.rotation.x = 0.5;
  const head = part(g, new THREE.BoxGeometry(0.3, 0.3, 0.62), coat, 0, 1.78, 0.98); head.rotation.x = 0.35;
  part(g, new THREE.BoxGeometry(0.08, 0.5, 0.42), dark, 0, 1.62, 0.6).rotation.x = 0.5; // mane
  for (const x of [-0.09, 0.09]) part(g, new THREE.ConeGeometry(0.06, 0.18, 4), coat, x, 2.0, 0.86);
  const tail = part(g, new THREE.BoxGeometry(0.12, 0.6, 0.12), dark, 0, 1.0, -0.8); tail.rotation.x = -0.45;
  part(g, new THREE.BoxGeometry(0.68, 0.1, 0.62), cloth, 0, 1.36, -0.02); part(g, new THREE.BoxGeometry(0.7, 0.32, 0.5), cloth, 0, 1.12, -0.02); part(g, new THREE.BoxGeometry(0.72, 0.05, 0.52), gold, 0, 0.96, -0.02);
  const legs = [];
  for (const [x, z] of [[-0.2, 0.55], [0.2, 0.55], [-0.2, -0.55], [0.2, -0.55]]) { const p = new THREE.Group(); p.position.set(x, 0.85, z); g.add(p); part(p, new THREE.BoxGeometry(0.16, 0.72, 0.18), coat, 0, -0.36, 0); part(p, new THREE.BoxGeometry(0.18, 0.14, 0.2), hoof, 0, -0.78, 0); legs.push(p); }
  return { g, legs, tail, saddleY: 1.4 };
}
// hand bone of a KayKit character (three.js drops the dot from 'handslot.r' when it loads the glTF)
const handSlot = (o, s) => o.getObjectByName('handslot.' + s) || o.getObjectByName('handslot' + s);
// code-built spear for the spearman (shaft + iron tip), length in metres
function makeSpear(len) { const g = new THREE.Group(); part(g, new THREE.CylinderGeometry(0.035, 0.035, len, 6), mat('#8a5a2b'), 0, 0, 0); part(g, new THREE.ConeGeometry(0.08, 0.3, 6), mat('#cfd6de'), 0, len / 2 + 0.15, 0); return g; }
export class ArmyManager {
  constructor(scene, world, state) { this.scene = scene; this.world = world; this.s = state; this.units = []; this.sel = new Set(); this.ready = this.load(); this.root = new THREE.Group(); scene.add(this.root); }
  async load() {
    const U = 'assets/units/';
    const [gen, mov] = await Promise.all([loadModel(U + 'Rig_Medium_General.glb'), loadModel(U + 'Rig_Medium_MovementBasic.glb')]);
    this.clips = {}; for (const c of [...gen.animations, ...mov.animations]) this.clips[c.name] = c;
    this.models = {}; this.weapons = {};
    const use = Object.values(UNITS).filter((u) => isReady(u.id)), models = [...new Set(use.map((u) => u.model).filter(Boolean))], weps = [...new Set(use.flatMap((u) => [u.right, u.left]).filter(Boolean))];
    this.vehicles = {};
    await Promise.all([...models.map(async (m) => { this.models[m] = await loadModel(assetFile(CHAR[m], U + m + '.glb')); }), ...weps.map(async (w) => { this.weapons[w] = await loadModel(U + w + '.gltf'); }),
      ...use.filter((u) => u.body === 'vehicle').map(async (u) => { this.vehicles[u.id] = await loadModel(assetFile(VEH[u.id], u.vehicle)); })]);
  }
  // build the 3D body of one unit type. Returns { body, mixer, act, horse, wheels }
  makeBody(d) {
    const out = { act: {} };
    if (d.body === 'vehicle') {
      const src = this.vehicles[d.id]; if (!src) return null;
      const o = src.scene.clone(true), b = new THREE.Box3().setFromObject(src.scene), sz = b.getSize(new THREE.Vector3()), k = d.size.len / (Math.max(sz.x, sz.z) || 1), c = b.getCenter(new THREE.Vector3());
      o.scale.setScalar(k); o.position.set(-c.x * k, -b.min.y * k, -c.z * k); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      const body = new THREE.Group(); body.rotation.y = -Math.PI / 2; body.add(o); out.body = body; // the model's front (+X) turns to the unit's front (+Z)
      out.wheels = []; o.traverse((m) => { if (/wheel/i.test(m.name)) out.wheels.push(m); }); out.wheelR = 0.2 * k; return out;
    }
    const src = this.models[d.model]; if (!src) return null;
    const ch = skClone(src.scene); ch.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
    const box = new THREE.Box3().setFromObject(src.scene), k = H / (box.max.y - box.min.y || 1); ch.scale.setScalar(k);
    for (const side of ['right', 'left']) { const w = d[side]; if (!w || !this.weapons[w]) continue; const slot = handSlot(ch, side === 'right' ? 'r' : 'l'); if (slot) slot.add(this.weapons[w].scene.clone()); }
    if (d.spear) { const slot = handSlot(ch, 'r'); if (slot) { ch.updateMatrixWorld(true); const ws = slot.getWorldScale(new THREE.Vector3()).x || 1, sp = makeSpear(2.1); sp.scale.setScalar(1 / ws); sp.userData.spear = true; slot.add(sp); } }
    out.mixer = new THREE.AnimationMixer(ch);
    for (const [n, c] of [['idle', 'Idle_A'], ['walk', 'Running_A']]) if (this.clips[c]) out.act[n] = out.mixer.clipAction(this.clips[c]);
    if (d.body === 'mounted') { // rider sits on the saddle (legs hidden in the horse's body), rider keeps the idle pose
      const hz = makeHorse(), body = new THREE.Group(); body.add(hz.g); ch.position.y = hz.saddleY - 0.62; body.add(ch); out.body = body; out.horse = hz; out.act = { idle: out.act.idle }; out.ride = true;
    } else out.body = ch;
    if (out.act.idle) out.act.idle.play();
    return out;
  }
  spawn(type, x, z, hp, uid) {
    const d = UNITS[type]; if (!d || !isReady(type)) return null; const B = this.makeBody(d); if (!B) return null;
    const uh = d.size.h, rs = d.size.r / 0.55; // marker sizes follow the unit's footprint
    const g = new THREE.Group(), body = B.body, mixer = B.mixer || null, act = B.act; g.add(body);
    // selection marker: a thick pulsing gold ring on the ground + a small gold arrow above the health bar
    const ring = new THREE.Group(); ring.visible = false; g.add(ring);
    const rg = new THREE.Mesh(new THREE.RingGeometry(0.62 * rs, 0.9 * rs, 28), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, depthWrite: false })); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.06; ring.add(rg);
    const rg2 = new THREE.Mesh(new THREE.RingGeometry(0.9 * rs, 0.98 * rs, 28), new THREE.MeshBasicMaterial({ color: '#7a3fe0', transparent: true, depthWrite: false })); rg2.rotation.x = -Math.PI / 2; rg2.position.y = 0.055; ring.add(rg2);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 4), new THREE.MeshBasicMaterial({ color: '#ffd23f', depthTest: false })); arrow.rotation.x = Math.PI; arrow.position.y = uh + 0.95; arrow.renderOrder = 14; ring.add(arrow); ring.userData = { rg, arrow };
    const hb = new THREE.Group(), bg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.16), new THREE.MeshBasicMaterial({ color: '#2a1f5c', depthTest: false })), fg = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.1), new THREE.MeshBasicMaterial({ color: '#36e07a', depthTest: false })); fg.position.z = 0.01; bg.renderOrder = 12; fg.renderOrder = 13; hb.add(bg, fg); hb.position.y = uh + 0.45; g.add(hb);
    g.position.set(x, 0, z); this.root.add(g);
    if (uid == null || this.units.some((o) => o.uid === uid)) uid = this.newUid(); else this.s.nextUnitId = Math.max(this.s.nextUnitId || 1, uid + 1);
    const u = { uid, type, d, g, body, mixer, act, cur: 'idle', ring, hb, fg, horse: B.horse, wheels: B.wheels, wheelR: B.wheelR, ride: B.ride, gait: 0, hp: hp == null ? d.hp : Math.min(d.hp, hp), path: null, vx: 0, vz: 0, yaw: Math.random() * 6.28 };
    g.rotation.y = u.yaw; this.units.push(u); this.setHp(u); return u;
  }
  newUid() { const s = this.s; s.nextUnitId = Math.max(s.nextUnitId || 1, ...this.units.map((o) => o.uid + 1)); return s.nextUnitId++; }
  // load saved units: keeps each uid, skips a uid that is already on the map (no duplicates), gives old saves fresh uids
  restore(list) { let n = 0; this.parked = []; for (const s of list || []) { if (s.uid != null && (this.units.some((o) => o.uid === s.uid) || this.parked.some((o) => o.uid === s.uid))) continue; if (this.spawn(s.type, s.x, s.z, s.hp, s.uid)) n++; else if (UNITS[s.type]) this.parked.push(s); } return n; } // parked = saved units of a locked type: kept in the save untouched
  setHp(u) { const p = Math.max(0, u.hp / u.d.hp); u.fg.scale.x = Math.max(0.01, p); u.fg.position.x = -0.52 * (1 - p); u.fg.material.color.set(p > 0.5 ? '#36e07a' : p > 0.25 ? '#ffd23f' : '#ff4b4b'); }
  play(u, n) { if (u.ride || !u.mixer) n = 'idle'; if (u.cur === n || !u.act[n]) return; const from = u.act[u.cur], to = u.act[n]; to.reset().play(); if (from) to.crossFadeFrom(from, 0.2, false); u.cur = n; }
  select(list, add) { if (!add) this.clear(); for (const u of list) { this.sel.add(u); u.ring.visible = true; } }
  clear() { for (const u of this.sel) u.ring.visible = false; this.sel.clear(); }
  // pick the unit nearest to a screen point (within 34 px, more for big units)
  pick(cam, sx, sy) { let best = null, bd = 1e9; for (const u of this.units) { const [x, y] = cam.toScreen(new THREE.Vector3(u.g.position.x, u.d.size.h * 0.55, u.g.position.z)), lim = 34 * Math.max(1, u.d.size.r / 0.7); const d = Math.hypot(x - sx, y - sy); if (d < lim && d / lim < bd) { bd = d / lim; best = u; } } return best; }
  inBox(cam, x0, y0, x1, y1) { const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), e = Math.max(y0, y1); return this.units.filter((u) => { const [x, y] = cam.toScreen(new THREE.Vector3(u.g.position.x, 0.9, u.g.position.z)); return x >= a && x <= b && y >= c && y <= e; }); }
  // group move: each selected unit gets its own formation tile and A* path
  moveTo(x, z) {
    const list = [...this.sel]; return this.moveGroup(list, x, z);
  }
  moveGroup(list, x, z) {
    if (!list.length) return false; let [ti, tj] = worldToTile(x, z); if (!this.world.walkable(ti, tj)) { const n = nearestFree(this.world, ti, tj); if (!n) return false; [ti, tj] = n; }
    const slots = formation(this.world, ti, tj, list.length); if (!slots.length) return false;
    list.sort((a, b) => Math.hypot(a.g.position.x - x, a.g.position.z - z) - Math.hypot(b.g.position.x - x, b.g.position.z - z));
    let ok = 0; list.forEach((u, k) => { const [si, sj] = worldToTile(u.g.position.x, u.g.position.z), [gi, gj] = slots[k % slots.length], p = findPath(this.world, si, sj, gi, gj); const [fx, fz] = tileToWorld(gi, gj); u.goal = [fx, fz]; u.stuck = 0; if (p) { u.path = p.slice(1).map(([i, j]) => tileToWorld(i, j)); if (!u.path.length) u.path = [[fx, fz]]; ok++; } else { u.path = null; u.goal = null; } });
    return ok > 0;
  }
  stop(list) { for (const u of list || this.sel) { u.path = null; u.goal = null; u.vx *= 0.3; u.vz *= 0.3; } }
  selectType(type) { this.select(this.units.filter((u) => u.type === type), false); }
  counts() { const c = {}; for (const u of this.units) { const k = u.type; c[k] = c[k] || { all: 0, sel: 0 }; c[k].all++; if (this.sel.has(u)) c[k].sel++; } return c; }
  // re-plan a unit's path to its goal (used when the way got blocked or the unit got stuck)
  repath(u) { if (!u.goal) { u.path = null; return; } const [si, sj] = worldToTile(u.g.position.x, u.g.position.z), [gi, gj] = worldToTile(u.goal[0], u.goal[1]), p = findPath(this.world, si, sj, gi, gj); if (p) { u.path = p.slice(1).map(([i, j]) => tileToWorld(i, j)); if (!u.path.length) u.path = [u.goal]; } else { u.path = null; u.goal = null; } u.stuck = 0; }
  tick(dt, cam) {
    const us = this.units; this.t = (this.t || 0) + dt; const pulse = 1 + Math.sin(this.t * 6) * 0.08;
    for (const u of us) {
      let ax = 0, az = 0; const p = u.g.position;
      if (u.ring.visible) { u.ring.userData.rg.scale.setScalar(pulse); u.ring.userData.arrow.position.y = u.d.size.h + 0.95 + Math.sin(this.t * 5) * 0.12; u.ring.userData.arrow.rotation.y += dt * 3; }
      { const [ci, cj] = worldToTile(p.x, p.z); if (!this.world.walkable(ci, cj)) { const f = nearestFree(this.world, ci, cj, 6); if (f) { const [fx, fz] = tileToWorld(...f); p.x += (fx - p.x) * Math.min(1, dt * 4); p.z += (fz - p.z) * Math.min(1, dt * 4); } } } // pushed out if a building now stands here
      if (u.path && u.path.length) { const [wi, wj] = worldToTile(u.path[0][0], u.path[0][1]); if (u.path.length > 1 && !this.world.walkable(wi, wj)) this.repath(u); }
      if (u.path && u.path.length) { const [tx, tz] = u.path[0], dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < (u.path.length === 1 ? 0.15 : 0.6)) u.path.shift(); else { ax = dx / d * u.d.speed; az = dz / d * u.d.speed; } if (!u.path.length) u.path = null; }
      // separation from nearby units
      // (distance = both radii, so a catapult keeps more room than two foot soldiers)
      for (const o of us) { if (o === u) continue; const dx = p.x - o.g.position.x, dz = p.z - o.g.position.z, d = Math.hypot(dx, dz), R = u.d.size.r + o.d.size.r; if (d > 0 && d < R) { const f = (R - d) * 3.5 * (o.d.size.r / u.d.size.r > 1.5 ? 1.6 : 1); ax += dx / d * f; az += dz / d * f; } }
      u.vx += (ax - u.vx) * Math.min(1, dt * 10); u.vz += (az - u.vz) * Math.min(1, dt * 10);
      // move, sliding along walls instead of stopping dead at a corner
      const W = (x, z) => { const [i, j] = worldToTile(x, z); return this.world.walkable(i, j); }, nx = p.x + u.vx * dt, nz = p.z + u.vz * dt, ox = p.x, oz = p.z;
      if (W(nx, nz)) { p.x = nx; p.z = nz; } else if (W(nx, p.z)) { p.x = nx; u.vz *= 0.5; } else if (W(p.x, nz)) { p.z = nz; u.vx *= 0.5; } else { u.vx *= 0.2; u.vz *= 0.2; }
      if (u.path) { const moved = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-3); u.stuck = moved < 0.4 ? (u.stuck || 0) + dt : 0; if (u.stuck > 1.2) { if (u.goal && Math.hypot(u.goal[0] - p.x, u.goal[1] - p.z) < 1.6) { u.path = null; u.goal = null; } else this.repath(u); } }
      const sp = Math.hypot(u.vx, u.vz); if (sp > 0.6) { const want = Math.atan2(u.vx, u.vz); let d = want - u.yaw; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; u.yaw += d * Math.min(1, dt * 12); u.g.rotation.y = u.yaw; }
      this.play(u, u.path || sp > 1.2 ? 'walk' : 'idle'); if (u.mixer) u.mixer.update(dt);
      if (u.horse) { u.gait += dt * sp * 1.9; const a = Math.min(1, sp / 2) * 0.75, L = u.horse.legs; L[0].rotation.x = L[3].rotation.x = Math.sin(u.gait) * a; L[1].rotation.x = L[2].rotation.x = -Math.sin(u.gait) * a; u.body.position.y = Math.abs(Math.sin(u.gait)) * 0.08 * Math.min(1, sp / 2); u.horse.tail.rotation.z = Math.sin(this.t * 3) * 0.15; }
      if (u.wheels && sp > 0.05) { const turn = sp * dt / u.wheelR; for (const w of u.wheels) w.rotation.z -= turn; u.body.position.y = Math.abs(Math.sin(this.t * 9)) * 0.025; } u.hb.quaternion.copy(cam.quaternion); u.hb.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -u.yaw, 0)));
    }
  }
  serialize() { return (this.parked || []).concat(this.units.map((u) => ({ uid: u.uid, type: u.type, x: +u.g.position.x.toFixed(2), z: +u.g.position.z.toFixed(2), hp: u.hp, st: u.path ? 'move' : 'idle', g: u.path && u.goal ? u.goal.map((v) => +v.toFixed(2)) : undefined }))); }
}
