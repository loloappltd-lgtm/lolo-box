// LOLO WORLDS — army units as real 3D models built in code (Dec 2026), from the owner's Unit Design Sheets.
// buildUnit(type, level 1–5, { lod }) → { root, clips } — a segmented rig (named nodes that the animations turn:
// Hips, Torso, Head, Arm_R, Forearm_R, Hand_R, Arm_L, Forearm_L, Hand_L, Leg_L/R, Shin_L/R, Foot_L/R, Cape …) and
// THREE.AnimationClip objects (Idle, Walk, Run, Attack, Defend, Hit, Victory, Die) that a THREE.AnimationMixer plays.
// 1.6 units tall like the game's other soldiers (js/army.js H), feet at y = 0, facing +Z. lod 1 = fewer segments.
// Units: spearman, swordsman, archer, catapult (cavalry next). Budget (assets/ASSETS.md): a character ≤ 2.5k triangles.
import * as THREE from 'three';
import { mergeGeometries } from './lib/utils/BufferGeometryUtils.js';

export const UNIT_LEVELS = 5;
export const READY = ['spearman', 'swordsman', 'archer', 'catapult', 'cavalry'];
const MATS = {};
const mat = (name, color, o = {}) => MATS[name] || (MATS[name] = Object.assign(new THREE.MeshStandardMaterial({ color, roughness: o.r != null ? o.r : 0.7, metalness: o.m || 0, emissive: o.e || '#000000' }), { name }));
const C = () => ({
  skin: mat('Skin', '#ffd3b0', { r: 0.8 }), cheek: mat('Cheek', '#ff9fae', { r: 0.9 }), hair: mat('Hair', '#7a4a26', { r: 0.9 }), eye: mat('Eye', '#2a1f3c', { r: 0.3 }), white: mat('Eye_Shine', '#ffffff', { r: 0.2 }),
  silver: mat('Armor_Silver', '#d6dbe6', { r: 0.28, m: 0.75 }), gold: mat('Gold', '#ffc53a', { r: 0.3, m: 0.7 }), purple: mat('Royal_Purple', '#8a3fe0', { r: 0.6 }), blue: mat('Tunic_Blue', '#3f6fe0', { r: 0.75 }),
  leather: mat('Leather', '#8a5a2e', { r: 0.85 }), green: mat('Tunic_Green', '#4f7d38', { r: 0.8 }), green2: mat('Hood_Green', '#3f6a2e', { r: 0.85 }), stone: mat('Stone', '#a9a6a3', { r: 0.9 }), iron: mat('Iron', '#8b8f98', { r: 0.35, m: 0.7 }), boot: mat('Boot', '#6b3f1f', { r: 0.85 }), wood: mat('Spear_Wood', '#9a6232', { r: 0.8 }), steel: mat('Spear_Steel', '#eef2f8', { r: 0.2, m: 0.8 }), mouth: mat('Mouth', '#b8404f', { r: 0.6 }),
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
// ---------- the foot soldiers: spearman, swordsman, archer (one body, different gear) ----------
const NAMES = { spearman: 'Spearman', swordsman: 'Swordsman', archer: 'Archer', cavalry: 'Cavalry' };
function soldier(kind, L, lod, o = {}) {
  const M0 = C(), seg = lod ? 7 : 10, s2 = lod ? 5 : 7, root = new THREE.Group(); root.name = NAMES[kind] + '_Root'; root.userData.level = L; const archer = kind === 'archer';
  const M = archer ? { ...M0, blue: M0.green, silver: L >= 4 ? M0.silver : M0.leather, purple: L >= 4 ? M0.purple : M0.green2 } : M0; // the archer: green and leather (purple from level 4)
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
  if (!archer) {
  // helmet
    const helm = P('Helmet', head.g, 0, 0, 0);
    helm.put(M.silver, new THREE.SphereGeometry(0.305, seg, Math.max(4, seg >> 1), 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 0.32, -0.01).put(M.gold, new THREE.TorusGeometry(0.3, 0.025, 4, seg), 0, 0.34, 0.0, Math.PI / 2 - 0.08);
    helm.put(M.gold, BX(0.035, 0.34, 0.08), 0, 0.56, 0, 0.1); // crest
    for (const sd of [-1, 1]) helm.put(M.silver, BX(0.05, 0.16, 0.12), sd * 0.285, 0.22, -0.04, 0, 0, sd * 0.12); // cheek guards (behind the face)
    if (L >= 3) helm.put(M.purple, S(0.045, 6), 0, 0.42, 0.25);
    const plume = P('Plume', helm.g, 0, 0.62, -0.02), pc = L >= 5 ? M.gold : M.purple; plume.put(pc, S(0.13, s2), 0, 0.03, 0.02, 0, 0, 0, 0.7, 1, 1.2).put(pc, S(0.12, s2), 0, 0.02, -0.12, 0, 0, 0, 0.7, 0.9, 1.1).put(pc, S(0.1, s2), 0, -0.04, -0.24, 0, 0, 0, 0.7, 0.8, 1);
    if (L >= 5) plume.put(M.purple, S(0.07, 6), 0, 0.1, 0.08);
  } else { // the hood (green, purple and gold at the top levels) with a pointed tip at the back
    const hood = P('Helmet', head.g, 0, 0, 0), hc = L >= 4 ? M0.purple : M0.green2, trim = L >= 3 ? M0.gold : M0.leather;
    const gap = 1.9; hood.put(hc, new THREE.SphereGeometry(0.315, seg, Math.max(4, seg >> 1), Math.PI / 2 + gap / 2, Math.PI * 2 - gap, 0, Math.PI * 0.64), 0, 0.27, -0.02).put(hc, new THREE.SphereGeometry(0.318, seg, Math.max(3, seg >> 2), 0, Math.PI * 2, 0, Math.PI * 0.22), 0, 0.27, -0.02).put(trim, new THREE.TorusGeometry(0.255, 0.022, 4, seg, Math.PI * 1.05), 0, 0.3, 0.17, -0.5, 0, -Math.PI * 0.025);
    const tip = P('Plume', hood.g, 0, 0.42, -0.2); tip.put(hc, new THREE.ConeGeometry(0.12, 0.34, s2), 0, -0.05, -0.12, -1.9);
    head.put(M0.hair, S(0.1, s2), -0.11, 0.39, 0.2, 0, 0, 0, 1.3, 0.6, 0.6).put(M0.hair, S(0.1, s2), 0.1, 0.4, 0.2, 0, 0, 0, 1.2, 0.6, 0.6);
    if (L >= 5) hood.put(M0.gold, new THREE.TorusGeometry(0.29, 0.03, 4, seg), 0, 0.36, 0.0, Math.PI / 2 - 0.3); }
  // arms
  const arm = (sd) => { const A = P(sd > 0 ? 'Arm_R' : 'Arm_L', torso.g, sd * 0.24, 0.27, 0); A.put(M.blue, CY(0.065, 0.06, 0.18, s2), 0, -0.08, 0);
    if (L >= 2) A.put(M.silver, S(0.1, s2), sd * 0.02, 0, 0, 0, 0, 0, 1.1, 0.8, 1.1); if (L >= 4) A.put(M.gold, CY(0.105, 0.105, 0.025, s2), sd * 0.02, -0.035, 0, 0, 0, sd * 0.2);
    const F = P(sd > 0 ? 'Forearm_R' : 'Forearm_L', A.g, 0, -0.17, 0); F.put(M.silver, CY(0.062, 0.058, 0.15, s2), 0, -0.07, 0); if (L >= 3) F.put(M.gold, CY(0.066, 0.066, 0.025, s2), 0, -0.13, 0);
    const H = P(sd > 0 ? 'Hand_R' : 'Hand_L', F.g, 0, -0.16, 0); H.put(M.skin, S(0.06, s2), 0, -0.02, 0); return H; };
  const hr = arm(1), hl = arm(-1);
  if (kind === 'spearman') {
  // spear (in the right hand, pointing up)
  const spear = P('Spear', hr.g, 0, -0.02, 0.02), len = 1.75; spear.put(M.wood, CY(0.022, 0.022, len, 6), 0, len * 0.42, 0).put(L >= 4 ? M.gold : M.steel, new THREE.ConeGeometry(0.055, 0.22, 4), 0, len * 0.92 + 0.08, 0, 0, Math.PI / 4).put(M.gold, CY(0.035, 0.03, 0.06, 6), 0, len * 0.92 - 0.06, 0);
  if (L >= 3) spear.put(M.purple, BX(0.02, 0.12, 0.1), 0, len * 0.92 - 0.14, 0.05);
  } else if ((kind === 'swordsman' || kind === 'cavalry')) { // sword in the right hand, pointing up and a little forward
    const sw = P('Sword', hr.g, 0, -0.03, 0.02), bl = L >= 3 ? 0.68 : 0.6; sw.put(M0.leather, CY(0.025, 0.025, 0.12, 6), 0, 0.02, 0).put(M0.gold, BX(0.2, 0.035, 0.05), 0, 0.1, 0).put(M0.gold, S(0.035, 6), 0, -0.05, 0)
      .put(L >= 5 ? M0.gold : M0.steel, BX(0.07, bl, 0.018), 0, 0.12 + bl / 2, 0).put(L >= 5 ? M0.gold : M0.steel, new THREE.ConeGeometry(0.05, 0.1, 4), 0, 0.12 + bl + 0.04, 0, 0, Math.PI / 4, 0, 1, 1, 0.36);
    if (L >= 4) sw.put(M0.purple, S(0.03, 6), 0, 0.1, 0.03);
  } else { // the bow in the left hand (bulging forward), a quiver of purple-feathered arrows on the back
    const bow = P('Bow', hl.g, 0, -0.02, 0.03), R = 0.34, arc = 2.3, bowM = L >= 3 ? M0.gold : M0.wood;
    const tg = new THREE.TorusGeometry(R, 0.022, 4, lod ? 8 : 12, arc); tg.rotateZ(-arc / 2); tg.translate(-R, 0, 0); tg.rotateY(-Math.PI / 2); bow.put(bowM, tg);
    bow.put(M0.white, CY(0.006, 0.006, 2 * R * Math.sin(arc / 2), 3), 0, 0, R * (Math.cos(arc / 2) - 1)).put(M0.leather, CY(0.03, 0.03, 0.09, 6), 0, 0, 0);
    const q = P('Quiver', torso.g, 0.06, 0.16, -0.2); q.put(M0.leather, CY(0.065, 0.055, 0.36, s2), 0, 0, 0, -0.35, 0, 0.35); if (L >= 3) q.put(M0.gold, CY(0.07, 0.07, 0.03, s2), 0, 0.15, -0.05, -0.35, 0, 0.35);
    for (const [x, z] of [[-0.03, 0], [0.03, 0.01], [0, -0.03]]) q.put(M0.wood, CY(0.008, 0.008, 0.2, 3), x - 0.07, 0.25, z - 0.08, -0.35, 0, 0.35).put(M0.purple, BX(0.04, 0.07, 0.01), x - 0.11, 0.35, z - 0.12, -0.35, 0, 0.35);
    torso.put(M0.leather, BX(0.05, 0.42, 0.03), 0, 0.18, 0.2, 0, 0, 0.6); // the quiver strap
  }
  if (!archer) { // shield (left hand, facing forward)
  const sh = P('Shield', hl.g, -0.02, -0.02, 0.09), sw = L >= 3 ? 0.36 : 0.3, sh2 = L >= 3 ? 0.44 : 0.38;
  const shape = new THREE.Shape(); shape.moveTo(-sw / 2, sh2 * 0.35); shape.lineTo(sw / 2, sh2 * 0.35); shape.lineTo(sw / 2, -sh2 * 0.05); shape.quadraticCurveTo(sw / 2, -sh2 * 0.45, 0, -sh2 * 0.62); shape.quadraticCurveTo(-sw / 2, -sh2 * 0.45, -sw / 2, -sh2 * 0.05); shape.closePath();
  const sg = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false, curveSegments: lod ? 3 : 5 }); sh.put(M.purple, sg, 0, 0, -0.025);
  const rim = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false, curveSegments: lod ? 3 : 5 }); sh.put(L >= 2 ? M.gold : M.silver, rim, 0, 0, -0.045, 0, 0, 0, 1.12, 1.1, 1);
  if ((kind === 'swordsman' || kind === 'cavalry')) { sh.put(M.gold, BX(0.16, 0.05, 0.02), 0, -0.02, 0.035); for (const x of [-0.06, 0, 0.06]) sh.put(M.gold, new THREE.ConeGeometry(0.03, x ? 0.08 : 0.1, 4), x, x ? 0.04 : 0.05, 0.035, 0, Math.PI / 4, 0, 1, 1, 0.3); } // a gold crown
  else { // a simple fleur-de-lis: a pointed leaf and two side leaves (gold)
  sh.put(M.gold, new THREE.ConeGeometry(0.05, 0.17, 4), 0, 0.04, 0.035, 0, Math.PI / 4, 0, 1, 1, 0.3).put(M.gold, S(0.035, 6), -0.06, -0.01, 0.035, 0, 0, 0, 1.3, 1, 0.4).put(M.gold, S(0.035, 6), 0.06, -0.01, 0.035, 0, 0, 0, 1.3, 1, 0.4).put(M.gold, BX(0.14, 0.03, 0.02), 0, -0.05, 0.035); } }
  if (o.parts) return { root, parts };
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
function infantryClips(root, kind = 'spearman') {
  const c = [];
  c.push(clip(root, 'Idle', 2.2, { Hips: { p: [[0, [0, 0, 0]], [0.5, [0, -0.012, 0]]] }, Torso: { r: [[0, [0, 0, 0]], [0.5, [0.03, 0, 0]]] }, Head: { r: [[0, [0, 0.05, 0]], [0.5, [0.03, -0.05, 0]]] }, Arm_R: { r: [[0, [0, 0, 0.12]], [0.5, [0.04, 0, 0.1]]] }, Arm_L: { r: [[0, [-0.3, 0, -0.2]], [0.5, [-0.26, 0, -0.22]]] }, Forearm_L: { r: [[0, [-0.6, 0, 0]]] }, Cape: { r: [[0, [0.05, 0, 0]], [0.5, [0.12, 0, 0]]] }, Plume: { r: [[0, [0, 0, 0]], [0.5, [0.08, 0, 0]]] } }));
  const walk = (name, dur, a, lean, bob) => clip(root, name, dur, { Hips: { p: [[0, [0, 0, 0]], [0.25, [0, bob, 0]], [0.5, [0, 0, 0]], [0.75, [0, bob, 0]]] }, Torso: { r: [[0, [lean, 0.08, 0]], [0.5, [lean, -0.08, 0]]] },
    Leg_L: { r: swing(a) }, Leg_R: { r: swing(a, 0.5) }, Shin_L: { r: [[0, [0.1, 0, 0]], [0.25, [a * 0.9, 0, 0]], [0.5, [0.1, 0, 0]], [0.75, [0.2, 0, 0]]] }, Shin_R: { r: [[0, [0.1, 0, 0]], [0.25, [0.2, 0, 0]], [0.5, [0.1, 0, 0]], [0.75, [a * 0.9, 0, 0]]] },
    Arm_R: { r: [[0, [-a * 0.3, 0, 0.12]], [0.5, [a * 0.3, 0, 0.12]]] }, Arm_L: { r: [[0, [-0.3 + a * 0.2, 0, -0.2]], [0.5, [-0.3 - a * 0.2, 0, -0.2]]] }, Forearm_L: { r: [[0, [-0.6, 0, 0]]] }, Cape: { r: [[0, [0.25 + lean, 0, 0]], [0.5, [0.35 + lean, 0, 0]]] }, Plume: { r: [[0, [0.15, 0, 0]], [0.5, [0.25, 0, 0]]] } });
  c.push(walk('Walk', 0.9, 0.5, 0.04, 0.025)); c.push(walk('Run', 0.56, 0.85, 0.16, 0.05));
  if (kind === 'spearman') c.push(clip(root, 'Attack', 0.8, { Torso: { r: [[0, [0, 0, 0]], [0.3, [0, -0.35, 0]], [0.55, [0.15, 0.3, 0]], [1, [0, 0, 0]]] }, Arm_R: { r: [[0, [0, 0, 0.12]], [0.3, [-0.9, 0, 0.3]], [0.55, [-1.45, 0, 0.05]], [1, [0, 0, 0.12]]] }, Forearm_R: { r: [[0, [0, 0, 0]], [0.3, [-0.4, 0, 0]], [0.55, [0, 0, 0]], [1, [0, 0, 0]]] },
    Hand_R: { r: [[0, [0, 0, 0]], [0.3, [2.5, 0, 0]], [0.55, [3.0, 0, 0]], [1, [0, 0, 0]]] }, Leg_R: { r: [[0, [0, 0, 0]], [0.55, [0.35, 0, 0]], [1, [0, 0, 0]]] }, Leg_L: { r: [[0, [0, 0, 0]], [0.55, [-0.3, 0, 0]], [1, [0, 0, 0]]] }, Arm_L: { r: [[0, [-0.3, 0, -0.2]], [1, [-0.3, 0, -0.2]]] } }, false));
  else if ((kind === 'swordsman' || kind === 'cavalry')) c.push(clip(root, 'Attack', 0.7, { Torso: { r: [[0, [0, 0, 0]], [0.35, [0, 0.45, 0]], [0.6, [0.2, -0.4, 0]], [1, [0, 0, 0]]] }, Arm_R: { r: [[0, [0, 0, 0.12]], [0.35, [-2.6, 0, 0.5]], [0.6, [-0.7, 0, -0.3]], [1, [0, 0, 0.12]]] },
    Forearm_R: { r: [[0, [0, 0, 0]], [0.35, [-0.5, 0, 0]], [0.6, [-0.2, 0, 0]], [1, [0, 0, 0]]] }, Hand_R: { r: [[0, [0, 0, 0]], [0.35, [0.3, 0, 0]], [0.6, [0.9, 0, 0]], [1, [0, 0, 0]]] }, Leg_L: { r: [[0, [0, 0, 0]], [0.6, [-0.35, 0, 0]], [1, [0, 0, 0]]] }, Leg_R: { r: [[0, [0, 0, 0]], [0.6, [0.3, 0, 0]], [1, [0, 0, 0]]] }, Arm_L: { r: [[0, [-0.3, 0, -0.2]], [0.6, [-0.6, 0, -0.4]], [1, [-0.3, 0, -0.2]]] } }, false));
  else { // the archer: aim (bow up, string pulled), shoot (release), a bow swing up close
    const aimL = [-1.45, 0.25, 0], handL = [1.45, 0, 0], armR = [-1.35, -0.55, 0], foreR = [-1.6, 0, 0];
    c.push(clip(root, 'Aim', 0.6, { Arm_L: { r: [[0, [-0.3, 0, -0.2]], [0.6, aimL], [1, aimL]] }, Forearm_L: { r: [[0, [-0.6, 0, 0]], [0.6, [0, 0, 0]], [1, [0, 0, 0]]] }, Hand_L: { r: [[0, [0, 0, 0]], [0.6, handL], [1, handL]] }, Arm_R: { r: [[0, [0, 0, 0.12]], [0.6, armR], [1, armR]] }, Forearm_R: { r: [[0, [0, 0, 0]], [0.6, foreR], [1, foreR]] }, Torso: { r: [[0, [0, 0, 0]], [0.6, [0, 0.35, 0]], [1, [0, 0.35, 0]]] }, Head: { r: [[0, [0, 0, 0]], [0.6, [0, -0.3, 0]], [1, [0, -0.3, 0]]] } }, false));
    c.push(clip(root, 'Shoot', 0.7, { Arm_L: { r: [[0, aimL], [0.2, aimL], [0.5, [-1.5, 0.25, 0]], [1, [-0.3, 0, -0.2]]] }, Forearm_L: { r: [[0, [0, 0, 0]], [0.5, [0, 0, 0]], [1, [-0.6, 0, 0]]] }, Hand_L: { r: [[0, handL], [0.5, handL], [1, [0, 0, 0]]] }, Arm_R: { r: [[0, armR], [0.2, [-1.45, -0.8, 0]], [0.32, [-1.2, -1.3, 0.3]], [1, [0, 0, 0.12]]] }, Forearm_R: { r: [[0, foreR], [0.2, [-1.8, 0, 0]], [0.32, [-0.4, 0, 0]], [1, [0, 0, 0]]] }, Torso: { r: [[0, [0, 0.35, 0]], [0.32, [-0.06, 0.4, 0]], [1, [0, 0, 0]]] }, Head: { r: [[0, [0, -0.3, 0]], [0.5, [0, -0.3, 0]], [1, [0, 0, 0]]] } }, false));
    c.push(clip(root, 'Attack', 0.7, { Torso: { r: [[0, [0, 0, 0]], [0.35, [0, -0.5, 0]], [0.6, [0.15, 0.4, 0]], [1, [0, 0, 0]]] }, Arm_L: { r: [[0, [-0.3, 0, -0.2]], [0.35, [-1.0, 0, -1.0]], [0.6, [-1.3, 0, 0.4]], [1, [-0.3, 0, -0.2]]] }, Hand_L: { r: [[0, [0, 0, 0]], [0.6, [0.8, 0, 0]], [1, [0, 0, 0]]] }, Leg_L: { r: [[0, [0, 0, 0]], [0.6, [-0.35, 0, 0]], [1, [0, 0, 0]]] } }, false)); }
  c.push(clip(root, 'Defend', 0.6, { Hips: { p: [[0, [0, 0, 0]], [0.5, [0, -0.05, 0]], [1, [0, -0.05, 0]]] }, Arm_L: { r: [[0, [-0.3, 0, -0.2]], [0.5, [-1.5, 0.5, 0.25]], [1, [-1.5, 0.5, 0.25]]] }, Forearm_L: { r: [[0, [-0.6, 0, 0]], [0.5, [-0.1, 0, 0]], [1, [-0.1, 0, 0]]] }, Hand_L: { r: [[0, [0, 0, 0]], [0.5, [1.55, 0, 0]], [1, [1.55, 0, 0]]] }, Torso: { r: [[0, [0, 0, 0]], [0.5, [0.15, 0, 0]], [1, [0.15, 0, 0]]] }, Leg_L: { r: [[0, [0, 0, 0]], [0.5, [-0.3, 0, 0]], [1, [-0.3, 0, 0]]] }, Shin_L: { r: [[0, [0, 0, 0]], [0.5, [0.4, 0, 0]], [1, [0.4, 0, 0]]] } }, false));
  c.push(clip(root, 'Hit', 0.45, { Torso: { r: [[0, [0, 0, 0]], [0.3, [-0.35, 0, 0.1]], [1, [0, 0, 0]]] }, Head: { r: [[0, [0, 0, 0]], [0.3, [-0.3, 0, 0]], [1, [0, 0, 0]]] }, Hips: { p: [[0, [0, 0, 0]], [0.3, [0, 0, -0.06]], [1, [0, 0, 0]]] } }, false));
  c.push(clip(root, 'Victory', 1.4, { Hips: { p: [[0, [0, 0, 0]], [0.3, [0, 0.22, 0]], [0.55, [0, 0, 0]], [0.8, [0, 0.12, 0]], [1, [0, 0, 0]]] }, Arm_R: { r: [[0, [0, 0, 0.12]], [0.3, [-2.9, 0, 0.15]], [0.8, [-2.9, 0, 0.15]], [1, [0, 0, 0.12]]] }, Hand_R: { r: [[0, [0, 0, 0]], [0.3, [2.9, 0, 0]], [0.8, [2.9, 0, 0]], [1, [0, 0, 0]]] }, Arm_L: { r: [[0, [-0.3, 0, -0.2]], [0.3, [0, 0, -1.1]], [0.8, [0, 0, -1.1]], [1, [-0.3, 0, -0.2]]] }, Head: { r: [[0, [0, 0, 0]], [0.3, [-0.2, 0, 0]], [0.8, [-0.2, 0, 0]], [1, [0, 0, 0]]] }, Leg_L: { r: [[0, [0, 0, 0]], [0.3, [-0.4, 0, 0]], [0.55, [0, 0, 0]]] }, Shin_L: { r: [[0, [0, 0, 0]], [0.3, [0.7, 0, 0]], [0.55, [0, 0, 0]]] } }, false));
  c.push(clip(root, 'Die', 1.3, { Hips: { r: [[0, [0, 0, 0]], [0.35, [-0.3, 0, 0]], [0.8, [-1.45, 0, 0.05]], [1, [-1.5, 0, 0.05]]], p: [[0, [0, 0, 0]], [0.35, [0, -0.08, -0.05]], [0.8, [0, -0.32, -0.25]], [1, [0, -0.33, -0.27]]] }, Arm_R: { r: [[0, [0, 0, 0.12]], [0.8, [-0.3, 0, 1.2]], [1, [-0.3, 0, 1.3]]] }, Arm_L: { r: [[0, [-0.3, 0, -0.2]], [0.8, [-0.3, 0, -1.2]], [1, [-0.3, 0, -1.3]]] }, Head: { r: [[0, [0, 0, 0]], [0.8, [-0.4, 0.3, 0]], [1, [-0.4, 0.4, 0]]] }, Leg_L: { r: [[0, [0, 0, 0]], [0.8, [0.6, 0, 0]]] }, Shin_L: { r: [[0, [0, 0, 0]], [0.8, [0.5, 0, 0]]] } }, false));
  return c;
}
export function buildUnit(type, level = 1, o = {}) {
  const L = Math.max(1, Math.min(UNIT_LEVELS, level | 0)), lod = o.lod || 0;
  if (type === 'cavalry') { const root = cavalry(L, lod), clips = cavalryClips(root); root.userData.clips = clips; return { root, clips }; }
  if (type === 'catapult') { const root = catapult(L, lod), clips = catapultClips(root); root.userData.clips = clips; return { root, clips }; }
  if (!NAMES[type]) return null;
  const root = soldier(type, L, lod), clips = infantryClips(root, type); root.userData.clips = clips; return { root, clips };
}
// ---------- the catapult (a siege machine: wooden frame on 4 wheels, a throwing arm with a stone, banner, crest) ----------
// Front (+Z) is where the stone flies. Bones: Frame → Wheel_FL/FR/BL/BR (spin around their own z, the node turned so z = the axle),
// Arm → Bucket → Stone, Banner, Shield. 2 draw calls like the soldiers. Length about 2.4 m.
function catapult(L, lod) {
  const M = C(), seg = lod ? 8 : 12, s2 = lod ? 6 : 8, root = new THREE.Group(); root.name = 'Catapult_Root'; root.userData.level = L;
  const parts = [], P = (n, parent, x, y, z) => { const p = new Part(n, parent, x, y, z); parts.push(p); return p; };
  const wood = L >= 3 ? mat('Wood_Light', '#c9893f', { r: 0.8 }) : M.wood, trim = L >= 2 ? M.gold : M.iron, W = 0.62, Lz = 1.1, wr = 0.34;
  const frame = P('Frame', null, 0, wr + 0.06, 0);
  for (const sd of [-1, 1]) { frame.put(wood, BX(0.16, 0.16, 2.3), sd * W, 0, 0).put(trim, BX(0.18, 0.04, 0.2), sd * W, 0.1, Lz - 0.1).put(trim, BX(0.18, 0.04, 0.2), sd * W, 0.1, -Lz + 0.1);
    frame.put(wood, BX(0.14, 1.05, 0.14), sd * W, 0.55, -0.15, -0.28).put(wood, BX(0.12, 0.85, 0.12), sd * W, 0.45, 0.42, 0.5); // the uprights and braces
    for (const z of [-0.85, 0.85]) frame.put(trim, S(0.05, 6), sd * (W + 0.09), 0, z); }
  frame.put(wood, BX(2 * W + 0.16, 0.14, 0.16), 0, 0, Lz - 0.1).put(wood, BX(2 * W + 0.16, 0.14, 0.16), 0, 0, -Lz + 0.1).put(wood, BX(2 * W + 0.1, 0.14, 0.14), 0, 1.0, -0.38);
  frame.put(wood, BX(2 * W - 0.1, 0.06, 1.6), 0, 0.08, 0); // the floor boards
  frame.put(M.iron, CY(0.05, 0.05, 2 * W + 0.5, s2), 0, 0, 0.85, 0, 0, Math.PI / 2).put(M.iron, CY(0.05, 0.05, 2 * W + 0.5, s2), 0, 0, -0.85, 0, 0, Math.PI / 2); // axles
  frame.put(M.leather, CY(0.05, 0.05, 2 * W - 0.2, s2), 0, 0.35, -0.55, 0, 0, Math.PI / 2); // the rope drum
  for (let k = 0; k < 4; k++) frame.put(mat('Rope', '#d9b77a', { r: 0.95 }), new THREE.TorusGeometry(0.06, 0.018, 4, 8), -0.3 + k * 0.2, 0.35, -0.55, 0, Math.PI / 2);
  // ammo box with stones (level 2+)
  if (L >= 2) { frame.put(M.leather, BX(0.5, 0.26, 0.4), 0, 0.24, -0.92); for (const [x, z] of [[-0.12, -0.9], [0.1, -0.95], [0, -0.85]]) frame.put(M.stone, new THREE.DodecahedronGeometry(0.11, 0), x, 0.42, z); }
  // wheels
  for (const [n, x, z] of [['Wheel_FL', -1, 0.85], ['Wheel_FR', 1, 0.85], ['Wheel_BL', -1, -0.85], ['Wheel_BR', 1, -0.85]]) { const w = P(n, frame.g, x * (W + 0.17), 0, z); w.g.rotation.y = Math.PI / 2;
    w.put(wood, CY(wr, wr, 0.13, seg), 0, 0, 0, Math.PI / 2).put(trim, new THREE.TorusGeometry(wr, 0.035, 4, seg), 0, 0, 0).put(M.iron, CY(0.08, 0.08, 0.18, s2), 0, 0, 0, Math.PI / 2);
    for (let k = 0; k < 3; k++) w.put(M.wood, BX(0.05, 2 * wr - 0.08, 0.05), 0, 0, 0.07, 0, 0, (k * Math.PI) / 3); }
  // the throwing arm (pivot on the front cross beam), bucket with the stone
  const arm = P('Arm', frame.g, 0, 1.0, -0.38); arm.g.rotation.x = -0.35; arm.put(wood, BX(0.14, 0.12, 1.6), 0, 0, -0.55).put(trim, BX(0.17, 0.15, 0.06), 0, 0, -0.2).put(trim, BX(0.17, 0.15, 0.06), 0, 0, -0.9);
  const bucket = P('Bucket', arm.g, 0, 0.04, -1.38); bucket.put(trim, new THREE.SphereGeometry(0.22, seg, s2 >> 1, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0, 0.14, 0).put(wood, CY(0.23, 0.23, 0.04, seg), 0, 0.14, 0);
  const stone = P('Stone', bucket.g, 0, 0.24, 0); stone.put(M.stone, new THREE.DodecahedronGeometry(0.2, lod ? 0 : 1), 0, 0, 0);
  // the crest shield on the front and banners
  const sh = P('Shield', frame.g, 0, 0.42, Lz + 0.02); const shape = new THREE.Shape(); shape.moveTo(-0.24, 0.2); shape.lineTo(0.24, 0.2); shape.lineTo(0.24, -0.02); shape.quadraticCurveTo(0.24, -0.26, 0, -0.36); shape.quadraticCurveTo(-0.24, -0.26, -0.24, -0.02); shape.closePath();
  sh.put(M.purple, new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false, curveSegments: 4 })).put(M.gold, new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false, curveSegments: 4 }), 0, 0, -0.02, 0, 0, 0, 1.12, 1.1, 1);
  sh.put(M.gold, BX(0.2, 0.06, 0.02), 0, -0.04, 0.05); for (const x of [-0.07, 0, 0.07]) sh.put(M.gold, new THREE.ConeGeometry(0.035, x ? 0.09 : 0.12, 4), x, x ? 0.03 : 0.04, 0.05, 0, Math.PI / 4, 0, 1, 1, 0.3);
  if (L >= 3) { const bn = P('Banner', frame.g, -W, 1.15, -0.22); bn.put(M.gold, CY(0.02, 0.02, 0.9, 6), 0, 0.3, 0).put(M.purple, BX(0.03, 0.4, 0.3), 0, 0.5, 0.16).put(M.gold, BX(0.035, 0.08, 0.12), 0, 0.52, 0.16); }
  if (L >= 4) { const bn = P('Banner_2', frame.g, W, 1.15, -0.22); bn.put(M.gold, CY(0.02, 0.02, 0.9, 6), 0, 0.3, 0).put(M.purple, BX(0.03, 0.4, 0.3), 0, 0.5, 0.16).put(M.gold, BX(0.035, 0.08, 0.12), 0, 0.52, 0.16); }
  if (L >= 5) for (const sd of [-1, 1]) frame.put(M.purple, BX(0.03, 0.22, 1.6), sd * (W + 0.09), 0.16, 0).put(M.gold, BX(0.035, 0.03, 1.6), sd * (W + 0.09), 0.28, 0); // royal side cloths
  return skin(root, parts);
}
function catapultClips(root) {
  const c = [], A0 = [-0.35, 0, 0], spin = (n) => ({ r: [[0, [0, 0, 0]], [0.25, [0, 0, -Math.PI / 2]], [0.5, [0, 0, -Math.PI]], [0.75, [0, 0, -Math.PI * 1.5]], [1, [0, 0, -Math.PI * 2]]] });
  const B = { Banner: { r: [[0, [0, 0, 0]], [0.5, [0, 0.25, 0]]] }, Banner_2: { r: [[0, [0, 0.1, 0]], [0.5, [0, -0.2, 0]]] } };
  c.push(clip(root, 'Idle', 2.4, { ...B, Arm: { r: [[0, A0], [0.5, [-0.38, 0, 0]]] } }));
  const mv = clip(root, 'Move', 1.0, { ...B, Wheel_FL: spin(), Wheel_FR: spin(), Wheel_BL: spin(), Wheel_BR: spin(), Frame: { p: [[0, [0, 0, 0]], [0.25, [0, 0.025, 0]], [0.5, [0, 0, 0]], [0.75, [0, 0.025, 0]]] }, Arm: { r: [[0, A0], [0.5, [-0.4, 0, 0]]] } });
  for (const t of mv.tracks) if (/Wheel/.test(t.name)) { const v = t.values; for (let k = 0; k < v.length; k += 4) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, -Math.PI * 2 * (t.times[k / 4] / 1.0), 'XYZ')); v[k] = q.x; v[k + 1] = q.y; v[k + 2] = q.z; v[k + 3] = q.w; } } // keep the wheel's quarter turn
  c.push(mv);
  c.push(clip(root, 'Load', 1.0, { Arm: { r: [[0, A0], [0.6, [-0.95, 0, 0]], [1, [-0.95, 0, 0]]] }, Stone: { p: [[0, [0, 0.6, 0]], [0.5, [0, 0.6, 0]], [0.8, [0, 0, 0]], [1, [0, 0, 0]]] } }, false));
  c.push(clip(root, 'Aim', 0.8, { Frame: { r: [[0, [0, 0, 0]], [0.5, [0, 0.12, 0]], [1, [0, 0, 0]]] }, Arm: { r: [[0, [-0.95, 0, 0]], [1, [-0.95, 0, 0]]] } }, false));
  c.push(clip(root, 'Fire', 0.9, { Arm: { r: [[0, [-0.95, 0, 0]], [0.18, [1.25, 0, 0]], [0.3, [1.05, 0, 0]], [1, A0]] }, Stone: { p: [[0, [0, 0, 0]], [0.18, [0, 0, 0]], [0.4, [0, 1.6, 2.2]], [0.55, [0, 2.2, 4.5]], [0.56, [0, -40, 0]], [1, [0, -40, 0]]] }, Frame: { r: [[0, [0, 0, 0]], [0.22, [-0.06, 0, 0]], [0.4, [0.03, 0, 0]], [0.6, [0, 0, 0]]] } }, false));
  c.push(clip(root, 'Reload', 1.2, { Arm: { r: [[0, A0], [0.6, [-0.95, 0, 0]], [1, A0]] }, Stone: { p: [[0, [0, -40, 0]], [0.55, [0, -40, 0]], [0.56, [0, 0.6, 0]], [0.8, [0, 0, 0]], [1, [0, 0, 0]]] } }, false));
  c.push(clip(root, 'Hit', 0.5, { Frame: { r: [[0, [0, 0, 0]], [0.25, [0.06, 0, 0.08]], [0.5, [-0.04, 0, -0.05]], [1, [0, 0, 0]]] } }, false));
  c.push(clip(root, 'Die', 1.4, { Frame: { r: [[0, [0, 0, 0]], [0.5, [0, 0, 0.12]], [1, [0.05, 0, 0.32]]], p: [[0, [0, 0, 0]], [1, [0, -0.12, 0]]] }, Arm: { r: [[0, A0], [0.5, [0.4, 0, 0.3]], [1, [0.9, 0, 0.5]]] }, Wheel_FR: { p: [[0, [0, 0, 0]], [0.5, [0.3, 0.05, 0]], [1, [0.55, -0.2, 0.1]]] }, Stone: { p: [[0, [0, 0, 0]], [0.6, [0.3, -0.2, 0.4]], [1, [0.6, -0.9, 0.8]]] } }, false));
  return c;
}
export function triangles(obj) { let n = 0; obj.traverse((o) => { if (o.isMesh) { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return n; }
export function drawCalls(obj) { let n = 0; obj.traverse((o) => { if (o.isMesh) n++; }); return n; }
export function unitCollision(type) { const g = new THREE.Group(); g.name = type + '_Collision'; const m = new THREE.MeshBasicMaterial({ color: '#ff00ff', wireframe: true }); const b = type === 'catapult' ? new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.5, 2.4), m) : new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.4, 8), m); b.position.y = type === 'catapult' ? 0.75 : 0.7; b.name = 'COL_Body'; g.add(b); return g; }

