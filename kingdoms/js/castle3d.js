// LOLO WORLDS — the Royal Castle, a real 3D model built from the owner's Castle Model Sheet (Dec 2026).
// buildCastle(level 1–5, { lod, merge }) returns a THREE.Group called Castle_Root with named parts:
// Main_Tower, Main_Dome, Side_Tower_01..04, Small_Towers, Outer_Walls, Wall_Corners, Main_Gate, Gate_Doors, Stairs,
// Windows, Banners, Torches, Lion_Statues, Castle_Base (+ Decor). Size: 11.4 × 11.4 units (the castle's 6×6 tiles,
// 2 m each, with a small margin), pivot at the centre of the base, front (gate) facing +Z, same scale for every level,
// so an upgrade never moves the castle. Moving parts are their own nodes: flags/banners (Flag_Wave, Castle_Idle),
// the two gate doors (Gate_Open / Gate_Close), torch flames (Torch_Flame) and the window glass (Window_Glow).
// g.userData.anim(t) plays them (the game calls it every frame); g.userData.gate(true/false) opens / closes the gate.
// lod 0 = full detail (≤ 12k triangles, the castle budget in assets/ASSETS.md), lod 1 = light version for slow phones.
import * as THREE from 'three';
import { mergeGeometries } from './lib/utils/BufferGeometryUtils.js';

export const CASTLE_LEVELS = 5;
// the game's castle has 3 levels (data/buildings.js, unchanged): its levels show model levels 1, 3 and 5
export const GAME_TO_MODEL = { 1: 1, 2: 3, 3: 5 };

const MATS = {};
// cloth + gold of one flag or banner in ONE mesh (vertex colours), so each moving flag costs one draw call
const tint = (geo, hex) => { const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) { a[k * 3] = c.r; a[k * 3 + 1] = c.g; a[k * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!geo.index) geo.setIndex([...Array(n).keys()]); return geo; };
const at = (geo, x, y, z, rx = 0, ry = 0, rz = 0, sz = 1) => geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, sz)));
const mat = (name, color, o = {}) => MATS[name] || (MATS[name] = Object.assign(new THREE.MeshStandardMaterial({ color, roughness: o.r != null ? o.r : 0.82, metalness: o.m || 0, emissive: o.e || '#000000', emissiveIntensity: o.ei != null ? o.ei : 1, flatShading: !!o.flat }), { name }));
const M = () => ({
  stone: mat('Stone', '#f3e3c8'), stone2: mat('Stone_Dark', '#c7a98c'), pave: mat('Paving', '#e2cfb0'), purple: mat('Roof_Purple', '#8d42e6', { r: 0.6 }), purple2: mat('Purple_Deep', '#6526c4', { r: 0.6 }),
  gold: mat('Gold', '#ffc53a', { r: 0.32, m: 0.65 }), wood: mat('Wood', '#8a5a2e'), door: mat('Door_Purple', '#7a35d0', { r: 0.55 }), cloth: mat('Banner_Cloth', '#7c3ee0', { r: 0.9 }),
  glass: mat('Window_Glow', '#ffcf6a', { e: '#ffae2e', ei: 0.9, r: 0.4 }), flame: mat('Torch_Flame', '#ffb21a', { e: '#ff7a00', ei: 1.6, r: 0.5 }), grass: mat('Grass', '#6cc24a'), leaf: mat('Leaf', '#3f9a3c'),
  pink: mat('Flower_Pink', '#ff7ac8'), rock: mat('Rock', '#a9a3a0', { flat: true }), teal: mat('Jewel_Teal', '#2fd6c6', { r: 0.25, m: 0.3 }), red: mat('Jewel_Red', '#ff3b5c', { r: 0.25, m: 0.3 }), carpet: mat('Carpet', '#9b3fe0'), mix: (() => { const m = mat('Banner_Mixed', '#ffffff', { r: 0.7 }); m.vertexColors = true; return m; })(),
});

