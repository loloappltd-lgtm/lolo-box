// LOLO KINGDOMS — daily gem chest (like the gem box in Clash of Clans).
// Once a day a treasure chest appears on the ground near the castle. Tapping it gives 50 gems, then it disappears until
// the next day (the phone's local date). Gems are only collected and shown for now: nothing spends them and nothing is
// bought with them. Saved with the kingdom as state.gems / state.gemDay (old saves start at 0).
import * as THREE from 'three';
import { tileToWorld, T } from './world.js';
import { BUILDINGS } from './data/buildings.js';
import { textSprite } from './sprites.js';

export const GEMS_PER_DAY = 50;
export const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

function chestModel() {
  const g = new THREE.Group(), M = (c, e) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: e ? 0.6 : 0.05 });
  const wood = M('#8a4b22'), gold = M('#ffc531', true), purple = M('#8e3fe0');
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 1.0), wood); body.position.y = 0.43; g.add(body);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 18, 1, false, 0, Math.PI), purple); lid.rotation.z = Math.PI / 2; lid.position.y = 0.86; g.add(lid);
  for (const x of [-0.55, 0.55]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 1.04), gold); band.position.set(x, 0.45, 0); g.add(band); const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.16, 18, 1, false, 0, Math.PI), gold); bl.rotation.z = Math.PI / 2; bl.position.set(x, 0.86, 0); g.add(bl); }
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 1.06), gold); rim.position.y = 0.84; g.add(rim);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.08), gold); lock.position.set(0, 0.7, 0.53); g.add(lock);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), new THREE.MeshStandardMaterial({ color: '#c46bff', emissive: '#7a2fd0', emissiveIntensity: 0.7, roughness: 0.15, metalness: 0.2 }));
  gem.position.y = 1.85; gem.scale.y = 1.35; g.add(gem); g.userData.gem = gem;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1.25, 28), new THREE.MeshBasicMaterial({ color: '#ffe680', transparent: true, opacity: 0.45, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04; g.add(glow); g.userData.glow = glow;
  g.traverse((o) => { if (o.isMesh && o !== glow) o.castShadow = true; });
  g.scale.setScalar(1.6); return g;
}

export class GemChest {
  constructor(game) {
    this.g = game; const s = game.state; if (typeof s.gems !== 'number') s.gems = 0; if (typeof s.gemDay !== 'string') s.gemDay = '';
    this.obj = null; this.t = 0; this.checkT = 0; this.at = null; this.sync();
  }
  get ready() { return this.g.state.gemDay !== today(); }
  // a free spot near the castle (the same rules as placing a small banner, so never on water, buildings or the castle road)
  spot() {
    const bm = this.g.bm, c = this.g.castle; if (!c) return null; const cs = BUILDINGS.castle.size, ci = c.i + cs / 2, cj = c.j + cs / 2;
    let best = null, bd = 1e9;
    for (let j = c.j - 9; j <= c.j + cs + 9; j++) for (let i = c.i - 9; i <= c.i + cs + 9; i++) { if (bm.check('banner', i, j)) continue; const d = Math.hypot(i + 0.5 - ci, j + 0.5 - (cj + 2.5)); if (d < bd) { bd = d; best = [i, j]; } }
    return best;
  }
  show() {
    const sp = this.spot(); if (!sp) return; this.at = sp; const [x, z] = tileToWorld(sp[0], sp[1]);
    if (!this.obj) { this.obj = chestModel(); this.label = textSprite('💎 ' + GEMS_PER_DAY, 0.62, '#ffffff', '#6a2bc0'); this.label.position.y = 2.6; this.obj.add(this.label); this.g.scene.add(this.obj); }
    this.obj.position.set(x, 0, z); this.obj.rotation.y = -0.35; this.obj.visible = true;
  }
  hide() { if (this.obj) { this.g.scene.remove(this.obj); this.obj = null; } this.at = null; }
  sync() { if (this.ready && !this.g.foreign) this.show(); else this.hide(); }
  // tap on the ground near the chest
  hit(x, z) { if (!this.obj || !this.obj.visible) return false; const p = this.obj.position; return Math.hypot(x - p.x, z - p.z) < Math.max(2.3, T * 1.1); }
  collect() {
    if (!this.ready) return 0; const s = this.g.state; s.gems = (s.gems || 0) + GEMS_PER_DAY; s.gemDay = today();
    const p = this.obj ? this.obj.position.clone() : null; this.hide();
    if (p) { const f = textSprite('+' + GEMS_PER_DAY + ' 💎', 1.3, '#ffe680', '#6a2bc0'); f.position.set(p.x, 3, p.z); this.g.scene.add(f); this.fx = { s: f, t: 0, y: 3 }; }
    return GEMS_PER_DAY;
  }
  tick(dt) {
    this.t += dt; if (this.obj) { const gm = this.obj.userData.gem; gm.rotation.y += dt * 1.6; gm.position.y = 1.85 + Math.sin(this.t * 2.2) * 0.12; this.obj.userData.glow.material.opacity = 0.3 + 0.2 * (0.5 + 0.5 * Math.sin(this.t * 3)); }
    if (this.fx) { const f = this.fx; f.t += dt; f.s.position.y = f.y + f.t * 1.6; f.s.material.opacity = Math.max(0, 1 - f.t / 1.4); if (f.t > 1.4) { this.g.scene.remove(f.s); this.fx = null; } }
    if ((this.checkT += dt) > 3) { this.checkT = 0; const was = !!this.obj; if (this.ready && this.at && this.g.bm.check('banner', this.at[0], this.at[1])) this.hide(); this.sync(); if (!was && this.obj && this.onAppear) this.onAppear(); } // a new day while playing, or a building placed on the spot
  }
}
