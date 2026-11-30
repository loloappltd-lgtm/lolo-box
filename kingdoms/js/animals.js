// LOLO KINGDOMS — a couple of wild horses roaming the kingdom (decoration only: they don't block anything and can't be
// selected). Each one has a home spot on open ground; it walks to random open points near home, grazes, sometimes runs.
import { packLoad, rigged, animTo } from './pack.js';
import { worldToTile, tileToWorld } from './world.js';

export class WildHorses {
  constructor(scene, world, castleXZ, n = 2) {
    this.list = []; this.world = world;
    packLoad('horse_wild').then((gl) => { for (let k = 0; k < n; k++) { const home = this.spot(castleXZ, k); if (!home) continue; const R = rigged(gl, { height: 1.9, front: ['Hips', 'Head'] }); R.g.position.set(home[0], 0, home[1]); scene.add(R.g); this.list.push({ R, home, to: null, wait: 1 + k * 2, speed: 0, yaw: k * 2 }); } }).catch(() => {});
  }
  open(x, z) { const [i, j] = worldToTile(x, z); return this.world.walkable(i, j) && this.world.walkable(i + 1, j) && this.world.walkable(i, j + 1); }
  // a home 22–34 m from the castle, on open ground (fixed per kingdom: same places every time)
  spot([cx, cz], k) { for (let r = 22; r <= 34; r += 3) for (let a = 0; a < 16; a++) { const ang = (a / 16 + k * 0.37) * 6.283, x = cx + Math.cos(ang) * r, z = cz + Math.sin(ang) * r; if (this.open(x, z)) { const [i, j] = worldToTile(x, z); return tileToWorld(i, j); } } return null; }
  tick(dt) {
    for (const h of this.list) {
      const p = h.R.g.position;
      if (!h.to) { h.wait -= dt; animTo(h.R, 'idle'); if (h.wait <= 0) { for (let n = 0; n < 8 && !h.to; n++) { const x = h.home[0] + (Math.random() - 0.5) * 16, z = h.home[1] + (Math.random() - 0.5) * 16; if (this.open(x, z)) h.to = [x, z]; } h.speed = Math.random() < 0.2 ? 5.5 : 1.6; } }
      else { const dx = h.to[0] - p.x, dz = h.to[1] - p.z, d = Math.hypot(dx, dz); if (d < 0.4 || !this.open(p.x + dx / d, p.z + dz / d)) { h.to = null; h.wait = 3 + Math.random() * 6; }
        else { p.x += dx / d * h.speed * dt; p.z += dz / d * h.speed * dt; let y = Math.atan2(dx, dz) - h.yaw; while (y > Math.PI) y -= 6.283; while (y < -Math.PI) y += 6.283; h.yaw += y * Math.min(1, dt * 5); h.R.g.rotation.y = h.yaw; animTo(h.R, h.speed > 3 ? 'run' : 'walk'); } }
      h.R.mixer.update(dt);
    }
  }
}