class Kit {
  constructor(seg) { this.seg = seg; this.parts = {}; this.nodes = {}; }
  put(part, m, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]); geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); const P = this.parts[part] || (this.parts[part] = {}); (P[m.name] || (P[m.name] = { m, g: [] })).g.push(geo); return geo; }
  box(part, m, w, h, d, x, y, z, ry = 0) { return this.put(part, m, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ry); }
  cyl(part, m, rt, rb, h, x, y, z, seg = this.seg) { return this.put(part, m, new THREE.CylinderGeometry(rt, rb, h, seg), x, y + h / 2, z); }
  cone(part, m, r, h, x, y, z, seg = this.seg) { return this.put(part, m, new THREE.ConeGeometry(r, h, seg), x, y + h / 2, z); }
  dome(part, m, r, x, y, z, seg = this.seg) { return this.put(part, m, new THREE.SphereGeometry(r, seg, Math.max(3, seg >> 1), 0, Math.PI * 2, 0, Math.PI / 2), x, y, z); }
  ball(part, m, r, x, y, z, seg = Math.max(6, this.seg >> 1)) { return this.put(part, m, new THREE.SphereGeometry(r, seg, Math.max(3, seg >> 1)), x, y, z); }
  ring(part, m, R, tube, x, y, z, rx = Math.PI / 2, arc = Math.PI * 2, seg = this.seg) { return this.put(part, m, new THREE.TorusGeometry(R, tube, 4, seg, arc), x, y, z, 0, rx); }
  node(part, name, obj) { (this.nodes[part] || (this.nodes[part] = [])).push(obj); obj.name = name; return obj; }
}

