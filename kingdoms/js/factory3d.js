// LOLO WORLDS — factories 3D (Dec 2026): the weapons factory (forge), the vehicle factory (workshop, a catapult being
// built inside) and the brick & wood factory (kiln, brick stacks, logs). Built from simple shapes in the game's
// hand-painted low-poly look (shared helpers from js/farm3d.js), each merged into one or two meshes. The fire glows and
// the chimney smokes; js/arms.js calls factoryAnim(...) every frame.
import * as THREE from 'three';
import { mergeGeometries } from './lib/utils/BufferGeometryUtils.js';
import { MAT, P, bake, box, cyl, cone, ball, prism, fence } from './farm3d.js';
import { buildUnit } from './units3d.js';

const GLOW = new THREE.MeshStandardMaterial({ color: '#ff8a2a', emissive: '#ff5a10', emissiveIntensity: 1.6, roughness: 0.6, flatShading: true });
function smoke(x, y, z, n = 3, col = '#f2efe8') { const g = new THREE.Group(); for (let k = 0; k < n; k++) { const s = new THREE.Mesh(ball(0.2, 6, 5), new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: 0.7, depthWrite: false })); g.add(s); } g.position.set(x, y, z); return g; }
const glow = (geo, x, y, z) => { const m = new THREE.Mesh(geo, GLOW); m.position.set(x, y, z); return m; };
// a purple LOLO banner with a gold crown dot
const banner = (L, x, y, z) => L.push(P(box(0.07, 1.6, 0.07), '#6b4424', x, y + 0.8, z), P(box(0.55, 0.8, 0.05), '#7a3fe0', x + 0.3, y + 1.15, z), P(cone(0.12, 0.2, 5), '#ffd23f', x + 0.3, y + 1.2, z + 0.04, Math.PI / 2, 0, 0));

// ---------------- weapons factory (forge) ----------------
function forge(inner) {
  const L = [], St = '#b8b0a4', Dk = '#6e6a75';
  L.push(P(box(5.9, 0.1, 5.9), '#c9b48a', 0, 0.05, 0), P(box(5.0, 0.06, 2.2), '#9a8f84', 0, 0.12, 1.5)); // yard
  L.push(P(box(3.8, 2.2, 2.6), St, -0.4, 1.1, -1.3), P(box(3.9, 0.3, 2.7), '#8c847a', -0.4, 0.15, -1.3)); // stone smithy
  for (const [x, y] of [[-1.9, 0.6], [-1.0, 1.4], [0.3, 0.8], [1.1, 1.6], [-0.2, 1.9]]) L.push(P(box(0.5, 0.25, 0.06), '#a39b8f', x, y, 0.0)); // stone blocks on the wall
  L.push(P(prism(4.1, 1.3, 2.9), '#5a4f7a', -0.4, 2.2, -1.3), P(prism(4.2, 0.12, 3.0), '#3f3858', -0.4, 2.15, -1.3)); // slate roof
  L.push(P(box(1.1, 1.3, 0.08), '#5a3a1a', -0.9, 0.75, 0.02), P(box(1.2, 0.12, 0.1), '#ffd23f', -0.9, 1.45, 0.04)); // door
  L.push(P(box(0.9, 0.7, 0.08), '#2a1a12', 0.8, 0.85, 0.02)); // the forge mouth (fire inside)
  L.push(P(box(0.8, 2.6, 0.8), '#8c847a', 1.0, 2.0, -2.0), P(box(0.95, 0.18, 0.95), '#6e6a75', 1.0, 3.35, -2.0)); // chimney
  // anvil, quench barrel, iron bars, a rack of new weapons
  L.push(P(box(0.36, 0.5, 0.36), '#6b4424', 0.4, 0.37, 1.4), P(box(0.7, 0.18, 0.34), Dk, 0.4, 0.71, 1.4), P(cone(0.12, 0.3, 4), Dk, 0.83, 0.71, 1.4, 0, 0, -Math.PI / 2));
  L.push(P(cyl(0.3, 0.32, 0.6, 10), '#8a5530', -0.6, 0.42, 1.8), P(cyl(0.27, 0.27, 0.04, 10), '#5ec8ff', -0.6, 0.71, 1.8));
  for (let k = 0; k < 4; k++) L.push(P(box(0.5, 0.1, 0.18), '#9aa3b5', 1.8, 0.2 + (k > 1 ? 0.1 : 0), 1.1 + (k % 2) * 0.22));
  L.push(P(box(1.8, 0.1, 0.1), '#6b4424', -1.6, 1.1, 2.4), P(box(0.1, 1.1, 0.1), '#6b4424', -2.45, 0.55, 2.4), P(box(0.1, 1.1, 0.1), '#6b4424', -0.75, 0.55, 2.4));
  for (let k = 0; k < 4; k++) { const x = -2.2 + k * 0.45; L.push(P(box(0.07, 1.0, 0.03), '#d6dde8', x, 0.75, 2.46), P(box(0.25, 0.06, 0.06), '#ffd23f', x, 0.42, 2.46)); } // swords
  banner(L, 2.4, 0.1, 2.4);
  inner.add(bake(L, 'Forge'));
  const fire = glow(new THREE.BoxGeometry(0.7, 0.45, 0.05), 0.8, 0.72, 0.07); inner.add(fire);
  const sm = smoke(1.0, 3.55, -2.0, 3, '#d8d4dc'); inner.add(sm);
  inner.userData.factory = { fire, smoke: sm };
}

