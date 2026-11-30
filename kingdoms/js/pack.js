// LOLO KINGDOMS — extra models from assets/pack/ (horses, orc bandits, dwarf healer, weapons, drums, chariot).
// Rigged models are cloned with their skeleton, scaled to a height in metres, stood on the ground, and turned so they
// face +Z (the game's "forward") — the direction is measured from two bones (e.g. hips → head for a horse,
// foot → toes for a person), so it works whatever way the file was made. Their own clips (Idle / Walk / Run) play.
import * as THREE from 'three';
import { loadModel } from './models.js';
import { clone as skClone } from './lib/utils/SkeletonUtils.js';

const P = 'assets/pack/', cache = {};
export const packLoad = (n) => cache[n] || (cache[n] = loadModel(P + n + '.glb'));
// size of the meshes themselves (skinned bounding boxes are unreliable before the first frame)
function meshBox(o) { const b = new THREE.Box3(); o.traverse((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox); } }); return b; }
export function rigged(gl, { height, front }) {
  const o = skClone(gl.scene); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
  const b = meshBox(gl.scene), k = height / ((b.max.y - b.min.y) || 1), inner = new THREE.Group(), g = new THREE.Group();
  o.scale.setScalar(k); o.position.y = -b.min.y * k; inner.add(o); g.add(inner); g.updateMatrixWorld(true);
  const at = (n) => { const x = o.getObjectByName(n); return x ? x.getWorldPosition(new THREE.Vector3()) : null; }, [a, c] = (front || []).map(at);
  if (a && c) { const dx = c.x - a.x, dz = c.z - a.z; if (Math.hypot(dx, dz) > 1e-4) inner.rotation.y = -Math.atan2(dx, dz); }
  const mixer = new THREE.AnimationMixer(o), act = {}; for (const clip of gl.animations) act[clip.name.toLowerCase()] = mixer.clipAction(clip);
  const r = { g, inner, obj: o, mixer, act, cur: null, bone: (n) => o.getObjectByName(n), at }; animTo(r, 'idle'); return r;
}
export function animTo(r, name) { if (!r || r.cur === name || !r.act[name]) return; const to = r.act[name].reset().play(); if (r.cur && r.act[r.cur]) to.crossFadeFrom(r.act[r.cur], 0.2, false); r.cur = name; }
// a static model (weapon, drum…) — `fit` like putModel: { h: height } or { w: longest side }
export function packStatic(gl, fit) { const o = gl.scene.clone(true), b = new THREE.Box3().setFromObject(gl.scene), s = b.getSize(new THREE.Vector3()), k = fit.h ? fit.h / (s.y || 1) : fit.w / (Math.max(s.x, s.z) || 1); const c = b.getCenter(new THREE.Vector3()); o.scale.setScalar(k); o.position.set(-c.x * k, -b.min.y * k, -c.z * k); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); const g = new THREE.Group(); g.add(o); return g; }
