// Tests for the multiplayer server: node test.js   (starts its own servers on ports 8791/8792 with a temp data folder)
const { spawn } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os'), crypto = require('crypto');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const unsigned = (id) => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ _id: id, exp: Math.floor(Date.now() / 1000) + 3600 }) + '.x';
const signed = (id, secret, exp = 3600) => { const h = b64({ alg: 'HS256', typ: 'JWT' }), p = b64({ _id: id, exp: Math.floor(Date.now() / 1000) + exp }); return h + '.' + p + '.' + crypto.createHmac('sha256', secret).update(h + '.' + p).digest('base64url'); };
let fails = 0; const ok = (name, c, extra) => { console.log((c ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); if (!c) fails++; };
function start(port, env) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kmp-')); const p = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env: { ...process.env, PORT: port, DATA_DIR: dir, ...env }, stdio: 'pipe' }); return new Promise((r) => p.stdout.on('data', () => r(p))); }
const api = (port, tok) => async (m, u, body) => { const r = await fetch(`http://127.0.0.1:${port}/api/${u}`, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
const save = (lvl, at, extra = {}) => ({ v: 1, savedAt: at, level: lvl, pop: 8, res: { food: 50 }, buildings: [{ uid: 1, type: 'castle', i: 25, j: 25, level: 1, progress: 1 }, { uid: 2, type: 'house', i: 20, j: 20, level: 2, progress: 1 }], units: [{ uid: 1, type: 'swordsman' }, { uid: 2, type: 'cavalry' }], camp: { captured: ['oasis'] }, ...extra });
(async () => {
  const dev = await start(8791, { MP_DEV: '1' }); const A = api(8791, unsigned('kidA')), B = api(8791, unsigned('kidB')), N = api(8791, null);
  try {
    ok('health', (await N('GET', 'health')).j.ok);
    ok('no token → 401', (await N('GET', 'me')).s === 401);
    ok('me (new player, no name)', (await A('GET', 'me')).j.name === null);
    ok('bad name rejected', (await A('POST', 'name', { a: 99, b: 0 })).s === 400);
    ok('free-text name impossible', (await A('POST', 'name', { a: 'x', b: 'hello' })).s === 400);
    const nA = (await A('POST', 'name', { a: 3, b: 5 })).j.name, nB = (await B('POST', 'name', { a: 3, b: 5 })).j.name; ok('same words → different numbers', nA.n === 1 && nB.n === 2, [nA, nB]);
    ok('cloud save', (await A('PUT', 'kingdom', { save: save(4, 1000) })).j.ok);
    ok('older save from another device refused', (await A('PUT', 'kingdom', { save: save(3, 900) })).s === 409);
    ok('load my save back', (await A('GET', 'kingdom')).j.save.level === 4);
    await B('PUT', 'kingdom', { save: save(2, 1000, { units: [] }) });
    const pub = (await B('GET', 'kingdom/kidA')).j; ok('public view of another kingdom (no resources)', pub.name.a === 3 && pub.level === 4 && pub.res === undefined && pub.buildings.length === 2, { power: pub.power, units: pub.units });
    ok('power formula', pub.power === 4 * 50 + 40 + 10 + 20 + 10 + 20, pub.power);
    const lb = (await B('GET', 'leaderboard')).j; ok('leaderboard order + my rank', lb.top[0].id === 'kidA' && lb.me.rank === 2 && lb.total === 2, lb.me);
    ok('gift to friend', (await B('POST', 'gift', { to: 'kidA', res: 'wood' })).j.amount === 25);
    ok('second gift same friend same day refused', (await B('POST', 'gift', { to: 'kidA', res: 'gold' })).s === 429);
    ok('gift of an unknown resource refused', (await A('POST', 'gift', { to: 'kidB', res: 'iron' })).s === 400);
    ok('gift to yourself refused', (await A('POST', 'gift', { to: 'kidA', res: 'wood' })).s === 400);
    ok('preset message', (await B('POST', 'emote', { to: 'kidA', e: 'hi' })).j.ok);
    ok('free-text message refused', (await B('POST', 'emote', { to: 'kidA', e: 'meet me at…' })).s === 400);
    let st = 0; for (let k = 0; k < 3; k++) st = (await B('POST', 'emote', { to: 'kidA', e: 'bravo' })).s; ok('message limit per friend per day', st === 429);
    const me = (await A('GET', 'me')).j; ok('unread count (1 gift + 3 messages)', me.unread === 4, me.unread);
    const inbox = (await A('GET', 'inbox')).j.items; ok('inbox has the gift and messages, newest first', inbox.length === 4 && inbox[0].n > inbox[3].n && inbox.some((x) => x.kind === 'gift' && x.res === 'wood' && x.fromName.a === 3));
    const gift = inbox.find((x) => x.kind === 'gift'); const c1 = (await A('POST', 'inbox/claim', { n: [gift.n] })).j.items, c2 = (await A('POST', 'inbox/claim', { n: [gift.n] })).j.items; ok('a gift can be claimed once only', c1.length === 1 && c2.length === 0);
    ok('bad player id in URL', (await A('GET', 'kingdom/..%2F..%2Fetc')).s === 404);
    ok('body too big refused (413)', (await A('PUT', 'kingdom', { save: { buildings: [], junk: 'x'.repeat(400000) } })).s === 413);
  } finally { dev.kill(); }
  // real mode: tokens must be signed with the secret
  const real = await start(8792, { LOLO_JWT_SECRET: 'test-secret-123' }); const R = (tok) => api(8792, tok);
  try {
    ok('signed token accepted', (await R(signed('kidC', 'test-secret-123'))('GET', 'me')).s === 200);
    ok('unsigned token refused', (await R(unsigned('kidC'))('GET', 'me')).s === 401);
    ok('wrong secret refused', (await R(signed('kidC', 'nope'))('GET', 'me')).s === 401);
    ok('expired token refused', (await R(signed('kidC', 'test-secret-123', -10))('GET', 'me')).s === 401);
  } finally { real.kill(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
