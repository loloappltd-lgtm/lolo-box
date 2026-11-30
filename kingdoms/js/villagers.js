// LOLO KINGDOMS — VillagerManager: the people who make the kingdom feel alive (visual + tied to the real simulation).
// Farmers work the staffed farms (miners dig inside the iron mine the same way), woodcutters chop trees and carry logs to storage, builders hammer at construction
// sites, the other residents walk between buildings, and two guards patrol around the castle walls.
// The number of visible people follows the population (capped for phone performance).
import * as THREE from 'three';
import { packLoad, packStatic } from './pack.js';
import { clone as skClone } from './lib/utils/SkeletonUtils.js';
import { loadModel, putModel, assetFile } from './models.js';
import { BUILDINGS } from './data/buildings.js';
import { T, tileToWorld, worldToTile } from './world.js';
import { findPath, nearestFree } from './path.js';

const MOBILE = matchMedia('(pointer: coarse)').matches;
const MAX = MOBILE ? 10 : 14, H = 1.45, SPEED = 2.4;
const LOOK = { mine: 'char.worker', farm: 'char.farmer', wood: 'char.worker', build: 'char.builder', idle: 'char.resident', guard: 'char.soldier' }; // role -> manifest id
const DEF = { 'char.farmer': 'Rogue_Hooded', 'char.worker': 'Rogue', 'char.builder': 'Barbarian', 'char.resident': 'Mage', 'char.soldier': 'Knight' };

