// LOLO WORLDS — "download the game's files" on the home screen (Dec 2026). One tap keeps every big file (pictures,
// 3D models, the 3D engine — listed in files.json with a content hash) on the phone, with a progress bar. After that the
// game opens from the phone instead of the internet; only files that changed in an update are downloaded again.
// sw.js serves the kept files. Works where the browser allows it (Chrome, Android, Safari); elsewhere nothing shows.
import { lang } from './i18n.js';

const CACHE = 'lk-assets-v1';
const T = {
  ar: { get: '⬇️ نزّل ملفات اللعبة ({m} ميجا)', more: '⬇️ كمّل تنزيل الملفات (فاضل {m} ميجا)', upd: '⬇️ نزّل تحديث الملفات ({m} ميجا)', hint: 'مرة واحدة بس، وبعدها اللعبة تفتح أسرع', ing: '⬇️ بننزّل… {a} من {b} ميجا', done: '✅ ملفات اللعبة متنزلة على جهازك — هتفتح أسرع', fail: '⚠️ التنزيل وقف — دوس تاني يكمّل من مكانه', wifi: 'الأفضل على واي فاي' },
  en: { get: '⬇️ Download the game files ({m} MB)', more: '⬇️ Finish the download ({m} MB left)', upd: '⬇️ Download the update ({m} MB)', hint: 'Only once — then the game opens faster', ing: '⬇️ Downloading… {a} of {b} MB', done: '✅ The game files are on your device — it opens faster', fail: '⚠️ The download stopped — tap again to continue', wifi: 'Best on Wi-Fi' },
};
const tx = (k, p = {}) => ((T[lang()] || T.ar)[k] || k).replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? p[x] : ''));
const mb = (b) => (b / 1e6 < 10 ? (b / 1e6).toFixed(1) : Math.round(b / 1e6));

export class Offline {
  constructor(game) {
    this.g = game; this.state = 'off'; this.base = new URL('.', location.href).pathname;
    this.ok = 'serviceWorker' in navigator && typeof caches !== 'undefined' && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1');
    if (this.ok) this.init(); this.poll = setInterval(() => this.mount(), 700);
  }
  async init() {
    try { const r = await fetch('files.json', { cache: 'no-store' }); if (!r.ok) return; this.list = await r.json(); } catch (e) { return; }
    if (this.list.off) { try { for (const g of await navigator.serviceWorker.getRegistrations()) if (g.scope.endsWith(this.base)) await g.unregister(); await caches.delete(CACHE); } catch (e) {} return; }
    try { await navigator.serviceWorker.register('sw.js', { scope: './' }); } catch (e) {}
    await this.check(); this.render();
  }
  // how much is already on the phone (with the right hash)
  async check() {
    const c = await caches.open(CACHE); let haveB = 0, any = false; this.need = [];
    await Promise.all(this.list.files.map(async (f) => { const m = await c.match(this.base + f[0]); if (m && m.headers.get('x-lk-h') === f[2]) haveB += f[1]; else { if (m) any = true; this.need.push(f); } }));
    this.total = this.list.bytes; this.left = this.total - haveB; this.updating = any; this.state = this.need.length ? (haveB > this.total * 0.05 && !any ? 'part' : any ? 'upd' : 'none') : 'done';
  }
  mount() { const el = document.getElementById('sDl'); if (!el) return; if (el.dataset.st !== this.state + (this.pct || '')) this.render(); }
  render() {
    const el = document.getElementById('sDl'); if (!el) return; el.dataset.st = this.state + (this.pct || '');
    const S = this.state; if (S === 'off') { el.innerHTML = ''; return; }
    if (S === 'done') { el.innerHTML = `<small class="sdl-ok">${tx('done')}</small>`; return; }
    if (S === 'ing') { const p = Math.round(this.pct || 0); el.innerHTML = `<div class="sdl-bar"><i style="width:${p}%"></i></div><small>${tx('ing', { a: mb(this.got || 0), b: mb(this.goal || 0) })}</small>`; return; }
    const k = S === 'upd' ? 'upd' : S === 'part' ? 'more' : 'get';
    el.innerHTML = `<button class="ghost sdl-btn" type="button">${tx(k, { m: mb(this.left) })}</button><small>${this.failed ? tx('fail') : tx('hint') + ' · ' + tx('wifi')}</small>`;
    el.querySelector('button').onclick = (e) => { e.stopPropagation(); this.download(); };
  }
  async download() {
    if (this.state === 'ing' || !this.need) return; this.state = 'ing'; this.failed = false; this.got = 0; this.goal = this.need.reduce((n, f) => n + f[1], 0); this.pct = 0; this.render();
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
    const c = await caches.open(CACHE), todo = this.need.slice(); let bad = 0;
    const one = async () => { for (let f; (f = todo.shift());) {
      try { const r = await fetch(f[0] + (f[0].includes('?') ? '&' : '?') + 'lkdl=' + f[2], { cache: 'no-store' }); if (!r.ok) throw 0; const b = await r.blob(), hd = new Headers(r.headers); hd.set('x-lk-h', f[2]); await c.put(this.base + f[0], new Response(b, { status: 200, headers: hd })); }
      catch (e) { bad++; } this.got += f[1]; this.pct = (this.got / Math.max(1, this.goal)) * 100; this.render(); } };
    await Promise.all([one(), one(), one(), one(), one()]);
    await this.check(); this.failed = bad > 0 && this.state !== 'done'; this.pct = 0; this.render();
    try { const sw = navigator.serviceWorker.controller; if (sw) sw.postMessage('list'); } catch (e) {}
  }
}
