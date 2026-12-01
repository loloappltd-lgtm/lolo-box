// LOLO WORLDS — army units as real 3D models built in code (Dec 2026), from the owner's Unit Design Sheets.
// buildUnit(type, level 1–5, { lod }) → { root, clips } — a segmented rig (named nodes that the animations turn:
// Hips, Torso, Head, Arm_R, Forearm_R, Hand_R, Arm_L, Forearm_L, Hand_L, Leg_L/R, Shin_L/R, Foot_L/R, Cape …) and
// THREE.AnimationClip objects (Idle, Walk, Run, Attack, Defend, Hit, Victory, Die) that a THREE.AnimationMixer plays.
// 1.6 units tall like the game's other soldiers (js/army.js H), feet at y = 0, facing +Z. lod 1 = fewer segments.
// Units so far: spearman. Budget (assets/ASSETS.md): a character ≤ 2.5k triangles.
import * as THREE from 'three';
import { mergeGeometries } from './lib/utils/BufferGeometryUtils.js';

export const UNIT_LEVELS = 5;
export const READY = ['spearman'];
const MATS = {};
const mat = (name, color, o = {}) => MATS[name] || (MATS[name] = Object.assign(new THREE.MeshStandardMaterial({ color, roughness: o.r != null ? o.r : 0.7, metalness: o.m || 0, emissive: o.e || '#000000' }), { name }));
const C = () => ({
  skin: mat('Skin', '#ffd3b0', { r: 0.8 }), cheek: mat('Cheek', '#ff9fae', { r: 0.9 }), hair: mat('Hair', '#7a4a26', { r: 0.9 }), eye: mat('Eye', '#2a1f3c', { r: 0.3 }), white: mat('Eye_Shine', '#ffffff', { r: 0.2 }),
  silver: mat('Armor_Silver', '#d6dbe6', { r: 0.28, m: 0.75 }), gold: mat('Gold', '#ffc53a', { r: 0.3, m: 0.7 }), purple: mat('Royal_Purple', '#8a3fe0', { r: 0.6 }), blue: mat('Tunic_Blue', '#3f6fe0', { r: 0.75 }),
  leather: mat('Leather', '#8a5a2e', { r: 0.85 }), boot: mat('Boot', '#6b3f1f', { r: 0.85 }), wood: mat('Spear_Wood', '#9a6232', { r: 0.8 }), steel: mat('Spear_Steel', '#eef2f8', { r: 0.2, m: 0.8 }), mouth: mat('Mouth', '#b8404f', { r: 0.6 }),
});