export class VillagerManager {
  constructor(scene, world, state, bm, army) {
    this.scene = scene; this.world = world; this.s = state; this.bm = bm; this.army = army; this.list = []; this.root = new THREE.Group(); scene.add(this.root); this.t = 0; this.plan = 0;
    this.ready = this.load();
  }
  async load() {
    await this.army.ready; const clips = this.army.clips; this.models = {};
    await Promise.all([...new Set(Object.values(LOOK))].map(async (m) => { this.models[m] = await loadModel(assetFile(m, 'assets/units/' + DEF[m] + '.glb')); }));
    this.log = await loadModel('assets/hex/resource_lumber.gltf').catch(() => null);
    this.clips = clips;
    const [cx, cz] = this.bm.center(this.castle()), E = 7.2; // two guards walking around the walls
    this.guardLoop = [[cx - E, cz + E], [cx + E, cz + E], [cx + E, cz - E], [cx - E, cz - E]];
    for (let k = 0; k < 2; k++) { const v = this.make('guard'); v.loopI = k * 2; const [x, z] = this.guardLoop[v.loopI]; v.g.position.set(x, 0, z); }
  }
  castle() { return this.s.buildings.find((b) => b.type === 'castle'); }
  make(role) {
    const src = this.models[LOOK[role]]; const g = new THREE.Group(), body = skClone(src.scene); body.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
    const bx = new THREE.Box3().setFromObject(src.scene); body.scale.setScalar(H / (bx.max.y - bx.min.y || 1)); g.add(body); this.root.add(g);
    const mixer = new THREE.AnimationMixer(body), act = {}; for (const [n, c] of [['idle', 'Idle_B'], ['walk', 'Walking_A'], ['work', 'Interact'], ['carry', 'Walking_B']]) if (this.clips[c]) act[n] = mixer.clipAction(this.clips[c]);
    const v = { role, g, body, mixer, act, cur: null, path: null, wait: Math.random() * 2, phase: 'go', yaw: 0 }; this.play(v, 'idle'); this.list.push(v);
    if (role === 'mine') packLoad('war_pick').then((gl) => { const slot = body.getObjectByName('handslot.r') || body.getObjectByName('handslotr'); if (!slot) return; body.updateMatrixWorld(true); const ws = slot.getWorldScale(new THREE.Vector3()).x || 1, w = packStatic(gl, { h: 0.75 }); w.scale.multiplyScalar(1 / ws); slot.add(w); }).catch(() => {}); // miners carry a pick
    return v;
  }
  play(v, n) { if (v.cur === n || !v.act[n]) return; const to = v.act[n].reset().play(); if (v.cur && v.act[v.cur]) to.crossFadeFrom(v.act[v.cur], 0.25, false); v.cur = n; }
  carry(v, on) { if (on && !v.logM && this.log) { const s = this.log.scene.clone(true), b = new THREE.Box3().setFromObject(this.log.scene), k = 0.9 / Math.max(b.max.x - b.min.x, b.max.z - b.min.z); s.scale.setScalar(k / v.body.scale.x); const w = new THREE.Group(); w.add(s); w.rotation.set(0, Math.PI / 2, 0); const slot = v.body.getObjectByName('handslot.r') || v.body; slot.add(w); v.logM = w; } if (!on && v.logM) { v.logM.parent.remove(v.logM); v.logM = null; } }
  // walk from where the villager stands to a world point next to (or into) a building
  goTo(v, x, z, inside) {
    const [si, sj] = worldToTile(v.g.position.x, v.g.position.z); let [ti, tj] = worldToTile(x, z);
    if (!this.world.walkable(ti, tj)) { const n = nearestFree(this.world, ti, tj, 6); if (!n) return false; [ti, tj] = n; }
    const p = findPath(this.world, si, sj, ti, tj, 2500); if (!p) return false; v.path = p.slice(1).map(([i, j]) => tileToWorld(i, j)); if (inside) v.path.push([x, z]); return true;
  }
  door(b) { const d = BUILDINGS[b.type], [x, z] = this.bm.center(b); return [x, z + d.size * T / 2 + 0.9]; }
  nearestTree(b) { const d = BUILDINGS[b.type], w = this.world; let best = null, bd = 1e9; for (let j = b.j - 7; j < b.j + d.size + 7; j++) for (let i = b.i - 7; i < b.i + d.size + 7; i++) if (w.terrain(i, j) === 'tree') { const dd = Math.hypot(i - b.i, j - b.j); if (dd < bd) { bd = dd; best = [i, j]; } } return best && tileToWorld(...best); }
  storage(from) { let best = null, bd = 1e9; for (const b of this.s.buildings) { if (b.progress < 1 || !(b.type === 'warehouse' || b.type === 'castle')) continue; const [x, z] = this.door(b), d = Math.hypot(x - from.x, z - from.z); if (d < bd) { bd = d; best = [x, z]; } } return best; }
  // decide who does what (every 2 s): workers follow the staffed buildings, builders follow construction sites
  replan() {
    const want = []; let n = Math.min(MAX, this.s.pop);
    for (const b of this.s.buildings) { if (n <= 0) break; if (b.progress < 1 || b.up) { want.push(['build', b]); n--; } }
    for (const b of this.s.buildings) { if (b.progress < 1) continue; const d = BUILDINGS[b.type]; if (!d.workers) continue; for (let k = 0; k < Math.min(2, b.workers || 0) && n > 0; k++, n--) want.push([d.role || (b.type === 'farm' ? 'farm' : 'wood'), b]); }
    while (n-- > 0) want.push(['idle', null]);
    const people = this.list.filter((v) => v.role !== 'guard'), free = [];
    for (const v of people) { const k = want.findIndex(([r, b]) => r === v.role && b === v.b); if (k >= 0) want.splice(k, 1); else free.push(v); }
    for (const [r, b] of want) { let v = free.find((x) => x.role === r) || null; if (v) free.splice(free.indexOf(v), 1); else { v = free.pop(); if (v) { this.root.remove(v.g); this.list.splice(this.list.indexOf(v), 1); } v = this.make(r); const c = this.castle(); const [x, z] = this.door(c); v.g.position.set(x + (Math.random() - 0.5) * 3, 0, z + Math.random() * 2); }
      v.b = b; v.phase = 'go'; v.path = null; v.wait = Math.random(); this.carry(v, false); }
    for (const v of free) { this.root.remove(v.g); this.list.splice(this.list.indexOf(v), 1); }
  }
  think(v) { // pick the next leg of the villager's job
    const b = v.b;
    if (v.role === 'guard') { v.loopI = (v.loopI + 1) % 4; const [x, z] = this.guardLoop[v.loopI]; v.path = [[x, z]]; v.wait = 0.3; return; }
    if (v.role === 'idle') { const bs = this.s.buildings.filter((x) => x.progress >= 1); const tb = bs[(Math.random() * bs.length) | 0]; if (tb) { const [x, z] = this.door(tb); this.goTo(v, x + (Math.random() - 0.5) * 2, z + Math.random() * 1.5); } v.phase = 'stroll'; v.wait = 2 + Math.random() * 4; return; }
    if (!b || !this.s.buildings.includes(b)) { v.role = 'idle'; return; }
    const [cx, cz] = this.bm.center(b), d = BUILDINGS[b.type], half = d.size * T / 2;
    if (v.role === 'build') { if (v.phase === 'go') { this.goTo(v, cx + half + 0.6, cz + (Math.random() - 0.5) * half, false); v.phase = 'work'; v.face = [cx, cz]; v.wait = 0; } else { v.wait = 2; } return; }
    if ((v.role === 'farm' || v.role === 'mine')) { if (v.phase === 'go' || v.phase === 'work') { const px = cx + (Math.random() - 0.5) * half * 1.4, pz = cz + (Math.random() - 0.5) * half * 1.4; this.goTo(v, px, pz, true); v.phase = 'work'; v.face = null; v.wait = 3 + Math.random() * 3; } return; }
    if (v.role === 'wood') {
      if (v.phase === 'go' || v.phase === 'back') { const tr = this.nearestTree(b); if (!tr) { const [x, z] = this.door(b); this.goTo(v, x, z); v.phase = 'chop'; v.wait = 3; return; } this.goTo(v, tr[0], tr[1] + 1.2); v.face = tr; v.phase = 'chop'; v.wait = 3.5; }
      else if (v.phase === 'chop') { const st = this.storage(v.g.position); if (st) this.goTo(v, st[0], st[1]); this.carry(v, true); v.phase = 'deliver'; v.wait = 0.8; v.face = null; }
      else if (v.phase === 'deliver') { this.carry(v, false); v.phase = 'back'; v.wait = 0.6; }
    }
  }
  tick(dt, t) {
    if (!this.clips) return; this.t += dt; if ((this.plan -= dt) <= 0) { this.plan = 2; this.replan(); }
    for (const v of this.list) {
      const p = v.g.position; let moving = false;
      if (v.path && v.path.length) { const [tx, tz] = v.path[0], dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), sp = v.role === 'guard' ? 2 : SPEED; if (d < 0.2) v.path.shift(); else { const k = Math.min(d, sp * dt) / d; p.x += dx * k; p.z += dz * k; v.yaw = Math.atan2(dx, dz); moving = true; } if (!v.path.length) v.path = null; }
      else if ((v.wait -= dt) <= 0) this.think(v);
      if (!moving && v.face) v.yaw = Math.atan2(v.face[0] - p.x, v.face[1] - p.z);
      let dy = v.yaw - v.g.rotation.y; while (dy > Math.PI) dy -= 6.283; while (dy < -Math.PI) dy += 6.283; v.g.rotation.y += dy * Math.min(1, dt * 10);
      const working = !moving && (((v.role === 'farm' || v.role === 'mine') && v.phase === 'work') || (v.role === 'build' && v.phase === 'work') || (v.role === 'wood' && v.phase === 'chop' && v.face));
      this.play(v, moving ? (v.logM ? 'carry' : 'walk') : working ? 'work' : 'idle'); v.mixer.update(dt);
    }
  }
}