// ---------------- vehicle factory (workshop): an open shed with a catapult inside ----------------
function workshop(inner) {
  const L = [], Wd = '#a8703c';
  L.push(P(box(5.9, 0.1, 5.9), '#c9b48a', 0, 0.05, 0), P(box(4.6, 0.06, 4.4), '#b89a6a', -0.3, 0.12, 0.0));
  for (const [x, z] of [[-2.5, -2.2], [1.9, -2.2], [-2.5, -0.4], [1.9, -0.4]]) L.push(P(box(0.22, 2.4, 0.22), '#7a4a22', x, 1.2, z)); // posts (an open shed at the back)
  L.push(P(box(4.7, 0.18, 0.22), '#7a4a22', -0.3, 2.4, -2.2), P(box(4.7, 0.18, 0.22), '#7a4a22', -0.3, 2.4, -0.4));
  L.push(P(prism(5.0, 1.0, 2.3), '#c8423a', -0.3, 2.5, -1.3)); // red roof
  L.push(P(box(4.6, 1.6, 0.12), Wd, -0.3, 0.9, -2.25)); // back wall
  for (let k = 0; k < 6; k++) L.push(P(box(0.06, 1.6, 0.04), '#8a5530', -2.4 + k * 0.85, 0.9, -2.18));
  // logs, wheels leaning on the wall, a tool board
  for (let k = 0; k < 3; k++) L.push(P(cyl(0.18, 0.18, 1.8, 8), '#9a6a3a', 2.55, 0.2 + (k === 2 ? 0.32 : 0), -1.4 + (k === 2 ? 0.18 : k * 0.36), Math.PI / 2, 0, 0));
  for (const z of [0.2, 0.75]) L.push(P(cyl(0.45, 0.45, 0.12, 12), '#6b4424', 2.5, 0.48, z, 0, 0, Math.PI / 2 - 0.2), P(cyl(0.12, 0.12, 0.16, 8), '#3a2a1a', 2.5, 0.48, z, 0, 0, Math.PI / 2 - 0.2));
  L.push(P(box(1.2, 0.8, 0.06), '#6b4424', -1.6, 1.4, -2.15)); for (const [x, y] of [[-1.9, 1.5], [-1.6, 1.35], [-1.3, 1.55]]) L.push(P(box(0.08, 0.4, 0.04), '#c9ced8', x, y, -2.1));
  // gear sign above the entrance
  L.push(P(cyl(0.38, 0.38, 0.1, 10), '#ffd23f', -0.3, 2.85, -0.12, Math.PI / 2, 0, 0)); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; L.push(P(box(0.14, 0.14, 0.1), '#ffd23f', -0.3 + Math.cos(a) * 0.45, 2.85 + Math.sin(a) * 0.45, -0.12, 0, 0, a)); } L.push(P(cyl(0.14, 0.14, 0.12, 8), '#7a3fe0', -0.3, 2.85, -0.1, Math.PI / 2, 0, 0));
  banner(L, -2.6, 0.1, 2.3);
  inner.add(bake(L, 'Workshop'));
  const U = buildUnit('catapult', 3); if (U) { U.root.position.set(-0.6, 0.12, 1.1); U.root.rotation.y = 0.6; U.root.scale.setScalar(0.85); U.root.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); inner.add(U.root); }
  const sp = glow(new THREE.OctahedronGeometry(0.09), 0.6, 0.9, 1.6); sp.material = sp.material.clone(); sp.material.color.set('#ffe14a'); sp.material.emissive.set('#ffd23f'); inner.add(sp); // a spark from the hammer
  inner.userData.factory = { spark: sp };
}

