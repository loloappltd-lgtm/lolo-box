// LOLO WORLDS — farming 3D (Dec 2026): the field with its crops at every stage, the cow barn with its cows, the Roumy
// cheese dairy and the farm store. All built from simple shapes in the game's bright hand-painted low-poly look; each
// building is merged into a few meshes (one per material) so it costs few draw calls. Used by models.js (buildingMesh)
// and js/farming.js (growth, cows, ready bubbles).
import * as THREE from 'three';
import { mergeGeometries } from './lib/utils/BufferGeometryUtils.js';

const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, flatShading: true });
const C = new THREE.Color();
// a piece: geometry + colour + where it goes; `bake` merges many pieces into one mesh
const P = (geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  C.set(col); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) { a[k * 3] = C.r; a[k * 3 + 1] = C.g; a[k * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const bake = (pieces, name) => { const m = new THREE.Mesh(mergeGeometries(pieces), MAT); m.name = name || 'Farm'; m.castShadow = true; m.receiveShadow = true; return m; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, s = 10) => new THREE.CylinderGeometry(a, b, h, s), cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s), ball = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const prism = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };

// wooden fence along a line (posts + two rails), leaving out the parts in `gaps` ([from, to] along the line, 0..1)
function fence(L, x0, z0, x1, z1, h = 0.75, col = '#a8703c', gaps = []) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 1.1)), ry = -Math.atan2(z1 - z0, x1 - x0);
  for (let k = 0; k <= n; k++) { const f = k / n; if (gaps.some(([a, b]) => f > a && f < b)) continue; L.push(P(box(0.14, h, 0.14), '#8a5530', x0 + (x1 - x0) * f, h / 2, z0 + (z1 - z0) * f)); }
  for (let k = 0; k < n; k++) { const f0 = k / n, f1 = (k + 1) / n, fm = (f0 + f1) / 2; if (gaps.some(([a, b]) => fm > a && fm < b)) continue;
    for (const y of [h * 0.42, h * 0.82]) L.push(P(box(len / n, 0.09, 0.07), col, x0 + (x1 - x0) * fm, y, z0 + (z1 - z0) * fm, 0, ry)); }
}

// ---------------- the field (farm) ----------------
export const PLOTS = (() => { const out = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) out.push([-2.0 + c * 0.8 + (r % 2) * 0.12, -1.75 + r * 0.82]); return out; })(); // 30 plants in 5 rows
function field(inner) {
  const L = [];
  L.push(P(box(5.9, 0.12, 5.9), '#7fbf4a', 0, 0.06, 0)); // grass edge
  L.push(P(box(5.1, 0.12, 4.6), '#7a4b2a', 0, 0.13, -0.1)); // soil
  for (let r = 0; r < 5; r++) L.push(P(box(4.9, 0.12, 0.42), '#93603a', 0, 0.22, -1.75 + r * 0.82)); // ridges
  fence(L, -2.85, -2.85, 2.85, -2.85); fence(L, -2.85, -2.85, -2.85, 2.85); fence(L, 2.85, -2.85, 2.85, 2.85); fence(L, -2.85, 2.85, 2.85, 2.85, 0.75, '#a8703c', [[0.36, 0.64]]);
  // scarecrow (purple shirt, straw hat) in the front-left corner
  const sx = -2.35, sz = 2.35; L.push(P(box(0.08, 1.5, 0.08), '#6b4424', sx, 0.75, sz), P(box(0.9, 0.08, 0.08), '#6b4424', sx, 1.15, sz), P(box(0.5, 0.55, 0.28), '#7a3fe0', sx, 1.1, sz), P(ball(0.2), '#f3d9a0', sx, 1.55, sz), P(cyl(0.34, 0.34, 0.04, 10), '#e8c45a', sx, 1.7, sz), P(cone(0.2, 0.25, 10), '#e8c45a', sx, 1.84, sz), P(ball(0.06, 6, 4), '#ffd23f', sx + 0.42, 1.15, sz), P(ball(0.06, 6, 4), '#ffd23f', sx - 0.42, 1.15, sz));
  // a sack and a watering can by the gate
  L.push(P(cyl(0.22, 0.28, 0.5, 8), '#d9b77e', 2.3, 0.25, 2.35), P(ball(0.18, 8, 5), '#d9b77e', 2.3, 0.52, 2.35), P(cyl(0.18, 0.2, 0.36, 10), '#5ec8ff', 1.75, 0.18, 2.45), P(cyl(0.03, 0.05, 0.4, 6), '#5ec8ff', 1.95, 0.4, 2.45, 0, 0, -0.9));
  inner.add(bake(L, 'Field'));
  inner.userData.plots = PLOTS;
}

