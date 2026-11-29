// LOLO KINGDOMS — WorldManager: the isometric desert map as a tile grid (terrain, blocking, rendering).
// Terrain: sand, grass (oasis fields), water (oasis lake + river), rock (mountains), tree (forest).
import * as THREE from 'three';
import { loadModel, instanceModel } from './models.js';

export const N = 56, T = 2; // tiles per side, tile size in world units
export const tileToWorld = (i, j) => [(i - N / 2) * T + T / 2, (j - N / 2) * T + T / 2];
export const worldToTile = (x, z) => [Math.floor(x / T + N / 2), Math.floor(z / T + N / 2)];
const COL = { sand: ['#f0d49a', '#eed195', '#f1d59d'], grass: ['#8fcf5a', '#8bcb57', '#92d15d'], water: ['#3fb6e8'], rock: ['#b59a7a', '#a98f70'], tree: ['#7fbf4e', '#76b648'] };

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
    // keep the castle area and its surroundings clear
    for (let j = 22; j < 34; j++) for (let i = 22; i < 34; i++) if (this.terrain(i, j) !== 'grass') set(i, j, 'sand');
    this.CASTLE = [26, 26];
    this.render(r);
  }
  render(r) {
    // ground: one mesh of flat tiles with per-tile colours
    const pos = [], col = [], c = new THREE.Color();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const t = this.ter[this.idx(i, j)], [x, z] = tileToWorld(i, j), y = t === 'water' ? -0.35 : 0, h = T / 2;
      const pal = COL[t]; c.set(pal[(i * 7 + j * 13) % pal.length]); if (t === 'sand') c.offsetHSL(0, 0, (r() - 0.5) * 0.02);
      pos.push(x - h, y, z - h, x - h, y, z + h, x + h, y, z + h, x - h, y, z - h, x + h, y, z + h, x + h, y, z - h);
      for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.receiveShadow = true; this.root.add(ground); this.ground = ground;
    // desert beyond the map edge + a water sheet under the lake
    const out = new THREE.Mesh(new THREE.PlaneGeometry(N * T * 4, N * T * 4), new THREE.MeshLambertMaterial({ color: '#e6c487' })); out.rotation.x = -Math.PI / 2; out.position.y = -0.05; this.root.add(out);
    const wat = new THREE.Mesh(new THREE.PlaneGeometry(N * T, N * T), new THREE.MeshLambertMaterial({ color: '#2fa8e0', emissive: '#0b5f8a', emissiveIntensity: 0.25, transparent: true, opacity: 0.85 })); wat.rotation.x = -Math.PI / 2; wat.position.y = -0.12; this.root.add(wat); this.water = wat;
    // dunes outside the edge
    const dune = new THREE.MeshLambertMaterial({ color: '#e8c78c' });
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
    Promise.all([loadModel('assets/hex/trees_A_medium.gltf'), loadModel('assets/hex/trees_B_medium.gltf')]).then(([a, b]) => { instanceModel(this.root, a, TR.slice(0, half), { w: T * 1.25 }); instanceModel(this.root, b, TR.slice(half), { w: T * 1.25 }); }).catch(() => Promise.all([loadModel('assets/nature/CommonTree_1.gltf'), loadModel('assets/nature/Pine_2.gltf')]).then(([a, b]) => { instanceModel(this.root, a, TR.slice(0, half), { h: 4.2 }); instanceModel(this.root, b, TR.slice(half), { h: 4.6 }); }));
    this.palms(PALM.concat([[-36, 20], [-40, 30], [-24, 30], [-30, 44]]).filter(([x, z]) => { const [i, j] = worldToTile(x, z); return this.terrain(i, j) === 'grass'; }));
  }
  palms(list) { // simple low-poly date palms (original), merged per material
    const trunk = new THREE.MeshLambertMaterial({ color: '#8a5a2b' }), leaf = new THREE.MeshLambertMaterial({ color: '#3fa34d' });
    for (const [x, z] of list) { const g = new THREE.Group(); for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.9, 6), trunk); s.position.set(Math.sin(k * 0.4) * 0.15, 0.45 + k * 0.85, 0); s.castShadow = true; g.add(s); }
      for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.6), leaf); const a = (k / 6) * Math.PI * 2; l.position.set(Math.cos(a) * 1.1, 5.2, Math.sin(a) * 1.1); l.rotation.y = -a; l.rotation.z = -0.35; l.castShadow = true; g.add(l); }
      g.position.set(x, 0, z); this.root.add(g);
      const [i, j] = worldToTile(x, z); if (this.inside(i, j)) this.ter[this.idx(i, j)] = 'tree'; }
  }
  // is there a tile of terrain t within rad tiles of the footprint?
  near(i0, j0, size, t, rad) { for (let j = j0 - rad; j < j0 + size + rad; j++) for (let i = i0 - rad; i < i0 + size + rad; i++) if (this.terrain(i, j) === t) return true; return false; }
  tick(t) { this.water.material.emissiveIntensity = 0.22 + Math.sin(t * 1.5) * 0.05; }
}