// ---------------- brick & wood factory: kiln, brick stacks, logs ----------------
function brickworks(inner) {
  const L = [], Br = '#c8643a', Brd = '#a24a2a';
  L.push(P(box(5.9, 0.1, 5.9), '#d9c49a', 0, 0.05, 0));
  // the kiln: a brick dome with a glowing mouth and a chimney
  L.push(P(cyl(1.35, 1.5, 1.1, 14), Br, -1.0, 0.65, -1.2), P(ball(1.35, 14, 8), Brd, -1.0, 1.2, -1.2, 0, 0, 0, 1, 0.75, 1));
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; L.push(P(box(0.32, 0.1, 0.06), '#e8b08a', -1.0 + Math.cos(a) * 1.44, 0.75 + (k % 2) * 0.3, -1.2 + Math.sin(a) * 1.44, 0, -a + Math.PI / 2, 0)); }
  L.push(P(box(0.75, 0.6, 0.3), '#3a1a10', -0.45, 0.4, -0.1, 0, -0.5, 0)); // the mouth
  L.push(P(cyl(0.3, 0.38, 2.4, 10), Brd, -1.6, 2.0, -1.9), P(cyl(0.4, 0.4, 0.14, 10), '#7a3020', -1.6, 3.2, -1.9));
  // brick stacks (finished bricks) and a drying rack
  for (let s = 0; s < 3; s++) for (let r = 0; r < 3 - (s === 1 ? 1 : 0); r++) for (let c = 0; c < 3; c++) L.push(P(box(0.36, 0.17, 0.2), r % 2 ? '#d8744a' : Br, 0.9 + s * 0.95 + (r % 2) * 0.05, 0.19 + r * 0.18, 1.1 + c * 0.22));
  L.push(P(box(1.9, 0.08, 0.6), '#8a5530', 1.5, 0.75, -1.4), P(box(1.9, 0.08, 0.6), '#8a5530', 1.5, 0.3, -1.4)); for (const x of [0.6, 2.4]) L.push(P(box(0.08, 0.85, 0.6), '#6b4424', x, 0.43, -1.4));
  for (let k = 0; k < 6; k++) L.push(P(box(0.26, 0.1, 0.16), '#e0a07a', 0.75 + k * 0.29, 0.83, -1.4), P(box(0.26, 0.1, 0.16), '#c9b090', 0.75 + k * 0.29, 0.38, -1.4)); // clay drying / dry
  // wood: a log pile, a chopping block with an axe
  for (let k = 0; k < 5; k++) L.push(P(cyl(0.16, 0.16, 1.4, 8), '#9a6a3a', -2.1 + (k % 3) * 0.34 + (k > 2 ? 0.17 : 0), 0.18 + (k > 2 ? 0.28 : 0), 1.5, 0, 0, Math.PI / 2));
  L.push(P(cyl(0.28, 0.3, 0.4, 10), '#8a5530', -0.6, 0.25, 2.0), P(box(0.06, 0.5, 0.06), '#5a3a1a', -0.6, 0.7, 2.0, 0, 0, 0.4), P(box(0.24, 0.16, 0.05), '#c9ced8', -0.5, 0.92, 2.0, 0, 0, 0.4));
  L.push(P(box(0.9, 0.35, 0.6), '#8a5530', 0.4, 0.27, 2.3), P(box(0.8, 0.12, 0.5), '#b0703f', 0.4, 0.48, 2.3)); // clay cart
  banner(L, 2.5, 0.1, -2.5);
  inner.add(bake(L, 'Brickworks'));
  const fire = glow(new THREE.BoxGeometry(0.62, 0.46, 0.06), 0, 0, 0); fire.position.set(-0.4, 0.4, 0.09); fire.rotation.y = -0.5; inner.add(fire);
  const sm = smoke(-1.6, 3.35, -1.9, 3, '#e8e2da'); inner.add(sm);
  inner.userData.factory = { fire, smoke: sm };
}

export const FACTORY3D = { forge, workshop, brickworks };
// fire flicker, smoke and sparks; `busy` = working right now (stronger fire, more smoke)
export function factoryAnim(fu, t, busy) {
  if (!fu) return; if (fu.fire) { const f = 0.75 + Math.sin(t * 13) * 0.12 + Math.sin(t * 7.3) * 0.1 + (busy ? 0.4 : 0); fu.fire.material.emissiveIntensity = 1.2 * f; fu.fire.scale.y = 0.85 + f * 0.2; }
  if (fu.smoke) fu.smoke.children.forEach((s, k) => { const f = (t * (busy ? 0.55 : 0.3) + k / fu.smoke.children.length) % 1; s.position.set(Math.sin(f * 5 + k) * 0.15, f * 1.6, Math.cos(f * 4 + k) * 0.1); s.scale.setScalar(0.6 + f * 1.4); s.material.opacity = (busy ? 0.8 : 0.5) * (1 - f); });
  if (fu.spark) { const f = (t * 1.6) % 1; fu.spark.visible = busy && f < 0.35; fu.spark.position.set(0.4 + f * 0.8, 0.9 + f * 1.2 - f * f * 2, 1.4 + f * 0.5); }
}