// one plant of each crop, growing (green) and ripe — the farm shows 30 of them as one instanced mesh
const PLANT = {};
function plantGeo(crop, ripe) {
  const k = crop + (ripe ? '1' : '0'); if (PLANT[k]) return PLANT[k]; const L = [];
  if (crop === 'wheat') { for (let s = 0; s < 5; s++) { const a = (s / 5) * Math.PI * 2, x = Math.cos(a) * 0.12, z = Math.sin(a) * 0.12; L.push(P(cyl(0.025, 0.035, 0.75, 4), ripe ? '#d8b94a' : '#6cc04a', x, 0.37, z, Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12)); L.push(P(cone(0.07, 0.28, 5), ripe ? '#f2cf4a' : '#8fd65a', x * 1.25, 0.85, z * 1.25)); } }
  if (crop === 'tomato') { L.push(P(ball(0.3, 7, 5), '#3f9a3a', 0, 0.36, 0, 0, 0, 0, 1, 1.15, 1), P(cyl(0.025, 0.025, 0.9, 4), '#8a5a2b', 0.18, 0.45, 0)); if (ripe) for (const [x, y, z] of [[0.2, 0.42, 0.18], [-0.22, 0.3, 0.12], [0.05, 0.58, -0.2], [-0.08, 0.5, 0.26], [0.26, 0.22, -0.08]]) L.push(P(ball(0.1, 6, 4), '#e8342a', x, y, z)); else for (const [x, y, z] of [[0.18, 0.42, 0.18], [-0.2, 0.32, 0.1]]) L.push(P(ball(0.06, 5, 3), '#c9e26a', x, y, z)); }
  if (crop === 'veg') { // cabbage with an eggplant and a carrot top next to it
    L.push(P(ball(0.26, 8, 6), ripe ? '#9ad24a' : '#6cc04a', 0, 0.24, 0, 0, 0, 0, 1, 0.8, 1)); for (let s = 0; s < 5; s++) { const a = (s / 5) * Math.PI * 2; L.push(P(ball(0.16, 6, 4), '#4fae3c', Math.cos(a) * 0.24, 0.14, Math.sin(a) * 0.24, 0, 0, 0, 1.3, 0.45, 1.3)); }
    if (ripe) L.push(P(ball(0.11, 7, 5), '#6a2c8a', 0.28, 0.12, 0.16, 0, 0, 0.6, 1, 1.6, 1), P(cone(0.07, 0.25, 6), '#ff8a2a', -0.26, 0.05, 0.14, Math.PI), P(cone(0.08, 0.2, 5), '#4fae3c', -0.26, 0.26, 0.14)); }
  return (PLANT[k] = mergeGeometries(L));
}
// the crops of one field: set(crop, k) with k = 0..1 growth (1 = ripe), or set(null) for bare soil
export function cropBed(inner) {
  let mesh = null, cur = '';
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
  return { set(crop, k) {
    const ripe = crop && k >= 1, key = crop ? crop + (ripe ? '1' : '0') : '';
    if (key !== cur) { if (mesh) { inner.remove(mesh); mesh.dispose(); mesh = null; } cur = key; if (crop) { mesh = new THREE.InstancedMesh(plantGeo(crop, ripe), MAT, PLOTS.length); mesh.name = 'Crops'; mesh.castShadow = true; mesh.receiveShadow = true; inner.add(mesh); mesh.userData.k = -1; } }
    if (!mesh) return; const sc = ripe ? 1 : 0.22 + Math.min(1, k) * 0.7; if (Math.abs(mesh.userData.k - sc) < 0.01) return; mesh.userData.k = sc;
    PLOTS.forEach(([x, z], n) => { const j = ((n * 37) % 11) / 11; m.compose(p.set(x, 0.26, z), q.setFromEuler(e.set(0, j * 6.28, 0)), s.setScalar(sc * (0.9 + j * 0.2))); mesh.setMatrixAt(n, m); });
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); } };
}

