// LOLO WORLDS — keeps the game's BIG files on the phone (pictures, 3D models, the 3D engine) so the game opens fast
// after the first time. Rules (learned from LOLO BOX's old cache problem):
//  • Only files listed in files.json (assets/ and js/lib/), each checked by its content hash: a changed file is
//    downloaded again by itself, so updates always arrive.
//  • Never the game's code (index.html, js/*.js, css), never the server API, never music (audio needs range requests).
//  • files.json missing → nothing is cached (plain network). files.json {"off": true} → the cache is deleted and this
//    worker removes itself. Never delete this file from the server while players have it: publish {"off": true} instead.
const CACHE = 'lk-assets-v1';
let H = null, listP = null;
const base = () => new URL(self.registration.scope).pathname;
function loadList() {
  if (!listP) listP = (async () => {
    try { const r = await fetch(base() + 'files.json', { cache: 'no-store' }); if (!r.ok) { H = {}; return; } const j = await r.json();
      if (j.off) { H = {}; await caches.delete(CACHE); await self.registration.unregister(); return; }
      const m = {}; for (const [p, , h] of j.files || []) m[p] = h; H = m;
    } catch (e) { H = H || {}; } finally { setTimeout(() => (listP = null), 60e3); } // read the list again at most once a minute
  })();
  return listP;
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => { await loadList(); for (const k of await caches.keys()) if (k.startsWith('lk-assets') && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', (e) => { if (e.data === 'list') { listP = null; e.waitUntil(loadList()); } });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url); if (u.origin !== location.origin || u.searchParams.has('lkdl')) return;
  const b = base(); if (!u.pathname.startsWith(b)) return; let rel; try { rel = decodeURIComponent(u.pathname.slice(b.length)); } catch (x) { return; }
  if (!(rel.startsWith('assets/') || rel.startsWith('js/lib/')) || rel.startsWith('assets/music/') || rel === 'assets/manifest.json') return;
  e.respondWith(serve(req, b + rel, rel));
});
async function serve(req, key, rel) {
  if (H === null) await loadList(); const h = H && H[rel]; if (!h) return fetch(req);
  const c = await caches.open(CACHE), hit = await c.match(key); if (hit && hit.headers.get('x-lk-h') === h) return hit;
  const r = await fetch(req); if (r.ok && r.status === 200) keep(c, key, r.clone(), h); return r;
}
async function keep(c, key, r, h) { try { const b = await r.blob(), hd = new Headers(r.headers); hd.set('x-lk-h', h); await c.put(key, new Response(b, { status: 200, headers: hd })); } catch (e) {} }