export function buildCastle(level = 5, o = {}) {
  const L = Math.max(1, Math.min(CASTLE_LEVELS, level | 0)), lod = o.lod || 0, seg = lod ? 6 : 12, K = new Kit(seg), C = M();
  const flags = [], banners = [], flames = [], doors = [];
  const y0 = 0.5, yc = 0.95, E = 4.3, wh = L === 1 ? 1.6 : 2.1, th = L === 1 ? 2.7 : L < 4 ? 3.4 : 3.8, tr = L === 1 ? 0.92 : 1.0;
  // ---------- Castle_Base: stone plinth, grass ring, paved courtyard ----------
  K.box('Castle_Base', C.stone2, 11.4, 0.38, 11.4, 0, 0, 0); K.box('Castle_Base', C.grass, 11.1, 0.12, 11.1, 0, 0.38, 0);
  K.box('Castle_Base', C.pave, 9.2, yc - y0, 9.2, 0, y0, 0);
  // ---------- Outer_Walls (with a gap for the gate) + merlons ----------
  const span = 2 * E - 2 * tr, gw = L >= 4 ? 2.3 : 2.0, mStep = L === 1 ? 0.9 : 0.62, mW = 0.34;
  const wall = (x0, x1, z, along) => { const len = x1 - x0, cx = (x0 + x1) / 2; if (len <= 0.05) return; if (along === 'x') K.box('Outer_Walls', C.stone, len, wh, 0.5, cx, yc, z); else K.box('Outer_Walls', C.stone, 0.5, wh, len, z, yc, cx);
    K.box('Outer_Walls', C.stone2, along === 'x' ? len : 0.62, 0.14, along === 'x' ? 0.62 : len, along === 'x' ? cx : z, yc + wh - 0.14, along === 'x' ? z : cx);
    const n = Math.max(1, Math.floor(len / mStep)); for (let k = 0; k < n; k++) { const p = x0 + (k + 0.5) * (len / n); if (along === 'x') K.box('Outer_Walls', C.stone, mW, 0.34, 0.5, p, yc + wh, z); else K.box('Outer_Walls', C.stone, 0.5, 0.34, mW, z, yc + wh, p); } };
  wall(-E + tr, E - tr, -E, 'x'); wall(-E + tr, E - tr, -E, 'z'); wall(-E + tr, E - tr, E, 'z'); wall(-E + tr, -gw / 2 - 0.35, E, 'x'); wall(gw / 2 + 0.35, E - tr, E, 'x');
  // ---------- Wall_Corners + Side_Tower_01..04 ----------
  const corner = [[-E, E], [E, E], [E, -E], [-E, -E]];
  corner.forEach(([x, z], k) => { const P = `Side_Tower_0${k + 1}`;
    K.cyl('Wall_Corners', C.stone2, tr + 0.18, tr + 0.25, 0.4, x, yc, z); K.cyl(P, C.stone, tr, tr + 0.06, th, x, yc + 0.4, z);
    const top = yc + 0.4 + th; K.cyl(P, L >= 3 ? C.gold : C.stone2, tr + 0.16, tr + 0.12, 0.26, x, top, z);
    if (L === 1) { for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2; K.box(P, C.stone, 0.32, 0.34, 0.32, x + Math.cos(t) * (tr - 0.05), top + 0.26, z + Math.sin(t) * (tr - 0.05), -t); } }
    else { K.cone(P, C.purple, tr + 0.3, 2.3, x, top + 0.26, z); if (L >= 3) K.ring(P, C.gold, tr + 0.22, 0.07, x, top + 0.42, z); K.ball(P, C.gold, 0.14, x, top + 2.62, z); flags.push(flag(K, C, P, x, top + 2.6, z, 1.1, k)); }
    // windows facing out
    const ox = Math.sign(x), oz = Math.sign(z), wy = yc + 0.4 + th * 0.55; window_(K, C, x + ox * tr * 0.72, wy, z + oz * tr * 0.72, Math.atan2(ox, oz), L >= 3);
    if (L >= 3) window_(K, C, x + ox * tr * 0.72, wy - 1.0, z + oz * tr * 0.72, Math.atan2(ox, oz), L >= 3);
    if (L >= 3) flames.push(torch(K, C, x + ox * 0.0, top + 0.26, z + (oz > 0 ? tr + 0.05 : -tr - 0.05), seg));
  });
  // ---------- Main_Tower (the keep) ----------
  const kz = -0.9, kw = 4.4, kd = 3.6, kh = L === 1 ? 2.8 : L === 2 ? 3.3 : 3.6, ktop = yc + kh;
  K.box('Main_Tower', C.stone, kw, kh, kd, 0, yc, kz); K.box('Main_Tower', C.stone2, kw + 0.3, 0.16, kd + 0.3, 0, ktop - 0.16, kz);
  if (L <= 2) { for (let k = 0; k < 7; k++) { const x = -kw / 2 + 0.25 + k * ((kw - 0.5) / 6); K.box('Main_Tower', C.stone, 0.34, 0.36, 0.34, x, ktop, kz + kd / 2 - 0.1); K.box('Main_Tower', C.stone, 0.34, 0.36, 0.34, x, ktop, kz - kd / 2 + 0.1); } }
  const wrow = L === 1 ? [-0.9, 0.9] : [-1.4, 0, 1.4]; for (const x of wrow) window_(K, C, x, yc + kh * 0.62, kz + kd / 2 + 0.02, 0, L >= 3);
  if (L >= 2) for (const x of [-1.4, 1.4]) window_(K, C, x, yc + kh * 0.25, kz + kd / 2 + 0.02, 0, L >= 3);
  K.box('Main_Tower', C.door, 1.0, 1.3, 0.1, 0, yc, kz + kd / 2 + 0.03); if (L >= 3) K.ring('Main_Tower', C.gold, 0.52, 0.06, 0, yc + 1.3, kz + kd / 2 + 0.08, 0, Math.PI);
  // ---------- Main_Dome: round tower + purple dome + gold bands (+ crown at level 5) ----------
  if (L >= 3) { const dy = ktop, r = 1.7; K.cyl('Main_Tower', C.stone, r, r + 0.05, 2.3, 0, dy, kz); K.cyl('Main_Tower', C.gold, r + 0.14, r + 0.1, 0.22, 0, dy + 2.3, kz);
    for (let a = 0; a < 4; a++) { const t = (a / 4) * Math.PI * 2 + Math.PI / 4; window_(K, C, Math.sin(t) * (r - 0.02), dy + 1.0, kz + Math.cos(t) * (r - 0.02), t, true); }
    K.dome('Main_Dome', C.purple, r + 0.18, 0, dy + 2.52, kz); K.ring('Main_Dome', C.gold, r + 0.16, 0.08, 0, dy + 2.56, kz); K.ring('Main_Dome', C.gold, (r + 0.18) * 0.72, 0.06, 0, dy + 2.52 + (r + 0.18) * 0.7, kz);
    for (let a = 0; a < 6; a++) { const t = (a / 6) * Math.PI * 2; K.ball('Main_Dome', a % 2 ? C.teal : C.red, 0.12, Math.sin(t) * (r + 0.24), dy + 2.64, kz + Math.cos(t) * (r + 0.24)); }
    const cy = dy + 2.52 + r + 0.1; if (L >= 5) { K.cyl('Main_Dome', C.gold, 0.55, 0.45, 0.32, 0, cy - 0.12, kz); for (let a = 0; a < 5; a++) { const t = (a / 5) * Math.PI * 2; K.cone('Main_Dome', C.gold, 0.13, 0.42, Math.sin(t) * 0.48, cy + 0.2, kz + Math.cos(t) * 0.48, 6); K.ball('Main_Dome', C.red, 0.07, Math.sin(t) * 0.5, cy + 0.08, kz + Math.cos(t) * 0.5); } K.ball('Main_Dome', C.teal, 0.16, 0, cy + 0.36, kz); flags.push(flag(K, C, 'Main_Dome', 0, cy + 0.5, kz, 1.4, 7)); }
    else { K.cone('Main_Dome', C.gold, 0.18, 0.7, 0, cy - 0.1, kz, 8); flags.push(flag(K, C, 'Main_Dome', 0, cy + 0.6, kz, 1.3, 7)); } }
  // ---------- Small_Towers ----------
  const small = (x, z, r, h, y = yc, fl = true) => { K.cyl('Small_Towers', C.stone, r, r + 0.04, h, x, y, z); K.cyl('Small_Towers', L >= 3 ? C.gold : C.stone2, r + 0.1, r + 0.08, 0.16, x, y + h, z); K.cone('Small_Towers', C.purple, r + 0.18, 1.4, x, y + h + 0.16, z); if (fl) flags.push(flag(K, C, 'Small_Towers', x, y + h + 1.5, z, 0.8, flags.length)); };
  if (L >= 2) { small(-2.3, -E, 0.55, wh + 0.9); small(2.3, -E, 0.55, wh + 0.9); }
  if (L >= 4) { small(-gw / 2 - 0.55, E, 0.6, wh + 1.3); small(gw / 2 + 0.55, E, 0.6, wh + 1.3); }
  if (L >= 5) for (const [x, z] of [[-1.95, kz - 1.55], [1.95, kz - 1.55], [-1.95, kz + 1.55], [1.95, kz + 1.55]]) small(x, z, 0.38, 1.1, ktop, z > kz);
  // ---------- Main_Gate (arch) + Gate_Doors ----------
  const gh = L >= 4 ? 2.5 : 2.1, gx = gw / 2 + 0.18, frame = L >= 4 ? C.gold : C.stone2;
  K.box('Main_Gate', frame, 0.36, gh, 0.62, -gx, yc, E); K.box('Main_Gate', frame, 0.36, gh, 0.62, gx, yc, E);
  K.ring('Main_Gate', frame, gw / 2 + 0.18, 0.18, 0, yc + gh, E + 0.1, 0, Math.PI);
  K.box('Main_Gate', C.stone, gw + 0.7, wh + 0.6 - gh, 0.5, 0, yc + gh + gw / 2 - 0.2, E); // the wall above the arch
  if (L >= 4) { K.box('Main_Gate', C.purple2, 0.8, 0.9, 0.12, 0, yc + gh + gw / 2 + 0.05, E + 0.3); K.box('Main_Gate', C.gold, 0.92, 1.02, 0.08, 0, yc + gh + gw / 2 - 0.01, E + 0.25); K.cone('Main_Gate', C.gold, 0.12, 0.3, 0, yc + gh + gw / 2 + 1.0, E + 0.3, 6); }
  const dw = gw / 2 - 0.02, dh = gh + gw / 2 * 0.55, dm = L >= 4 ? C.door : C.wood;
  for (const s of [-1, 1]) { const pivot = new THREE.Group(); pivot.position.set(s * gw / 2, yc, E + 0.12); const dg = new THREE.BoxGeometry(dw, dh, 0.14); dg.translate(-s * dw / 2, dh / 2, 0); const d = new THREE.Mesh(dg, dm); d.name = s < 0 ? 'Door_L_Mesh' : 'Door_R_Mesh'; pivot.add(d);
    if (L >= 4) for (const h of [0.5, 1.2, 1.9]) { const st = new THREE.Mesh(new THREE.BoxGeometry(dw * 0.86, 0.06, 0.05), C.gold); st.position.set(-s * dw / 2, h, 0.09); pivot.add(st); }
    pivot.userData.s = s; doors.push(K.node('Gate_Doors', s < 0 ? 'Door_L' : 'Door_R', pivot)); }
  // ---------- Stairs ----------
  const sw = L >= 4 ? 2.8 : 2.3; for (let k = 0; k < 3; k++) { const h = (yc - y0) * (3 - k) / 3; K.box('Stairs', C.stone2, sw, h, 0.36, 0, y0, E + 0.42 + k * 0.36); }
  if (L >= 5) for (let k = 0; k < 3; k++) { const h = (yc - y0) * (3 - k) / 3; K.box('Stairs', C.carpet, 1.1, 0.03, 0.37, 0, y0 + h, E + 0.42 + k * 0.36); }
  if (L >= 3) for (const s of [-1, 1]) K.box('Stairs', C.stone, 0.3, yc - y0 + 0.25, 1.1, s * (sw / 2 + 0.15), y0, E + 0.78);
  // ---------- Lion_Statues ----------
  if (L >= 4) for (const s of [-1, 1]) { const x = s * (sw / 2 + 0.62), z = E + 0.85; K.box('Lion_Statues', C.stone2, 0.7, 0.32, 0.8, x, y0, z); K.box('Lion_Statues', C.gold, 0.42, 0.4, 0.62, x, y0 + 0.32, z - 0.04);
    K.ball('Lion_Statues', C.gold, 0.27, x, y0 + 0.86, z + 0.18); K.ball('Lion_Statues', C.gold, 0.19, x, y0 + 0.88, z + 0.38); K.ball('Lion_Statues', C.gold, 0.08, x - 0.12, y0 + 1.05, z + 0.4); K.ball('Lion_Statues', C.gold, 0.08, x + 0.12, y0 + 1.05, z + 0.4);
    for (const f of [-1, 1]) K.box('Lion_Statues', C.gold, 0.12, 0.34, 0.14, x + f * 0.14, y0 + 0.32, z + 0.32); }
  // ---------- Torches at the gate (+ the keep at level 5) ----------
  for (const s of [-1, 1]) flames.push(torch(K, C, s * (gx + 0.05), yc + gh + 0.05, E + 0.38, seg));
  if (L >= 5) for (const s of [-1, 1]) flames.push(torch(K, C, s * (kw / 2 + 0.05), ktop, kz + kd / 2 + 0.05, seg));
  // ---------- Banners (hanging cloth) ----------
  const hang = (x, y, z, ry, h = 1.6) => banners.push(banner(K, C, x, y, z, ry, h, banners.length));
  if (L >= 1) hang(0, yc + kh - 0.25, kz + kd / 2 + 0.06, 0, 1.3);
  if (L >= 2) for (const s of [-1, 1]) hang(s * 0.75, yc + kh - 0.25, kz + kd / 2 + 0.06, 0, 1.3);
  if (L >= 3) for (const s of [-1, 1]) hang(s * (gx + 1.0), yc + wh - 0.12, E + 0.27, 0, 1.5);
  if (L >= 5) for (const [x, z] of corner.slice(0, 2)) hang(x, yc + 0.4 + th - 0.2, z + tr + 0.03, 0, 1.6);
  // ---------- Decor: bushes, flowers, small trees and rocks on the grass ring ----------
  if (!lod) { const bush = (x, z, r = 0.32) => { K.ball('Decor', C.leaf, r, x, y0 + r * 0.6, z); }; const flower = (x, z) => { K.ball('Decor', C.leaf, 0.18, x, y0 + 0.1, z); for (const [a, b] of [[0.1, 0], [-0.08, 0.08], [0, -0.1]]) K.ball('Decor', C.pink, 0.07, x + a, y0 + 0.24, z + b, 6); };
    const tree = (x, z) => { K.cyl('Decor', C.wood, 0.1, 0.12, 0.5, x, y0, z, 6); K.cone('Decor', C.leaf, 0.55, 1.0, x, y0 + 0.45, z, 8); K.cone('Decor', C.leaf, 0.42, 0.8, x, y0 + 1.05, z, 8); };
    for (const s of [-1, 1]) { bush(s * 3.1, 5.15); flower(s * 2.4, 5.25); flower(s * 3.8, 5.3); tree(s * 5.15, -1.2); tree(s * 5.15, 1.6); bush(s * 5.2, 3.0, 0.28); flower(s * 5.25, -3.0); }
    if (L >= 3) for (const s of [-1, 1]) { bush(s * 1.2, -5.2); flower(s * 3.2, -5.25); }
    for (const [x, z] of [[-5.15, 5.05], [5.1, -5.15]]) K.put('Decor', C.rock, new THREE.DodecahedronGeometry(0.3, 0), x, y0 + 0.15, z); }
  // ---------- put it together ----------
  return assemble(K, { L, lod, merge: o.merge !== false, flags, banners, flames, doors, C });
}
function window_(K, C, x, y, z, ry, framed) { if (framed) K.put('Windows', C.gold, new THREE.BoxGeometry(0.42, 0.62, 0.06), x, y, z, ry); K.put('Windows', C.glass, new THREE.BoxGeometry(0.3, 0.5, 0.08), x + Math.sin(ry) * 0.02, y, z + Math.cos(ry) * 0.02, ry); }
function flag(K, C, part, x, y, z, s, k) { K.cyl('Banners', C.gold, 0.035, 0.035, 0.9 * s, x, y - 0.25, z, 6); const p = new THREE.Group(); p.position.set(x, y + 0.6 * s, z);
  const cl = tint(new THREE.BoxGeometry(0.62 * s, 0.36 * s, 0.03), '#7c3ee0'); cl.translate(0.31 * s, -0.18 * s, 0); const em = tint(at(new THREE.BoxGeometry(0.16 * s, 0.1 * s, 0.04), 0.3 * s, -0.18 * s, 0), '#ffc53a');
  const m = new THREE.Mesh(mergeGeometries([cl, em], false), C.mix); m.name = 'Flag_Cloth'; p.add(m); p.userData.ry = 0.6 + (k % 3) * 0.35; p.rotation.y = p.userData.ry; return K.node('Banners', 'Flag_' + String(k + 1).padStart(2, '0'), p); }