// ---------------- cows ----------------
function cowGeo() {
  if (PLANT.cow) return PLANT.cow; const L = [], W = '#fbf8f0', B = '#2b2b33';
  L.push(P(box(0.62, 0.48, 1.05), W, 0, 0.72, 0)); // body
  for (const [x, z, w, d] of [[0.2, 0.1, 0.24, 0.4], [-0.18, -0.28, 0.28, 0.3], [0.05, 0.38, 0.2, 0.22]]) L.push(P(box(w, 0.05, d), B, x, 0.97, z), P(box(0.05, 0.22, d * 0.8), B, 0.315 * Math.sign(x || 1), 0.75, z));
  for (const [x, z] of [[-0.2, 0.38], [0.2, 0.38], [-0.2, -0.38], [0.2, -0.38]]) L.push(P(box(0.14, 0.5, 0.14), W, x, 0.25, z), P(box(0.15, 0.08, 0.15), B, x, 0.04, z));
  L.push(P(box(0.32, 0.12, 0.2), '#ffb3c6', 0, 0.45, -0.15)); // udder
  L.push(P(cyl(0.025, 0.025, 0.5, 4), W, 0, 0.75, -0.62, 0.5), P(ball(0.06, 5, 4), B, 0, 0.53, -0.72)); // tail
  return (PLANT.cow = mergeGeometries(L));
}
function cowHeadGeo() {
  if (PLANT.cowh) return PLANT.cowh; const L = [], W = '#fbf8f0';
  L.push(P(box(0.36, 0.36, 0.4), W, 0, 0, 0.12), P(box(0.38, 0.2, 0.18), '#ffb3c6', 0, -0.07, 0.38), P(ball(0.03, 5, 4), '#5a2a3a', 0.08, -0.05, 0.48), P(ball(0.03, 5, 4), '#5a2a3a', -0.08, -0.05, 0.48));
  for (const s of [-1, 1]) L.push(P(ball(0.045, 6, 4), '#1a1a22', s * 0.12, 0.08, 0.32), P(cone(0.05, 0.2, 6), '#f2e2b0', s * 0.14, 0.24, 0.05, 0, 0, -s * 0.5), P(box(0.18, 0.06, 0.1), '#2b2b33', s * 0.24, 0.08, 0.02, 0, 0, s * 0.3));
  return (PLANT.cowh = mergeGeometries(L));
}
export function cow() { const g = new THREE.Group(), b = new THREE.Mesh(cowGeo(), MAT), h = new THREE.Mesh(cowHeadGeo(), MAT); b.castShadow = h.castShadow = true; h.position.set(0, 0.95, 0.58); g.add(b, h); g.userData.head = h; g.name = 'Cow'; return g; }

