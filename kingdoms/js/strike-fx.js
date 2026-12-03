// LOLO WORLDS — special-strike graphics (Dec 2026). Real 3D effects in the battle, not just a picture:
// glowing particles, sparks, smoke, flying debris, shock-wave rings, light flashes and a camera shake.
// One effect per strike (lightning bolt from the sky, ice shards, a spinning tornado, a black hole, a falling boulder,
// a golden dome, a rainbow arc …) plus `breakAt` (an explosion of stones and wood, used when a strike breaks something)
// and `burn` (smoke and flames that keep rising from a damaged building). Everything cleans itself up.
// Kept light for phones: at most ~260 particles alive, small shared geometries, no new lights except one flash light.
import * as THREE from 'three';

const rnd = (a, b) => a + Math.random() * (b - a);
let SOFT = null, SPARK = null;
function softTex() { if (SOFT) return SOFT; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); SOFT = new THREE.CanvasTexture(c); return SOFT; }
function sparkTex() { if (SPARK) return SPARK; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); g.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -30); g.lineTo(4, 0); g.lineTo(0, 30); g.lineTo(-4, 0); g.fill(); } const gr = g.createRadialGradient(0, 0, 0, 0, 0, 14); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); SPARK = new THREE.CanvasTexture(c); return SPARK; }
const GEO = {}; const geo = (k, f) => GEO[k] || (GEO[k] = f());