function banner(K, C, x, y, z, ry, h, k) { const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = ry; K.box('Banners', C.gold, 0.8, 0.08, 0.08, x, y - 0.04, z, ry);
  const P = '#7c3ee0', G = '#ffc53a', parts = [tint(at(new THREE.BoxGeometry(0.62, h, 0.05), 0, -h / 2, 0), P), tint(at(new THREE.BoxGeometry(0.3, 0.14, 0.04), 0, -h * 0.38, 0.04), G), tint(at(new THREE.ConeGeometry(0.31, 0.3, 4), 0, -h - 0.1, 0, Math.PI, Math.PI / 4, 0, 0.12), P)];
  for (const a of [-0.11, 0, 0.11]) parts.push(tint(at(new THREE.ConeGeometry(0.05, 0.12, 4), a, -h * 0.38 + 0.12, 0.04), G));
  const m = new THREE.Mesh(mergeGeometries(parts, false), C.mix); m.name = 'Banner_Cloth'; p.add(m); return K.node('Banners', 'Banner_' + String(k + 1).padStart(2, '0'), p); }
function torch(K, C, x, y, z, seg) { K.cyl('Torches', C.gold, 0.05, 0.07, 0.32, x, y, z, 6); K.put('Torches', C.gold, new THREE.CylinderGeometry(0.22, 0.1, 0.18, Math.min(seg, 8)), x, y + 0.41, z); const f = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.44, 6), C.flame); f.geometry.translate(0, 0.22, 0); f.position.set(x, y + 0.48, z); return K.node('Torches', 'Torch_Flame_' + Math.round((x + 9) * 10) + '_' + Math.round((z + 9) * 10), f); }

