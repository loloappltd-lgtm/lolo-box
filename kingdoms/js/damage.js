// LOLO WORLDS — broken buildings and repairs (Dec 2026).
//  • A building can be hit (by the raiders' special strikes): its health goes down, smoke rises, and under 40 % it burns.
//  • At 0 health it is ruined: the model falls down into a pile of stones and wood, and it stops working (no production).
//  • The player repairs it from the building panel (🔧 Repair). Repairing costs ⛓️ iron and 🧱 bricks from the
//    kingdom's own store, more when the damage is bigger and the building's level is higher, and takes a few seconds.
//  • The Royal Castle can never be broken (the game always has its heart). Saved: health and the repair in progress.
import * as THREE from 'three';
import { BUILDINGS } from './data/buildings.js';
import { T } from './world.js';

const maxHp = (b) => (BUILDINGS[b.type] || {}).hp || 100;
export const isRuined = (b) => b && b.progress >= 1 && b.type !== 'castle' && b.hp <= 0;
export const isDamaged = (b) => b && b.progress >= 1 && b.type !== 'castle' && b.hp < maxHp(b);
// iron and bricks to repair, from how much is missing and the building's level and size
export function repairCost(b) {
  const d = BUILDINGS[b.type], miss = Math.max(0, 1 - Math.max(0, b.hp) / maxHp(b)); if (!miss) return {};
  const k = miss * (1 + 0.35 * (b.level - 1)) * (0.7 + 0.15 * d.size);
  return { iron: Math.max(1, Math.ceil(10 * k)), brick: Math.max(2, Math.ceil(24 * k)) };
}
export const repairTime = (b) => Math.round(4 + 10 * Math.max(0, 1 - Math.max(0, b.hp) / maxHp(b)));

