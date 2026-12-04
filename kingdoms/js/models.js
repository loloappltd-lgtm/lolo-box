// LOLO KINGDOMS — model helpers: glTF loading/instancing and the original low-poly building meshes.
import * as THREE from 'three';
import { buildCastle, GAME_TO_MODEL } from './castle3d.js';
import { GLTFLoader } from './lib/loaders/GLTFLoader.js';
import { FARM3D } from './farm3d.js';
import { FACTORY3D } from './factory3d.js';

const loader = new GLTFLoader(), CACHE = {};
export const loadModel = (url) => CACHE[url] || (CACHE[url] = loader.loadAsync(url));
export const loadedModels = () => Object.values(CACHE); // every model asked for so far (promises) — used by the start-up warm-up
// ---------------- asset manifest: every replaceable asset is looked up by id (assets/manifest.json) ----------------
export let ASSETS = {};
export async function loadManifest() { try { const r = await fetch('assets/manifest.json?v=' + Date.now()); ASSETS = (await r.json()).assets || {}; } catch (e) { ASSETS = {}; } return ASSETS; }
export const assetFile = (id, fallback) => (ASSETS[id] && ASSETS[id].file) || fallback;
const lam = (() => { const C = {}; return (c, e) => C[c + (e || '')] || (C[c + (e || '')] = new THREE.MeshLambertMaterial(e ? { color: c, emissive: e, emissiveIntensity: 0.6 } : { color: c })); })();

// instance every mesh of a loaded glTF at many positions: list = [x, y, z, ry, scaleMul]
export function instanceModel(parent, gltf, list, o = {}) {
  if (!list.length) return; const r = gltf.scene; r.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(r), sz = b.getSize(new THREE.Vector3());
  const k = o.h ? o.h / sz.y : o.w ? o.w / Math.max(sz.x, sz.z) : 1, base = new THREE.Matrix4().makeTranslation(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  r.traverse((mesh) => { if (!mesh.isMesh) return; const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, list.length);
    list.forEach(([x, y, z, ry, sm], n) => { m.compose(p.set(x, y, z), q.setFromEuler(e.set(0, ry || 0, 0)), s.setScalar(k * (sm || 1))); im.setMatrixAt(n, m.multiply(base).multiply(mesh.matrixWorld)); });
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); parent.add(im); });
}