// ---------- the cavalry: a horse and its rider (the swordsman's body, sitting) in ONE skeleton ----------
// Horse bones: Horse_Body → Horse_Neck → Horse_Head, Horse_Tail, Horse_Leg_FL/FR/BL/BR → Horse_Shin_* ; Saddle → the rider's Hips.
// About 2.1 m tall with the rider, 1.9 m long, facing +Z.
function cavalry(L, lod) {
  const M = C(), seg = lod ? 7 : 10, s2 = lod ? 5 : 7, root = new THREE.Group(); root.name = 'Cavalry_Root'; root.userData.level = L;
  const coat = mat('Horse_Coat', '#f3eee6', { r: 0.8 }), mane = L >= 5 ? M.gold : M.purple, hoof = mat('Hoof', '#5a4a3c', { r: 0.7 }), cloth = M.purple, trim = L >= 2 ? M.gold : M.leather;
  const parts = [], P = (n, parent, x, y, z) => { const p = new Part(n, parent, x, y, z); parts.push(p); return p; };
  const body = P('Horse_Body', null, 0, 0.8, 0);
  body.put(coat, CY(0.27, 0.27, 0.95, seg), 0, 0, 0, Math.PI / 2).put(coat, S(0.29, seg), 0, 0, 0.45).put(coat, S(0.28, seg), 0, 0.02, -0.46);
  // saddle cloth (caparison) and saddle
  body.put(cloth, CY(0.3, 0.3, 0.55, seg), 0, 0.0, -0.02, Math.PI / 2, 0, 0, 1, 1, 0.96); if (L >= 3) { body.put(M.gold, CY(0.305, 0.305, 0.05, seg), 0, 0, 0.26, Math.PI / 2).put(M.gold, CY(0.305, 0.305, 0.05, seg), 0, 0, -0.3, Math.PI / 2); }
  if (L >= 4) for (const sd of [-1, 1]) body.put(M.gold, BX(0.03, 0.12, 0.1), sd * 0.3, -0.02, 0, 0, 0, 0).put(M.gold, BX(0.035, 0.05, 0.16), sd * 0.3, -0.02, 0, 0, 0, Math.PI / 4);
  body.put(M.leather, BX(0.3, 0.08, 0.36), 0, 0.27, -0.02).put(M.leather, BX(0.3, 0.12, 0.06), 0, 0.31, -0.2).put(trim, BX(0.31, 0.03, 0.37), 0, 0.31, -0.02);
  const neck = P('Horse_Neck', body.g, 0, 0.1, 0.52); neck.put(coat, CY(0.14, 0.2, 0.44, s2), 0, 0.15, 0.14, 0.85); neck.put(mane, BX(0.07, 0.4, 0.13), 0, 0.22, 0.04, 0.85); if (L >= 3) neck.put(M.gold, CY(0.17, 0.19, 0.05, s2), 0, 0.04, 0.03, 0.85);
  const head = P('Horse_Head', neck.g, 0, 0.32, 0.32); head.g.rotation.x = 0.35; head.put(coat, BX(0.2, 0.22, 0.26), 0, 0, 0).put(coat, BX(0.17, 0.16, 0.24), 0, -0.05, 0.2).put(hoof, BX(0.15, 0.05, 0.05), 0, -0.1, 0.32);
  for (const sd of [-1, 1]) head.put(M.eye, S(0.03, 6), sd * 0.1, 0.04, 0.05).put(coat, new THREE.ConeGeometry(0.04, 0.12, 4), sd * 0.06, 0.15, -0.06);
  head.put(mane, BX(0.06, 0.1, 0.18), 0, 0.12, -0.06); if (L >= 2) head.put(M.leather, BX(0.22, 0.03, 0.03), 0, -0.04, 0.16).put(trim, S(0.025, 6), 0.11, -0.04, 0.16).put(trim, S(0.025, 6), -0.11, -0.04, 0.16);
  if (L >= 4) head.put(M.silver, BX(0.12, 0.1, 0.24), 0, 0.08, 0.12, -0.25).put(M.gold, new THREE.ConeGeometry(0.03, 0.1, 4), 0, 0.17, 0.08, -0.4); // the head armour (chanfron) with a little spike
  if (L >= 5) head.put(M.purple, S(0.05, 6), 0, 0.24, 0.02);
  const tail = P('Horse_Tail', body.g, 0, 0.1, -0.7); tail.put(mane, CY(0.05, 0.09, 0.5, s2), 0, -0.22, -0.08, -0.4);
  for (const [n, x, z] of [['FL', -1, 1], ['FR', 1, 1], ['BL', -1, -1], ['BR', 1, -1]]) { const leg = P('Horse_Leg_' + n, body.g, x * 0.15, -0.12, z * 0.42); leg.put(coat, CY(0.1, 0.075, 0.3, s2), 0, -0.15, 0);
    const shin = P('Horse_Shin_' + n, leg.g, 0, -0.3, 0); shin.put(coat, CY(0.07, 0.062, 0.28, s2), 0, -0.14, 0).put(hoof, CY(0.075, 0.08, 0.07, s2), 0, -0.31, 0); if (L >= 3) shin.put(cloth, CY(0.075, 0.075, 0.06, s2), 0, -0.24, 0); }
  // the rider (the swordsman's body) sitting on the saddle
  const R = soldier('cavalry', L, lod, { parts: true }), saddle = P('Saddle', body.g, 0, 0.33, -0.05);
  const hips = R.parts[0]; hips.g.position.set(0, 0.08, 0); saddle.g.add(hips.g);
  for (const sd of ['L', 'R']) { const leg = R.parts.find((p) => p.g.name === 'Leg_' + sd), shin = R.parts.find((p) => p.g.name === 'Shin_' + sd); leg.g.rotation.set(-1.35, 0, sd === 'L' ? 0.55 : -0.55); shin.g.rotation.set(1.5, 0, 0); }
  parts.push(...R.parts); root.userData.rider = true;
  return skin(root, parts);
}
function cavalryClips(root) {
  const c = [], leg = (n, a, ph) => ({ r: [0, 0.25, 0.5, 0.75].map((t) => [t, [Math.sin((t + ph) * Math.PI * 2) * a, 0, 0]]) }), shin = (a, ph) => ({ r: [0, 0.25, 0.5, 0.75].map((t) => [t, [Math.max(0, Math.sin((t + ph + 0.25) * Math.PI * 2)) * a, 0, 0]]) });
  const tail = { r: [[0, [0, 0.2, 0]], [0.5, [0, -0.2, 0]]] }, riderIdle = { Arm_R: { r: [[0, [-0.3, 0, 0.12]], [0.5, [-0.35, 0, 0.12]]] }, Arm_L: { r: [[0, [-0.5, 0, -0.2]]] }, Forearm_L: { r: [[0, [-0.6, 0, 0]]] }, Cape: { r: [[0, [0.3, 0, 0]], [0.5, [0.4, 0, 0]]] } };
  const horseIdle = { Horse_Neck: { r: [[0, [0, 0, 0]], [0.5, [0.06, 0, 0]]] }, Horse_Head: { r: [[0, [0, 0, 0]], [0.5, [0.08, 0.06, 0]]] }, Horse_Tail: tail, Horse_Body: { p: [[0, [0, 0, 0]], [0.5, [0, 0.01, 0]]] } };
  const walk = (a, b) => ({ Horse_Leg_FL: leg('', a, 0), Horse_Leg_BR: leg('', a, 0.05), Horse_Leg_FR: leg('', a, 0.5), Horse_Leg_BL: leg('', a, 0.55), Horse_Shin_FL: shin(a * 1.2, 0), Horse_Shin_FR: shin(a * 1.2, 0.5), Horse_Shin_BL: shin(-a, 0.55), Horse_Shin_BR: shin(-a, 0.05), Horse_Body: { p: [[0, [0, 0, 0]], [0.25, [0, b, 0]], [0.5, [0, 0, 0]], [0.75, [0, b, 0]]] }, Horse_Neck: { r: [[0, [0.05, 0, 0]], [0.25, [-0.05, 0, 0]], [0.5, [0.05, 0, 0]], [0.75, [-0.05, 0, 0]]] }, Horse_Tail: tail });
  const gallop = { Horse_Leg_FL: leg('', 0.75, 0), Horse_Leg_FR: leg('', 0.75, 0.1), Horse_Leg_BL: leg('', 0.7, 0.5), Horse_Leg_BR: leg('', 0.7, 0.6), Horse_Shin_FL: shin(0.9, 0), Horse_Shin_FR: shin(0.9, 0.1), Horse_Shin_BL: shin(-0.6, 0.5), Horse_Shin_BR: shin(-0.6, 0.6), Horse_Body: { r: [[0, [0.12, 0, 0]], [0.5, [-0.12, 0, 0]]], p: [[0, [0, 0, 0]], [0.25, [0, 0.08, 0]], [0.5, [0, 0, 0]], [0.75, [0, 0.05, 0]]] }, Horse_Neck: { r: [[0, [-0.15, 0, 0]], [0.5, [0.15, 0, 0]]] }, Horse_Tail: { r: [[0, [-0.4, 0, 0]], [0.5, [-0.6, 0, 0]]] } };
  c.push(clip(root, 'Horse_Idle', 2.4, horseIdle)); c.push(clip(root, 'Horse_Walk', 1.0, walk(0.4, 0.02))); c.push(clip(root, 'Horse_Run', 0.55, gallop));
  c.push(clip(root, 'Idle', 2.4, { ...horseIdle, ...riderIdle })); c.push(clip(root, 'Walk', 1.0, { ...walk(0.4, 0.02), ...riderIdle, Torso: { r: [[0, [0.03, 0, 0]], [0.5, [-0.03, 0, 0]]] } }));
  c.push(clip(root, 'Run', 0.55, { ...gallop, ...riderIdle, Torso: { r: [[0, [0.25, 0, 0]], [0.5, [0.15, 0, 0]]] }, Cape: { r: [[0, [0.9, 0, 0]], [0.5, [1.1, 0, 0]]] }, Plume: { r: [[0, [0.4, 0, 0]], [0.5, [0.55, 0, 0]]] } }));
  const strike = { Torso: { r: [[0, [0, 0, 0]], [0.35, [0, 0.5, 0]], [0.6, [0.25, -0.45, 0]], [1, [0, 0, 0]]] }, Arm_R: { r: [[0, [-0.3, 0, 0.12]], [0.35, [-2.6, 0, 0.5]], [0.6, [-0.7, 0, -0.3]], [1, [-0.3, 0, 0.12]]] }, Hand_R: { r: [[0, [0, 0, 0]], [0.6, [0.9, 0, 0]], [1, [0, 0, 0]]] }, Arm_L: { r: [[0, [-0.5, 0, -0.2]]] }, Horse_Body: { r: [[0, [0, 0, 0]], [0.35, [-0.12, 0, 0]], [0.6, [0.06, 0, 0]], [1, [0, 0, 0]]] }, Horse_Neck: { r: [[0, [0, 0, 0]], [0.35, [-0.3, 0, 0]], [1, [0, 0, 0]]] }, Horse_Leg_FL: { r: [[0, [0, 0, 0]], [0.35, [-0.6, 0, 0]], [0.6, [0, 0, 0]]] }, Horse_Leg_FR: { r: [[0, [0, 0, 0]], [0.35, [-0.4, 0, 0]], [0.6, [0, 0, 0]]] } };
  c.push(clip(root, 'Mounted_Attack', 0.8, strike, false)); c.push(clip(root, 'Attack', 0.8, strike, false));
  c.push(clip(root, 'Defend', 0.6, { Arm_L: { r: [[0, [-0.5, 0, -0.2]], [0.5, [-1.5, 0.5, 0.25]], [1, [-1.5, 0.5, 0.25]]] }, Forearm_L: { r: [[0, [-0.6, 0, 0]], [0.5, [-0.1, 0, 0]], [1, [-0.1, 0, 0]]] }, Hand_L: { r: [[0, [0, 0, 0]], [0.5, [1.55, 0, 0]], [1, [1.55, 0, 0]]] }, Horse_Head: { r: [[0, [0, 0, 0]], [0.5, [0.25, 0, 0]], [1, [0.25, 0, 0]]] } }, false));
  c.push(clip(root, 'Hit', 0.5, { Horse_Body: { r: [[0, [0, 0, 0]], [0.3, [0, 0, 0.08]], [1, [0, 0, 0]]] }, Torso: { r: [[0, [0, 0, 0]], [0.3, [-0.35, 0, 0.1]], [1, [0, 0, 0]]] }, Horse_Head: { r: [[0, [0, 0, 0]], [0.3, [-0.35, 0, 0]], [1, [0, 0, 0]]] } }, false));
  c.push(clip(root, 'Victory', 1.6, { Horse_Body: { r: [[0, [0, 0, 0]], [0.35, [-0.55, 0, 0]], [0.7, [-0.55, 0, 0]], [1, [0, 0, 0]]], p: [[0, [0, 0, 0]], [0.35, [0, 0.25, -0.25]], [0.7, [0, 0.25, -0.25]], [1, [0, 0, 0]]] }, Horse_Leg_FL: { r: [[0, [0, 0, 0]], [0.35, [-1.0, 0, 0]], [0.5, [-0.4, 0, 0]], [0.7, [-1.0, 0, 0]], [1, [0, 0, 0]]] }, Horse_Leg_FR: { r: [[0, [0, 0, 0]], [0.35, [-0.5, 0, 0]], [0.5, [-1.1, 0, 0]], [0.7, [-0.5, 0, 0]], [1, [0, 0, 0]]] }, Horse_Shin_FL: { r: [[0, [0, 0, 0]], [0.35, [1.2, 0, 0]], [1, [0, 0, 0]]] }, Horse_Shin_FR: { r: [[0, [0, 0, 0]], [0.35, [1.2, 0, 0]], [1, [0, 0, 0]]] }, Horse_Leg_BL: { r: [[0, [0, 0, 0]], [0.35, [0.5, 0, 0]], [0.7, [0.5, 0, 0]], [1, [0, 0, 0]]] }, Horse_Leg_BR: { r: [[0, [0, 0, 0]], [0.35, [0.5, 0, 0]], [0.7, [0.5, 0, 0]], [1, [0, 0, 0]]] }, Torso: { r: [[0, [0, 0, 0]], [0.35, [0.45, 0, 0]], [0.7, [0.45, 0, 0]], [1, [0, 0, 0]]] }, Arm_R: { r: [[0, [-0.3, 0, 0.12]], [0.35, [-2.9, 0, 0.15]], [0.7, [-2.9, 0, 0.15]], [1, [-0.3, 0, 0.12]]] }, Horse_Neck: { r: [[0, [0, 0, 0]], [0.35, [0.4, 0, 0]], [0.7, [0.4, 0, 0]], [1, [0, 0, 0]]] } }, false));
  c.push(clip(root, 'Die', 1.5, { Horse_Body: { r: [[0, [0, 0, 0]], [0.4, [0.15, 0, 0.2]], [0.85, [0.1, 0, 1.45]], [1, [0.1, 0, 1.5]]], p: [[0, [0, 0, 0]], [0.4, [0, -0.15, 0]], [0.85, [0.1, -0.62, 0]], [1, [0.1, -0.65, 0]]] }, Horse_Neck: { r: [[0, [0, 0, 0]], [0.85, [0.4, 0, 0]], [1, [0.45, 0, 0]]] }, Horse_Leg_FL: { r: [[0, [0, 0, 0]], [0.85, [-0.5, 0, 0]]] }, Horse_Leg_BL: { r: [[0, [0, 0, 0]], [0.85, [0.5, 0, 0]]] }, Torso: { r: [[0, [0, 0, 0]], [0.85, [-0.6, 0, -0.3]], [1, [-0.6, 0, -0.35]]] }, Arm_R: { r: [[0, [-0.3, 0, 0.12]], [0.85, [-0.3, 0, 1.2]]] }, Head: { r: [[0, [0, 0, 0]], [0.85, [-0.4, 0.3, 0]]] } }, false));
  return c;
}