function assemble(K, S) {
  const root = new THREE.Group(); root.name = 'Castle_Root'; root.userData.level = S.L; const order = ['Castle_Base', 'Outer_Walls', 'Wall_Corners', 'Side_Tower_01', 'Side_Tower_02', 'Side_Tower_03', 'Side_Tower_04', 'Main_Tower', 'Main_Dome', 'Small_Towers', 'Main_Gate', 'Gate_Doors', 'Stairs', 'Windows', 'Banners', 'Torches', 'Lion_Statues', 'Decor'];
  const groups = {}; for (const n of order) { const g = new THREE.Group(); g.name = n; groups[n] = g; root.add(g); }
  const all = {};
  for (const [part, mats] of Object.entries(K.parts)) for (const { m, g } of Object.values(mats)) {
    if (S.merge && part !== 'Windows') { (all[m.name] || (all[m.name] = { m, g: [] })).g.push(...g); continue; } // the game: one mesh per material for everything that does not move
    const mesh = new THREE.Mesh(mergeGeometries(g, false), m); mesh.name = `${part}_${m.name}`; groups[part].add(mesh);
  }
  if (S.merge) { const st = new THREE.Group(); st.name = 'Castle_Static'; groups.Castle_Base.add(st); for (const { m, g } of Object.values(all)) { const mesh = new THREE.Mesh(mergeGeometries(g, false), m); mesh.name = 'Static_' + m.name; st.add(mesh); } }
  for (const [part, list] of Object.entries(K.nodes)) for (const n of list) groups[part].add(n);
  for (const n of order) if (!groups[n].children.length) groups[n].userData.empty = true;
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // animations (game side)
  const ud = root.userData; ud.flags = S.flags; ud.banners = S.banners; ud.flames = S.flames; ud.doors = S.doors; ud.gateWant = 0; ud.gateNow = 0; ud.gate = (open) => { ud.gateWant = open ? 1 : 0; };
  const glass = S.C.glass;
  ud.anim = (t) => {
    const dt = Math.min(0.25, Math.max(0, t - (ud.lastT == null ? t : ud.lastT))); ud.lastT = t; ud.gateNow += (ud.gateWant - ud.gateNow) * Math.min(1, dt * 3.5); /* about one second, at any frame rate */ for (const d of S.doors) d.rotation.y = d.userData.s * -ud.gateNow * 1.45;            // Gate_Open / Gate_Close
    S.flames.forEach((f, k) => { const a = Math.sin(t * 11 + k * 1.7) * 0.5 + Math.sin(t * 17.3 + k) * 0.5; f.scale.set(1 + a * 0.08, 1 + a * 0.22, 1 + a * 0.08); }); // Torch_Flame
    S.banners.forEach((b, k) => { b.rotation.x = Math.sin(t * 1.6 + k * 0.9) * 0.06; });                                                 // Castle_Idle
    glass.emissiveIntensity = 0.75 + Math.sin(t * 1.3) * 0.25; S.C.flame.emissiveIntensity = 1.4 + Math.sin(t * 9) * 0.25;            // Window_Glow
  }; // Flag_Wave: the flags are in userData.flags with userData.ry, the game's building loop waves them
  return root;
}
export function triangles(obj) { let n = 0; obj.traverse((o) => { if (o.isMesh) { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return n; }
export function drawCalls(obj) { let n = 0; obj.traverse((o) => { if (o.isMesh) n++; }); return n; }
// a simple collision shape: the plinth, the four walls and the keep (boxes only)
export function castleCollision(level = 5) { const g = new THREE.Group(); g.name = 'Castle_Collision'; const m = new THREE.MeshBasicMaterial({ color: '#ff00ff', wireframe: true }); const add = (n, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); b.name = n; g.add(b); };
  add('COL_Base', 11.4, 0.95, 11.4, 0, 0, 0); const wh = level === 1 ? 1.6 : 2.1; add('COL_Wall_Back', 9.6, wh, 1, 0, 0.95, -4.3); add('COL_Wall_Left', 1, wh, 9.6, -4.3, 0.95, 0); add('COL_Wall_Right', 1, wh, 9.6, 4.3, 0.95, 0); add('COL_Keep', 4.4, level >= 3 ? 6.5 : 3, 3.6, 0, 0.95, -1.15); return g; }