// ---------------- cow barn ----------------
function cowbarn(inner) {
  const L = [], R = '#c8423a', Wt = '#fbf3e4';
  L.push(P(box(5.9, 0.1, 5.9), '#7fbf4a', 0, 0.05, 0), P(box(5.3, 0.06, 3.0), '#b8d870', 0, 0.12, 1.15)); // grass + pen ground
  // the red barn at the back
  L.push(P(box(3.4, 1.9, 2.0), R, -0.6, 0.95, -1.7), P(prism(3.6, 1.2, 2.2), '#8a2a28', -0.6, 1.9, -1.7));
  L.push(P(prism(3.8, 1.3, 2.05), '#f3ead8', -0.6, 1.86, -1.7)); // white trim under the roof
  L.push(P(box(1.3, 1.35, 0.06), Wt, -0.6, 0.68, -0.68), P(box(1.1, 1.15, 0.07), '#a8322e', -0.6, 0.68, -0.66));
  for (const s of [-1, 1]) L.push(P(box(0.09, 1.45, 0.08), Wt, -0.6, 0.68, -0.62, 0, 0, s * 0.72)); // the white X on the door
  for (const x of [-2.2, 1.0]) L.push(P(box(0.07, 1.9, 0.07), Wt, x - 0.03, 0.95, -0.68));
  L.push(P(box(0.5, 0.5, 0.06), Wt, -0.6, 2.25, -0.64), P(box(0.36, 0.36, 0.07), '#4a2a1a', -0.6, 2.25, -0.62)); // hay window
  // hay bales and a silo
  L.push(P(cyl(0.6, 0.6, 3.2, 14), '#d9d2c2', 2.0, 1.6, -1.9), P(ball(0.62, 14, 7), '#5ec8ff', 2.0, 3.2, -1.9, 0, 0, 0, 1, 0.6, 1), P(box(1.24, 0.08, 0.08), '#a8a090', 2.0, 1.0, -1.28));
  for (const [x, z, r] of [[1.25, -0.6, 0.3], [1.7, -0.45, -0.2]]) L.push(P(cyl(0.32, 0.32, 0.6, 10), '#e8c45a', x, 0.3, z, Math.PI / 2, r, 0));
  // the pen fence and the trough
  fence(L, -2.85, -0.3, -2.85, 2.85, 0.7); fence(L, 2.85, -0.3, 2.85, 2.85, 0.7); fence(L, -2.85, 2.85, 2.85, 2.85, 0.7, '#a8703c', [[0.4, 0.6]]);
  L.push(P(box(1.6, 0.32, 0.5), '#8a5530', -1.6, 0.16, 0.15), P(box(1.45, 0.06, 0.36), '#5a3a1a', -1.6, 0.33, 0.15));
  inner.add(bake(L, 'CowBarn'));
  const hay = new THREE.Mesh(mergeGeometries([P(box(1.35, 0.14, 0.3), '#f2cf4a', 0, 0, 0), P(cone(0.12, 0.16, 5), '#e8c45a', -0.4, 0.1, 0), P(cone(0.12, 0.16, 5), '#e8c45a', 0.3, 0.1, 0.05)]), MAT); hay.position.set(-1.6, 0.38, 0.15); hay.visible = false; inner.add(hay);
  const cows = [[-1.4, 1.3, 2.4], [0.4, 1.8, -0.6], [1.6, 0.7, 3.6]].map(([x, z, ry], n) => { const c = cow(); c.position.set(x, 0.12, z); c.rotation.y = ry; c.userData.home = [x, z, ry]; c.userData.seed = n * 1.7; inner.add(c); return c; });
  const cans = new THREE.Mesh(mergeGeometries([0, 1, 2].map((k) => P(cyl(0.14, 0.16, 0.42, 10), '#d6dde8', 0.9 + k * 0.36, 0.21, 0.35))), MAT); cans.visible = false; inner.add(cans);
  inner.userData.farm = { hay, cows, cans };
}
// cows wander slowly around their spot and lower the head to graze; when they are hungry they stand by the trough
export function cowsAnim(fu, t, state) {
  if (!fu || !fu.cows) return; fu.hay.visible = state === 'eating'; fu.cans.visible = state === 'ready';
  fu.cows.forEach((c, n) => { const [x, z, ry] = c.userData.home, s = c.userData.seed, eat = state === 'eating';
    const tx = eat ? -1.6 + (n - 1) * 0.55 : x + Math.sin(t * 0.25 + s) * 0.35, tz = eat ? 0.95 : z + Math.cos(t * 0.21 + s) * 0.25;
    c.position.x += (tx - c.position.x) * 0.02; c.position.z += (tz - c.position.z) * 0.02; const want = eat ? Math.PI : ry + Math.sin(t * 0.2 + s) * 0.4; c.rotation.y += (want - c.rotation.y) * 0.03;
    const graze = (eat ? 1 : Math.max(0, Math.sin(t * 0.7 + s * 2))) * 0.5; c.userData.head.rotation.x = graze + Math.sin(t * 6 + s) * 0.04 * graze; c.userData.head.position.y = 0.95 - graze * 0.28; });
}