export class StrikeFX {
  constructor(scene, cam) {
    this.scene = scene; this.cam = cam; this.root = new THREE.Group(); this.root.name = 'strikeFx'; scene.add(this.root);
    this.parts = []; this.items = []; this.shakeT = 0; this.shakeA = 0; this.light = new THREE.PointLight('#bfe3ff', 0, 40, 1.6); this.light.position.y = 8; this.root.add(this.light); this.lightT = 0;
  }
  // ---------- building blocks ----------
  particle(o) { // o: x y z vx vy vz life size grow color blend(add|normal) g(gravity) drag spin tex
    if (this.parts.length > 260) return null;
    const m = new THREE.SpriteMaterial({ map: o.tex === 'spark' ? sparkTex() : softTex(), color: o.color || '#ffffff', transparent: true, depthWrite: false, blending: o.blend === 'normal' ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false, opacity: o.op == null ? 1 : o.op });
    const s = new THREE.Sprite(m); s.position.set(o.x, o.y, o.z); s.scale.setScalar(o.size || 0.5); s.renderOrder = 8; this.root.add(s);
    const p = { s, v: new THREE.Vector3(o.vx || 0, o.vy || 0, o.vz || 0), t: 0, life: o.life || 1, size: o.size || 0.5, grow: o.grow || 0, g: o.g || 0, drag: o.drag || 0, op: o.op == null ? 1 : o.op, swirl: o.swirl || null };
    this.parts.push(p); return p;
  }
  burst(x, y, z, n, o = {}) { for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, e = rnd(o.up0 == null ? 0.2 : o.up0, 1), sp = rnd(o.sp0 || 2, o.sp || 8); this.particle({ x, y, z, vx: Math.cos(a) * sp * (1 - e * 0.5), vy: sp * e, vz: Math.sin(a) * sp * (1 - e * 0.5), life: rnd(0.4, o.life || 0.9), size: rnd(0.25, o.size || 0.7), color: o.color || '#ffd27a', g: o.g == null ? -14 : o.g, drag: 1.5, tex: o.tex || 'spark' }); } }
  smoke(x, y, z, n, o = {}) { for (let k = 0; k < n; k++) this.particle({ x: x + rnd(-1, 1) * (o.r || 1), y: y + rnd(0, 0.6), z: z + rnd(-1, 1) * (o.r || 1), vx: rnd(-0.6, 0.6), vy: rnd(0.8, o.rise || 2.2), vz: rnd(-0.6, 0.6), life: rnd(1.2, o.life || 2.4), size: rnd(0.9, o.size || 1.8), grow: o.grow || 1.4, color: o.color || '#6b6670', blend: 'normal', op: o.op || 0.55, drag: 0.6 }); }
  ring(x, z, o = {}) { // flat shock wave on the ground
    const m = new THREE.Mesh(geo('ring', () => new THREE.RingGeometry(0.82, 1, 48)), new THREE.MeshBasicMaterial({ color: o.color || '#fff2b0', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, o.y || 0.15, z); this.root.add(m); this.items.push({ m, t: 0, life: o.life || 0.7, up: (k, it) => { const r = (o.r0 || 0.5) + (o.r || 8) * (1 - Math.pow(1 - k, 3)); it.m.scale.set(r, r, r); it.m.material.opacity = 0.9 * (1 - k); } });
  }
  debris(x, y, z, n, o = {}) { // chunks of stone and wood that fly, spin, bounce on the ground and fade
    const cols = o.cols || ['#9b8f84', '#c9b79c', '#7a5a3a', '#5f5a63', '#b48a5a'];
    for (let k = 0; k < n; k++) {
      const s = rnd(0.15, o.size || 0.55), m = new THREE.Mesh(geo('chunk', () => new THREE.DodecahedronGeometry(1, 0)), new THREE.MeshLambertMaterial({ color: cols[k % cols.length], transparent: true }));
      m.scale.set(s, s * rnd(0.6, 1.2), s); m.position.set(x + rnd(-0.6, 0.6), y + rnd(0, 0.8), z + rnd(-0.6, 0.6)); m.castShadow = true; this.root.add(m);
      const a = Math.random() * Math.PI * 2, sp = rnd(2, o.sp || 9), v = new THREE.Vector3(Math.cos(a) * sp, rnd(4, o.up || 11), Math.sin(a) * sp), w = new THREE.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8));
      this.items.push({ m, t: 0, life: rnd(1.6, 2.4), up: (kk, it, dt) => { v.y -= 22 * dt; it.m.position.addScaledVector(v, dt); if (it.m.position.y < s * 0.5) { it.m.position.y = s * 0.5; v.y = -v.y * 0.35; v.x *= 0.6; v.z *= 0.6; w.multiplyScalar(0.6); } it.m.rotation.x += w.x * dt; it.m.rotation.y += w.y * dt; it.m.rotation.z += w.z * dt; it.m.material.opacity = kk > 0.7 ? 1 - (kk - 0.7) / 0.3 : 1; } });
    }
  }
  flash(x, z, color, power = 8, life = 0.35) { this.light.color.set(color); this.light.position.set(x, 7, z); this.light.intensity = power; this.lightT = life; this.lightLife = life; this.lightPow = power; }
  shake(a = 0.4, t = 0.4) { this.shakeA = Math.max(this.shakeA, a); this.shakeT = Math.max(this.shakeT, t); }
  item(m, life, up) { this.root.add(m); this.items.push({ m, t: 0, life, up }); }
  glowMat(color, op = 0.9) { return new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); }

  // ---------- the strikes ----------
  // kind: strike id · at: [x, z] centre · foes / mine: arrays of positions ({x, z}) the strike touches · r: reach
  play(kind, at, foes = [], mine = [], r = 10) {
    const [cx, cz] = at; const P = (p) => [p.x, p.z];
    switch (kind) {
      case 'lightning': foes.forEach((p, n) => setTimeout(() => this.bolt(...P(p)), n * 140)); break;
      case 'smasher': if (foes[0]) this.boulder(...P(foes[0])); break;
      case 'freeze': this.ring(cx, cz, { color: '#9fe8ff', r, life: 0.9 }); foes.forEach((p) => this.ice(...P(p), 4)); this.flash(cx, cz, '#8fd8ff', 5); break;
      case 'iceprison': if (foes[0]) this.iceBlock(...P(foes[0]), 8); break;
      case 'timefreeze': this.screen('#6fc6ff', 5); foes.forEach((p) => this.ice(...P(p), 5, true)); break;
      case 'tornado': this.tornado(cx, cz, r); break;
      case 'blackhole': this.hole(cx, cz, r); break;
      case 'magnet': for (let k = 0; k < 4; k++) setTimeout(() => this.ring(cx, cz, { color: '#6fa8ff', r0: r, r: -r + 1, life: 0.7 }), k * 150); foes.forEach((p) => this.burst(p.x, 1, p.z, 6, { color: '#8fb8ff', sp: 3, g: 0 })); break;
      case 'chaos': foes.forEach((p) => this.stars(p, 6)); break;
      case 'shield': { let far = 0; for (const p of mine) far = Math.max(far, Math.hypot(p.x - cx, p.z - cz)); this.dome(cx, cz, Math.min(6, Math.max(2.6, far + 1.2)), 6, mine); break; }
      case 'speed': mine.forEach((p) => this.trail(p, 6)); this.ring(cx, cz, { color: '#7dffcf', r: 6 }); break;
      case 'rainbow': this.rainbow(cx, cz, mine); break;
    }
  }
  bolt(x, z) { // jagged white-blue bolt from the sky, a bright flash, sparks and a scorch ring
    const H = 22, pts = [new THREE.Vector3(x + rnd(-3, 3), H, z + rnd(-3, 3))]; for (let k = 1; k < 9; k++) { const f = k / 9; pts.push(new THREE.Vector3(x + rnd(-1.6, 1.6) * (1 - f), H * (1 - f), z + rnd(-1.6, 1.6) * (1 - f))); } pts.push(new THREE.Vector3(x, 0.2, z));
    const g = new THREE.Group(); for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], L = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(0.5);
      for (const [w, col, op] of [[0.28, '#ffffff', 1], [1.1, '#7fc4ff', 0.4]]) { const m = new THREE.Mesh(geo('seg', () => new THREE.CylinderGeometry(1, 1, 1, 5)), this.glowMat(col, op)); m.scale.set(w, L, w); m.position.copy(mid); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); } }
    this.item(g, 0.7, (k, it) => { it.m.visible = k < 0.45 || (k > 0.55 && k < 0.8); it.m.children.forEach((c) => (c.material.opacity = (1 - k * 0.8) * (c.scale.x > 0.5 ? 0.4 : 1))); });
    this.flash(x, z, '#cfe8ff', 14, 0.4); this.shake(0.35, 0.3); this.burst(x, 0.5, z, 22, { color: '#bfe3ff', sp: 10 }); this.ring(x, z, { color: '#bfe3ff', r: 5 }); this.smoke(x, 0.2, z, 4, { color: '#3d3a45', size: 1.2 });
  }
  boulder(x, z) { // a giant stone falls from the sky: impact, crater, dust and stones flying
    const m = new THREE.Mesh(geo('rock', () => new THREE.IcosahedronGeometry(1.6, 1)), new THREE.MeshStandardMaterial({ color: '#8a7f75', roughness: 0.9, flatShading: true, emissive: '#ff6a1a', emissiveIntensity: 0.25 })); m.castShadow = true;
    const fire = new THREE.Mesh(geo('ball', () => new THREE.SphereGeometry(1, 12, 10)), this.glowMat('#ff8a2a', 0.55)); fire.scale.setScalar(2.4); m.add(fire);
    m.position.set(x + 5, 18, z - 5); let hit = false;
    this.item(m, 0.62, (k, it) => { const e = Math.min(1, k / 0.55); it.m.position.set(x + 5 * (1 - e), 18 * (1 - e * e) + 1.2 * e, z - 5 * (1 - e)); it.m.rotation.x += 0.2; it.m.rotation.z += 0.15; if (k % 0.1 < 0.03) this.smoke(it.m.position.x, it.m.position.y, it.m.position.z, 1, { color: '#ffb56b', size: 1.2, op: 0.4 });
      if (e >= 1 && !hit) { hit = true; it.m.visible = false; this.shake(0.9, 0.55); this.flash(x, z, '#ffb070', 12, 0.45); this.ring(x, z, { color: '#ffd28a', r: 9, life: 0.8 }); this.ring(x, z, { color: '#ff9a4a', r: 5, life: 0.5 }); this.debris(x, 0.5, z, 14, { sp: 10, up: 12 }); this.smoke(x, 0, z, 10, { r: 2, size: 2.6, rise: 2.6, color: '#8c8070' }); this.crater(x, z, 3.2); } });
  }
  crater(x, z, r) { const m = new THREE.Mesh(geo('disc', () => new THREE.CircleGeometry(1, 24)), new THREE.MeshBasicMaterial({ color: '#2a2018', transparent: true, opacity: 0.55, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.07, z); m.scale.setScalar(r); this.item(m, 4, (k, it) => (it.m.material.opacity = 0.55 * (1 - k))); }
  ice(x, z, life, small) { // a crown of ice shards bursts out of the ground around the soldier
    const g = new THREE.Group(); g.position.set(x, 0, z); const mat = new THREE.MeshStandardMaterial({ color: '#bff0ff', emissive: '#3fb6ff', emissiveIntensity: 0.5, transparent: true, opacity: 0.8, roughness: 0.15, flatShading: true });
    for (let k = 0; k < (small ? 4 : 7); k++) { const a = (k / 7) * Math.PI * 2, s = new THREE.Mesh(geo('shard', () => new THREE.ConeGeometry(0.28, 1.6, 5)), mat); s.position.set(Math.cos(a) * 0.7, 0.6, Math.sin(a) * 0.7); s.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); s.scale.setScalar(rnd(0.7, 1.3)); g.add(s); }
    this.item(g, life, (k, it) => { const e = Math.min(1, k * life / 0.25); it.m.scale.set(1, e, 1); if (k > 0.92 && !it.done) { it.done = true; this.debris(x, 1, z, 6, { cols: ['#d8f6ff', '#9fe0ff'], size: 0.3, sp: 5, up: 6 }); this.burst(x, 1, z, 8, { color: '#cfefff', sp: 4 }); } });
    this.burst(x, 0.5, z, 6, { color: '#bfefff', sp: 4, g: -4 });
  }
  iceBlock(x, z, life) { const m = new THREE.Mesh(geo('box', () => new THREE.BoxGeometry(1, 1, 1)), new THREE.MeshStandardMaterial({ color: '#c8f2ff', emissive: '#2f9fe8', emissiveIntensity: 0.35, transparent: true, opacity: 0.55, roughness: 0.05 })); m.scale.set(2.2, 3.2, 2.2); m.position.set(x, 1.6, z);
    this.item(m, life, (k, it) => { it.m.scale.y = 3.2 * Math.min(1, k * life / 0.3); it.m.position.y = it.m.scale.y / 2; if (k > 0.96 && !it.done) { it.done = true; this.debris(x, 1.5, z, 12, { cols: ['#e3f9ff', '#a8e6ff'], size: 0.4 }); this.flash(x, z, '#a8e6ff', 6); } });
    this.ice(x, z, life, true); this.flash(x, z, '#a8e6ff', 7); }
  tornado(x, z, r) { // a spinning funnel of wind and dust that sweeps across the enemies
    const g = new THREE.Group(); g.position.set(x, 0, z); for (let k = 0; k < 7; k++) { const t = new THREE.Mesh(geo('tor', () => new THREE.TorusGeometry(1, 0.12, 6, 28)), this.glowMat('#e8f6ff', 0.35)); t.rotation.x = Math.PI / 2; t.position.y = k * 1.1 + 0.4; t.scale.setScalar(0.6 + k * 0.42); g.add(t); }
    this.item(g, 1.8, (k, it, dt) => { it.m.rotation.y += dt * 9; it.m.position.x = x + Math.sin(k * 7) * r * 0.35; it.m.position.z = z + Math.cos(k * 5) * r * 0.35; it.m.children.forEach((c, n) => { c.material.opacity = 0.35 * Math.sin(Math.PI * k); c.position.x = Math.sin(k * 20 + n) * 0.25; }); if (Math.random() < 0.6) this.particle({ x: it.m.position.x + rnd(-1, 1), y: rnd(0, 6), z: it.m.position.z + rnd(-1, 1), vx: rnd(-3, 3), vy: rnd(1, 4), vz: rnd(-3, 3), life: 0.8, size: 1.2, grow: 1, color: '#c9b79c', blend: 'normal', op: 0.45 }); });
    this.ring(x, z, { color: '#e8f6ff', r, life: 1 }); this.shake(0.25, 1.2);
  }
  hole(x, z, r) { // a black hole with a glowing purple disk: everything is sucked in, then it collapses with a flash
    const g = new THREE.Group(); g.position.set(x, 2.2, z); const core = new THREE.Mesh(geo('ball', () => new THREE.SphereGeometry(1, 12, 10)), new THREE.MeshBasicMaterial({ color: '#05020c' })); core.scale.setScalar(1.3); g.add(core);
    const disk = new THREE.Mesh(geo('ring2', () => new THREE.RingGeometry(1.4, 3.6, 48)), this.glowMat('#a46cff', 0.7)); disk.material.side = THREE.DoubleSide; disk.rotation.x = -Math.PI / 2.4; g.add(disk); const halo = new THREE.Mesh(geo('ball', () => new THREE.SphereGeometry(1, 12, 10)), this.glowMat('#6a2bd9', 0.25)); halo.scale.setScalar(2.2); g.add(halo);
    this.item(g, 2, (k, it, dt) => { const s = k < 0.15 ? k / 0.15 : k > 0.85 ? (1 - k) / 0.15 : 1; it.m.scale.setScalar(Math.max(0.01, s)); disk.rotation.z += dt * 6; if (Math.random() < 0.8) { const a = Math.random() * 7, d = r * rnd(0.6, 1); this.particle({ x: x + Math.cos(a) * d, y: rnd(0.3, 3), z: z + Math.sin(a) * d, vx: -Math.cos(a) * d * 1.6, vy: 1, vz: -Math.sin(a) * d * 1.6, life: 0.6, size: 0.5, color: '#c9a2ff' }); }
      if (k > 0.97 && !it.done) { it.done = true; this.flash(x, z, '#c9a2ff', 12); this.ring(x, z, { color: '#c9a2ff', r: r * 0.9 }); this.burst(x, 2, z, 26, { color: '#d9c2ff', sp: 12 }); this.shake(0.6, 0.4); } });
    this.shake(0.2, 2);
  }
  stars(p, life) { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(geo('oct', () => new THREE.OctahedronGeometry(0.22)), this.glowMat(['#ffd23f', '#ff7ab6', '#7dd3ff', '#8bff9a'][k], 0.95)); g.add(s); }
    this.item(g, life, (k, it) => { const tt = k * life * 6; it.m.position.set(p.x, 2.6, p.z); it.m.children.forEach((s, n) => { const a = tt + n * Math.PI / 2; s.position.set(Math.cos(a) * 0.8, Math.sin(tt * 2 + n) * 0.15, Math.sin(a) * 0.8); s.rotation.y = tt * 3; }); }); }
  dome(x, z, r, life, mine) { const m = new THREE.Mesh(geo('dome', () => new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)), this.glowMat('#ffd84a', 0.14)); m.material.side = THREE.DoubleSide; m.position.set(x, 0, z);
    const edge = new THREE.Mesh(geo('ring', () => new THREE.RingGeometry(0.82, 1, 48)), this.glowMat('#ffe98a', 0.32)); edge.rotation.x = -Math.PI / 2; edge.position.y = 0.1; m.add(edge);
    this.item(m, life, (k, it) => { const e = Math.min(1, k * life / 0.35), c = this.centre(mine) || [x, z]; it.m.position.set(c[0], 0, c[1]); it.m.scale.setScalar(r * e); it.m.material.opacity = (0.1 + 0.05 * Math.sin(k * life * 8)) * (k > 0.9 ? (1 - k) / 0.1 : 1); });
    this.burst(x, 1, z, 18, { color: '#ffe066', sp: 6, g: -2 }); this.flash(x, z, '#ffe066', 6); }
  centre(list) { if (!list || !list.length) return null; let x = 0, z = 0, n = 0; for (const p of list) { if (!p) continue; x += p.x; z += p.z; n++; } return n ? [x / n, z / n] : null; }
  trail(p, life) { this.items.push({ m: null, t: 0, life, up: () => { if (Math.random() < 0.5) this.particle({ x: p.x + rnd(-0.3, 0.3), y: rnd(0.4, 1.6), z: p.z + rnd(-0.3, 0.3), vx: rnd(-0.4, 0.4), vy: 0.3, vz: rnd(-0.4, 0.4), life: 0.45, size: 0.45, color: '#6dffd0' }); } }); }
  rainbow(x, z, mine) { const cols = ['#ff4d4d', '#ff9a3c', '#ffd23f', '#4fd46a', '#3e7bfa', '#9a5cff'], g = new THREE.Group(); g.position.set(x, 0, z);
    cols.forEach((c, k) => { const a = new THREE.Mesh(new THREE.TorusGeometry(7 - k * 0.42, 0.22, 6, 40, Math.PI), this.glowMat(c, 0.75)); g.add(a); });
    this.item(g, 2.4, (k, it) => { it.m.children.forEach((a) => (a.material.opacity = 0.75 * Math.sin(Math.PI * Math.min(1, k * 1.2)))); it.m.rotation.y = 0.6; if (k > 0.98) it.m.children.forEach((a) => a.geometry.dispose()); });
    for (const p of mine) { this.burst(p.x, 0.6, p.z, 6, { color: '#8bff9a', sp: 2, g: 3, up0: 0.8, life: 1.2, tex: 'soft' }); this.particle({ x: p.x, y: 1.8, z: p.z, vy: 1.4, life: 1.1, size: 0.9, color: '#ff7ab6' }); } }
  screen(color, life) { const e = document.createElement('div'); e.className = 'strikescr'; e.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:40;background:radial-gradient(ellipse at center, transparent 45%, ${color}66 100%);box-shadow:inset 0 0 160px ${color};transition:opacity .4s;opacity:0`; document.body.appendChild(e); requestAnimationFrame(() => (e.style.opacity = '1')); setTimeout(() => (e.style.opacity = '0'), life * 1000 - 400); setTimeout(() => e.remove(), life * 1000); }
  // ---------- breaking things ----------
  breakAt(x, z, size = 3) { this.debris(x, size * 0.5, z, Math.round(8 + size * 2.5), { sp: 4 + size, up: 6 + size }); this.smoke(x, 0.3, z, Math.round(4 + size), { r: size * 0.5, size: 2.2, rise: 2.4, color: '#8c8070' }); this.burst(x, size * 0.4, z, 14, { color: '#ffcf7a', sp: 7 }); this.ring(x, z, { color: '#ffe0a0', r: size * 2 }); this.shake(0.35, 0.3); }
  burn(x, y, z, hot) { this.smoke(x, y, z, 1, { r: 0.8, size: 1.6, rise: 2, color: hot ? '#3a3438' : '#7d7680', op: 0.5, life: 2.6 }); if (hot) this.particle({ x: x + rnd(-0.6, 0.6), y: y - 0.3, z: z + rnd(-0.6, 0.6), vy: rnd(1.5, 2.6), life: 0.5, size: rnd(0.6, 1), grow: -0.6, color: Math.random() < 0.5 ? '#ff8a2a' : '#ffd23f' }); }

  tick(dt) {
    this.parts = this.parts.filter((p) => { p.t += dt; const k = p.t / p.life; if (k >= 1) { this.root.remove(p.s); p.s.material.dispose(); return false; }
      p.v.y += p.g * dt; if (p.drag) p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt)); p.s.position.addScaledVector(p.v, dt); p.s.scale.setScalar(Math.max(0.01, p.size * (1 + p.grow * k))); p.s.material.opacity = p.op * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85); return true; });
    this.items = this.items.filter((it) => { it.t += dt; const k = Math.min(1, it.t / it.life); it.up(k, it, dt); if (k >= 1) { if (it.m) { this.root.remove(it.m); it.m.traverse((o) => { if (o.material && o.material.dispose) o.material.dispose(); }); } return false; } return true; });
    if (this.lightT > 0) { this.lightT -= dt; this.light.intensity = Math.max(0, this.lightPow * this.lightT / this.lightLife); } else this.light.intensity = 0;
    if (this.shakeT > 0 && this.cam) { this.shakeT -= dt; const a = this.shakeA * Math.min(1, this.shakeT * 3); this.cam.position.x += rnd(-a, a); this.cam.position.y += rnd(-a, a) * 0.5; this.cam.position.z += rnd(-a, a); if (this.shakeT <= 0) this.shakeA = 0; }
  }
}
