// LOLO KINGDOMS — BuildingManager: placement rules, construction over time, upgrades, meshes and picking.
import * as THREE from 'three';
import { packLoad, rigged } from './pack.js';
import { BUILDINGS, upgradeCost } from './data/buildings.js';
import { N, T, tileToWorld, worldToTile } from './world.js';
import { t } from './i18n.js';
import { buildingMesh, scaffold, putModel, STAGES, assetFile } from './models.js';
const liteCastle = () => !!globalThis.__liteCastle; // set by the game when the phone is still slow at the lowest quality: the castle's light version (LOD 1)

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
      if (!w.inside(ii, jj)) return t('why_out'); if (w.occ[w.idx(ii, jj)]) return t('why_busy');
      const tt = w.terrain(ii, jj); if (d.ground && !d.ground.includes(tt)) return type === 'farm' ? t('why_farm') : tt === 'water' ? t('why_water') : t('why_ground');
    }
    if (d.near && !w.near(i, j, d.size, d.near, d.nearR)) return t(d.nearWhy || 'why_tree');
    if (d.max && this.s.buildings.filter((b) => b.type === type).length >= d.max) return t('why_max_count', { n: d.i });
    if (d.nearCastle) { const c = this.s.buildings.find((b) => b.type === 'castle'), cs = BUILDINGS.castle.size; if (c) { const gi = Math.max(c.i - (i + d.size), i - (c.i + cs), 0), gj = Math.max(c.j - (j + d.size), j - (c.j + cs), 0); if (Math.max(gi, gj) > d.nearCastle) return t('why_near_castle'); } }
    const c = this.s.buildings.find((b) => b.type === 'castle'); if (c && type !== 'castle') { const cs = BUILDINGS.castle.size, M = 2; if (i < c.i + cs + M && i + d.size > c.i - M && j < c.j + cs + M + 3 && j + d.size > c.j - M) return t('why_plaza');
      const gx = c.i + cs / 2; if (j >= c.j + cs && j < c.j + cs + 9 && i < gx + 1 && i + d.size > gx - 1) return t('why_road'); }
    return '';
  }
  occupy(b, v) { const d = BUILDINGS[b.type], w = this.world; for (let jj = b.j; jj < b.j + d.size; jj++) for (let ii = b.i; ii < b.i + d.size; ii++) w.occ[w.idx(ii, jj)] = v ? b.uid : 0; }
  add(type, i, j, o = {}) { const b = Object.assign({ uid: this.s.nextId++, type, i, j, level: 1, progress: 0, hp: BUILDINGS[type].hp, workers: 0 }, o); this.s.buildings.push(b); this.occupy(b, true); this.mesh(b); return b; }
  place(type, i, j) { const d = BUILDINGS[type], why = this.check(type, i, j); if (why) return { ok: false, why }; if (!this.eco.spend(d.cost)) return { ok: false, why: t('why_need', { m: this.eco.missing(d.cost) }) }; return { ok: true, b: this.add(type, i, j) }; }
  upgrade(b) { const d = BUILDINGS[b.type]; if (b.level >= d.maxLevel) return { ok: false, why: t('why_max') }; if (b.progress < 1 || b.up) return { ok: false, why: t('why_wait') }; const c = upgradeCost(d, b.level); if (!this.eco.spend(c)) return { ok: false, why: t('why_need', { m: this.eco.missing(c) }) }; b.up = 0.0001; this.mesh(b); return { ok: true }; }
  mesh(b) {
    const old = this.view.get(b.uid); if (old) this.root.remove(old.g);
    const d = BUILDINGS[b.type], building = b.progress < 1, g = building ? new THREE.Group() : buildingMesh(b.type, { variant: b.uid, level: b.level, lite: liteCastle() }), [x, z] = this.center(b); g.position.set(x, 0, z); g.userData.uid = b.uid;
    if (building) { g.userData.inner = new THREE.Group(); g.add(g.userData.inner); g.userData.stages = STAGES.map((n, k) => { const s = new THREE.Group(); s.visible = false; g.add(s); putModel(s, n, 0, 0, Math.PI / 6, { w: d.size * T * 0.85 }); return s; }); }
    const sc = b.up ? scaffold(d.size * T * 0.9) : null; if (sc) g.add(sc);
    const bar = new THREE.Group(), bg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.3), new THREE.MeshBasicMaterial({ color: '#2a1f5c', depthTest: false })), fg = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.2), new THREE.MeshBasicMaterial({ color: '#36e07a', depthTest: false })); fg.position.z = 0.01; bar.add(bg, fg); bar.renderOrder = 10; bg.renderOrder = 10; fg.renderOrder = 11; bar.position.y = d.size * T * 0.75 + 1.2; bar.visible = !!sc || building; g.add(bar);
    const lv = new THREE.Group(); g.add(lv);
    // production bar (gold) for working buildings: fills up, then a "+5" pops out
    let pbar = null, pfg = null; if (d.produces && !building) { pbar = new THREE.Group(); const pb = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.26), new THREE.MeshBasicMaterial({ color: '#2a1f5c', depthTest: false })); pfg = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.16), new THREE.MeshBasicMaterial({ color: '#ffc21a', depthTest: false })); pfg.position.z = 0.01; pb.renderOrder = 10; pfg.renderOrder = 11; pbar.add(pb, pfg); pbar.position.y = d.size * T * 0.75 + 0.7; g.add(pbar); }
    if (b.type === 'castle') { // open stone plaza around the castle and a road out of the gate
      const roadTex = (w, h) => { const f = assetFile('terrain.road', null); if (!f) return null; const tx = new THREE.TextureLoader().load(f); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.repeat.set(w / 4, h / 4); return tx; };
      const pz = new THREE.Mesh(new THREE.PlaneGeometry((d.size + 4) * T, (d.size + 4) * T), new THREE.MeshLambertMaterial({ color: '#ffffff', map: roadTex((d.size + 4) * T, (d.size + 4) * T) })); pz.rotation.x = -Math.PI / 2; pz.position.y = 0.025; pz.receiveShadow = true; g.add(pz);
      const rd = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 9 * T), new THREE.MeshLambertMaterial({ color: '#ffffff', map: roadTex(2.6, 9 * T) })); rd.rotation.x = -Math.PI / 2; rd.position.set(0, 0.03, d.size * T / 2 + 4.5 * T); rd.receiveShadow = true; g.add(rd);
      for (let k = 0; k < 9; k++) for (const sx of [-1.55, 1.55]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.9), new THREE.MeshLambertMaterial({ color: '#cbb48a' })); st.position.set(sx, 0.06, d.size * T / 2 + 1 + k * 2); g.add(st); } }
    let heart = null; if (d.heal && !building) { // hospital: a big beating pink heart on top and a soft ring that shows where soldiers heal
      heart = new THREE.Group(); const hm = new THREE.MeshStandardMaterial({ color: '#ff5fa8', emissive: '#ff2a8a', emissiveIntensity: 0.35, roughness: 0.5 });
      for (const sx of [-0.32, 0.32]) { const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), hm); b2.position.set(sx, 0.18, 0); heart.add(b2); }
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.9, 16), hm); tip.rotation.z = Math.PI; tip.position.y = -0.32; tip.scale.z = 0.7; heart.add(tip); heart.position.y = 6.2; heart.traverse((m) => { if (m.isMesh) m.castShadow = true; }); g.add(heart);
      packLoad('dwarf_priest').then((gl) => { const R = rigged(gl, { height: 1.3, front: ['LeftFoot', 'LeftToeBase'] }); R.g.position.set(0.5, 0, 2.7); g.add(R.g); g.userData.healer = R; }).catch(() => {}); // the healer: a dwarf priest at the door
      const ring = new THREE.Mesh(new THREE.RingGeometry(d.heal.radius - 0.35, d.heal.radius, 48), new THREE.MeshBasicMaterial({ color: '#ff8ac4', transparent: true, opacity: 0.35, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring); }
    this.root.add(g); this.view.set(b.uid, { g, sc, bar, fg, lv, pbar, pfg, heart }); this.decorLevel(b); this.apply(b);
    if (this.onMesh) this.onMesh(b, this.view.get(b.uid)); // farming (js/farming.js): crops, cows, ready bubbles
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
      if (v && v.pbar) { const k = (b.acc || 0) / 5; v.pfg.scale.x = Math.max(0.01, k); v.pfg.position.x = -1.15 * (1 - k); v.pbar.quaternion.copy(cam.quaternion); v.pbar.visible = (b.workers || 0) > 0; }
      if (v && v.g.userData.healer) v.g.userData.healer.mixer.update(dt);
      if (v && v.heart) { const k = 1 + Math.max(0, Math.sin(t * 5)) * 0.12; v.heart.scale.setScalar(k); v.heart.rotation.y = t * 0.8; }
      if (v && v.g.userData.anim) v.g.userData.anim(t); // the Royal Castle: gate, torches, banners, windows
      if (v && v.g.userData.flags) v.g.userData.flags.forEach((f, n) => { f.rotation.y = f.userData.ry + Math.sin(t * 2.6 + n * 1.3) * 0.28; f.rotation.z = Math.sin(t * 3.1 + n) * 0.04; });
      if (v && b.progress >= 1) { const iu = v.g.userData.inner && v.g.userData.inner.userData; if (iu && iu.spin) iu.spin.rotation.z = t * 0.35; if (iu && iu.spin2) iu.spin2.rotation.y = t * 0.9; if (iu && iu.spin) for (const c of iu.spin.children) if (c.userData.cab) c.rotation.z = -t * 0.35; } // fun park rides turn
      if (v && this.onFrame) this.onFrame(b, v, t, cam);
      if (v && b.type === 'farm' && b.progress >= 1) { const rows = v.g.userData.inner.userData.crops; if (rows) { const grow = 0.3 + ((t * 0.08 * (b.workers || 0) / 2 + b.uid * 0.37) % 1) * 0.9; rows.forEach((r) => (r.scale.y = grow)); } }
    }
    this.pops = (this.pops || []).filter((p) => { p.t += dt; p.s.position.y = p.y + p.t * 1.6; p.s.material.opacity = Math.min(1, 2.2 - p.t * 1.4); if (p.t > 1.5) { this.root.remove(p.s); p.s.material.map.dispose(); p.s.material.dispose(); return false; } return true; });
    return done;
  }
  // called by the economy for every unit produced by a building; every 5 units a floating "+5" appears
  produced(b, k, amount) { b.acc = (b.acc || 0) + amount; if (b.acc < 5) return; b.acc -= 5; if (this.onPop) this.onPop(b, k); const [x, z] = this.center(b), icon = { food: '🍞', wood: '🪵', stone: '🪨', brick: '🧱', gold: '🪙', iron: '⛓️' }[k]; this.pop(`+5 ${icon}`, x, BUILDINGS[b.type].size * T * 0.75 + 1.2, z); }
  pop(text, x, y, z) { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.font = '800 54px Baloo, Cairo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#2a1f5c'; g.strokeText(text, 128, 50); g.fillStyle = '#ffd23f'; g.fillText(text, 128, 50); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); sp.scale.set(2.6, 1, 1); sp.position.set(x, y, z); sp.renderOrder = 20; this.root.add(sp); this.pops = (this.pops || []).concat({ s: sp, t: 0, y }); }
  at(x, z) { const [i, j] = worldToTile(x, z); const w = this.world; if (!w.inside(i, j)) return null; const uid = w.occ[w.idx(i, j)]; return uid ? this.s.buildings.find((b) => b.uid === uid) : null; }
  // placement ghost
  showGhost(type, i, j) {
    const d = BUILDINGS[type];
    if (!this.ghost || this.ghost.type !== type) { this.hideGhost(); const ghostify = (o) => o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.6; m.castShadow = false; if (m.material.emissive && this.ghost && this.ghost.col) { m.material.emissive.set(this.ghost.col); m.material.emissiveIntensity = 0.45; } } }); const g = buildingMesh(type, { onPart: ghostify }); ghostify(g);
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(d.size * T, d.size * T), new THREE.MeshBasicMaterial({ color: '#36e07a', transparent: true, opacity: 0.45, depthWrite: false })); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.06; g.add(pad); g.userData.pad = pad; this.root.add(g); this.ghost = { type, g }; }
    i = Math.max(0, Math.min(N - d.size, i)); j = Math.max(0, Math.min(N - d.size, j));
    const [x, z] = tileToWorld(i, j); this.ghost.g.position.set(x - T / 2 + d.size * T / 2, 0, z - T / 2 + d.size * T / 2); this.ghost.i = i; this.ghost.j = j;
    const why = this.check(type, i, j) || (this.eco.can(d.cost) ? '' : t('why_need', { m: this.eco.missing(d.cost) })); this.ghost.why = why; this.ghost.g.userData.pad.material.color.set(why ? '#ff4b4b' : '#36e07a'); this.tintGhost(why ? '#ff2a2a' : '#22d65a'); return why;
  }
  tintGhost(col) { if (!this.ghost) return; this.ghost.col = col; this.ghost.g.traverse((m) => { if (m.isMesh && m !== this.ghost.g.userData.pad && m.material.emissive) { m.material.emissive.set(col); m.material.emissiveIntensity = 0.45; } });
  }
  hideGhost() { if (this.ghost) this.root.remove(this.ghost.g); this.ghost = null; }
}
