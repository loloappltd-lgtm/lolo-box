// LOLO KINGDOMS — grid A* (8 directions, no corner cutting) over the WorldManager's walkable tiles.
import { N } from './world.js';

export function findPath(world, si, sj, ti, tj, maxIter = 6000) {
  if (!world.inside(ti, tj)) return null;
  if (!world.walkable(ti, tj)) { const n = nearestFree(world, ti, tj); if (!n) return null; [ti, tj] = n; }
  const key = (i, j) => j * N + i, open = [[si, sj]], g = new Map([[key(si, sj), 0]]), came = new Map(), f = new Map([[key(si, sj), h(si, sj)]]), closed = new Set();
  function h(i, j) { const dx = Math.abs(i - ti), dy = Math.abs(j - tj); return dx + dy - 0.586 * Math.min(dx, dy); }
  let it = 0;
  while (open.length && it++ < maxIter) {
    let bi = 0; for (let k = 1; k < open.length; k++) if (f.get(key(...open[k])) < f.get(key(...open[bi]))) bi = k;
    const [ci, cj] = open.splice(bi, 1)[0], ck = key(ci, cj);
    if (ci === ti && cj === tj) { const out = [[ci, cj]]; let c = ck; while (came.has(c)) { c = came.get(c); out.push([c % N, (c / N) | 0]); } return out.reverse(); }
    closed.add(ck);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ni = ci + di, nj = cj + dj, nk = key(ni, nj); if (closed.has(nk) || !world.walkable(ni, nj)) continue; if (di && dj && (!world.walkable(ci + di, cj) || !world.walkable(ci, cj + dj))) continue;
      const ng = g.get(ck) + (di && dj ? 1.414 : 1); if (ng < (g.has(nk) ? g.get(nk) : Infinity)) { came.set(nk, ck); g.set(nk, ng); f.set(nk, ng + h(ni, nj)); if (!open.some(([a, b]) => a === ni && b === nj)) open.push([ni, nj]); } }
  }
  return null;
}
export function nearestFree(world, i, j, maxR = 8) { for (let r = 0; r <= maxR; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; if (world.walkable(i + di, j + dj)) return [i + di, j + dj]; } return null; }
// free tiles spiralling out from a centre, for group formations
export function formation(world, i, j, n) { const out = [], used = new Set(); for (let r = 0; r <= 10 && out.length < n; r++) for (let dj = -r; dj <= r && out.length < n; dj++) for (let di = -r; di <= r && out.length < n; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const a = i + di, b = j + dj, k = a + ',' + b; if (!used.has(k) && world.walkable(a, b)) { used.add(k); out.push([a, b]); } } return out; }
