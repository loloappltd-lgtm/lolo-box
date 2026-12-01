// LOLO WORLDS — small pictures of the buildings for the menus. A picture from the owner's designs is used when there is
// one (assets/ui/thumbs/<type>.png); otherwise the game's own 3D model is drawn once into a picture with the game's
// renderer (an off-screen target, so nothing on screen changes) and kept for the session.
import * as THREE from 'three';
import { buildingMesh } from './models.js';

const DESIGN = { barracks: 'assets/ui/thumbs/barracks.png', mosque: 'assets/ui/thumbs/mosque.jpg', funpark: 'assets/ui/thumbs/funpark.jpg' };
const CACHE = {}, WAIT = {};
export function thumb(type, renderer, done) {
  if (DESIGN[type]) return DESIGN[type];
  if (CACHE[type]) return CACHE[type];
  if (done) (WAIT[type] = WAIT[type] || []).push(done);
  if (CACHE[type] === undefined && renderer) { CACHE[type] = null; draw(type, renderer); }
  return null;
}
function draw(type, renderer) {
  const scene = new THREE.Scene(), g = buildingMesh(type, { variant: 1 }); scene.add(g);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a7a60', 2.2)); const sun = new THREE.DirectionalLight('#fff4dd', 2.4); sun.position.set(6, 10, 8); scene.add(sun);
  let last = -1, same = 0, tries = 0;
  const count = () => { let n = 0; g.traverse(() => n++); return n; };
  const step = () => { const n = count(); same = n === last ? same + 1 : 0; last = n; if ((same >= 2 && n > 2) || ++tries > 14) shot(); else setTimeout(step, 250); };
  const shot = () => {
    try {
      const box = new THREE.Box3().setFromObject(g); if (box.isEmpty()) return finish(type, null);
      const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), r = Math.max(s.x, s.y, s.z) * 0.62, W = 256, H = 208;
      const cam = new THREE.OrthographicCamera(-r * W / H, r * W / H, r, -r, 0.1, 200); cam.position.set(c.x + 10, c.y + 8.2, c.z + 10); cam.lookAt(c); cam.updateProjectionMatrix();
      const rt = new THREE.WebGLRenderTarget(W, H); rt.texture.colorSpace = THREE.SRGBColorSpace;
      const prev = renderer.getRenderTarget(), pc = renderer.getClearColor(new THREE.Color()), pa = renderer.getClearAlpha();
      renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
      const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); renderer.setRenderTarget(prev); renderer.setClearColor(pc, pa); rt.dispose();
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), img = cx.createImageData(W, H);
      for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); // the picture comes upside down
      cx.putImageData(img, 0, 0); finish(type, cv.toDataURL('image/png'));
    } catch (e) { finish(type, null); }
  };
  setTimeout(step, 200);
}
function finish(type, url) { CACHE[type] = url || false; for (const f of WAIT[type] || []) { try { f(type, url); } catch (e) {} } WAIT[type] = []; }
