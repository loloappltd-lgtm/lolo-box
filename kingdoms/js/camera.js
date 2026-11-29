// LOLO KINGDOMS — CameraController: isometric orthographic camera, one-finger pan, two-finger pinch zoom,
// mouse drag + wheel on desktop, smooth damping and map bounds. Emits taps and (in army mode) selection boxes.
import * as THREE from 'three';

export class CameraController {
  constructor(renderer, bounds) {
    this.el = renderer.domElement; this.bounds = bounds; this.view = 34; // world units visible vertically at zoom 1
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 600);
    this.target = new THREE.Vector3(0, 0, 0); this.want = this.target.clone(); this.zoom = 1.25; this.wantZoom = 1.25;
    this.dir = new THREE.Vector3(1, 1.15, 1).normalize(); // classic isometric look
    this.ray = new THREE.Raycaster(); this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.ptrs = new Map(); this.onTap = null; this.onBox = null; this.boxMode = () => false; this.boxEl = null;
    this.resize(); this.bind();
  }
  resize() { const w = this.el.clientWidth || innerWidth, h = this.el.clientHeight || innerHeight, a = w / h, v = this.view / this.zoom; Object.assign(this.cam, { left: -v * a / 2, right: v * a / 2, top: v / 2, bottom: -v / 2 }); this.cam.updateProjectionMatrix(); }
  ground(cx, cy) { const r = this.el.getBoundingClientRect(), v = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); this.ray.setFromCamera(v, this.cam); const p = new THREE.Vector3(); return this.ray.ray.intersectPlane(this.plane, p) ? p : null; }
  toScreen(p) { const v = p.clone().project(this.cam), r = this.el.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }
  clampWant() { const b = this.bounds; this.want.x = Math.max(-b, Math.min(b, this.want.x)); this.want.z = Math.max(-b, Math.min(b, this.want.z)); this.wantZoom = Math.max(0.55, Math.min(2.4, this.wantZoom)); }
  bind() {
    const el = this.el; el.style.touchAction = 'none';
    el.addEventListener("pointerdown", (e) => { try { el.setPointerCapture(e.pointerId); } catch (er) {} this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() });
      if (this.ptrs.size === 1) { this.moved = false; this.boxing = this.boxMode(); this.anchor = this.ground(e.clientX, e.clientY); this.dragging = !!(this.dragStart && this.dragStart(e.clientX, e.clientY)); } else { this.boxing = false; this.hideBox(); this.pinch0 = this.pinchDist(); this.zoom0 = this.wantZoom; } });
    el.addEventListener('pointermove', (e) => { const p = this.ptrs.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
      if (Math.hypot(p.x - p.x0, p.y - p.y0) > 8) this.moved = true;
      if (this.ptrs.size >= 2) { const d = this.pinchDist(); if (this.pinch0 > 0) { this.wantZoom = this.zoom0 * d / this.pinch0; this.clampWant(); } return; }
      if (this.dragging) { this.onDrag && this.onDrag(p.x, p.y); return; }
      if (this.boxing) { if (this.moved) this.drawBox(p.x0, p.y0, p.x, p.y); return; }
      if (this.moved && this.anchor) { this.target.copy(this.want); this.updateCam(); const g = this.ground(p.x, p.y); if (g) { this.want.x += this.anchor.x - g.x; this.want.z += this.anchor.z - g.z; this.clampWant(); this.target.copy(this.want); this.updateCam(); } } });
    const up = (e) => { const p = this.ptrs.get(e.pointerId); if (!p) return; this.ptrs.delete(e.pointerId);
      if (this.ptrs.size === 0 && this.dragging) { this.dragging = false; if (!this.moved) this.onTap && this.onTap(p.x, p.y); return; }
      if (this.ptrs.size === 0) { if (this.boxing && this.moved) { this.hideBox(); this.onBox && this.onBox(p.x0, p.y0, p.x, p.y); } else if (!this.moved && performance.now() - p.t0 < 450 && !this.wasPinch) { this.onTap && this.onTap(p.x, p.y); } this.wasPinch = false; this.boxing = false; }
      else this.wasPinch = true; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', (e) => { this.ptrs.delete(e.pointerId); this.hideBox(); this.boxing = false; });
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.wantZoom *= e.deltaY > 0 ? 0.9 : 1.1; this.clampWant(); }, { passive: false });
    addEventListener('resize', () => this.resize());
  }
  pinchDist() { const a = [...this.ptrs.values()]; return a.length < 2 ? 0 : Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
  drawBox(x0, y0, x1, y1) { if (!this.boxEl) { this.boxEl = document.createElement('div'); this.boxEl.className = 'selBox'; document.body.appendChild(this.boxEl); } Object.assign(this.boxEl.style, { display: 'block', left: Math.min(x0, x1) + 'px', top: Math.min(y0, y1) + 'px', width: Math.abs(x1 - x0) + 'px', height: Math.abs(y1 - y0) + 'px' }); }
  hideBox() { if (this.boxEl) this.boxEl.style.display = 'none'; }
  focus(x, z, snap) { this.want.set(x, 0, z); this.clampWant(); if (snap) this.target.copy(this.want); }
  updateCam() { this.cam.position.copy(this.target).addScaledVector(this.dir, 120); this.cam.lookAt(this.target); }
  update(dt) {
    const k = 1 - Math.exp(-dt * 10); if (this.ptrs.size === 0) this.target.lerp(this.want, k);
    if (Math.abs(this.zoom - this.wantZoom) > 1e-4) { this.zoom += (this.wantZoom - this.zoom) * k; this.resize(); }
    this.updateCam();
  }
}
