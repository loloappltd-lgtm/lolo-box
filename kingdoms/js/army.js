// LOLO KINGDOMS — ArmyManager: soldiers as animated KayKit characters that really walk on the map.
// Tap/drag selection, group move orders with formations, A* paths around buildings, separation so they don't overlap,
// health bars, selection rings. (Combat, enemies and training come in the next phase.)
import * as THREE from 'three';
import { clone as skClone } from './lib/utils/SkeletonUtils.js';
import { loadModel, assetFile } from './models.js';
import { UNITS } from './data/units.js';
import { tileToWorld, worldToTile } from './world.js';
import { findPath, formation, nearestFree } from './path.js';

const H = 1.6;
const CHAR = { Knight: 'char.soldier', Ranger: 'char.archer', Barbarian: 'char.spearman' }; // model -> manifest id // unit height in world units
export class ArmyManager {
  constructor(scene, world, state) { this.scene = scene; this.world = world; this.s = state; this.units = []; this.sel = new Set(); this.ready = this.load(); this.root = new THREE.Group(); scene.add(this.root); }
  async load() {
    const U = 'assets/units/';
    const [gen, mov] = await Promise.all([loadModel(U + 'Rig_Medium_General.glb'), loadModel(U + 'Rig_Medium_MovementBasic.glb')]);
    this.clips = {}; for (const c of [...gen.animations, ...mov.animations]) this.clips[c.name] = c;
    this.models = {}; this.weapons = {};
    const models = [...new Set(Object.values(UNITS).filter((u) => u.ready).map((u) => u.model))], weps = [...new Set(Object.values(UNITS).filter((u) => u.ready).flatMap((u) => [u.right, u.left]).filter(Boolean))];
    await Promise.all([...models.map(async (m) => { this.models[m] = await loadModel(assetFile(CHAR[m], U + m + '.glb')); }), ...weps.map(async (w) => { this.weapons[w] = await loadModel(U + w + '.gltf'); })]);
  }
  spawn(type, x, z, hp) {
    const d = UNITS[type], src = this.models[d.model]; if (!src) return null;
    const g = new THREE.Group(), body = skClone(src.scene); body.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
    const box = new THREE.Box3().setFromObject(src.scene), k = H / (box.max.y - box.min.y || 1); body.scale.setScalar(k); g.add(body);
    for (const side of ['right', 'left']) { const w = d[side]; if (!w || !this.weapons[w]) continue; const slot = body.getObjectByName(side === 'right' ? 'handslot.r' : 'handslot.l'); if (slot) slot.add(this.weapons[w].scene.clone()); }
    const mixer = new THREE.AnimationMixer(body), act = {}; for (const [n, c] of [['idle', 'Idle_A'], ['walk', 'Running_A']]) if (this.clips[c]) act[n] = mixer.clipAction(this.clips[c]);
    if (act.idle) act.idle.play();
    // selection marker: a thick pulsing gold ring on the ground + a small gold arrow above the health bar
    const ring = new THREE.Group(); ring.visible = false; g.add(ring);
    const rg = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.9, 28), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, depthWrite: false })); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.06; ring.add(rg);
    const rg2 = new THREE.Mesh(new THREE.RingGeometry(0.9, 0.98, 28), new THREE.MeshBasicMaterial({ color: '#7a3fe0', transparent: true, depthWrite: false })); rg2.rotation.x = -Math.PI / 2; rg2.position.y = 0.055; ring.add(rg2);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 4), new THREE.MeshBasicMaterial({ color: '#ffd23f', depthTest: false })); arrow.rotation.x = Math.PI; arrow.position.y = H + 0.95; arrow.renderOrder = 14; ring.add(arrow); ring.userData = { rg, arrow };
    const hb = new THREE.Group(), bg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.16), new THREE.MeshBasicMaterial({ color: '#2a1f5c', depthTest: false })), fg = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.1), new THREE.MeshBasicMaterial({ color: '#36e07a', depthTest: false })); fg.position.z = 0.01; bg.renderOrder = 12; fg.renderOrder = 13; hb.add(bg, fg); hb.position.y = H + 0.45; g.add(hb);
    g.position.set(x, 0, z); this.root.add(g);
    const u = { type, d, g, body, mixer, act, cur: 'idle', ring, hb, fg, hp: hp == null ? d.hp : hp, path: null, vx: 0, vz: 0, yaw: Math.random() * 6.28 };
    g.rotation.y = u.yaw; this.units.push(u); this.setHp(u); return u;
  }
  setHp(u) { const p = Math.max(0, u.hp / u.d.hp); u.fg.scale.x = Math.max(0.01, p); u.fg.position.x = -0.52 * (1 - p); u.fg.material.color.set(p > 0.5 ? '#36e07a' : p > 0.25 ? '#ffd23f' : '#ff4b4b'); }
  play(u, n) { if (u.cur === n || !u.act[n]) return; const from = u.act[u.cur], to = u.act[n]; to.reset().play(); if (from) to.crossFadeFrom(from, 0.2, false); u.cur = n; }
  select(list, add) { if (!add) this.clear(); for (const u of list) { this.sel.add(u); u.ring.visible = true; } }
  clear() { for (const u of this.sel) u.ring.visible = false; this.sel.clear(); }
  // pick the unit nearest to a screen point (within 34 px)
  pick(cam, sx, sy) { let best = null, bd = 34; for (const u of this.units) { const [x, y] = cam.toScreen(new THREE.Vector3(u.g.position.x, 0.9, u.g.position.z)); const d = Math.hypot(x - sx, y - sy); if (d < bd) { bd = d; best = u; } } return best; }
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
      if (u.ring.visible) { u.ring.userData.rg.scale.setScalar(pulse); u.ring.userData.arrow.position.y = H + 0.95 + Math.sin(this.t * 5) * 0.12; u.ring.userData.arrow.rotation.y += dt * 3; }
      { const [ci, cj] = worldToTile(p.x, p.z); if (!this.world.walkable(ci, cj)) { const f = nearestFree(this.world, ci, cj, 6); if (f) { const [fx, fz] = tileToWorld(...f); p.x += (fx - p.x) * Math.min(1, dt * 4); p.z += (fz - p.z) * Math.min(1, dt * 4); } } } // pushed out if a building now stands here
      if (u.path && u.path.length) { const [wi, wj] = worldToTile(u.path[0][0], u.path[0][1]); if (u.path.length > 1 && !this.world.walkable(wi, wj)) this.repath(u); }
      if (u.path && u.path.length) { const [tx, tz] = u.path[0], dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < (u.path.length === 1 ? 0.15 : 0.6)) u.path.shift(); else { ax = dx / d * u.d.speed; az = dz / d * u.d.speed; } if (!u.path.length) u.path = null; }
      // separation from nearby units
      for (const o of us) { if (o === u) continue; const dx = p.x - o.g.position.x, dz = p.z - o.g.position.z, d = Math.hypot(dx, dz); if (d > 0 && d < 1.1) { const f = (1.1 - d) * 3.5; ax += dx / d * f; az += dz / d * f; } }
      u.vx += (ax - u.vx) * Math.min(1, dt * 10); u.vz += (az - u.vz) * Math.min(1, dt * 10);
      // move, sliding along walls instead of stopping dead at a corner
      const W = (x, z) => { const [i, j] = worldToTile(x, z); return this.world.walkable(i, j); }, nx = p.x + u.vx * dt, nz = p.z + u.vz * dt, ox = p.x, oz = p.z;
      if (W(nx, nz)) { p.x = nx; p.z = nz; } else if (W(nx, p.z)) { p.x = nx; u.vz *= 0.5; } else if (W(p.x, nz)) { p.z = nz; u.vx *= 0.5; } else { u.vx *= 0.2; u.vz *= 0.2; }
      if (u.path) { const moved = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-3); u.stuck = moved < 0.4 ? (u.stuck || 0) + dt : 0; if (u.stuck > 1.2) { if (u.goal && Math.hypot(u.goal[0] - p.x, u.goal[1] - p.z) < 1.6) { u.path = null; u.goal = null; } else this.repath(u); } }
      const sp = Math.hypot(u.vx, u.vz); if (sp > 0.6) { const want = Math.atan2(u.vx, u.vz); let d = want - u.yaw; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; u.yaw += d * Math.min(1, dt * 12); u.g.rotation.y = u.yaw; }
      this.play(u, u.path || sp > 1.2 ? 'walk' : 'idle'); u.mixer.update(dt); u.hb.quaternion.copy(cam.quaternion); u.hb.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -u.yaw, 0)));
    }
  }
  serialize() { return this.units.map((u) => ({ type: u.type, x: +u.g.position.x.toFixed(2), z: +u.g.position.z.toFixed(2), hp: u.hp })); }
}
