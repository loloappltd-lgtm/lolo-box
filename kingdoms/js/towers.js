// LOLO WORLDS — archer towers shoot at enemies that come near (only in your own world, never while visiting).
// A finished tower shoots one arrow every few seconds at the nearest enemy in range; higher levels hit harder.
import * as THREE from 'three';
import { BUILDINGS } from './data/buildings.js';
import { sfx } from './audio.js';
const alive = (u) => u && u.hp > 0 && u.state !== 'dead';
export class Towers {
  constructor(game) { this.g = game; this.shots = []; }
  tick(dt) {
    const G = this.g; if (G.foreign || G.siege) return; const A = G.army, foes = A.foes.filter(alive);
    for (const b of G.state.buildings) { const d = BUILDINGS[b.type]; if (!d || !d.shoot || b.progress < 1 || b.hp <= 0) continue; /* a ruined tower can't shoot */ b._cd = (b._cd || 0) - dt; if (b._cd > 0 || !foes.length) continue;
      const [x, z] = G.bm.center(b); let best = null, bd = d.shoot.range; for (const u of foes) { const k = Math.hypot(u.g.position.x - x, u.g.position.z - z); if (k < bd) { bd = k; best = u; } }
      if (!best) continue; b._cd = d.shoot.every; this.fire(x, z, best, Math.round(d.shoot.dmg * (1 + 0.35 * ((b.level || 1) - 1)))); }
    for (let k = this.shots.length - 1; k >= 0; k--) { const s = this.shots[k]; s.k += dt / s.T; const t = s.t, to = new THREE.Vector3(t.g.position.x, 0.9, t.g.position.z);
      const p = s.from.clone().lerp(to, Math.min(1, s.k)); p.y += Math.sin(Math.min(1, s.k) * Math.PI) * 1.2; s.m.position.copy(p); s.m.lookAt(to);
      if (s.k >= 1) { G.scene.remove(s.m); this.shots.splice(k, 1); if (alive(t)) this.hit(t, s.dmg); } }
  }
  fire(x, z, t, dmg) { const C = this.g.combat, m = new THREE.Group(), sh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 5), C.mats.arrow); sh.rotation.x = Math.PI / 2; m.add(sh);
    const from = new THREE.Vector3(x, 4.2, z); m.position.copy(from); this.g.scene.add(m); const d = from.distanceTo(t.g.position); this.shots.push({ m, from, t, dmg, k: 0, T: Math.max(0.25, d / 26) }); sfx('shoot'); }
  hit(t, dmg) { const C = this.g.combat, A = this.g.army; t.hp = Math.max(0, t.hp - dmg); A.setHp(t); C.lastFightT = C.t; C.burst(t.g.position, t.d.size.h * 0.6, 1); C.number(t, dmg, false); t.flashT = 0.16; if (t.hp <= 0) { A.kill(t); sfx('poof'); } }
}