// a part = named group holding meshes (one merged mesh per material)
class Part {
  constructor(name, parent, x = 0, y = 0, z = 0) { this.g = new THREE.Bone(); this.g.name = name; this.g.position.set(x, y, z); if (parent) parent.add(this.g); this.m = {}; }
  put(m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]); geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))); (this.m[m.name] || (this.m[m.name] = { m, g: [] })).g.push(geo); return this; }
  done() { for (const { m, g } of Object.values(this.m)) { const mesh = new THREE.Mesh(mergeGeometries(g, false), m); mesh.name = this.g.name + '_' + m.name; mesh.castShadow = true; this.g.add(mesh); } return this.g; }
}
const S = (r, seg) => new THREE.SphereGeometry(r, seg, Math.max(4, seg * 0.7 | 0));
const CY = (rt, rb, h, seg) => new THREE.CylinderGeometry(rt, rb, h, seg);
const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// one skinned mesh per look (matte / metal) for the whole soldier: each part's pieces follow its bone (weight 1), so a
// soldier costs 2 draw calls; the colours are vertex colours
const UMAT = {}; const umat = (metal) => UMAT[metal] || (UMAT[metal] = Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: metal ? 0.3 : 0.72, metalness: metal ? 0.7 : 0 }), { name: metal ? 'Unit_Metal' : 'Unit_Matte' }));
function skin(root, parts) {
  const hips = parts[0].g; root.add(hips); root.updateMatrixWorld(true); const bones = parts.map((p) => p.g), buckets = { 0: [], 1: [] };
  parts.forEach((p, bi) => { for (const { m, g } of Object.values(p.m)) for (const geo of g) { geo.applyMatrix4(p.g.matrixWorld); const n = geo.attributes.position.count, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); const c = m.color;
    for (let k = 0; k < n; k++) { col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; si[k * 4] = bi; sw[k * 4] = 1; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); buckets[m.metalness > 0.3 ? 1 : 0].push(geo); } });
  const sk = new THREE.Skeleton(bones);
  for (const k of [0, 1]) { if (!buckets[k].length) continue; const mesh = new THREE.SkinnedMesh(mergeGeometries(buckets[k], false), umat(+k)); mesh.name = root.name.replace('_Root', '') + (+k ? '_Metal' : '_Matte'); mesh.castShadow = true; mesh.frustumCulled = false; root.add(mesh); mesh.bind(sk); }
  return root;
}
// ---------- the spearman ----------
function spearman(L, lod) {
  const M = C(), seg = lod ? 7 : 10, s2 = lod ? 5 : 7, root = new THREE.Group(); root.name = 'Spearman_Root'; root.userData.level = L;
  const parts = [], P = (n, parent, x, y, z) => { const p = new Part(n, parent, x, y, z); parts.push(p); return p; };
  const hips = P('Hips', null, 0, 0.5, 0);
  hips.put(M.blue, CY(0.17, 0.19, 0.14, seg), 0, 0.02, 0).put(M.leather, CY(0.2, 0.2, 0.06, seg), 0, 0.1, 0); if (L >= 3) hips.put(M.gold, BX(0.11, 0.07, 0.03), 0, 0.1, 0.2);
  for (const sd of [-1, 1]) { const leg = P(sd < 0 ? 'Leg_L' : 'Leg_R', hips.g, sd * 0.09, -0.02, 0); leg.put(M.blue, CY(0.075, 0.07, 0.2, s2), 0, -0.1, 0);
    const shin = P(sd < 0 ? 'Shin_L' : 'Shin_R', leg.g, 0, -0.2, 0); shin.put(M.boot, CY(0.075, 0.08, 0.2, s2), 0, -0.1, 0); if (L >= 2) shin.put(M.silver, BX(0.11, 0.12, 0.05), 0, -0.08, 0.06);
    const foot = P(sd < 0 ? 'Foot_L' : 'Foot_R', shin.g, 0, -0.22, 0); foot.put(M.boot, BX(0.13, 0.08, 0.22), 0, -0.02, 0.04); }
  const torso = P('Torso', hips.g, 0, 0.12, 0);
  torso.put(M.blue, CY(0.19, 0.17, 0.3, seg), 0, 0.15, 0).put(M.silver, CY(0.205, 0.185, 0.24, seg), 0, 0.17, 0.005, 0, 0, 0, 1, 1, 0.92);
  torso.put(M.gold, BX(0.12, 0.12, 0.03), 0, 0.2, 0.19, 0, Math.PI / 4 * 0, Math.PI / 4).put(M.purple, BX(0.06, 0.06, 0.035), 0, 0.2, 0.2, 0, 0, Math.PI / 4);
  if (L >= 3) torso.put(M.gold, CY(0.21, 0.21, 0.03, seg), 0, 0.29, 0).put(M.gold, CY(0.21, 0.21, 0.03, seg), 0, 0.06, 0);
  torso.put(M.purple, CY(0.12, 0.17, 0.06, seg), 0, 0.31, 0); // collar
  // cape
  const cape = P('Cape', torso.g, 0, 0.3, -0.13); const cw = L >= 4 ? 0.42 : 0.34, ch = L >= 4 ? 0.62 : 0.5; cape.put(M.purple, BX(cw, ch, 0.03), 0, -ch / 2, -0.02, 0.12); if (L >= 3) cape.put(M.gold, BX(cw, 0.035, 0.035), 0, -ch + 0.03, -0.055 - ch * 0.06, 0.12);
  // head
  const head = P('Head', torso.g, 0, 0.34, 0);
  head.put(M.skin, S(0.27, seg), 0, 0.25, 0.02).put(M.skin, S(0.06, s2), -0.255, 0.24, 0.02).put(M.skin, S(0.06, s2), 0.255, 0.24, 0.02);
  head.put(M.hair, S(0.275, seg), 0, 0.3, -0.04, 0, 0, 0, 1, 0.72, 1);
  for (const sd of [-1, 1]) { head.put(M.eye, S(0.055, s2), sd * 0.1, 0.25, 0.26, 0, 0, 0, 0.85, 1.15, 0.6).put(M.white, S(0.018, 6), sd * 0.1 + 0.018, 0.275, 0.29).put(M.cheek, S(0.04, 6), sd * 0.17, 0.18, 0.24, 0, 0, 0, 1, 0.6, 0.4); }
  head.put(M.mouth, new THREE.TorusGeometry(0.045, 0.012, 4, 8, Math.PI), 0, 0.15, 0.27, 0, 0, Math.PI);
  // helmet
  const helm = P('Helmet', head.g, 0, 0, 0);
  helm.put(M.silver, new THREE.SphereGeometry(0.305, seg, Math.max(4, seg >> 1), 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 0.32, -0.01).put(M.gold, new THREE.TorusGeometry(0.3, 0.025, 4, seg), 0, 0.34, 0.0, Math.PI / 2 - 0.08);
  helm.put(M.gold, BX(0.035, 0.34, 0.08), 0, 0.56, 0, 0.1); // crest
  for (const sd of [-1, 1]) helm.put(M.silver, BX(0.05, 0.16, 0.12), sd * 0.285, 0.22, -0.04, 0, 0, sd * 0.12); // cheek guards (behind the face)
  if (L >= 3) helm.put(M.purple, S(0.045, 6), 0, 0.42, 0.25);
  const plume = P('Plume', helm.g, 0, 0.62, -0.02), pc = L >= 5 ? M.gold : M.purple; plume.put(pc, S(0.13, s2), 0, 0.03, 0.02, 0, 0, 0, 0.7, 1, 1.2).put(pc, S(0.12, s2), 0, 0.02, -0.12, 0, 0, 0, 0.7, 0.9, 1.1).put(pc, S(0.1, s2), 0, -0.04, -0.24, 0, 0, 0, 0.7, 0.8, 1);
  if (L >= 5) plume.put(M.purple, S(0.07, 6), 0, 0.1, 0.08);
  // arms
  const arm = (sd) => { const A = P(sd > 0 ? 'Arm_R' : 'Arm_L', torso.g, sd * 0.24, 0.27, 0); A.put(M.blue, CY(0.065, 0.06, 0.18, s2), 0, -0.08, 0);
    if (L >= 2) A.put(M.silver, S(0.1, s2), sd * 0.02, 0, 0, 0, 0, 0, 1.1, 0.8, 1.1); if (L >= 4) A.put(M.gold, CY(0.105, 0.105, 0.025, s2), sd * 0.02, -0.035, 0, 0, 0, sd * 0.2);
    const F = P(sd > 0 ? 'Forearm_R' : 'Forearm_L', A.g, 0, -0.17, 0); F.put(M.silver, CY(0.062, 0.058, 0.15, s2), 0, -0.07, 0); if (L >= 3) F.put(M.gold, CY(0.066, 0.066, 0.025, s2), 0, -0.13, 0);
    const H = P(sd > 0 ? 'Hand_R' : 'Hand_L', F.g, 0, -0.16, 0); H.put(M.skin, S(0.06, s2), 0, -0.02, 0); return H; };
  const hr = arm(1), hl = arm(-1);
  // spear (in the right hand, pointing up)
  const spear = P('Spear', hr.g, 0, -0.02, 0.02), len = 1.75; spear.put(M.wood, CY(0.022, 0.022, len, 6), 0, len * 0.42, 0).put(L >= 4 ? M.gold : M.steel, new THREE.ConeGeometry(0.055, 0.22, 4), 0, len * 0.92 + 0.08, 0, 0, Math.PI / 4).put(M.gold, CY(0.035, 0.03, 0.06, 6), 0, len * 0.92 - 0.06, 0);
  if (L >= 3) spear.put(M.purple, BX(0.02, 0.12, 0.1), 0, len * 0.92 - 0.14, 0.05);
  // shield (left hand, facing forward)
  const sh = P('Shield', hl.g, -0.02, -0.02, 0.09), sw = L >= 3 ? 0.36 : 0.3, sh2 = L >= 3 ? 0.44 : 0.38;
  const shape = new THREE.Shape(); shape.moveTo(-sw / 2, sh2 * 0.35); shape.lineTo(sw / 2, sh2 * 0.35); shape.lineTo(sw / 2, -sh2 * 0.05); shape.quadraticCurveTo(sw / 2, -sh2 * 0.45, 0, -sh2 * 0.62); shape.quadraticCurveTo(-sw / 2, -sh2 * 0.45, -sw / 2, -sh2 * 0.05); shape.closePath();
  const sg = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false, curveSegments: lod ? 3 : 5 }); sh.put(M.purple, sg, 0, 0, -0.025);
  const rim = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false, curveSegments: lod ? 3 : 5 }); sh.put(L >= 2 ? M.gold : M.silver, rim, 0, 0, -0.045, 0, 0, 0, 1.12, 1.1, 1);
  // a simple fleur-de-lis: a pointed leaf and two side leaves (gold)
  sh.put(M.gold, new THREE.ConeGeometry(0.05, 0.17, 4), 0, 0.04, 0.035, 0, Math.PI / 4, 0, 1, 1, 0.3).put(M.gold, S(0.035, 6), -0.06, -0.01, 0.035, 0, 0, 0, 1.3, 1, 0.4).put(M.gold, S(0.035, 6), 0.06, -0.01, 0.035, 0, 0, 0, 1.3, 1, 0.4).put(M.gold, BX(0.14, 0.03, 0.02), 0, -0.05, 0.035);
  return skin(root, parts);
}

