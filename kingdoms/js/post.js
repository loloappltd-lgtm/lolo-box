// LOLO KINGDOMS — post-processing for a rich, saturated "real game" look:
// Neutral tone mapping (keeps colours vivid), a soft bloom on bright parts (high quality only),
// and a colour-grade pass: saturation + vibrance + contrast + warm light + gentle vignette.
import * as THREE from 'three';
import { EffectComposer } from './lib/postprocessing/EffectComposer.js';
import { RenderPass } from './lib/postprocessing/RenderPass.js';
import { ShaderPass } from './lib/postprocessing/ShaderPass.js';
import { OutputPass } from './lib/postprocessing/OutputPass.js';
import { UnrealBloomPass } from './lib/postprocessing/UnrealBloomPass.js';

export const GRADE = {
  uniforms: { tDiffuse: { value: null }, saturation: { value: 1.12 }, vibrance: { value: 0.18 }, contrast: { value: 1.08 }, warmth: { value: 0.012 }, vignette: { value: 0.2 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float saturation, vibrance, contrast, warmth, vignette; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, saturation);                                         // saturation
      float mx = max(col.r, max(col.g, col.b)), mn = min(col.r, min(col.g, col.b));
      col = mix(vec3(l), col, 1.0 + vibrance * (1.0 - (mx - mn)));                 // vibrance: boosts dull colours more
      col = (col - 0.5) * contrast + 0.5;                                          // contrast
      col += vec3(warmth, warmth * 0.35, -warmth * 0.6);                           // warm sunlight
      float d = distance(vUv, vec2(0.5)); col *= 1.0 - vignette * smoothstep(0.45, 0.85, d);  // vignette
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a); }`,
};

export function createPost(renderer, scene, camera, high) {
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.95;
  const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio(), rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, samples: high ? 4 : 2 }), comp = new EffectComposer(renderer, rt);
  comp.setPixelRatio(renderer.getPixelRatio()); comp.setSize(size.x, size.y);
  comp.addPass(new RenderPass(scene, camera));
  let bloom = null; if (high) { bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.22, 0.5, 0.92); comp.addPass(bloom); }
  comp.addPass(new OutputPass());
  const grade = new ShaderPass(GRADE); comp.addPass(grade);
  return { comp, grade, bloom, render: () => comp.render(), resize: (w, h) => { comp.setPixelRatio(renderer.getPixelRatio()); comp.setSize(w, h); } };
}
