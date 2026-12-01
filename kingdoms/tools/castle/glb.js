// LOLO WORLDS — a small glTF 2.0 binary (.glb) writer for the Royal Castle (no Blender needed): node tree with names,
// meshes (position, normal, uv, vertex colour, indices), PBR materials (base colour, metal, roughness, emission) and
// keyframe animations (rotation / scale / translation). Used by tools/castle/export.html.
import * as THREE from 'three';

export function writeGLB(root, animations = []) {
  const json = { asset: { version: '2.0', generator: 'LOLO WORLDS castle3d' }, scene: 0, scenes: [{ name: root.name, nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] };
  const chunks = []; let len = 0; const ext = new Set();
  const view = (arr, target) => { const pad = (4 - (len % 4)) % 4; if (pad) { chunks.push(new Uint8Array(pad)); len += pad; } const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); chunks.push(b); const v = { buffer: 0, byteOffset: len, byteLength: b.byteLength }; if (target) v.target = target; len += b.byteLength; json.bufferViews.push(v); return json.bufferViews.length - 1; };
  const acc = (arr, type, comp, target, minmax) => { const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type], a = { bufferView: view(arr, target), componentType: comp, count: arr.length / n, type }; if (minmax) { const mn = Array(n).fill(Infinity), mx = Array(n).fill(-Infinity); for (let k = 0; k < arr.length; k++) { const c = k % n; if (arr[k] < mn[c]) mn[c] = arr[k]; if (arr[k] > mx[c]) mx[c] = arr[k]; } a.min = mn; a.max = mx; } json.accessors.push(a); return json.accessors.length - 1; };
  const mats = new Map();
  const material = (m) => { if (mats.has(m)) return mats.get(m); const c = m.color || new THREE.Color(1, 1, 1), o = { name: m.name || 'Material', pbrMetallicRoughness: { baseColorFactor: [c.r, c.g, c.b, m.opacity != null ? m.opacity : 1], metallicFactor: m.metalness || 0, roughnessFactor: m.roughness != null ? m.roughness : 1 } };
    if (m.emissive && (m.emissive.r || m.emissive.g || m.emissive.b)) { const i = m.emissiveIntensity != null ? m.emissiveIntensity : 1; o.emissiveFactor = [m.emissive.r, m.emissive.g, m.emissive.b]; if (i !== 1) { o.extensions = { KHR_materials_emissive_strength: { emissiveStrength: i } }; ext.add('KHR_materials_emissive_strength'); } }
    if (m.wireframe) o.name += '_Collision'; json.materials.push(o); mats.set(m, json.materials.length - 1); return json.materials.length - 1; };
  const nodeOf = new Map(), skinned = [];
  const visit = (o) => { const n = { name: o.name || o.type }; const p = o.position, q = o.quaternion, s = o.scale;
    if (p.x || p.y || p.z) n.translation = [p.x, p.y, p.z]; if (q.x || q.y || q.z || q.w !== 1) n.rotation = [q.x, q.y, q.z, q.w]; if (s.x !== 1 || s.y !== 1 || s.z !== 1) n.scale = [s.x, s.y, s.z];
    json.nodes.push(n); const id = json.nodes.length - 1; nodeOf.set(o, id);
    if (o.isMesh) { const g = o.geometry, at = { POSITION: acc(new Float32Array(g.attributes.position.array), 'VEC3', 5126, 34962, true) };
      if (g.attributes.normal) at.NORMAL = acc(new Float32Array(g.attributes.normal.array), 'VEC3', 5126, 34962); if (g.attributes.uv) at.TEXCOORD_0 = acc(new Float32Array(g.attributes.uv.array), 'VEC2', 5126, 34962);
      if (g.attributes.color) at.COLOR_0 = acc(new Float32Array(g.attributes.color.array), 'VEC3', 5126, 34962);
      if (o.isSkinnedMesh && g.attributes.skinIndex) { at.JOINTS_0 = acc(new Uint16Array(g.attributes.skinIndex.array), 'VEC4', 5123, 34962); at.WEIGHTS_0 = acc(new Float32Array(g.attributes.skinWeight.array), 'VEC4', 5126, 34962); skinned.push([o, n]); }
      const prim = { attributes: at, material: material(o.material) }; if (g.index) { const big = g.attributes.position.count > 65535; prim.indices = acc(big ? new Uint32Array(g.index.array) : new Uint16Array(g.index.array), 'SCALAR', big ? 5125 : 5123, 34963); }
      json.meshes.push({ name: o.name, primitives: [prim] }); n.mesh = json.meshes.length - 1; }
    const kids = o.children.map(visit); if (kids.length) n.children = kids; return id; };
  json.scenes[0].nodes.push(visit(root));
  // skins: one per skeleton (the joints are the bone nodes, inverse bind matrices from three.js)
  const skins = new Map(); for (const [o, n] of skinned) { const sk = o.skeleton; if (!skins.has(sk)) { const ibm = new Float32Array(sk.bones.length * 16); sk.boneInverses.forEach((m, k) => ibm.set(m.elements, k * 16)); json.skins = json.skins || []; json.skins.push({ inverseBindMatrices: acc(ibm, 'MAT4', 5126), joints: sk.bones.map((b) => nodeOf.get(b)), skeleton: nodeOf.get(sk.bones[0]) }); skins.set(sk, json.skins.length - 1); } n.skin = skins.get(sk); }
  if (animations.length) json.animations = animations.map((a) => ({ name: a.name, samplers: [], channels: [] }));
  animations.forEach((a, k) => { const A = json.animations[k]; for (const ch of a.channels) { const node = nodeOf.get(ch.node); if (node == null) continue; const input = acc(new Float32Array(ch.times), 'SCALAR', 5126, undefined, true), output = acc(new Float32Array(ch.values), ch.path === 'rotation' ? 'VEC4' : 'VEC3', 5126);
    A.samplers.push({ input, output, interpolation: 'LINEAR' }); A.channels.push({ sampler: A.samplers.length - 1, target: { node, path: ch.path } }); } });
  if (ext.size) json.extensionsUsed = [...ext];
  const pad = (4 - (len % 4)) % 4; if (pad) { chunks.push(new Uint8Array(pad)); len += pad; } json.buffers.push({ byteLength: len });
  let js = new TextEncoder().encode(JSON.stringify(json)); const jp = (4 - (js.length % 4)) % 4; if (jp) { const t = new Uint8Array(js.length + jp); t.set(js); t.fill(32, js.length); js = t; }
  const total = 12 + 8 + js.length + 8 + len, out = new Uint8Array(total), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true); dv.setUint32(12, js.length, true); dv.setUint32(16, 0x4e4f534a, true); out.set(js, 20);
  let o = 20 + js.length; dv.setUint32(o, len, true); dv.setUint32(o + 4, 0x004e4942, true); o += 8; for (const c of chunks) { out.set(c, o); o += c.byteLength; }
  return out;
}
