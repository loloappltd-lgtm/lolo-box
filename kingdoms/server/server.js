// LOLO KINGDOMS — multiplayer server (stage 1: cloud save, names, leaderboard, visits, gifts, preset messages).
// Plain Node.js (no npm packages). Run:  LOLO_JWT_SECRET=... node server.js     (port 8790 by default)
//
// Who is who: every request carries the player's Lolo token (the JWT the Lolo app gives the game) as
// "Authorization: Bearer <token>". The token is checked with LOLO_JWT_SECRET (HS256) — the secret lives only in the
// server environment, never in the repo. For local tests only, MP_DEV=1 accepts tokens without checking the signature.
//
// Child safety: no free text anywhere. Kingdom names are built from two preset word lists (+ a number), messages are a
// fixed list of emojis/phrases, gifts are a fixed amount with daily limits. Real names / emails are never stored.
//
// Storage: one JSON file per player in DATA_DIR (default ./data), written atomically.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { pathToFileURL } = require('url');

const PORT = +process.env.PORT || 8790, DATA = process.env.DATA_DIR || path.join(__dirname, 'data'), SECRET = process.env.LOLO_JWT_SECRET || '', DEV = process.env.MP_DEV === '1';
const ORIGINS = (process.env.ALLOW_ORIGINS || 'http://localhost:8765,http://127.0.0.1:8765').split(',').map((s) => s.trim()).filter(Boolean);
const NAME_A = 16, NAME_B = 16; // sizes of the preset word lists (the words themselves are in the game, in Arabic and English)
const EMOTES = ['hi', 'bravo', 'nice', 'haha', 'champ', 'friends'];
const GIFT = { amount: 25, res: ['food', 'wood', 'stone', 'gold'], perDay: 3, perTargetPerDay: 1 };
const EMOTE_LIMIT = { perDay: 20, perTargetPerDay: 3 };
const MAX_BODY = 300 * 1024, INBOX_MAX = 50;
if (!SECRET && !DEV) { console.error('LOLO_JWT_SECRET is not set (or MP_DEV=1 for local tests). Refusing to start.'); process.exit(1); }
fs.mkdirSync(path.join(DATA, 'players'), { recursive: true });

