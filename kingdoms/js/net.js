// LOLO KINGDOMS — Net: talks to the multiplayer server (kingdoms/server). Everything online is optional: without the
// Lolo token or without internet the game plays offline exactly as before.
// Server address: same site at /kingdoms-api (behind nginx) — or http://localhost:8790 while testing on this computer.
const TIMEOUT = 12000; // generous: a phone can be busy for a few seconds right after the game opens
function token() { try { return new URLSearchParams(location.search).get('token') || ''; } catch (e) { return ''; } }
function base() { try { const o = localStorage.getItem('lolo_kingdoms_mp'); if (o) return o; } catch (e) {} return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8790/api' : '/kingdoms-api/api'; }
export class Net {
  constructor() { this.tok = token(); this.url = base(); this.online = false; this.me = null; this.lastPush = 0; this.pending = null; }
  get canLogin() { return !!this.tok; }
  async call(method, path, body, keepalive) {
    if (!this.tok) throw new Error('login'); const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), TIMEOUT);
    try { const r = await fetch(this.url + '/' + path, { method, headers: { Authorization: 'Bearer ' + this.tok, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal, keepalive: !!keepalive }); const j = await r.json().catch(() => ({})); this.online = true; if (!r.ok) { const e = new Error(j.error || 'http ' + r.status); e.status = r.status; throw e; } return j; }
    catch (e) { if (e.name === 'AbortError' || e instanceof TypeError) this.online = false; throw e; } finally { clearTimeout(timer); }
  }
  async hello() { try { this.me = await this.call('GET', 'me'); } catch (e) { this.me = null; } return this.me; }
  setName(a, b) { return this.call('POST', 'name', { a, b }).then((j) => { if (this.me) this.me.name = j.name; return j.name; }); }
  pull() { return this.call('GET', 'kingdom').then((j) => j.save).catch(() => null); }
  // cloud save: at most every 20 s (the last one waits); `now` sends at once (leaving the page)
  push(save, now) {
    if (!this.tok || !this.me) return; this.pending = save; const due = this.lastPush + 20000 - Date.now();
    if (now || due <= 0) { const s = this.pending; this.pending = null; this.lastPush = Date.now(); return this.call('PUT', 'kingdom', { save: s }, now).catch(() => {}); }
    if (!this.timer) this.timer = setTimeout(() => { this.timer = null; if (this.pending) this.push(this.pending); }, due);
  }
  board() { return this.call('GET', 'leaderboard'); }
  kingdom(id) { return this.call('GET', 'kingdom/' + encodeURIComponent(id)); }
  gift(to, res) { return this.call('POST', 'gift', { to, res }); }
  emote(to, e) { return this.call('POST', 'emote', { to, e }); }
  // raids (the server decides the battle; the game only says when the attacker retreated)
  raidTargets() { return this.call('GET', 'raid/targets'); }
  raidStart(target) { return this.call('POST', 'raid/start', { target }); }
  raidBattle(id) { return this.call('GET', 'raid/battle/' + encodeURIComponent(id)); }
  raidFinish(id, retreatAt) { return this.call('POST', 'raid/finish', { id, retreatAt: retreatAt == null ? null : retreatAt }); }
  // territory map + castle sieges (the server keeps who owns each region and decides every siege)
  realm() { return this.call('GET', 'realm'); }
  realmClaim(region) { return this.call('POST', 'realm/claim', { region }); }
  siegeStart(region, army) { return this.call('POST', 'siege/start', { region, army }); }
  siegeFinish(id, orders, retreatAt) { return this.call('POST', 'siege/finish', { id, orders, retreatAt: retreatAt == null ? null : retreatAt }); }
  siegeGet(id) { return this.call('GET', 'siege/battle/' + encodeURIComponent(id)); }
  // alliances (the server checks every role and limit)
  ally() { return this.call('GET', 'ally'); }
  allyRank() { return this.call('GET', 'ally/rank').then((j) => j.rank || []); }
  allyDo(what, body) { return this.call('POST', 'ally/' + what, body || {}); }
  allyBattle(id) { return this.call('GET', 'ally/battle/' + encodeURIComponent(id)); }
  pushNow(save) { this.lastPush = Date.now(); return this.call('PUT', 'kingdom', { save }); }
  // live war (phase 3): seats on a shared War Map, invites, orders; the battle itself streams from the server
  warHello() { return this.call('POST', 'war/hello'); }
  warState() { return this.call('GET', 'war/state'); }
  warChallenge(to) { return this.call('POST', 'war/challenge', { to }); }
  warAnswer(id, ok) { return this.call('POST', 'war/answer', { id, ok: !!ok }); }
  warOrder(id, s, w) { return this.call('POST', 'war/order', w ? { id, s, w } : { id, s }); }
  // the live stream (Server-Sent Events read with fetch, so the sign-in goes in a header, never in the address)
  warStream(id, onMsg) {
    const ctl = new AbortController(), done = (async () => { const r = await fetch(this.url + '/war/stream/' + encodeURIComponent(id), { headers: { Authorization: 'Bearer ' + this.tok }, signal: ctl.signal }); if (!r.ok || !r.body) { const e = new Error('http ' + r.status); e.status = r.status; throw e; }
      const rd = r.body.getReader(), dec = new TextDecoder(); let buf = ''; for (;;) { const { value, done: end } = await rd.read(); if (end) return; buf += dec.decode(value, { stream: true }); let k; while ((k = buf.indexOf('\n\n')) >= 0) { const line = buf.slice(0, k); buf = buf.slice(k + 2); if (line.startsWith('data: ')) { try { onMsg(JSON.parse(line.slice(6))); } catch (e) { console.warn(e); } } } } })();
    return { done, stop: () => ctl.abort() };
  }
  inbox() { return this.call('GET', 'inbox').then((j) => j.items || []); }
  claim(ns) { return this.call('POST', 'inbox/claim', { n: ns }).then((j) => j.items || []); }
}
