// LOLO BOX — KayKit models (CC0, Kay Lousberg, www.kaylousberg.com) — LOLO_KAY_2026.
// Small helpers: load a model once, then place fitted copies (kPut) or many instanced copies (kInst).
// Paths are 'pack/name' under assets/kay/ (city, furn, rest, hal, space, proto).
import * as THREE from 'three';
import { GLTFLoader } from './jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader(), CACHE = {}, MATS = new Map();
const toonOf = (m) => { if (MATS.has(m)) return MATS.get(m); const t = new THREE.MeshToonMaterial({ map: m.map || null, color: m.map ? '#ffffff' : m.color, transparent: !!m.transparent, opacity: m.opacity }); MATS.set(m, t); return t; };
export function kay(path) {
  return CACHE[path] || (CACHE[path] = loader.loadAsync('assets/kay/' + path + '.gltf?v=1').then((g) => {
    const r = g.scene; r.traverse((o) => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(toonOf) : toonOf(o.material); o.castShadow = true; o.receiveShadow = true; } });
    r.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(r); r.userData.size = b.getSize(new THREE.Vector3()); r.userData.min = b.min.clone(); r.userData.ctr = b.getCenter(new THREE.Vector3()); return r;
  }));
}
// scale factor: o.h = target height, o.w = target longest side on the ground, o.s = plain scale
const fit = (r, o) => { const s = r.userData.size; if (o.h) return o.h / (s.y || 1); if (o.w) return o.w / (Math.max(s.x, s.z) || 1); return o.s || 1; };
export function kPut(parent, path, x, y, z, ry = 0, o = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  kay(path).then((r) => { const c = r.clone(), k = fit(r, o); c.traverse((m) => { m.userData.kay = 1; }); c.scale.setScalar(k); c.position.set(-r.userData.ctr.x * k, -r.userData.min.y * k, -r.userData.ctr.z * k); if (o.shadow === false) c.traverse((m) => { if (m.isMesh) m.castShadow = false; }); g.add(c); if (o.done) o.done(g, c); }).catch(() => {});
  return g;
}
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _o = new THREE.Matrix4();
export function kInst(parent, path, list, o = {}) { // list: [x, y, z, ry, sizeMul]
  if (!list.length) return Promise.resolve(null);
  return kay(path).then((r) => {
    const k = fit(r, o), meshes = []; r.traverse((m) => m.isMesh && meshes.push(m)); const out = [];
    _o.makeTranslation(-r.userData.ctr.x, -r.userData.min.y, -r.userData.ctr.z);
    for (const m of meshes) {
      const im = new THREE.InstancedMesh(m.geometry, m.material, list.length);
      list.forEach(([x, y, z, ry, sm], n) => { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry || 0, 0)), _s.setScalar(k * (sm || 1))); im.setMatrixAt(n, _m.multiply(_o).multiply(m.matrixWorld)); });
      im.castShadow = o.shadow !== false; im.receiveShadow = true; im.computeBoundingSphere(); parent.add(im); out.push(im);
    }
    return out;
  }).catch(() => null);
}
