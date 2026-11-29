// LOLO KINGDOMS — small text / emoji sprites drawn on a canvas (damage numbers, the defend shield). Textures are cached.
import * as THREE from 'three';
const CACHE = new Map();
export function textTexture(txt, fill = '#ffffff', stroke = '#2a1f5c', size = 64) {
  const key = txt + fill + stroke + size; if (CACHE.has(key)) return CACHE.get(key);
  const c = document.createElement('canvas'); c.width = size * 2.4; c.height = size * 1.25; const g = c.getContext('2d');
  g.font = `900 ${size}px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = size * 0.16; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(txt, c.width / 2, c.height / 2); g.fillStyle = fill; g.fillText(txt, c.width / 2, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.aspect = c.width / c.height; CACHE.set(key, t); return t;
}
// sprite of a given height in world units (always faces the camera, drawn over the scene)
export function textSprite(txt, h, fill, stroke) {
  const t = textTexture(txt, fill, stroke), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }));
  s.scale.set(h * t.userData.aspect, h, 1); s.renderOrder = 20; return s;
}