// ---------------- Roumy cheese dairy (2x2) ----------------
function dairy(inner) {
  const L = [], Wl = '#fbf3e4';
  L.push(P(box(3.9, 0.1, 3.9), '#d9c49a', 0, 0.05, 0));
  L.push(P(box(2.6, 1.6, 2.0), Wl, -0.2, 0.9, -0.5), P(box(2.7, 0.18, 2.1), '#c9a26a', -0.2, 0.15, -0.5)); // walls + stone base
  L.push(P(prism(2.9, 1.0, 2.3), '#f2a93a', -0.2, 1.7, -0.5), P(prism(3.0, 1.05, 0.12), '#c97a1a', -0.2, 1.68, 0.66)); // orange roof
  L.push(P(box(0.36, 0.9, 0.36), '#c9a26a', 0.6, 2.2, -1.0), P(box(0.44, 0.1, 0.44), '#8a6a4a', 0.6, 2.68, -1.0)); // chimney
  L.push(P(box(0.75, 1.1, 0.06), '#7a4a22', -0.5, 0.75, 0.52), P(box(0.5, 0.42, 0.06), '#8fd0ff', 0.5, 1.1, 0.52), P(box(0.58, 0.06, 0.08), '#c97a1a', 0.5, 0.86, 0.54));
  // the sign: a big cheese wheel above the door
  L.push(P(cyl(0.34, 0.34, 0.12, 14), '#ffd23f', -0.5, 1.72, 0.6, Math.PI / 2, 0, 0), P(cyl(0.38, 0.38, 0.06, 14), '#c97a1a', -0.5, 1.72, 0.56, Math.PI / 2, 0, 0));
  for (const [x, y] of [[-0.6, 1.8], [-0.4, 1.65], [-0.45, 1.85]]) L.push(P(ball(0.04, 5, 4), '#e0a82a', x, y, 0.67));
  // cheese wheels outside, milk cans
  for (const [x, z, y] of [[1.1, 0.9, 0], [1.5, 0.75, 0], [1.3, 0.85, 0.24]]) L.push(P(cyl(0.26, 0.26, 0.22, 12), '#ffd23f', x, 0.21 + y, z), P(cyl(0.27, 0.27, 0.04, 12), '#e8b82a', x, 0.33 + y, z));
  for (const [x, z] of [[-1.5, 0.9], [-1.15, 1.1]]) L.push(P(cyl(0.15, 0.17, 0.48, 10), '#d6dde8', x, 0.34, z), P(cyl(0.08, 0.1, 0.12, 8), '#b8c2d0', x, 0.64, z));
  inner.add(bake(L, 'Dairy'));
  const stack = new THREE.Mesh(mergeGeometries([[0.3, 1.5], [0.75, 1.55], [0.52, 1.5]].map(([x, z], k) => P(cyl(0.24, 0.24, 0.2, 12), '#ffd23f', x, 0.2 + (k === 2 ? 0.22 : 0), z))), MAT); stack.visible = false; stack.castShadow = true; inner.add(stack);
  const smoke = new THREE.Group(); for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(ball(0.16, 6, 5), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false })); smoke.add(s); } smoke.position.set(0.6, 2.85, -1.0); smoke.visible = false; inner.add(smoke);
  inner.userData.farm = { stack, smoke };
}
export function dairyAnim(fu, t, state) { if (!fu || !fu.stack) return; fu.stack.visible = state === 'ready'; fu.smoke.visible = state === 'busy'; if (state === 'busy') fu.smoke.children.forEach((s, k) => { const f = (t * 0.5 + k / 3) % 1; s.position.set(Math.sin(f * 5 + k) * 0.12, f * 1.2, 0); s.scale.setScalar(0.6 + f * 1.2); s.material.opacity = 0.75 * (1 - f); }); }

