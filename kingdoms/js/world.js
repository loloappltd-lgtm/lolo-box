// LOLO KINGDOMS — WorldManager: the isometric desert map as a tile grid (terrain, blocking, rendering).
// Terrain: sand, grass (oasis fields), water (oasis lake + river), rock (mountains), tree (forest).
import * as THREE from 'three';
import { loadModel, instanceModel, ASSETS } from './models.js';
import { mergeGeometries as mergeGeo } from './lib/utils/BufferGeometryUtils.js';

export const N = 56, T = 2; // tiles per side, tile size in world units
export const tileToWorld = (i, j) => [(i - N / 2) * T + T / 2, (j - N / 2) * T + T / 2];
export const worldToTile = (x, z) => [Math.floor(x / T + N / 2), Math.floor(z / T + N / 2)];
const COL = { gravel: ['#c9a074', '#c39a6e', '#cea67a'], sand: ['#ead0a0', '#e6ca98', '#eed6a8'], grass: ['#5fa23e', '#5a9c3a', '#64a843'], water: ['#2fb4ec'], rock: ['#9c8f7e', '#94877a'], tree: ['#5ea434', '#58a031'] };

export class WorldManager {
  constructor(scene) {
    this.scene = scene; this.root = new THREE.Group(); scene.add(this.root);
    this.ter = new Array(N * N).fill('sand'); this.occ = new Int32Array(N * N).fill(0); // occ: building uid on the tile (0 = free)
    this.gen();
  }
  idx(i, j) { return j * N + i; }
  inside(i, j) { return i >= 0 && j >= 0 && i < N && j < N; }
  terrain(i, j) { return this.inside(i, j) ? this.ter[this.idx(i, j)] : 'out'; }
  // walkable for units: not water/rock/tree and no building
  walkable(i, j) { if (!this.inside(i, j)) return false; const t = this.ter[this.idx(i, j)]; return t !== 'water' && t !== 'rock' && t !== 'tree' && !this.occ[this.idx(i, j)]; }
  gen() {
    let s = 20261129; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const set = (i, j, t) => { if (this.inside(i, j)) this.ter[this.idx(i, j)] = t; };
    const blob = (ci, cj, rad, t, rough = 0.25) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = Math.atan2(j - cj, i - ci), rr = rad * (1 + Math.sin(a * 3 + ci) * rough * 0.6 + Math.cos(a * 5 + cj) * rough * 0.4); if (Math.hypot(i - ci, j - cj) <= rr) set(i, j, t); } };
    // oasis west of the castle: fields, palms, lake and a river running to the map edge
    blob(13, 34, 9.5, 'grass', 0.3); blob(22, 36, 5, 'grass', 0.2); blob(30, 37, 4.5, 'grass', 0.2);
    blob(11, 36, 3.6, 'water', 0.25);
    for (let k = 0; k < 14; k++) { const i = 10 - k * 0.35 | 0, j = 39 + k; set(i, j, 'water'); set(i + 1, j, 'water'); }
    // forest north-east, mountains south-east
    blob(42, 13, 8, 'tree', 0.35); for (let k = 0; k < 40; k++) { const i = 32 + (r() * 22 | 0), j = 4 + (r() * 18 | 0); if (this.terrain(i, j) === 'sand' && r() < 0.35) set(i, j, 'tree'); }
    blob(45, 44, 7, 'rock', 0.35); blob(51, 36, 4, 'rock', 0.3);
    // stony ground around the mountains and a rocky patch in the north-west
    for (const [ci, cj, rad] of [[44, 43, 10], [50, 35, 6.5], [14, 12, 5]]) blob(ci, cj, rad, 'gravel', 0.4);
    blob(45, 44, 7, 'rock', 0.35); blob(51, 36, 4, 'rock', 0.3);
    // a second, smaller oasis in the south with its own pond
    blob(33, 47, 5.5, 'grass', 0.3); blob(33, 47, 2.2, 'water', 0.2);
    // keep the castle area and its surroundings clear
    for (let j = 22; j < 34; j++) for (let i = 22; i < 34; i++) if (this.terrain(i, j) !== 'grass') set(i, j, 'sand');
    this.CASTLE = [25, 25];
    this.render(r);
  }
  render(r) {
    // ground: one mesh of flat tiles with per-tile colours
    const pos = [], col = [], c = new THREE.Color(), TC = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const t = this.ter[this.idx(i, j)], pal = COL[t]; const cc = new THREE.Color(pal[(i * 7 + j * 13) % pal.length]); if (t === 'sand' || t === 'gravel') cc.offsetHSL(0, 0, (r() - 0.5) * 0.025); TC.push(cc); }
    // corner colours average the land tiles around them, so terrain types blend softly instead of hard squares
    const corner = (ci, cj, self) => { const a = new THREE.Color(0, 0, 0); let n = 0; for (const [i, j] of [[ci - 1, cj - 1], [ci, cj - 1], [ci - 1, cj], [ci, cj]]) { if (!this.inside(i, j) || this.ter[this.idx(i, j)] === 'water') continue; a.add(TC[this.idx(i, j)]); n++; } return n ? a.multiplyScalar(1 / n) : self; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const t = this.ter[this.idx(i, j)], [x, z] = tileToWorld(i, j), y = t === 'water' ? -0.35 : 0, h = T / 2, own = TC[this.idx(i, j)];
      const c00 = t === 'water' ? own : corner(i, j, own), c01 = t === 'water' ? own : corner(i, j + 1, own), c11 = t === 'water' ? own : corner(i + 1, j + 1, own), c10 = t === 'water' ? own : corner(i + 1, j, own);
      pos.push(x - h, y, z - h, x - h, y, z + h, x + h, y, z + h, x - h, y, z - h, x + h, y, z + h, x + h, y, z - h);
      for (const q of [c00, c01, c11, c00, c11, c10]) col.push(q.r, q.g, q.b);
    }
    // hand-painted terrain textures (manifest: terrain.sand / terrain.grass). Vertex colours are divided by each texture's
    // average colour, so inside a tile the texture shows as painted and at borders the colours still blend softly.
    const tex = (id) => { const A = ASSETS[id]; if (!A || !A.file) return null; const tx = new THREE.TextureLoader().load(A.file); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return { tx, avg: new THREE.Color(...A.avg.map((v) => v / 255)), rep: A.repeat || 4 }; };
    const TX = { grass: tex('terrain.grass'), other: tex('terrain.sand'), water: null };
    const parts = { grass: { pos: [], col: [], uv: [] }, other: { pos: [], col: [], uv: [] }, water: { pos: [], col: [], uv: [] } };
    for (let q = 0; q < pos.length / 18; q++) { const i = q % N, j = (q / N) | 0, tq = this.ter[this.idx(i, j)], key = tq === 'grass' ? 'grass' : tq === 'water' ? 'water' : 'other', P = parts[key], T2 = TX[key];
      for (let v = 0; v < 6; v++) { const x = pos[q * 18 + v * 3], y = pos[q * 18 + v * 3 + 1], z = pos[q * 18 + v * 3 + 2]; P.pos.push(x, y, z); let r0 = col[q * 18 + v * 3], g0 = col[q * 18 + v * 3 + 1], b0 = col[q * 18 + v * 3 + 2]; if (T2 && y > -0.1) { const a2 = new THREE.Color(T2.avg.r, T2.avg.g, T2.avg.b).convertSRGBToLinear(); r0 = Math.min(1.25, r0 / a2.r); g0 = Math.min(1.25, g0 / a2.g); b0 = Math.min(1.25, b0 / a2.b); } P.col.push(r0, g0, b0); P.uv.push(x / (T2 ? T2.rep : 4), z / (T2 ? T2.rep : 4)); } }
    this.ground = new THREE.Group(); this.root.add(this.ground);
    for (const key in parts) { const P = parts[key]; if (!P.pos.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(P.col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.uv, 2)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: TX[key] ? TX[key].tx : null })); m.receiveShadow = true; this.ground.add(m); }
    // desert beyond the map edge + a water sheet under the lake
    const out = new THREE.Mesh(new THREE.PlaneGeometry(N * T * 4, N * T * 4), new THREE.MeshLambertMaterial({ color: '#dcae64' })); out.rotation.x = -Math.PI / 2; out.position.y = -0.05; this.root.add(out);
    const wat = new THREE.Mesh(new THREE.PlaneGeometry(N * T, N * T), new THREE.MeshLambertMaterial({ color: '#1fa6e6', emissive: '#0a5a96', emissiveIntensity: 0.35, transparent: true, opacity: 0.9 })); wat.rotation.x = -Math.PI / 2; wat.position.y = -0.12; this.root.add(wat); this.water = wat;
    // dunes outside the edge
    const dune = new THREE.MeshLambertMaterial({ color: '#e2b46c' });
    for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2, d = N * T * 0.62 + r() * 18, m = new THREE.Mesh(new THREE.SphereGeometry(8 + r() * 10, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), dune); m.scale.y = 0.35; m.position.set(Math.cos(a) * d, -0.5, Math.sin(a) * d); this.root.add(m); }
    // rocks: stacked stone blocks of different heights
    const rockG = new THREE.BoxGeometry(T * 0.98, 1, T * 0.98), rockM = new THREE.MeshLambertMaterial({ color: '#ffffff' }), R = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (this.ter[this.idx(i, j)] === 'rock') R.push([i, j]);
    const rim = new THREE.InstancedMesh(rockG, rockM, R.length), m4 = new THREE.Matrix4(), cc = new THREE.Color();
    R.forEach(([i, j], n) => { const [x, z] = tileToWorld(i, j), h = 1.2 + r() * 3.8; m4.makeScale(1, h, 1); m4.setPosition(x, h / 2, z); rim.setMatrixAt(n, m4); cc.set(n % 3 ? '#a8a39a' : '#97918a'); rim.setColorAt(n, cc); });
    rim.castShadow = rim.receiveShadow = true; rim.visible = false; this.root.add(rim); this.rockBoxes = rim;
    // KayKit mountains and rocks on the stone area (falls back to the boxes above if the models fail)
    { const MT = [], RK = []; R.forEach(([i, j], n) => { const [x, z] = tileToWorld(i, j); if ((i + j * 3) % 4 === 0) MT.push([x, 0, z, r() * 6, 0.9 + r() * 0.5]); else RK.push([x + (r() - 0.5), 0, z + (r() - 0.5), r() * 6, 0.7 + r() * 0.6]); });
      Promise.all(['mountain_A', 'mountain_B', 'mountain_C', 'rock_single_A', 'rock_single_C'].map((n) => loadModel('assets/hex/' + n + '.gltf'))).then(([a, b, c, ra, rc]) => { const third = Math.ceil(MT.length / 3); instanceModel(this.root, a, MT.slice(0, third), { w: T * 2.4 }); instanceModel(this.root, b, MT.slice(third, third * 2), { w: T * 2.4 }); instanceModel(this.root, c, MT.slice(third * 2), { w: T * 2.4 }); instanceModel(this.root, ra, RK.filter((_, k) => k % 2), { w: T * 0.9 }); instanceModel(this.root, rc, RK.filter((_, k) => !(k % 2)), { w: T * 0.9 }); }).catch(() => { rim.visible = true; }); }
    // trees (forest tiles) and palms around the oasis — loaded models, instanced
    const TR = [], PALM = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const t = this.ter[this.idx(i, j)], [x, z] = tileToWorld(i, j); if (t === 'tree') TR.push([x + (r() - 0.5), 0, z + (r() - 0.5), r() * 6, 0.8 + r() * 0.5]); else if (t === 'grass' && r() < 0.05 && Math.hypot(i - 11, j - 36) < 7) PALM.push([x, z]); }
    const half = Math.ceil(TR.length / 2);
    Promise.all([loadModel('assets/hex/trees_A_medium.gltf'), loadModel('assets/hex/trees_B_medium_lite.gltf').catch(() => loadModel('assets/hex/trees_B_medium.gltf'))]) /* trees_B: lighter copy (tools/trees/simplify.py), same look; the original is the backup */.then(([a, b]) => { instanceModel(this.root, a, TR.slice(0, half), { w: T * 1.25 }); instanceModel(this.root, b, TR.slice(half), { w: T * 1.25 }); }).catch(() => Promise.all([loadModel('assets/nature/CommonTree_1.gltf'), loadModel('assets/nature/Pine_2.gltf')]).then(([a, b]) => { instanceModel(this.root, a, TR.slice(0, half), { h: 4.2 }); instanceModel(this.root, b, TR.slice(half), { h: 4.6 }); }));
    this.decor(r);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (this.ter[this.idx(i, j)] !== 'grass') continue; let wet = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [-2, 0], [0, -2]]) if (this.terrain(i + a, j + b) === 'water') wet = true; if (wet && r() < 0.32) { const [x, z] = tileToWorld(i, j); PALM.push([x + (r() - 0.5) * 0.6, z + (r() - 0.5) * 0.6]); } }
    this.palms(PALM.concat([[-36, 20], [-40, 30], [-24, 30], [-30, 44]]).filter(([x, z]) => { const [i, j] = worldToTile(x, z); return this.terrain(i, j) === 'grass'; }));
  }
  // small details that make the land feel alive: grass tufts, flowers, desert shrubs, pebbles, water lilies (all instanced)
  decor(r) {
    const tuft = [], flower = [], shrub = [], peb = [], lily = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const t = this.ter[this.idx(i, j)], [x, z] = tileToWorld(i, j), jx = () => x + (r() - 0.5) * 1.7, jz = () => z + (r() - 0.5) * 1.7;
      if (t === 'grass') { if (r() < 0.55) tuft.push([jx(), jz()]); if (r() < 0.12) flower.push([jx(), jz()]); }
      else if (t === 'sand') { if (r() < 0.05) shrub.push([jx(), jz()]); if (r() < 0.04) peb.push([jx(), jz()]); }
      else if (t === 'gravel') { if (r() < 0.5) peb.push([jx(), jz()]); if (r() < 0.05) shrub.push([jx(), jz()]); }
      else if (t === 'water' && r() < 0.18) lily.push([jx(), jz()]); }
    const inst = (geo, color, list, sy = 1, y = 0, rot = true) => { if (!list.length) return; const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color }), list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(); list.forEach(([x, z], n) => { const k = 0.7 + r() * 0.6; M.compose(p.set(x, y, z), q.setFromEuler(e.set(0, rot ? r() * 6.28 : 0, 0)), sc.set(k, k * sy, k)); m.setMatrixAt(n, M); }); m.receiveShadow = true; this.root.add(m); return m; };
    const tg = new THREE.ConeGeometry(0.14, 0.5, 4); tg.translate(0, 0.25, 0); const tg3 = (() => { const a = tg.clone(), b = tg.clone(), c = tg.clone(); b.translate(0.14, -0.06, 0.05); c.translate(-0.1, -0.08, -0.1); return mergeGeo([a, b, c]); })();
    inst(tg3, '#6fb546', tuft);
    const fl = new THREE.SphereGeometry(0.12, 6, 4); fl.translate(0, 0.32, 0); inst(fl, '#ffffff', flower.filter((_, k) => k % 3 === 0)); inst(fl, '#ff7ab8', flower.filter((_, k) => k % 3 === 1)); inst(fl, '#ffd23f', flower.filter((_, k) => k % 3 === 2));
    const sh = new THREE.DodecahedronGeometry(0.42, 0); sh.translate(0, 0.25, 0); inst(sh, '#a3a25a', shrub, 0.7);
    const pb = new THREE.DodecahedronGeometry(0.18, 0); pb.translate(0, 0.06, 0); inst(pb, '#a59a88', peb, 0.6);
    const lg = new THREE.CylinderGeometry(0.32, 0.32, 0.04, 8); lg.translate(0, -0.1, 0); inst(lg, '#4fae4a', lily, 1, 0, false);
  }
  palms(list) { // simple low-poly date palms (original): all trunks in one mesh and all leaves in one mesh (2 draws instead of 12 per palm)
    const trunk = new THREE.MeshLambertMaterial({ color: '#8a5a2b' }), leaf = new THREE.MeshLambertMaterial({ color: '#3fa34d' }), T1 = [], L1 = [], o = new THREE.Object3D();
    const tg = new THREE.CylinderGeometry(0.22, 0.28, 0.9, 6), lgeo = new THREE.BoxGeometry(2.6, 0.12, 0.6);
    const put = (arr, geo) => { o.updateMatrix(); const gg = geo.clone(); gg.applyMatrix4(o.matrix); arr.push(gg); };
    for (const [x, z] of list) {
      for (let k = 0; k < 6; k++) { o.position.set(x + Math.sin(k * 0.4) * 0.15, 0.45 + k * 0.85, z); o.rotation.set(0, 0, 0); put(T1, tg); }
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; o.position.set(x + Math.cos(a) * 1.1, 5.2, z + Math.sin(a) * 1.1); o.rotation.set(0, -a, -0.35, 'XYZ'); put(L1, lgeo); }
      const [i, j] = worldToTile(x, z); if (this.inside(i, j)) this.ter[this.idx(i, j)] = 'tree'; }
    for (const [arr, mat] of [[T1, trunk], [L1, leaf]]) { if (!arr.length) continue; const m = new THREE.Mesh(mergeGeo(arr, false), mat); m.castShadow = true; this.root.add(m); arr.forEach((g) => g.dispose()); }
  }
  // is there a tile of terrain t within rad tiles of the footprint?
  near(i0, j0, size, t, rad) { for (let j = j0 - rad; j < j0 + size + rad; j++) for (let i = i0 - rad; i < i0 + size + rad; i++) if (this.terrain(i, j) === t) return true; return false; }
  tick(t) { this.water.material.emissiveIntensity = 0.22 + Math.sin(t * 1.5) * 0.05; }
}