export class BuildingDamage {
  constructor(game) { this.g = game; this.smokeT = 0; this.ruins = new Map(); }
  get bm() { return this.g.bm; } get fx() { return this.g.strikeFx; }
  // a hit on a building; returns true when it was ruined by this hit
  hit(b, amount) {
    if (!b || b.type === 'castle' || b.progress < 1 || b.hp <= 0) return false;
    b.hp = Math.max(0, Math.round(b.hp - amount)); delete b.fix;
    const [x, z] = this.bm.center(b), s = BUILDINGS[b.type].size * T;
    if (this.fx) { this.fx.debris(x, s * 0.4, z, 6, { sp: 5, up: 7 }); this.fx.smoke(x, s * 0.4, z, 3, { r: s * 0.3 }); }
    if (b.hp <= 0) { if (this.fx) this.fx.breakAt(x, z, s); this.ruin(b, true); return true; }
    return false;
  }
  // show the ruined look: the model sinks and tilts, and a pile of stones and broken beams appears
  ruin(b, on) {
    const v = this.bm.view.get(b.uid); if (!v) return; const old = this.ruins.get(b.uid);
    if (!on) { if (old) { v.g.remove(old); this.ruins.delete(b.uid); } this.bm.mesh(b); return; }
    if (old) return; const s = BUILDINGS[b.type].size * T, pile = new THREE.Group();
    for (const c of v.g.children) if (c !== v.bar && c !== v.lv && c !== v.pbar && !c.userData.keep) { c.userData.wasVisible = c.visible; c.visible = false; }
    const stone = new THREE.MeshLambertMaterial({ color: '#8f857b' }), wood = new THREE.MeshLambertMaterial({ color: '#6b4a2c' }), soot = new THREE.MeshLambertMaterial({ color: '#3b3436' });
    const g0 = new THREE.DodecahedronGeometry(1, 0), g1 = new THREE.BoxGeometry(1, 1, 1);
    for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(g0, k % 5 === 0 ? soot : stone), r = Math.random() * s * 0.42, a = Math.random() * 7, sz = 0.25 + Math.random() * 0.55; m.scale.set(sz, sz * 0.7, sz); m.position.set(Math.cos(a) * r, sz * 0.35 + (r < s * 0.2 ? 0.4 : 0), Math.sin(a) * r); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); m.castShadow = true; pile.add(m); }
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(g1, wood), L = s * (0.3 + Math.random() * 0.35); m.scale.set(L, 0.16, 0.16); m.position.set((Math.random() - 0.5) * s * 0.6, 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * s * 0.6); m.rotation.set(0, Math.random() * 3, (Math.random() - 0.5) * 0.9); m.castShadow = true; pile.add(m); }
    const scorch = new THREE.Mesh(new THREE.CircleGeometry(s * 0.55, 24), new THREE.MeshBasicMaterial({ color: '#2a2220', transparent: true, opacity: 0.45, depthWrite: false })); scorch.rotation.x = -Math.PI / 2; scorch.position.y = 0.06; pile.add(scorch);
    pile.userData.keep = true; v.g.add(pile); this.ruins.set(b.uid, pile);
  }
  // start a repair: pays iron + bricks now, the building is fixed after repairTime(b) seconds
  repair(b) {
    if (!isDamaged(b)) return { ok: false }; if (b.fix != null) return { ok: false, busy: true };
    const c = repairCost(b); if (!this.g.eco.spend(c)) return { ok: false, need: this.g.eco.missing(c) };
    b.fix = 0; b.fixT = repairTime(b); const v = this.bm.view.get(b.uid); if (v && !v.fixSc) { v.fixSc = this.scaffold(b); v.g.add(v.fixSc); } return { ok: true };
  }
  scaffold(b) { const s = BUILDINGS[b.type].size * T, g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: '#c08a4a' }), geo = new THREE.BoxGeometry(1, 1, 1); g.userData.keep = true;
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = new THREE.Mesh(geo, m); p.scale.set(0.14, s * 0.8, 0.14); p.position.set(x * s * 0.42, s * 0.4, z * s * 0.42); g.add(p); }
    for (const y of [0.35, 0.7]) for (const r of [0, Math.PI / 2]) { const p = new THREE.Mesh(geo, m); p.scale.set(s * 0.86, 0.1, 0.1); p.position.y = s * y; p.rotation.y = r; g.add(p); }
    const ham = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.3), new THREE.MeshLambertMaterial({ color: '#9a9aa3' })); ham.position.set(0, s * 0.85, 0); g.add(ham); g.userData.ham = ham; return g; }
  // every frame: repairs in progress, smoke and fire from damaged buildings, the ruined look after a reload
  tick(dt, t) {
    const done = []; let puff = (this.smokeT += dt) > 0.28; if (puff) this.smokeT = 0;
    for (const b of this.g.state.buildings) {
      if (b.progress < 1 || b.type === 'castle') continue; const v = this.bm.view.get(b.uid); if (!v) continue; const mh = maxHp(b);
      if (b.hp <= 0) { const pl = this.ruins.get(b.uid); if (!pl || pl.parent !== v.g) { this.ruins.delete(b.uid); this.ruin(b, true); } } // also after the model was rebuilt
      if (b.fix != null) { if (!v.fixSc) { v.fixSc = this.scaffold(b); v.g.add(v.fixSc); } b.fix = Math.min(1, b.fix + dt / (b.fixT || 8)); if (v.fixSc.userData.ham) v.fixSc.userData.ham.rotation.z = Math.sin(t * 14) * 0.8;
        if (puff && this.fx) { const [x, z] = this.bm.center(b); this.fx.burst(x + (Math.random() - 0.5) * 2, BUILDINGS[b.type].size * T * 0.6, z + (Math.random() - 0.5) * 2, 3, { color: '#ffe08a', sp: 3 }); }
        if (b.fix >= 1) { b.hp = mh; delete b.fix; delete b.fixT; if (v.fixSc) { v.g.remove(v.fixSc); v.fixSc = null; } if (this.ruins.has(b.uid)) { this.ruins.delete(b.uid); this.bm.mesh(b); } done.push(b); }
        continue; }
      if (puff && this.fx && b.hp < mh) { const [x, z] = this.bm.center(b), s = BUILDINGS[b.type].size * T, hot = b.hp / mh < 0.4; if (Math.random() < (hot ? 1 : 0.5)) this.fx.burn(x + (Math.random() - 0.5) * s * 0.4, b.hp <= 0 ? 0.8 : s * 0.7, z + (Math.random() - 0.5) * s * 0.4, hot); }
    }
    return done;
  }
}
