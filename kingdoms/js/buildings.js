// LOLO KINGDOMS — BuildingManager: placement rules, construction over time, upgrades, meshes and picking.
import * as THREE from 'three';
import { BUILDINGS, upgradeCost } from './data/buildings.js';
import { N, T, tileToWorld, worldToTile } from './world.js';
import { buildingMesh, scaffold, putModel, STAGES } from './models.js';

export class BuildingManager {
  constructor(scene, world, state, eco) {
    this.scene = scene; this.world = world; this.s = state; this.eco = eco; this.root = new THREE.Group(); scene.add(this.root); this.view = new Map(); this.ghost = null;
    if (!this.s.nextId) this.s.nextId = 1;
  }
  center(b) { const d = BUILDINGS[b.type], [x, z] = tileToWorld(b.i, b.j); return [x - T / 2 + d.size * T / 2, z - T / 2 + d.size * T / 2]; }
  // placement rules: inside the map, every tile free and on allowed ground, plus the "near" rule (e.g. woodcutter near trees)
  check(type, i, j) {
    const d = BUILDINGS[type], w = this.world;
    for (let jj = j; jj < j + d.size; jj++) for (let ii = i; ii < i + d.size; ii++) {
      if (!w.inside(ii, jj)) return 'برّه الخريطة'; if (w.occ[w.idx(ii, jj)]) return 'المكان مشغول';
      const t = w.terrain(ii, jj); if (d.ground && !d.ground.includes(t)) return type === 'farm' ? 'المزرعة لازم على أرض خضرا 🌱' : t === 'water' ? 'مينفعش تبني على المية' : 'الأرض دي مينفعش يتبني عليها';
    }
    if (d.near && !w.near(i, j, d.size, d.near, d.nearR)) return 'لازم يكون قريب من الشجر 🌳';
    return '';
  }
  occupy(b, v) { const d = BUILDINGS[b.type], w = this.world; for (let jj = b.j; jj < b.j + d.size; jj++) for (let ii = b.i; ii < b.i + d.size; ii++) w.occ[w.idx(ii, jj)] = v ? b.uid : 0; }
  add(type, i, j, o = {}) { const b = Object.assign({ uid: this.s.nextId++, type, i, j, level: 1, progress: 0, hp: BUILDINGS[type].hp, workers: 0 }, o); this.s.buildings.push(b); this.occupy(b, true); this.mesh(b); return b; }
  place(type, i, j) { const d = BUILDINGS[type], why = this.check(type, i, j); if (why) return { ok: false, why }; if (!this.eco.spend(d.cost)) return { ok: false, why: 'محتاج: ' + this.eco.missing(d.cost) }; return { ok: true, b: this.add(type, i, j) }; }
  upgrade(b) { const d = BUILDINGS[b.type]; if (b.level >= d.maxLevel) return { ok: false, why: 'ده أعلى مستوى' }; if (b.progress < 1 || b.up) return { ok: false, why: 'استنى لما البنا يخلص' }; const c = upgradeCost(d, b.level); if (!this.eco.spend(c)) return { ok: false, why: 'محتاج: ' + this.eco.missing(c) }; b.up = 0.0001; this.mesh(b); return { ok: true }; }
  mesh(b) {
    const old = this.view.get(b.uid); if (old) this.root.remove(old.g);
    const d = BUILDINGS[b.type], building = b.progress < 1, g = building ? new THREE.Group() : buildingMesh(b.type, { variant: b.uid }), [x, z] = this.center(b); g.position.set(x, 0, z); g.userData.uid = b.uid;
    if (building) { g.userData.inner = new THREE.Group(); g.add(g.userData.inner); g.userData.stages = STAGES.map((n, k) => { const s = new THREE.Group(); s.visible = false; g.add(s); putModel(s, n, 0, 0, Math.PI / 6, { w: d.size * T * 0.85 }); return s; }); }
    const sc = b.up ? scaffold(d.size * T * 0.9) : null; if (sc) g.add(sc);
    const bar = new THREE.Group(), bg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.3), new THREE.MeshBasicMaterial({ color: '#2a1f5c', depthTest: false })), fg = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.2), new THREE.MeshBasicMaterial({ color: '#36e07a', depthTest: false })); fg.position.z = 0.01; bar.add(bg, fg); bar.renderOrder = 10; bg.renderOrder = 10; fg.renderOrder = 11; bar.position.y = d.size * T * 0.75 + 1.2; bar.visible = !!sc || building; g.add(bar);
    const lv = new THREE.Group(); g.add(lv);
    this.root.add(g); this.view.set(b.uid, { g, sc, bar, fg, lv }); this.decorLevel(b); this.apply(b);
  }
  decorLevel(b) { const v = this.view.get(b.uid); v.lv.clear(); for (let k = 1; k < b.level; k++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshLambertMaterial({ color: '#ffd23f', emissive: '#ffb800', emissiveIntensity: 0.5 })); s.position.set(-0.5 + (k - 1) * 1, BUILDINGS[b.type].size * T * 0.7 + 0.4, 0); s.scale.z = 0.4; v.lv.add(s); } }
  apply(b) { const v = this.view.get(b.uid); if (!v) return; const p = b.up ? b.up : b.progress; const st = v.g.userData.stages; if (st) { const k = Math.min(2, Math.floor(b.progress * 3)); st.forEach((s, n) => (s.visible = n === k)); } v.fg.scale.x = Math.max(0.01, p); v.fg.position.x = -1.15 * (1 - p); }
  remove(b) { this.occupy(b, false); const v = this.view.get(b.uid); if (v) this.root.remove(v.g); this.view.delete(b.uid); this.s.buildings.splice(this.s.buildings.indexOf(b), 1); }
  // advance construction and upgrades; returns the list of buildings that finished this step
  tick(dt, t, cam) {
    const done = [];
    for (const b of this.s.buildings) {
      const d = BUILDINGS[b.type], v = this.view.get(b.uid);
      if (b.progress < 1) { b.progress = Math.min(1, b.progress + dt / d.time); this.apply(b); if (b.progress >= 1) { this.mesh(b); done.push(b); } }
      else if (b.up) { b.up = Math.min(1, b.up + dt / (d.time ? d.time * 0.8 : 10)); this.apply(b); if (b.up >= 1) { b.up = 0; b.level++; this.mesh(b); done.push(Object.assign({ upgraded: true }, b)); } }
      if (v && v.bar.visible) v.bar.quaternion.copy(cam.quaternion);
      if (v && b.type === 'farm' && b.progress >= 1) { const rows = v.g.userData.inner.userData.crops; if (rows) { const grow = 0.3 + ((t * 0.08 * (b.workers || 0) / 2 + b.uid * 0.37) % 1) * 0.9; rows.forEach((r) => (r.scale.y = grow)); } }
    }
    return done;
  }
  at(x, z) { const [i, j] = worldToTile(x, z); const w = this.world; if (!w.inside(i, j)) return null; const uid = w.occ[w.idx(i, j)]; return uid ? this.s.buildings.find((b) => b.uid === uid) : null; }
  // placement ghost
  showGhost(type, i, j) {
    const d = BUILDINGS[type];
    if (!this.ghost || this.ghost.type !== type) { this.hideGhost(); const ghostify = (o) => o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.65; m.castShadow = false; } }); const g = buildingMesh(type, { onPart: ghostify }); ghostify(g);
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(d.size * T, d.size * T), new THREE.MeshBasicMaterial({ color: '#36e07a', transparent: true, opacity: 0.45, depthWrite: false })); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.06; g.add(pad); g.userData.pad = pad; this.root.add(g); this.ghost = { type, g }; }
    i = Math.max(0, Math.min(N - d.size, i)); j = Math.max(0, Math.min(N - d.size, j));
    const [x, z] = tileToWorld(i, j); this.ghost.g.position.set(x - T / 2 + d.size * T / 2, 0, z - T / 2 + d.size * T / 2); this.ghost.i = i; this.ghost.j = j;
    const why = this.check(type, i, j) || (this.eco.can(d.cost) ? '' : 'محتاج: ' + this.eco.missing(d.cost)); this.ghost.why = why; this.ghost.g.userData.pad.material.color.set(why ? '#ff4b4b' : '#36e07a'); return why;
  }
  hideGhost() { if (this.ghost) this.root.remove(this.ghost.g); this.ghost = null; }
}