// ---------------- farm store (barn + silo) ----------------
function store(inner) {
  const L = [], Wd = '#b9773e';
  L.push(P(box(5.9, 0.1, 5.9), '#d9c49a', 0, 0.05, 0));
  L.push(P(box(3.6, 2.2, 2.6), Wd, -0.5, 1.1, -1.0), P(prism(3.9, 1.3, 2.9), '#3fa34d', -0.5, 2.2, -1.0)); // wooden store, green roof
  for (let k = 0; k < 6; k++) L.push(P(box(0.05, 2.2, 0.04), '#8a5530', -2.15 + k * 0.66, 1.1, 0.31));
  L.push(P(box(1.5, 1.6, 0.08), '#7a4a22', -0.5, 0.8, 0.33), P(box(0.08, 1.6, 0.1), '#ffd23f', -0.5, 0.8, 0.36), P(box(1.6, 0.12, 0.1), '#ffd23f', -0.5, 1.66, 0.36));
  L.push(P(cyl(0.75, 0.75, 3.4, 14), '#e6dcc6', 2.0, 1.7, -1.4), P(cone(0.85, 0.8, 14), '#3fa34d', 2.0, 3.8, -1.4)); for (const y of [0.9, 1.9, 2.9]) L.push(P(cyl(0.77, 0.77, 0.08, 14), '#b8ad94', 2.0, y, -1.4));
  // crates of the harvest in front
  for (const [x, z, c] of [[-2.1, 1.3, '#e8342a'], [-1.4, 1.5, '#f2cf4a'], [1.2, 1.2, '#9ad24a'], [1.95, 1.45, '#ffd23f']]) L.push(P(box(0.6, 0.42, 0.5), '#b9773e', x, 0.21, z), P(box(0.52, 0.12, 0.42), c, x, 0.45, z));
  L.push(P(cyl(0.28, 0.34, 0.6, 8), '#d9b77e', 0.2, 0.3, 1.7), P(ball(0.22, 8, 5), '#d9b77e', 0.2, 0.64, 1.7));
  inner.add(bake(L, 'FarmStore'));
}

export const FARM3D = { farm: field, cowbarn, dairy, barn: store };
// shared with js/factory3d.js (the same look for the factories)
export { MAT, P, bake, box, cyl, cone, ball, prism, fence };

// a round bubble with an icon that floats over a building when something is ready to collect
export function bubble(icon) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = 'rgba(42,31,92,0.35)'; g.beginPath(); g.arc(64, 68, 54, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.strokeStyle = '#7a3fe0'; g.lineWidth = 8; g.beginPath(); g.arc(64, 62, 50, 0, Math.PI * 2); g.fill(); g.stroke();
  g.font = '64px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, 64, 66);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(2.5, 2.5, 1); s.renderOrder = 15; s.name = 'Ready'; return s;
}
// a small bar (purple back, green fill) for "growing / working": set(k) with k = 0..1
export function workBar() {
  const g = new THREE.Group(), bg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.3), new THREE.MeshBasicMaterial({ color: '#2a1f5c', depthTest: false })), fg = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.2), new THREE.MeshBasicMaterial({ color: '#7be04a', depthTest: false }));
  fg.position.z = 0.01; bg.renderOrder = 10; fg.renderOrder = 11; g.add(bg, fg); g.userData.set = (k) => { k = Math.max(0.01, Math.min(1, k)); fg.scale.x = k; fg.position.x = -1.15 * (1 - k); }; return g;
}
