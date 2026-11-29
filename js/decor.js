// LOLO BOX — shared scenery scatter (LOLO_DECOR_2026): sand/grass patches, rocks, dry shrubs, flowers, low dunes,
// palm groups, resting camels and Bedouin tents, placed only on free ground (away from buildings, roads and paths).
import * as THREE from 'three';
import { mergeGeometries } from './jsm/utils/BufferGeometryUtils.js';

export function scatter(o) {
  const { toon, parent, off = 0, solids = [], circles = [], areas, keep = [], ok = () => true, seed = 7, palm } = o;
  const n = Object.assign({ patch: 0, rock: 0, shrub: 0, flower: 0, dune: 0, palm: 0, camel: 0, tent: 0 }, o.n);
  const col = Object.assign({ patch: ['#e0c99b', '#f2e2c0', '#d9bf8e'], dune: ['#ecc98a', '#f3d79e'], rock: ['#b9864f', '#a8784a', '#c69a66'], shrub: ['#8f9a4a', '#a6a85a', '#7d8c3e'], flower: ['#ff7ab8', '#ffd23f', '#ffffff', '#b48cff'] }, o.col);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[(r() * a.length) | 0];
  const area = () => { const a = areas[(r() * areas.length) | 0]; return [a[0] + r() * (a[1] - a[0]), a[2] + r() * (a[3] - a[2])]; };
  const free = (x, z, pad) => {
    if (!ok(x, z)) return false; const X = off + x;
    for (const k of keep) if (x > k[0] - pad && x < k[1] + pad && z > k[2] - pad && z < k[3] + pad) return false;
    for (const b of solids) if (X > b.x0 - pad && X < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) return false;
    for (const c of circles) if (Math.hypot(X - c.x, z - c.z) < c.r + pad) return false;
    return true;
  };
  const L = [], F = []; const block = (x, z, rad) => circles.push({ x: off + x, z, r: rad });
  const place = (cnt, pad, fn) => { let k = 0; for (let t = 0; t < cnt * 6 && k < cnt; t++) { const [x, z] = area(); if (!free(x, z, pad)) continue; fn(x, z); k++; } };
  place(n.patch, 1, (x, z) => F.push([x, 0.03, z, 3 + r() * 7, 0.02, 3 + r() * 7, pick(col.patch)]));
  place(n.rock, 2, (x, z) => { const w = 0.8 + r() * 1.8; L.push([x, w * 0.35, z, w, w * 0.7, w * 0.8, pick(col.rock)]); if (w > 1.6) L.push([x + w * 0.5, w * 0.2, z + 0.3, w * 0.5, w * 0.4, w * 0.5, pick(col.rock)]); if (w > 1.4) block(x, z, w * 0.5); });
  place(n.shrub, 1.5, (x, z) => { const c = pick(col.shrub); L.push([x, 0.35, z, 1, 0.7, 1, c], [x + 0.4, 0.55, z - 0.2, 0.6, 0.5, 0.6, c], [x - 0.35, 0.5, z + 0.3, 0.5, 0.5, 0.5, c]); });
  place(n.flower, 1, (x, z) => { for (let i = 0; i < 3; i++) { const dx = (r() - 0.5) * 1.4, dz = (r() - 0.5) * 1.4; L.push([x + dx, 0.25, z + dz, 0.18, 0.5, 0.18, '#3e8f36'], [x + dx, 0.55, z + dz, 0.36, 0.26, 0.36, pick(col.flower)]); } });
  place(n.dune, 8, (x, z) => { const w = 9 + r() * 12, a = pick(col.dune), b = pick(col.dune); L.push([x, 0.5, z, w, 1, w * 0.55, a], [x + 0.8, 1.35, z, w * 0.62, 0.8, w * 0.34, b], [x + 1.4, 2, z, w * 0.3, 0.6, w * 0.18, a]); block(x, z, w * 0.28); });
  if (palm) place(n.palm, 3, (x, z) => { for (let i = 0; i < 3; i++) palm(x + (r() - 0.5) * 6, z + (r() - 0.5) * 6); block(x, z, 2.5); });
  place(n.camel, 4, (x, z) => { const c = '#d2a66a', d = '#b8854a'; L.push([x, 1.5, z, 1.3, 1.1, 3.2, c], [x, 2.25, z - 0.2, 1, 0.7, 1.2, d], [x, 2.3, z + 1.9, 0.6, 1.6, 0.6, c], [x, 3.05, z + 2.25, 0.6, 0.55, 1, c], [x, 3.15, z + 2.7, 0.35, 0.3, 0.3, '#2b1d12']); for (const [dx, dz] of [[-0.4, -1.2], [0.4, -1.2], [-0.4, 1.1], [0.4, 1.1]]) L.push([x + dx, 0.5, z + dz, 0.3, 1, 0.3, d]); block(x, z, 1.8); });
  place(n.tent, 6, (x, z) => { L.push([x, 1.2, z, 6, 2.4, 4, '#3a2a26'], [x, 2.6, z, 6.4, 0.4, 4.4, '#2a1c1a'], [x, 1, z + 2.05, 5.6, 0.25, 0.1, '#c8203c'], [x, 1.4, z + 2.05, 5.6, 0.18, 0.1, '#f2c234'], [x + 4.4, 0.25, z + 1, 1.8, 0.5, 1.2, '#c8203c']); block(x, z, 3.6); });
  const add = (list, shadow) => { const by = {}; for (const [x, y, z, w, h, d, c] of list) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); (by[c] = by[c] || []).push(g); } for (const c in by) { const m = new THREE.Mesh(mergeGeometries(by[c]), toon(c)); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); } };
  add(F, false); add(L, true);
  return L.length + F.length;
}
