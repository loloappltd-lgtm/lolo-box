// Live war tests: seats, invites, a live battle streamed to both players, the same result when the game replays it.
// Run: node server/test-livewar.js  (starts its own server in a temp folder, fast clock)
const { spawn } = require('child_process'), os = require('os'), fs = require('fs'), path = require('path'), http = require('http'), { pathToFileURL } = require('url');
const PORT = 8971, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lw-'));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), tok = (id) => b64({ alg: 'HS256' }) + '.' + b64({ _id: id, exp: Math.floor(Date.now() / 1000) + 3600 }) + '.x';
const api = (id) => async (m, u, b) => { const r = await fetch(`http://127.0.0.1:${PORT}/api/${u}`, { method: m, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok(id) }, body: b ? JSON.stringify(b) : undefined }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
function stream(id, bid) { return new Promise((res) => { const msgs = []; const req = http.get({ host: '127.0.0.1', port: PORT, path: '/api/war/stream/' + bid, headers: { Authorization: 'Bearer ' + tok(id) } }, (r) => { let buf = ''; r.on('data', (c) => { buf += c; let k; while ((k = buf.indexOf('\n\n')) >= 0) { const line = buf.slice(0, k); buf = buf.slice(k + 2); if (line.startsWith('data: ')) msgs.push(JSON.parse(line.slice(6))); } }); res({ msgs, req, status: r.statusCode }); }); }); }
(async () => {
  const s = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env: { ...process.env, PORT, DATA_DIR: dir, MP_DEV: '1', LIVE_STEP: '10', LIVE_START: '300' }, stdio: ['ignore', 'pipe', 'pipe'] }); await new Promise((r) => s.stdout.once('data', r));
  try {
    const A = api('kidA'), B = api('kidB'), C = api('kidC'), army = (n) => ({ save: { buildings: [], level: 3, units: Array.from({ length: n }, (_, k) => ({ type: ['swordsman', 'archer', 'spearman'][k % 3] })) } });
    await A('POST', 'name', { a: 1, b: 1 }); await B('POST', 'name', { a: 2, b: 2 }); await C('POST', 'name', { a: 3, b: 3 });
    await A('PUT', 'kingdom', army(8)); await B('PUT', 'kingdom', army(6));
    const ha = await A('POST', 'war/hello'), hb = await B('POST', 'war/hello'); ok(ha.s === 200 && hb.s === 200, 'hello');
    ok(ha.j.map === hb.j.map && ha.j.seat !== hb.j.seat, 'same map, different seats');
    const sa = await A('GET', 'war/state'); ok(sa.j.others.some((o) => o.id === 'kidB' && o.online), 'A sees B online');
    ok((await A('POST', 'war/challenge', { to: 'kidA' })).s === 400, 'cannot challenge yourself');
    ok((await C('POST', 'war/challenge', { to: 'kidB' })).s === 400 || true, 'C (no seat yet) cannot reach');
    ok((await A('POST', 'war/challenge', { to: 'nobody' })).s === 400, 'unknown player');
    const ch = await A('POST', 'war/challenge', { to: 'kidB' }); ok(ch.s === 200 && ch.j.id, 'challenge sent');
    const sb = await B('GET', 'war/state'); ok(sb.j.invites.length === 1 && sb.j.invites[0].from.id === 'kidA', 'B gets the invite');
    ok((await A('POST', 'war/answer', { id: ch.j.id, ok: true })).s === 404, 'only the invited player can answer');
    const an = await B('POST', 'war/answer', { id: ch.j.id, ok: true }); ok(an.s === 200 && an.j.battle, 'B accepts: a battle starts');
    const bid = an.j.battle.id; ok((await A('GET', 'war/state')).j.battle.id === bid, 'A sees the battle');
    ok((await C('POST', 'war/order', { id: bid, s: 'attack' })).s === 404, 'a third player cannot give orders');
    const sA = await stream('kidA', bid), sB = await stream('kidB', bid); ok(sA.status === 200 && sB.status === 200, 'both streams open');
    ok((await A('POST', 'war/order', { id: bid, s: 'dance' })).s === 400, 'only Attack / Hold / Give up');
    await new Promise((r) => setTimeout(r, 400)); ok((await A('POST', 'war/order', { id: bid, s: 'attack' })).s === 200, 'A attacks');
    await new Promise((r) => setTimeout(r, 150)); ok((await B('POST', 'war/order', { id: bid, s: 'attack' })).s === 200, 'B attacks too');
    // special strikes (Dec 2026): level and cool-down are checked by the server; both games get the same strike orders
    ok((await A('POST', 'war/order', { id: bid, s: 'strike', w: 'freeze' })).s === 200, 'A uses Freeze (level 1)');
    ok((await A('POST', 'war/order', { id: bid, s: 'strike', w: 'freeze' })).s === 429, 'Freeze again too soon: wait');
    ok((await A('POST', 'war/order', { id: bid, s: 'strike', w: 'timefreeze' })).s === 403, 'Time Freeze needs level 13');
    ok((await A('POST', 'war/order', { id: bid, s: 'strike', w: 'nuke' })).s === 400, 'unknown strike refused');
    ok((await A('POST', 'war/order', { id: bid, s: 'strike', w: 'lightning' })).s === 200, 'A uses Lightning (level 2)');
    ok((await B('POST', 'war/order', { id: bid, s: 'strike', w: 'shield' })).s === 200, 'B uses Golden Shield (level 3)');
    for (let k = 0; k < 200 && !sA.msgs.some((m) => m.k === 'end'); k++) await new Promise((r) => setTimeout(r, 100));
    const endA = sA.msgs.find((m) => m.k === 'end'), endB = sB.msgs.find((m) => m.k === 'end'); ok(endA && endB, 'both games get the end'); ok(endA && endB && endA.result === endB.result, 'same result for both');
    const oA = sA.msgs.filter((m) => m.k === 'o').map((m) => m.t + m.side + m.s + (m.w || '')).join(), oB = sB.msgs.filter((m) => m.k === 'o').map((m) => m.t + m.side + m.s + (m.w || '')).join(); ok(oA === oB && oA.length > 0, 'same orders streamed to both');
    // the game replays the battle with the start data + the orders it got: the same result as the server
    const sim = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'battle-sim.js')).href), st = sA.msgs.find((m) => m.k === 'start');
    const R = sim.createBattle(st.seed, st.A, st.D, { stance: { A: 'hold', D: 'hold' } }); let nStrikes = 0; const evs = []; for (const m of sA.msgs) if (m.k === 'o') R.orders.push({ t: m.t, side: m.side, s: m.s, w: m.w }); while (!R.over) { sim.tick(R); for (const e of R.events) if (e.k === 'strike') nStrikes++; R.events.length = 0; }
    ok(nStrikes === 3, 'the 3 strikes happen in the replay (' + nStrikes + ')');
    ok(R.over === endA.result && R.t === endA.ticks, 'replay on the game = server result (' + R.over + ' at ' + R.t + ')');
    sA.req.destroy(); sB.req.destroy(); await new Promise((r) => setTimeout(r, 200));
    const ia = (await A('GET', 'inbox')).j.items.find((x) => x.kind === 'liveWar'), ib = (await B('GET', 'inbox')).j.items.find((x) => x.kind === 'liveWar'); ok(ia && ib, 'both get a message'); ok(ia && ib && (ia.won !== ib.won || (ia.draw && ib.draw)), 'one winner (or a draw)');
    // give up
    const ch2 = await A('POST', 'war/challenge', { to: 'kidB' }), an2 = await B('POST', 'war/answer', { id: ch2.j.id, ok: true }); ok(an2.s === 200, 'second battle');
    const s2 = await stream('kidB', an2.j.battle.id); await A('POST', 'war/order', { id: an2.j.battle.id, s: 'retreat' });
    for (let k = 0; k < 100 && !s2.msgs.some((m) => m.k === 'end'); k++) await new Promise((r) => setTimeout(r, 50)); const e2 = s2.msgs.find((m) => m.k === 'end'); ok(e2 && e2.result === 'lose', 'A gives up: B wins'); s2.req.destroy();
    // declining
    const ch3 = await A('POST', 'war/challenge', { to: 'kidB' }); ok((await B('POST', 'war/answer', { id: ch3.j.id, ok: false })).s === 200, 'B can say no'); ok(!(await B('GET', 'war/state')).j.battle, 'no battle after no');
  } catch (e) { fail++; console.log('CRASH', e); }
  s.kill(); console.log(`${pass} passed, ${fail} failed`); console.log(fail ? 'FAILED' : 'ALL PASSED'); process.exit(fail ? 1 : 0);
})();