// ---------- animations (the same names on every unit) ----------
const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
function clip(root, name, dur, keys, loop = true) {
  const tracks = [];
  for (const [node, frames] of Object.entries(keys)) {
    const o = root.getObjectByName(node); if (!o) continue; const rest = o.userData.rest || (o.userData.rest = { p: o.position.clone(), q: o.quaternion.clone() });
    if (frames.r) { const times = [], vals = []; for (const [t, e] of frames.r) { times.push(t * dur); const q = rest.q.clone().multiply(Q(...e)); vals.push(q.x, q.y, q.z, q.w); } if (loop && frames.r[frames.r.length - 1][0] < 1) { const q = rest.q.clone().multiply(Q(...frames.r[0][1])); times.push(dur); vals.push(q.x, q.y, q.z, q.w); } tracks.push(new THREE.QuaternionKeyframeTrack(node + '.quaternion', times, vals)); }
    if (frames.p) { const times = [], vals = []; for (const [t, d] of frames.p) { times.push(t * dur); vals.push(rest.p.x + d[0], rest.p.y + d[1], rest.p.z + d[2]); } if (loop && frames.p[frames.p.length - 1][0] < 1) { const d = frames.p[0][1]; times.push(dur); vals.push(rest.p.x + d[0], rest.p.y + d[1], rest.p.z + d[2]); } tracks.push(new THREE.VectorKeyframeTrack(node + '.position', times, vals)); }
  }
  const c = new THREE.AnimationClip(name, dur, tracks); c.userData = { loop }; return c;
}
const swing = (a, ph = 0) => [0, 0.25, 0.5, 0.75].map((t) => [t, [Math.sin((t + ph) * Math.PI * 2) * a, 0, 0]]);
function infantryClips(root) {
  const c = [];
  c.push(clip(root, 'Idle', 2.2, { Hips: { p: [[0, [0, 0, 0]], [0.5, [0, -0.012, 0]]] }, Torso: { r: [[0, [0, 0, 0]], [0.5, [0.03, 0, 0]]] }, Head: { r: [[0, [0, 0.05, 0]], [0.5, [0.03, -0.05, 0]]] }, Arm_R: { r: [[0, [0, 0, 0.12]], [0.5, [0.04, 0, 0.1]]] }, Arm_L: { r: [[0, [-0.3, 0, -0.2]], [0.5, [-0.26, 0, -0.22]]] }, Forearm_L: { r: [[0, [-0.6, 0, 0]]] }, Cape: { r: [[0, [0.05, 0, 0]], [0.5, [0.12, 0, 0]]] }, Plume: { r: [[0, [0, 0, 0]], [0.5, [0.08, 0, 0]]] } }));
  const walk = (name, dur, a, lean, bob) => clip(root, name, dur, { Hips: { p: [[0, [0, 0, 0]], [0.25, [0, bob, 0]], [0.5, [0, 0, 0]], [0.75, [0, bob, 0]]] }, Torso: { r: [[0, [lean, 0.08, 0]], [0.5, [lean, -0.08, 0]]] },
    Leg_L: { r: swing(a) }, Leg_R: { r: swing(a, 0.5) }, Shin_L: { r: [[0, [0.1, 0, 0]], [0.25, [a * 0.9, 0, 0]], [0.5, [0.1, 0, 0]], [0.75, [0.2, 0, 0]]] }, Shin_R: { r: [[0, [0.1, 0, 0]], [0.25, [0.2, 0, 0]], [0.5, [0.1, 0, 0]], [0.75, [a * 0.9, 0, 0]]] },
    Arm_R: { r: [[0, [-a * 0.3, 0, 0.12]], [0.5, [a * 0.3, 0, 0.12]]] }, Arm_L: { r: [[0, [-0.3 + a * 0.2, 0, -0.2]], [0.5, [-0.3 - a * 0.2, 0, -0.2]]] }, Forearm_L: { r: [[0, [-0.6, 0, 0]]] }, Cape: { r: [[0, [0.25 + lean, 0, 0]], [0.5, [0.35 + lean, 0, 0]]] }, Plume: { r: [[0, [0.15, 0, 0]], [0.5, [0.25, 0, 0]]] } });
  c.push(walk('Walk', 0.9, 0.5, 0.04, 0.025)); c.push(walk('Run', 0.56, 0.85, 0.16, 0.05));
  c.push(clip(root, 'Attack', 0.8, { Torso: { r: [[0, [0, 0, 0]], [0.3, [0, -0.35, 0]], [0.55, [0.15, 0.3, 0]], [1, [0, 0, 0]]] }, Arm_R: { r: [[0, [0, 0, 0.12]], [0.3, [-0.9, 0, 0.3]], [0.55, [-1.45, 0, 0.05]], [1, [0, 0, 0.12]]] }, Forearm_R: { r: [[0, [0, 0, 0]], [0.3, [-0.4, 0, 0]], [0.55, [0, 0, 0]], [1, [0, 0, 0]]] },
    Hand_R: { r: [[0, [0, 0, 0]], [0.3, [2.5, 0, 0]], [0.55, [3.0, 0, 0]], [1, [0, 0, 0]]] }, Leg_R: { r: [[0, [0, 0, 0]], [0.55, [0.35, 0, 0]], [1, [0, 0, 0]]] }, Leg_L: { r: [[0, [0, 0, 0]], [0.55, [-0.3, 0, 0]], [1, [0, 0, 0]]] }, Arm_L: { r: [[0, [-0.3, 0, -0.2]], [1, [-0.3, 0, -0.2]]] } }, false));
  c.push(clip(root, 'Defend', 0.6, { Hips: { p: [[0, [0, 0, 0]], [0.5, [0, -0.05, 0]], [1, [0, -0.05, 0]]] }, Arm_L: { r: [[0, [-0.3, 0, -0.2]], [0.5, [-1.5, 0.5, 0.25]], [1, [-1.5, 0.5, 0.25]]] }, Forearm_L: { r: [[0, [-0.6, 0, 0]], [0.5, [-0.1, 0, 0]], [1, [-0.1, 0, 0]]] }, Hand_L: { r: [[0, [0, 0, 0]], [0.5, [1.55, 0, 0]], [1, [1.55, 0, 0]]] }, Torso: { r: [[0, [0, 0, 0]], [0.5, [0.15, 0, 0]], [1, [0.15, 0, 0]]] }, Leg_L: { r: [[0, [0, 0, 0]], [0.5, [-0.3, 0, 0]], [1, [-0.3, 0, 0]]] }, Shin_L: { r: [[0, [0, 0, 0]], [0.5, [0.4, 0, 0]], [1, [0.4, 0, 0]]] } }, false));
  c.push(clip(root, 'Hit', 0.45, { Torso: { r: [[0, [0, 0, 0]], [0.3, [-0.35, 0, 0.1]], [1, [0, 0, 0]]] }, Head: { r: [[0, [0, 0, 0]], [0.3, [-0.3, 0, 0]], [1, [0, 0, 0]]] }, Hips: { p: [[0, [0, 0, 0]], [0.3, [0, 0, -0.06]], [1, [0, 0, 0]]] } }, false));
  c.push(clip(root, 'Victory', 1.4, { Hips: { p: [[0, [0, 0, 0]], [0.3, [0, 0.22, 0]], [0.55, [0, 0, 0]], [0.8, [0, 0.12, 0]], [1, [0, 0, 0]]] }, Arm_R: { r: [[0, [0, 0, 0.12]], [0.3, [-2.9, 0, 0.15]], [0.8, [-2.9, 0, 0.15]], [1, [0, 0, 0.12]]] }, Hand_R: { r: [[0, [0, 0, 0]], [0.3, [2.9, 0, 0]], [0.8, [2.9, 0, 0]], [1, [0, 0, 0]]] }, Arm_L: { r: [[0, [-0.3, 0, -0.2]], [0.3, [0, 0, -1.1]], [0.8, [0, 0, -1.1]], [1, [-0.3, 0, -0.2]]] }, Head: { r: [[0, [0, 0, 0]], [0.3, [-0.2, 0, 0]], [0.8, [-0.2, 0, 0]], [1, [0, 0, 0]]] }, Leg_L: { r: [[0, [0, 0, 0]], [0.3, [-0.4, 0, 0]], [0.55, [0, 0, 0]]] }, Shin_L: { r: [[0, [0, 0, 0]], [0.3, [0.7, 0, 0]], [0.55, [0, 0, 0]]] } }, false));
  c.push(clip(root, 'Die', 1.3, { Hips: { r: [[0, [0, 0, 0]], [0.35, [-0.3, 0, 0]], [0.8, [-1.45, 0, 0.05]], [1, [-1.5, 0, 0.05]]], p: [[0, [0, 0, 0]], [0.35, [0, -0.08, -0.05]], [0.8, [0, -0.32, -0.25]], [1, [0, -0.33, -0.27]]] }, Arm_R: { r: [[0, [0, 0, 0.12]], [0.8, [-0.3, 0, 1.2]], [1, [-0.3, 0, 1.3]]] }, Arm_L: { r: [[0, [-0.3, 0, -0.2]], [0.8, [-0.3, 0, -1.2]], [1, [-0.3, 0, -1.3]]] }, Head: { r: [[0, [0, 0, 0]], [0.8, [-0.4, 0.3, 0]], [1, [-0.4, 0.4, 0]]] }, Leg_L: { r: [[0, [0, 0, 0]], [0.8, [0.6, 0, 0]]] }, Shin_L: { r: [[0, [0, 0, 0]], [0.8, [0.5, 0, 0]]] } }, false));
  return c;
}
export function buildUnit(type, level = 1, o = {}) {
  const L = Math.max(1, Math.min(UNIT_LEVELS, level | 0)), lod = o.lod || 0;
  if (type !== 'spearman') return null;
  const root = spearman(L, lod), clips = infantryClips(root); root.userData.clips = clips; return { root, clips };
}
export function triangles(obj) { let n = 0; obj.traverse((o) => { if (o.isMesh) { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return n; }
export function drawCalls(obj) { let n = 0; obj.traverse((o) => { if (o.isMesh) n++; }); return n; }
export function unitCollision(type) { const g = new THREE.Group(); g.name = type + '_Collision'; const m = new THREE.MeshBasicMaterial({ color: '#ff00ff', wireframe: true }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.4, 8), m); b.position.y = 0.7; b.name = 'COL_Body'; g.add(b); return g; }