// ---------- auth ----------
const b64 = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
function playerId(token) {
  try {
    const [h, p, sig] = String(token || '').split('.'); if (!h || !p) return null;
    const head = JSON.parse(b64(h).toString()), body = JSON.parse(b64(p).toString());
    if (!DEV || SECRET) { if (head.alg !== 'HS256' || !sig) return null; const want = crypto.createHmac('sha256', SECRET).update(h + '.' + p).digest(); const got = b64(sig); if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return null; }
    if (body.exp && Date.now() / 1000 > body.exp) return null;
    const id = String(body._id || body.id || body.userId || body.sub || '').replace(/[^\w-]/g, '').slice(0, 40); return id || null;
  } catch (e) { return null; }
}
// ---------- storage ----------
const file = (id) => path.join(DATA, 'players', id + '.json');
const cache = new Map();
function load(id) { if (cache.has(id)) return cache.get(id); let p = null; try { p = JSON.parse(fs.readFileSync(file(id), 'utf8')); } catch (e) {} if (p) cache.set(id, p); return p; }
function store(p) { cache.set(p.id, p); const f = file(p.id), tmp = f + '.' + process.pid + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(p)); fs.renameSync(tmp, f); board.dirty = true; }
function all() { const out = []; for (const f of fs.readdirSync(path.join(DATA, 'players'))) if (f.endsWith('.json')) { const p = load(f.slice(0, -5)); if (p) out.push(p); } return out; }
const today = () => new Date().toISOString().slice(0, 10);
function newPlayer(id) { const p = { id, created: Date.now(), name: null, save: null, pub: null, inbox: [], sent: { day: today(), gifts: {}, emotes: {}, g: 0, e: 0 }, seq: 0 }; store(p); return p; }
function dayReset(p) { if (p.sent.day !== today()) p.sent = { day: today(), gifts: {}, emotes: {}, g: 0, e: 0 }; }
// ---------- kingdom power + public snapshot (what others can see) ----------
const UNIT_POWER = { swordsman: 10, spearman: 10, archer: 12, cavalry: 20, catapult: 30 };
const DECOR = new Set(['palm', 'well', 'banner']);
function summary(save) {
  const s = save || {}, B = Array.isArray(s.buildings) ? s.buildings : [], U = Array.isArray(s.units) ? s.units : [];
  const units = {}; for (const u of U) if (UNIT_POWER[u.type]) units[u.type] = (units[u.type] || 0) + 1;
  const freed = s.camp && Array.isArray(s.camp.captured) ? s.camp.captured.length : 0, level = Math.max(1, Math.min(99, +s.level || 1));
  let power = level * 50 + freed * 40; for (const b of B) if (b && b.progress >= 1 && !DECOR.has(b.type)) power += 10 * (+b.level || 1); for (const k in units) power += UNIT_POWER[k] * units[k];
  return { level, power: Math.round(power), freed, units, pop: +s.pop || 0, buildings: B.filter((b) => b && typeof b.type === 'string').slice(0, 200).map((b) => ({ type: String(b.type).slice(0, 20), i: b.i | 0, j: b.j | 0, level: b.level | 0 || 1, progress: Math.min(1, +b.progress || 0) })) };
}
const publicOf = (p) => ({ id: p.id, name: p.name, ...(p.pub || summary(null)), updatedAt: p.updatedAt || p.created });
// ---------- leaderboard (cached, rebuilt at most every 30 s) ----------
const board = { list: [], at: 0, dirty: true };
function leaderboard() { if (board.dirty || Date.now() - board.at > 30000) { board.list = all().filter((p) => p.name && p.pub).map((p) => ({ id: p.id, name: p.name, level: p.pub.level, power: p.pub.power, freed: p.pub.freed })).sort((a, b) => b.power - a.power || a.id.localeCompare(b.id)); board.at = Date.now(); board.dirty = false; } return board.list; }
// ---------- raids (stage 2): the shared battle simulator is an ES module in js/ — loaded once at start ----------
let RAIDS = null;
const simReady = import(pathToFileURL(path.join(__dirname, '..', 'js', 'battle-sim.js')).href).then((sim) => { RAIDS = require('./raids.js')({ DATA, load, store, all, pushInbox: (...a) => pushInbox(...a), summary, sim }); });
// castle sieges & the shared territory map (same simulator file as the game: js/siege-sim.js)
let SIEGES = null; const js = (f) => import(pathToFileURL(path.join(__dirname, '..', 'js', f)).href);
const siegeReady = Promise.all([js('siege-sim.js'), js('data/sieges.js')]).then(([sim, data]) => { SIEGES = require('./sieges.js')({ DATA, load, store, pushInbox: (...a) => pushInbox(...a), sim, data }); });
// alliances (Phase 10): field battles with battle-sim.js, castle stages with siege-sim.js
let ALLY = null; const allyReady = Promise.all([js('battle-sim.js'), js('siege-sim.js'), js('data/alliances.js')]).then(([bsim, ssim, data]) => { ALLY = require('./alliances.js')({ DATA, load, store, all, pushInbox: (...a) => pushInbox(...a), bsim, ssim, data }); });
// live war (phase 3): shared war maps and live battles (same simulator file as the game: js/battle-sim.js)
let LIVE = null; const liveReady = js('battle-sim.js').then((sim) => { LIVE = require('./livewar.js')({ DATA, load, store, pushInbox: (...a) => pushInbox(...a), sim }); });
const ADMIN_KEY = process.env.ADMIN_KEY || '';
// ---------- simple rate limit: 120 requests per minute per player ----------
const hits = new Map();
function limited(id) { const now = Date.now(), h = hits.get(id) || { t: now, n: 0 }; if (now - h.t > 60000) { h.t = now; h.n = 0; } h.n++; hits.set(id, h); return h.n > 120; }
// ---------- http ----------
function send(res, code, obj, origin) { const body = JSON.stringify(obj); const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }; if (origin && ORIGINS.includes(origin)) { h['Access-Control-Allow-Origin'] = origin; h['Vary'] = 'Origin'; } res.writeHead(code, h); res.end(body); }
function readBody(req) { return new Promise((ok, bad) => { let n = 0; const chunks = []; req.on('data', (c) => { n += c.length; if (n <= MAX_BODY) chunks.push(c); }); req.on('end', () => { if (n > MAX_BODY) return bad(new Error('too big')); try { ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { bad(e); } }); req.on('error', bad); }); } // an oversized body is read to the end (not kept) and answered 413
const validName = (n) => n && Number.isInteger(n.a) && Number.isInteger(n.b) && n.a >= 0 && n.a < NAME_A && n.b >= 0 && n.b < NAME_B;
function pushInbox(p, item) { p.seq = (p.seq || 0) + 1; p.inbox.push({ n: p.seq, at: Date.now(), ...item }); if (p.inbox.length > INBOX_MAX) p.inbox = p.inbox.slice(-INBOX_MAX); }

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin, url = new URL(req.url, 'http://x'), parts = url.pathname.replace(/^\/+|\/+$/g, '').split('/').filter((s) => s !== 'kingdoms-api');
  if (req.method === 'OPTIONS') { const h = { 'Access-Control-Allow-Methods': 'GET,POST,PUT', 'Access-Control-Allow-Headers': 'Authorization,Content-Type,X-Admin-Key', 'Access-Control-Max-Age': '600' }; if (origin && ORIGINS.includes(origin)) h['Access-Control-Allow-Origin'] = origin; res.writeHead(204, h); return res.end(); }
  try {
    if (parts[0] !== 'api') return send(res, 404, { error: 'not found' }, origin);
    if (parts[1] === 'health') return send(res, 200, { ok: true, dev: DEV }, origin);
    // admin tools (reports, mute, remove from alliance) — only with the ADMIN_KEY set on the server
    if (parts[1] === 'admin') { const M = req.method; if (!ADMIN_KEY || req.headers['x-admin-key'] !== ADMIN_KEY) return send(res, 403, { error: 'admin' }, origin); await allyReady; const q = parts.slice(2).join('/'), b = M === 'POST' ? await readBody(req) : {};
      if (M === 'GET' && q === 'reports') return send(res, 200, { reports: ALLY.admin.reports() }, origin); if (M === 'POST' && q === 'mute') return send(res, 200, ALLY.admin.mute(String(b.player || ''), b.hours), origin);
      if (M === 'POST' && q === 'kick') return send(res, 200, ALLY.admin.kick(String(b.player || '')), origin); if (M === 'POST' && q === 'close') return send(res, 200, ALLY.admin.close(b.id), origin); return send(res, 404, { error: 'not found' }, origin); }
    const id = playerId((req.headers.authorization || '').replace(/^Bearer\s+/i, '')); if (!id) return send(res, 401, { error: 'login' }, origin);
    if (limited(id)) return send(res, 429, { error: 'slow down' }, origin);
    const me = load(id) || newPlayer(id); dayReset(me); const r = parts.slice(1).join('/'), M = req.method;
    // who am I + how many unread messages
    if (M === 'GET' && r === 'me') return send(res, 200, { id, name: me.name, unread: me.inbox.filter((x) => !x.done).length, limits: { gift: GIFT, emote: EMOTE_LIMIT, giftsLeft: GIFT.perDay - me.sent.g }, savedAt: me.save ? me.save.savedAt || 0 : 0 }, origin);
    // choose the kingdom name from the two preset word lists; the server adds a number so names stay unique
    if (M === 'POST' && r === 'name') { const b = await readBody(req); if (!validName(b)) return send(res, 400, { error: 'name' }, origin);
      const used = new Set(all().filter((p) => p.name && p.name.a === b.a && p.name.b === b.b && p.id !== id).map((p) => p.name.n)); let n = me.name && me.name.a === b.a && me.name.b === b.b ? me.name.n : 1; while (used.has(n)) n++; me.name = { a: b.a, b: b.b, n }; store(me); return send(res, 200, { name: me.name }, origin); }
    // cloud save: the whole kingdom (private) + the public snapshot others can see
    if (M === 'PUT' && r === 'kingdom') { const b = await readBody(req); if (!b || !b.save || typeof b.save !== 'object' || !Array.isArray(b.save.buildings)) return send(res, 400, { error: 'save' }, origin);
      if (me.save && (+b.save.savedAt || 0) < (+me.save.savedAt || 0) && !b.force) return send(res, 409, { error: 'older', savedAt: me.save.savedAt }, origin); // never overwrite a newer save from another device
      me.save = b.save; me.pub = summary(b.save); me.updatedAt = Date.now(); store(me); return send(res, 200, { ok: true, power: me.pub.power }, origin); }
    if (M === 'GET' && r === 'kingdom') return send(res, 200, { save: me.save }, origin);
    // look at another kingdom (only what is public)
    if (M === 'GET' && parts[1] === 'kingdom' && parts[2]) { const o = /^[\w-]{1,40}$/.test(parts[2]) && load(parts[2]); if (!o || !o.pub || !o.name) return send(res, 404, { error: 'none' }, origin); return send(res, 200, publicOf(o), origin); }
    if (M === 'GET' && r === 'leaderboard') { const L = leaderboard(), k = L.findIndex((x) => x.id === id); return send(res, 200, { top: L.slice(0, 30).map((x, i) => ({ rank: i + 1, ...x })), me: k >= 0 ? { rank: k + 1, ...L[k] } : null, total: L.length }, origin); }
    // gift: a fixed amount of one resource, max 3 a day and 1 per friend a day (the sender's game pays for it)
    if (M === 'POST' && r === 'gift') { const b = await readBody(req), to = String(b.to || ''); const o = /^[\w-]{1,40}$/.test(to) && to !== id && load(to);
      if (!o || !o.name || !me.name) return send(res, 400, { error: 'who' }, origin); if (!GIFT.res.includes(b.res)) return send(res, 400, { error: 'res' }, origin);
      if (me.sent.g >= GIFT.perDay) return send(res, 429, { error: 'giftsDay' }, origin); if ((me.sent.gifts[to] || 0) >= GIFT.perTargetPerDay) return send(res, 429, { error: 'giftsFriend' }, origin);
      me.sent.g++; me.sent.gifts[to] = (me.sent.gifts[to] || 0) + 1; store(me); dayReset(o); pushInbox(o, { kind: 'gift', from: me.id, fromName: me.name, res: b.res, amount: GIFT.amount }); store(o); return send(res, 200, { ok: true, amount: GIFT.amount, left: GIFT.perDay - me.sent.g }, origin); }
    // preset message (emoji + phrase from a fixed list)
    if (M === 'POST' && r === 'emote') { const b = await readBody(req), to = String(b.to || ''); const o = /^[\w-]{1,40}$/.test(to) && to !== id && load(to);
      if (!o || !o.name || !me.name) return send(res, 400, { error: 'who' }, origin); if (!EMOTES.includes(b.e)) return send(res, 400, { error: 'emote' }, origin);
      if (me.sent.e >= EMOTE_LIMIT.perDay || (me.sent.emotes[to] || 0) >= EMOTE_LIMIT.perTargetPerDay) return send(res, 429, { error: 'emotes' }, origin);
      me.sent.e++; me.sent.emotes[to] = (me.sent.emotes[to] || 0) + 1; store(me); pushInbox(o, { kind: 'emote', from: me.id, fromName: me.name, e: b.e }); store(o); return send(res, 200, { ok: true }, origin); }
    // ---------- raids ----------
    if (parts[1] === 'raid') { await simReady; const q = parts.slice(2).join('/');
      if (M === 'GET' && q === 'targets') return send(res, 200, { targets: RAIDS.targets(me), rules: { shieldAfterLoss: RAIDS.RULES.shieldAfterLoss, lootShare: RAIDS.RULES.lootShare, lootCap: RAIDS.RULES.lootCap }, ...RAIDS.status(me) }, origin);
      if (M === 'GET' && q === 'status') return send(res, 200, RAIDS.status(me), origin);
      if (M === 'POST' && q === 'start') { const b = await readBody(req), r2 = RAIDS.start(me, b.target); return send(res, r2.code || 200, r2, origin); }
      if (M === 'POST' && q === 'finish') { const b = await readBody(req), r2 = RAIDS.finish(me, b.id, b.retreatAt == null ? null : b.retreatAt); return send(res, r2.code || 200, r2, origin); }
      if (M === 'GET' && parts[2] === 'battle' && parts[3]) { const v = RAIDS.battle(me, parts[3]); return v ? send(res, 200, v, origin) : send(res, 404, { error: 'none' }, origin); }
      return send(res, 404, { error: 'not found' }, origin); }
    // ---------- alliances ----------
    if (parts[1] === 'ally') { await allyReady; const q = parts.slice(2).join('/'), body = M === 'POST' ? await readBody(req) : {}; let r2 = null;
      if (M === 'GET' && q === '') r2 = ALLY.get(me); else if (M === 'GET' && q === 'rank') r2 = { rank: ALLY.ranking() };
      else if (M === 'GET' && parts[2] === 'battle' && parts[3]) { const b = ALLY.battle(me, parts[3]); r2 = b || { error: 'none', code: 404 }; }
      else if (M === 'POST') { const f = { create: () => ALLY.create(me, body), request: () => ALLY.request(me, String(body.id || '')), decide: () => ALLY.decide(me, String(body.player || ''), !!body.ok), deputy: () => ALLY.deputy(me, String(body.player || ''), !!body.on),
          remove: () => ALLY.remove(me, String(body.player || '')), leave: () => ALLY.leave(me), settings: () => ALLY.settings(me, body), chat: () => ALLY.chat(me, body.m), report: () => ALLY.report(me, body.n),
          'campaign/start': () => ALLY.startCampaign(me, String(body.t || '')), 'campaign/join': () => ALLY.join(me, body.army && typeof body.army === 'object' ? body.army : {}), 'campaign/fight': () => ALLY.fight(me, body.target == null ? null : String(body.target)),
          aid: () => ALLY.aid(me, String(body.to || ''), String(body.res || ''), +body.amount, body.req) }[q]; r2 = f ? f() : null; }
      if (!r2) return send(res, 404, { error: 'not found' }, origin); return send(res, r2.code || 200, r2, origin); }
    // ---------- territory map & sieges ----------
    if (parts[1] === 'realm' || parts[1] === 'siege') { await siegeReady; const q = parts.slice(1).join('/');
      if (M === 'GET' && q === 'realm') return send(res, 200, SIEGES.view(me), origin);
      if (M === 'POST' && q === 'realm/claim') { const b = await readBody(req), r2 = SIEGES.claim(me, String(b.region || '')); return send(res, r2.code || 200, r2, origin); }
      if (M === 'POST' && q === 'siege/start') { const b = await readBody(req), r2 = SIEGES.start(me, String(b.region || ''), b.army && typeof b.army === 'object' ? b.army : {}); return send(res, r2.code || 200, r2, origin); }
      if (M === 'POST' && q === 'siege/finish') { const b = await readBody(req), r2 = SIEGES.finish(me, b.id, Array.isArray(b.orders) ? b.orders : [], b.retreatAt == null ? null : b.retreatAt); return send(res, r2.code || 200, r2, origin); }
      if (M === 'GET' && parts[2] === 'battle' && parts[3]) { const v = SIEGES.battle(me, parts[3]); return v ? send(res, 200, v, origin) : send(res, 404, { error: 'none' }, origin); }
      return send(res, 404, { error: 'not found' }, origin); }
    // ---------- live war ----------
    if (parts[1] === 'war') { await liveReady; const q = parts.slice(2).join('/');
      if (M === 'GET' && parts[2] === 'stream' && parts[3]) { const h = {}; if (origin && ORIGINS.includes(origin)) { h['Access-Control-Allow-Origin'] = origin; h.Vary = 'Origin'; } if (LIVE.stream(me, parts[3], res, h)) return; return send(res, 404, { error: 'none' }, origin); }
      const b = M === 'POST' ? await readBody(req) : {}; let r2 = null;
      if (M === 'POST' && q === 'hello') r2 = LIVE.hello(me); else if (M === 'GET' && q === 'state') r2 = LIVE.state(me);
      else if (M === 'POST' && q === 'challenge') r2 = LIVE.challenge(me, String(b.to || '')); else if (M === 'POST' && q === 'answer') r2 = LIVE.answer(me, String(b.id || ''), !!b.ok);
      else if (M === 'POST' && q === 'order') r2 = LIVE.order(me, String(b.id || ''), String(b.s || ''), String(b.w || ''));
      if (!r2) return send(res, 404, { error: 'not found' }, origin); return send(res, r2.code || 200, r2, origin); }
    if (M === 'GET' && r === 'inbox') return send(res, 200, { items: me.inbox.slice().reverse() }, origin);
    // claim: marks items done; gifts are returned once so the game adds them (a second claim returns nothing)
    if (M === 'POST' && r === 'inbox/claim') { const b = await readBody(req), want = new Set((b.n || []).map(Number)), got = []; for (const x of me.inbox) if (want.has(x.n) && !x.done) { x.done = true; got.push(x); } store(me); return send(res, 200, { items: got }, origin); }
    return send(res, 404, { error: 'not found' }, origin);
  } catch (e) { return send(res, e && e.message === 'too big' ? 413 : 400, { error: e && e.message === 'too big' ? 'too big' : 'bad request' }, origin); }
});
server.listen(PORT, () => console.log(`LOLO KINGDOMS multiplayer server on :${PORT}${DEV ? ' (DEV: tokens not verified)' : ''}`));
module.exports = { summary, playerId };