// ---------------- building meshes (all original, built from simple shapes) ----------------
const box = (g, w, h, d, c, x = 0, y = 0, z = 0, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c)); m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const cyl = (g, r1, r2, h, c, x, y, z, seg = 10) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), lam(c)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const cone = (g, r, h, c, x, y, z, seg = 4, ry = Math.PI / 4) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), lam(c)); m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = true; g.add(m); return m; };
const flag = (g, x, y, z, c) => { box(g, 0.08, 1.6, 0.08, '#5a3a1a', x, y, z); const f = box(g, 0.05, 0.6, 0.9, c, x, y + 0.95, z + 0.47); f.userData.flag = 1; };
const prism = (g, w, h, d, c, x, y, z) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2); const m = new THREE.Mesh(geo, lam(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };

const BUILD = {
  mosque(g) { // 6x6, original: white prayer hall, golden dome with a crescent, a tall minaret
    box(g, 5.8, 0.3, 5.8, '#e8dcc2'); box(g, 4.2, 2.6, 3.6, '#fbf8f0', 0.3, 0.3, 0.2); box(g, 4.4, 0.25, 3.8, '#e0c37a', 0.3, 2.9, 0.2);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.45, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam('#f2c230')); dome.position.set(0.3, 3.15, 0.2); dome.castShadow = true; g.add(dome);
    cyl(g, 0.08, 0.08, 0.5, '#f2c230', 0.3, 4.55, 0.2, 6); const cr = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 16, Math.PI * 1.4), lam('#f2c230')); cr.position.set(0.3, 5.25, 0.2); cr.rotation.z = Math.PI * 0.8; g.add(cr);
    box(g, 1.1, 1.7, 0.12, '#2f8f6a', 0.3, 0.3, 2.02); const ar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 14, 1, false, 0, Math.PI), lam('#2f8f6a')); ar.rotation.x = Math.PI / 2; ar.rotation.y = Math.PI / 2; ar.position.set(0.3, 2.0, 2.02); g.add(ar);
    for (const x of [-1.2, 1.8]) box(g, 0.5, 0.9, 0.1, '#8fd0ff', x, 1.2, 2.02);
    cyl(g, 0.45, 0.5, 6.2, '#fbf8f0', -2.2, 0.3, -1.8, 12); cyl(g, 0.62, 0.62, 0.3, '#e0c37a', -2.2, 4.6, -1.8, 12); cyl(g, 0.38, 0.38, 1.2, '#fbf8f0', -2.2, 4.9, -1.8, 12);
    cone(g, 0.45, 1.1, '#f2c230', -2.2, 6.1, -1.8, 12, 0); const cr2 = cr.clone(); cr2.scale.setScalar(0.7); cr2.position.set(-2.2, 7.45, -1.8); g.add(cr2);
  },
  funpark(g) { // 6x6, original: a big wheel that turns and a carousel
    box(g, 5.8, 0.15, 5.8, '#7fcf6a'); const wheel = new THREE.Group(); wheel.position.set(-1.0, 3.0, -0.8); g.add(wheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.09, 6, 28), lam('#ff5fa8')); wheel.add(rim);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, sp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.1, 0.07), lam('#ffffff')); sp.position.set(Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0); sp.rotation.z = a - Math.PI / 2; wheel.add(sp);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.5), lam(['#ffd23f', '#5ec8ff', '#7a3fe0', '#5ff09a'][k % 4])); cab.position.set(Math.cos(a) * 2.1, Math.sin(a) * 2.1 - 0.3, 0); cab.userData.cab = 1; wheel.add(cab); }
    for (const z of [-0.45, 0.45]) { const leg = box(g, 0.14, 3.2, 0.14, '#ffffff', -1.0, 0.15, -0.8 + z); leg.rotation.z = 0; }
    g.userData.spin = wheel; const car = new THREE.Group(); car.position.set(1.7, 0.15, 1.5); g.add(car);
    cyl(car, 1.2, 1.2, 0.25, '#ffd23f', 0, 0, 0, 16); cyl(car, 0.12, 0.12, 2.0, '#ffffff', 0, 0.25, 0, 8); cone(car, 1.4, 0.9, '#ff5fa8', 0, 2.25, 0, 16, 0);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; cyl(car, 0.05, 0.05, 1.8, '#ffd23f', Math.cos(a) * 0.95, 0.25, Math.sin(a) * 0.95, 6); box(car, 0.25, 0.4, 0.55, ['#ffffff', '#5ec8ff', '#7a3fe0'][k % 3], Math.cos(a) * 0.95, 0.7, Math.sin(a) * 0.95, -a); }
    g.userData.spin2 = car; flag(g, 2.6, 0.15, -2.4, '#7a3fe0');
  },
  palm(g) { const tr = lam('#8a5a2b'), lf = lam('#3fa34d'); for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.85, 6), tr); m.position.set(Math.sin(k * 0.4) * 0.12, 0.42 + k * 0.8, 0); m.castShadow = true; g.add(m); } for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.55), lf); const a = (k / 6) * Math.PI * 2; l.position.set(Math.cos(a) * 1, 4.9, Math.sin(a) * 1); l.rotation.y = -a; l.rotation.z = -0.35; l.castShadow = true; g.add(l); } },
  castle(g) { // 8x8 (4 tiles)
    box(g, 7.6, 0.5, 7.6, '#d9b77e'); box(g, 5.2, 5.4, 5.2, '#f1dcb0', 0, 0.5); box(g, 5.6, 0.5, 5.6, '#d9b77e', 0, 5.9);
    for (let k = -2; k <= 2; k++) for (const s of [-1, 1]) { box(g, 0.6, 0.6, 0.4, '#f1dcb0', k * 1.1, 6.4, s * 2.6); box(g, 0.4, 0.6, 0.6, '#f1dcb0', s * 2.6, 6.4, k * 1.1); }
    box(g, 2.4, 3.2, 2.4, '#f6e6c4', 0, 6.4); cone(g, 2, 2.4, '#7a3fe0', 0, 9.6, 0); flag(g, 0, 12, 0, '#ffd23f');
    for (const [x, z] of [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]]) { cyl(g, 1.05, 1.15, 6.6, '#ecd3a2', x, 0.5, z); cyl(g, 1.25, 1.25, 0.5, '#d9b77e', x, 7.1, z); cone(g, 1.3, 2.4, '#ff5fa8', x, 7.6, z, 10, 0); flag(g, x, 10, z, '#7a3fe0'); }
    box(g, 1.8, 2.6, 0.3, '#5a3a1a', 0, 0.5, 2.62); box(g, 2.3, 0.4, 0.4, '#ffd23f', 0, 3.1, 2.66);
    for (const x of [-1.6, 1.6]) box(g, 0.6, 0.9, 0.1, '#4a6fb8', x, 3.4, 2.63);
  },
  house(g) { // 4x4
    box(g, 3.2, 2.2, 3, '#f6ead2'); cone(g, 2.7, 1.7, '#d8643e', 0, 2.2, 0); box(g, 0.8, 1.3, 0.1, '#7a4a22', 0, 0, 1.52); box(g, 0.6, 0.6, 0.1, '#8fd0ff', 1, 1.1, 1.52); box(g, 0.4, 1, 0.4, '#b0624a', 0.9, 3, -0.6);
  },
  farm(g) { // 6x6 field
    box(g, 5.8, 0.12, 5.8, '#a8743e'); const rows = []; for (let k = 0; k < 5; k++) rows.push(box(g, 4.4, 0.5, 0.5, '#d7c24a', 0.4, 0.12, -2.1 + k * 1.05)); g.userData.crops = rows;
    for (const s of [-1, 1]) { box(g, 5.9, 0.5, 0.1, '#8a5a2b', 0, 0.12, s * 2.9); box(g, 0.1, 0.5, 5.9, '#8a5a2b', s * 2.9, 0.12, 0); }
    box(g, 1.4, 1.2, 1.4, '#f6ead2', -2.2, 0.12, -2.1); cone(g, 1.2, 0.8, '#d8643e', -2.2, 1.32, -2.1);
  },
  warehouse(g) { // 6x6
    box(g, 4.6, 2.6, 3.6, '#b9773e'); prism(g, 4.9, 1.5, 3.9, '#8a4a22', 0, 2.6, 0).rotation.y = Math.PI / 2;
    box(g, 1.6, 1.9, 0.12, '#6b3a1a', 0, 0, 1.82); box(g, 0.12, 1.9, 0.14, '#ffd23f', 0, 0, 1.85);
    for (const [x, z] of [[-2.2, 2.4], [-1.3, 2.5], [2.3, 2.3]]) box(g, 0.8, 0.8, 0.8, '#d39a55', x, 0, z); box(g, 0.8, 0.8, 0.8, '#d39a55', -1.75, 0.8, 2.45);
  },
  woodcutter(g) { // 4x4
    box(g, 2.4, 1.8, 2.2, '#a0683a', -0.4, 0, -0.4); prism(g, 2.7, 1.2, 2.5, '#6b3a1a', -0.4, 1.8, -0.4);
    for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.8, 8), lam('#9a6a3a')); l.rotation.z = Math.PI / 2; l.position.set(0.9, 0.25 + (k === 2 ? 0.4 : 0), 1.2 + (k === 2 ? 0.22 : k * 0.44)); l.castShadow = true; g.add(l); }
    cyl(g, 0.4, 0.45, 0.5, '#8a5a2b', -1.2, 0, 1.2); box(g, 0.08, 0.6, 0.08, '#5a3a1a', -1.2, 0.5, 1.2); box(g, 0.3, 0.18, 0.06, '#c9ced8', -1.08, 0.95, 1.2);
  },
};
// ---------------- real models (KayKit Medieval Hexagon, CC0) — each building is a small composition ----------------
// [model, x, z, rotY, fit] ; fit: {w: longest ground side} or {h: height}; positions are relative to the footprint centre
const H = 'assets/hex/';
const url = (n) => (n.startsWith('k:') ? 'assets/castle/' + n.slice(2) + '.glb' : n.startsWith('p:') ? 'assets/pack/' + n.slice(2) + '.glb' : H + n + '.gltf');
const COMPOSE = {
  castle: (c) => { // KayKit keep inside Kenney sandstone walls: 4 corner towers, a gatehouse with a door, waving flags
    const L = [['building_dirt', 0, 0, 0, { w: 11.4 }], [`building_castle_${c}`, 0, -0.6, Math.PI / 6, { w: 7.2 }]], S = 1.7, E = 5.3;
    for (const o of [-3.4, -1.7, 0, 1.7, 3.4]) { L.push(['k:wall', o, -E, 0, { s: S }], ['k:wall', -E, o, 0, { s: S }], ['k:wall', E, o, 0, { s: S }]); if (Math.abs(o) > 2) L.push(['k:wall', o, E, 0, { s: S }]); }
    for (const [x, z] of [[-E, -E], [E, -E], [-E, E], [E, E]]) L.push(['k:tower-square-base', x, z, 0, { s: 2.1 }], ['k:tower-square-mid-windows', x, z, 0, { s: 2.1 }, 2.12], ['k:tower-square-top-roof-high', x, z, 0, { s: 2.1 }, 4.24], ['k:flag-pennant', x, z, Math.PI / 2, { s: 2.2 }, 6.9, 'flag']);
    for (const x of [-1.9, 1.9]) L.push(['k:tower-square-base', x, E, 0, { s: 1.9 }], ['k:tower-square-top-roof', x, E, 0, { s: 1.9 }, 1.92], ['k:flag-banner-long', x, E + 0.98, Math.PI / 2, { s: 1.3 }, 0.6]);
    L.push(['k:gate', 0, E, Math.PI / 2, { s: 2.6 }], ['k:wall-half', 0, E - 0.35, 0, { s: 1.7 }, 2.35], [`flag_${c}`, -1.1, 3.3, 0, { h: 2.4 }, 0, 'flag'], [`flag_${c}`, 1.1, 3.3, 0, { h: 2.4 }, 0, 'flag']);
    return L; },
  house: (c, v) => [[v % 2 ? `building_home_B_${c}` : `building_home_A_${c}`, 0, 0, Math.PI / 6, { w: 3.7 }]],
  farm: () => [['building_grain', 0, 0, 0, { w: 6.2 }], ['sack', -2.2, 2.3, 0.4, { w: 0.9 }], ['wheelbarrow', 2.3, -2.2, 0.8, { w: 1.1 }]],
  warehouse: () => [['building_dirt', 0, 0, 0, { w: 6.2 }], ['tent', 0, -0.6, 0, { w: 3.2 }], ['crate_A_big', -0.6, -0.8, 0.3, { w: 1 }], ['barrel', 0.7, -0.3, 0, { h: 0.9 }], ['resource_lumber', -2, 1.9, 0.2, { w: 1.9 }], ['resource_stone', 1.9, 1.8, -0.3, { w: 1.8 }], ['crate_long_A', 2.1, -1.9, 1.2, { w: 1.6 }], ['sack', -2.2, -1.9, 0.5, { w: 0.9 }], ['crate_B_small', 0.4, 2.1, 0.7, { w: 0.7 }]],
  well: (c) => [[`building_well_${c}`, 0, 0, Math.PI / 6, { w: 3.2 }]],
  banner: (c) => [[`flag_${c}`, 0, 0, 0, { h: 3.2 }, 0, 'flag']],
  iron_mine: (c) => [[`building_mine_${c}`, 0, 0, Math.PI / 6, { w: 3.8 }], ['resource_stone', 1.4, 1.5, 0.3, { w: 1.3 }]],
  barracks: (c) => [['building_dirt', 0, 0, 0, { w: 6.2 }], [`building_barracks_${c}`, 0, -0.4, Math.PI / 6, { w: 4.8 }], ['weaponrack', 2.2, 2.2, 0.3, { w: 1.4 }], ['target', -2.3, 2.1, 0.6, { h: 1.4 }], ['p:chariot', -2.3, -2.0, 0.6, { w: 2.2 }], ['p:hooked_blade', 1.2, 2.8, 0.3, { h: 0.95 }], ['p:stone_maul', 3.0, 1.0, -0.4, { h: 0.95 }], ['p:war_hammer', 3.0, 2.9, 0.2, { h: 0.85 }]],
  hospital: (c) => [['building_dirt', 0, 0, 0, { w: 6.2 }], [`building_tavern_${c}`, 0, -0.4, Math.PI / 6, { w: 4.4 }], ['tent', 2.1, 2.1, 0.4, { w: 1.7 }], ['barrel', -2.2, 2.2, 0, { h: 0.8 }], ['crate_B_small', -1.6, 2.5, 0.6, { w: 0.6 }]],
  woodcutter: (c) => [[`building_lumbermill_${c}`, 0, 0, Math.PI / 6, { w: 3.8 }], ['resource_lumber', 1.4, 1.5, 0.3, { w: 1.5 }]],
  granary: () => [['building_dirt', 0, 0, 0, { w: 6.2 }], ['tent', 0, -0.5, 0, { w: 3.4 }], ['sack', -1.9, 1.9, 0.4, { w: 1 }], ['sack', -1.1, 2.3, 1.1, { w: 0.9 }], ['sack', 1.9, 2.0, -0.3, { w: 1 }], ['barrel', 2.2, -1.9, 0, { h: 0.9 }], ['barrel', -2.2, -1.9, 0, { h: 0.9 }]],
  bakery: (c) => [[`building_windmill_${c}`, 0, 0, Math.PI / 6, { w: 3.6 }], ['sack', 1.5, 1.5, 0.4, { w: 0.8 }]],
  butcher: (c) => [[`building_market_${c}`, 0, 0, Math.PI / 6, { w: 3.7 }], ['barrel', 1.5, 1.5, 0, { h: 0.8 }]],
  tower: (c) => [[`building_tower_A_${c}`, 0, 0, Math.PI / 6, { w: 3 }], [`flag_${c}`, 0.9, 0.9, 0, { h: 1.6 }, 4.2, 'flag']],
  wall: () => [['k:wall', 0, 0, 0, { w: 2.05 }]],
};
export const STAGES = ['building_stage_A', 'building_stage_B', 'building_stage_C'];
export function fitModel(src, fit) { const o = src.clone(true); const b = new THREE.Box3().setFromObject(src), sz = b.getSize(new THREE.Vector3()), k = fit.s ? fit.s : fit.h ? fit.h / (sz.y || 1) : fit.w / (Math.max(sz.x, sz.z) || 1), c = fit.s ? new THREE.Vector3(0, 0, 0) : b.getCenter(new THREE.Vector3()); if (fit.s) b.min.y = 0; o.scale.setScalar(k); o.position.set(-c.x * k, -b.min.y * k, -c.z * k); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); const w = new THREE.Group(); w.add(o); return w; }
export function putModel(parent, name, x, z, ry, fit, done) { loadModel(url(name)).then((gl) => { const w = fitModel(gl.scene, fit); w.position.set(x, 0, z); w.rotation.y = ry || 0; parent.add(w); if (done) done(w); }).catch(() => {}); }
// colour: 'blue' = the player, 'red' = rival kingdoms (next phase)
export function buildingMesh(type, o = {}) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); g.userData.inner = inner;
  // the Royal Castle (js/castle3d.js) unless the manifest names a model file; the game's level 1–3 shows model levels 1, 3, 5
  if (type === 'castle' && !(ASSETS['building.castle'] && ASSETS['building.castle'].file)) { const c = buildCastle(GAME_TO_MODEL[o.level || 1] || 1, { lod: o.lite ? 1 : 0 }); inner.add(c); g.userData.flags = c.userData.flags; g.userData.anim = c.userData.anim; g.userData.gate = c.userData.gate; if (o.onPart) o.onPart(c); return g; }
  // a real model set in the manifest replaces the placeholder composition
  const A = ASSETS['building.' + type]; if (A && A.file) { g.userData.flags = []; loadModel(A.file).then((gl) => { const w = fitModel(gl.scene, A.fit || { w: 4 }); w.rotation.y = A.ry || 0; inner.add(w); if (o.onPart) o.onPart(w); }).catch(() => { (BUILD[type] || BUILD.house)(inner); }); return g; }
  if (FARM3D[type] || FACTORY3D[type]) { (FARM3D[type] || FACTORY3D[type])(inner); if (o.onPart) o.onPart(inner); return g; } // factories: js/factory3d.js // farming (js/farm3d.js): the field, cow barn, cheese dairy and farm store
  const list = COMPOSE[type] ? COMPOSE[type](o.color || 'blue', o.variant || 0) : null;
  if (!list) { (BUILD[type] || BUILD.house)(inner); return g; }
  let left = list.length; const fail = () => { if (inner.children.length === 0) (BUILD[type] || BUILD.house)(inner); };
  g.userData.flags = [];
  for (const [n, x, z, ry, fit, y, tag] of list) loadModel(url(n)).then((gl) => { const w = fitModel(gl.scene, fit); w.position.set(x, y || 0, z); w.rotation.y = ry; w.userData.ry = ry; if (tag === 'flag') g.userData.flags.push(w); inner.add(w); if (o.onPart) o.onPart(w); }).catch(() => {}).finally(() => { if (--left === 0) fail(); });
  return g;
}
// wooden scaffold shown around a building under construction
export function scaffold(w) { const g = new THREE.Group(), h = w * 0.7; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.15, h, 0.15, '#a0683a', x * w / 2, 0, z * w / 2); for (const y of [h * 0.45, h]) { box(g, w, 0.12, 0.12, '#a0683a', 0, y, -w / 2); box(g, w, 0.12, 0.12, '#a0683a', 0, y, w / 2); box(g, 0.12, 0.12, w, '#a0683a', -w / 2, y, 0); box(g, 0.12, 0.12, w, '#a0683a', w / 2, y, 0); } return g; }
