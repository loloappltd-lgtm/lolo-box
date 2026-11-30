// Alliance tests with test accounts only (kidA leader, kidB, kidC, kidD): node test-alliances.js
const { spawn } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const tok = (id) => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ _id: id, exp: Math.floor(Date.now() / 1000) + 3600 }) + '.x';
let fails = 0, port = 8870; const ok = (name, c, extra) => { console.log((c ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra).slice(0, 300) : '')); if (!c) fails++; };
async function server(dir, env = {}) { dir = dir || fs.mkdtempSync(path.join(os.tmpdir(), 'kally-')); const p = ++port; const s = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env: { ...process.env, PORT: p, DATA_DIR: dir, MP_DEV: '1', ADMIN_KEY: 'test-admin', ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); const logs = []; s.stdout.on('data', (d) => logs.push(String(d))); await new Promise((r) => s.stdout.once('data', r));
  const api = (id) => async (m, u, body, h = {}) => { const r = await fetch(`http://127.0.0.1:${p}/api/${u}`, { method: m, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok(id), ...h }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  return { A: api('kidA'), B: api('kidB'), C: api('kidC'), D: api('kidD'), stop: () => s.kill(), dir, logs }; }
const army = ['swordsman', 'swordsman', 'swordsman', 'spearman', 'spearman', 'archer', 'archer', 'archer', 'cavalry', 'cavalry', 'catapult', 'swordsman'];
const save = (level, units, res) => ({ v: 1, savedAt: Date.now(), level, pop: 8, res, buildings: [{ uid: 1, type: 'castle', i: 25, j: 25, level: 1, progress: 1 }, { uid: 2, type: 'house', i: 20, j: 20, level: 1, progress: 1 }], units: units.map((type, k) => ({ uid: k + 1, type, x: 0, z: 0, hp: null })), camp: { captured: [] }, xp: 10, ach: [] });
const RES = { food: 200, wood: 200, stone: 150, gold: 150, iron: 20 };
async function kids(S) { let n = 1; for (const K of [S.A, S.B, S.C, S.D]) { await K('POST', 'name', { a: n, b: n }); await K('PUT', 'kingdom', { save: save(3, army, RES) }); n++; } }
(async () => {
  let S = await server(); await kids(S);
  // 1) create — preset name / emblem / motto / size only
  let r = await S.A('POST', 'ally/create', { a: 0, b: 1, emblem: '<script>', motto: 'friends', size: 10 }); ok('emblem not in the list → refused', r.s === 400 && r.j.error === 'preset', r.j);
  r = await S.A('POST', 'ally/create', { a: 0, b: 1, emblem: '🦁', motto: 'call me 0100…', size: 10 }); ok('free-text motto → refused', r.s === 400, r.j);
  r = await S.A('POST', 'ally/create', { a: 0, b: 1, emblem: '🦁', motto: 'friends', size: 99 }); ok('size not in the list → refused', r.s === 400, r.j);
  r = await S.A('POST', 'ally/create', { a: 0, b: 1, emblem: '🦁', motto: 'friends', size: 10 }); const ally = r.j.ally; ok('create an alliance (leader = creator)', r.s === 200 && ally.you === 'leader' && ally.members.length === 1, r.j.error);
  r = await S.D('POST', 'ally/create', { a: 0, b: 1, emblem: '🐺', motto: 'calm', size: 10 }); ok('same words → numbered name (unique)', r.s === 200 && r.j.ally.name.n === 2, r.j.ally && r.j.ally.name);
  // 2–3) join requests, accept / refuse
  r = await S.B('GET', 'ally'); ok('a kid without alliance sees open alliances', r.j.ally === null && r.j.open.length >= 2, r.j.open.length);
  await S.B('POST', 'ally/request', { id: ally.id }); await S.C('POST', 'ally/request', { id: ally.id });
  r = await S.A('GET', 'ally'); ok('leader sees two requests', r.j.ally.requests.length === 2);
  r = await S.B('POST', 'ally/decide', { player: 'kidC', ok: true }); ok('a non-member can\'t accept', r.s !== 200, r.j);
  r = await S.A('POST', 'ally/decide', { player: 'kidB', ok: true }); ok('leader accepts kidB', r.s === 200 && r.j.ally.members.length === 2);
  r = await S.A('POST', 'ally/decide', { player: 'kidC', ok: false }); ok('leader refuses kidC', r.s === 200 && r.j.ally.members.length === 2 && r.j.ally.requests.length === 0);
  r = await S.C('GET', 'inbox'); ok('kidC is told (refused)', r.j.items.some((x) => x.kind === 'allyRefused'));
  // 4) roles: member can't accept / start; leader names a deputy who can accept but not remove or change settings
  await S.C('POST', 'ally/request', { id: ally.id });
  r = await S.B('POST', 'ally/decide', { player: 'kidC', ok: true }); ok('member can\'t accept', r.s === 403 && r.j.error === 'perm');
  r = await S.B('POST', 'ally/campaign/start', { t: 'defend' }); ok('member can\'t start a campaign', r.s === 403);
  r = await S.A('POST', 'ally/deputy', { player: 'kidB', on: true }); ok('leader makes kidB deputy', r.j.ally.members.find((m) => m.id === 'kidB').role === 'deputy');
  await S.A('POST', 'ally/settings', { deputyAccept: false }); r = await S.B('POST', 'ally/decide', { player: 'kidC', ok: true }); ok('leader can switch off "deputies accept"', r.s === 403);
  await S.A('POST', 'ally/settings', { deputyAccept: true });
  r = await S.B('POST', 'ally/decide', { player: 'kidC', ok: true }); ok('deputy accepts kidC', r.s === 200 && r.j.ally.members.length === 3);
  r = await S.B('POST', 'ally/remove', { player: 'kidC' }); ok('deputy can\'t remove members', r.s === 403);
  r = await S.B('POST', 'ally/settings', { emblem: '🐉' }); ok('deputy can\'t change settings', r.s === 403);
  r = await S.B('POST', 'ally/remove', { player: 'kidA' }); ok('nobody can remove the leader (no take-over)', r.s !== 200);
  r = await S.C('POST', 'ally/deputy', { player: 'kidC', on: true }); ok('a member can\'t make itself deputy', r.s === 403);
  r = await S.A('POST', 'ally/settings', { emblem: '🐉', size: 15 }); ok('leader changes emblem and size', r.j.ally.emblem === '🐉' && r.j.ally.size === 15);
  // 5–6) chat: presets only
  r = await S.B('POST', 'ally/chat', { m: 'hi' }); ok('preset message sent', r.s === 200);
  r = await S.C('POST', 'ally/chat', { m: 'call' }); ok('"everyone join" call: not for members', r.s === 403);
  for (const bad of ['hello my number is 0100', 'https://x.com', '<img src=x>', 'hi ', { t: 'hi' }]) { r = await S.C('POST', 'ally/chat', { m: bad }); if (r.s !== 400) ok('free text refused: ' + JSON.stringify(bad), false, r.j); }
  ok('free text / links / numbers / pictures refused', true);
  r = await S.B('POST', 'ally/chat', { m: 'ready' }); ok('too fast → slow down', r.s === 429 && r.j.error === 'slow');
  r = await S.A('GET', 'ally'); const msg = r.j.ally.chat.find((x) => x.m === 'hi'); ok('chat shows the message with the kingdom name only', msg && msg.fromName && !('id' in msg && typeof msg.id === 'string' && msg.id.includes('@')));
  r = await S.C('POST', 'ally/report', { n: msg.n }); ok('report a message', r.s === 200);
  r = await S.A('GET', 'admin/reports'); ok('admin endpoint needs the admin key', r.s === 403);
  r = await S.A('GET', 'admin/reports', null, { 'X-Admin-Key': 'test-admin' }); ok('admin sees the report', r.j.reports.length === 1 && r.j.reports[0].from === 'kidB');
  await S.A('POST', 'admin/mute', { player: 'kidB', hours: 1 }, { 'X-Admin-Key': 'test-admin' }); await new Promise((r) => setTimeout(r, 3100));
  r = await S.B('POST', 'ally/chat', { m: 'great' }); ok('muted kid can\'t chat', r.s === 403 && r.j.error === 'muted');
  r = await S.A('GET', 'admin/reports', null, { 'X-Admin-Key': 'test-admin' }); const rid = r.j.reports.length ? r.j.reports[0].id : null; ok('muting closes that kid\'s reports; names shown to the admin', r.j.reports.length === 0 || r.j.reports[0].fromName, r.j.reports.length);
  // 7–9) campaign: start, two members send soldiers, the server fights, contributions recorded
  r = await S.A('POST', 'ally/campaign/start', { t: 'defend' }); ok('leader starts a campaign', r.s === 200 && r.j.ally.campaign.status === 'active', r.j);
  r = await S.A('POST', 'ally/campaign/start', { t: 'road' }); ok('only one campaign at a time', r.j.error === 'busy');
  r = await S.A('POST', 'ally/campaign/fight', {}); ok('a stage needs at least 2 members', r.j.error === 'needMembers');
  r = await S.A('POST', 'ally/campaign/join', { army: { swordsman: 3, archer: 2, cavalry: 1 } }); ok('kidA sends 6 soldiers', r.s === 200 && r.j.ally.campaign.joined.kidA.n === 6);
  r = await S.A('POST', 'ally/campaign/join', { army: { swordsman: 99 } }); ok('the same soldiers can\'t be sent twice (only free ones)', r.s === 200 ? r.j.ally.campaign.joined.kidA.n === 7 : r.j.error === 'busyUnits', r.j.ally ? r.j.ally.campaign.joined.kidA : r.j);
  r = await S.C('POST', 'ally/campaign/join', { army: { spearman: 2, archer: 2, catapult: 1 } }); ok('kidC sends 5 soldiers', r.s === 200);
  r = await S.A('POST', 'ally/campaign/fight', {}); const f1 = r.j; ok('stage 1 fought on the server with two armies', r.s === 200 && f1.battle && Object.keys(f1.battle.share).length === 2, f1.battle);
  ok('each member\'s contribution recorded', f1.ally.members.filter((m) => m.contrib > 0).length >= 2, f1.ally.members.map((m) => [m.id, m.contrib]));
  r = await S.A('GET', 'ally/battle/' + f1.battle.id); ok('battle replay data (armies with owners)', r.s === 200 && r.j.A.some((u) => u.owner === 'kidC'));
  // stage 2 (if won) → campaign complete, rewards once
  if (f1.battle.result === 'win') { await S.A('POST', 'ally/campaign/join', { army: { swordsman: 4, archer: 3, cavalry: 2, catapult: 1 } }); await S.B('POST', 'ally/campaign/join', { army: { swordsman: 4, archer: 3, cavalry: 2, catapult: 1 } }); r = await S.A('POST', 'ally/campaign/fight', {}); ok('stage 2 fought', r.s === 200, r.j.battle); }
  r = await S.A('GET', 'ally'); const c = r.j.ally.campaign; ok('campaign finished (two stages won)', c.status === 'done', c.status);
  const rew = async (K) => (await K('GET', 'inbox')).j.items.filter((x) => x.kind === 'allyReward');
  const ra = await rew(S.A), rb = await rew(S.B), rc = await rew(S.C); ok('every participant got the reward once', ra.length === 1 && rb.length === 1 && rc.length === 1, [ra.length, rb.length, rc.length]);
  ok('the top helper got a bigger reward', [ra, rb, rc].some((x) => x[0] && x[0].top) && [ra, rb, rc].filter((x) => x[0] && x[0].top).length === 1);
  r = await S.A('POST', 'ally/campaign/fight', {}); ok('no fighting / rewards again after the end', r.s !== 200, r.j.error);
  // 10–11) resource help: small parcels, deducted once, received once, repeats ignored
  await S.A('PUT', 'kingdom', { save: save(3, army, RES) });
  r = await S.A('POST', 'ally/aid', { to: 'kidB', res: 'gold', amount: 9999, req: 'req-000001' }); ok('only the preset amounts', r.s === 400);
  r = await S.A('POST', 'ally/aid', { to: 'kidD', res: 'gold', amount: 20, req: 'req-000002' }); ok('only to members of your alliance', r.s === 400 && r.j.error === 'who');
  r = await S.A('POST', 'ally/aid', { to: 'kidB', res: 'gold', amount: 20, req: 'req-000003' }); ok('send 20 gold to kidB', r.s === 200, r.j);
  r = await S.A('POST', 'ally/aid', { to: 'kidB', res: 'gold', amount: 20, req: 'req-000003' }); ok('the same request again → not sent twice', r.j.again === true);
  let gold = (await S.A('GET', 'kingdom')).j.save.res.gold; ok('deducted once on the server copy', gold === 130, gold);
  let inb = (await S.B('GET', 'inbox')).j.items.filter((x) => x.kind === 'aid'); ok('kidB has one parcel', inb.length === 1 && inb[0].amount === 20);
  let cl = await S.B('POST', 'inbox/claim', { n: [inb[0].n] }); let cl2 = await S.B('POST', 'inbox/claim', { n: [inb[0].n] }); ok('received once (second claim empty)', cl.j.items.length === 1 && cl2.j.items.length === 0);
  await S.A('PUT', 'kingdom', { save: save(3, army, { ...RES, wood: 40 }) });
  r = await S.A('POST', 'ally/aid', { to: 'kidC', res: 'wood', amount: 25, req: 'req-000004' }); ok('can\'t drain a kingdom (keeps at least 30, max 20%)', r.j.error === 'tooMuch', r.j);
  await S.A('PUT', 'kingdom', { save: save(3, army, RES) }); await S.A('POST', 'ally/aid', { to: 'kidC', res: 'food', amount: 10, req: 'req-000005' }); await S.A('POST', 'ally/aid', { to: 'kidC', res: 'food', amount: 10, req: 'req-000006' });
  r = await S.A('POST', 'ally/aid', { to: 'kidC', res: 'food', amount: 10, req: 'req-000007' }); ok('daily limit (3 parcels)', r.s === 429 && r.j.error === 'daily');
  // castle stage: the leader tells all the catapults what to aim at; the replay gets the same orders
  await S.A('PUT', 'kingdom', { save: save(3, army, RES) }); await S.B('PUT', 'kingdom', { save: save(3, army, RES) });
  r = await S.A('POST', 'ally/campaign/start', { t: 'siege' }); ok('start the castle campaign', r.s === 200, r.j);
  const big = { swordsman: 4, spearman: 2, archer: 3, cavalry: 2, catapult: 1 };
  await S.A('POST', 'ally/campaign/join', { army: big }); await S.B('POST', 'ally/campaign/join', { army: big }); r = await S.A('POST', 'ally/campaign/fight', {}); ok('castle campaign stage 1 (field)', r.s === 200, r.j.battle && r.j.battle.result);
  if (r.j.battle && r.j.battle.result === 'win') { await S.A('POST', 'ally/campaign/join', { army: big }); await S.B('POST', 'ally/campaign/join', { army: big });
    r = await S.A('POST', 'ally/campaign/fight', { target: 'keep' }); ok('target not in the list → refused', r.s === 400 && r.j.error === 'target');
    r = await S.A('POST', 'ally/campaign/fight', { target: 'wF1' }); const sb = r.j.battle; ok('castle stage fought with the chosen target', r.s === 200 && sb, r.j.error);
    const rec = (await S.A('GET', 'ally/battle/' + sb.id)).j; const w1 = rec.sum.parts.find((q) => q.id === 'wF1'); ok('every catapult got the order and hit the wall wF1 (it fell, or the catapults were beaten first)', rec.kind === 'siege' && rec.orders.length === 2 && rec.target === 'wF1' && w1.hp < w1.maxHp, { orders: rec.orders, wF1: w1.hp, breaches: rec.sum.breaches, result: rec.result });
    const { pathToFileURL } = require('url'); const ssim = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'siege-sim.js')).href);
    const rep = ssim.summarize(ssim.run(rec.seed, rec.A, rec.D, rec.castle, rec.orders, null)); ok('the game\'s replay with the same orders = the server\'s result', rep.result === rec.sum.result && rep.ticks === rec.sum.ticks, [rep.result, rep.ticks, rec.sum.ticks]); }
  // 12) ranking
  r = await S.A('GET', 'ally/rank'); ok('ranking: both alliances, campaign alliance first', r.j.rank.length === 2 && r.j.rank[0].id === ally.id && r.j.rank[0].done >= 1, r.j.rank.map((x) => [x.id, x.score, x.done, x.members]));
  // 13) restart: everything kept
  S.stop(); await new Promise((r) => setTimeout(r, 300)); const dir = S.dir; S = await server(dir);
  r = await S.A('GET', 'ally'); ok('after a server restart the alliance, roles, campaign history are kept', r.j.ally && r.j.ally.members.length === 3 && r.j.ally.members.find((m) => m.id === 'kidB').role === 'deputy' && r.j.ally.history.length >= 1 && r.j.ally.done >= 1);
  // leaving: kidC leaves; leader leaves → deputy becomes leader (never empty / never stolen)
  r = await S.C('POST', 'ally/leave', {}); ok('member leaves', r.s === 200); r = await S.A('POST', 'ally/leave', {}); r = await S.B('GET', 'ally'); ok('leader leaves → the deputy leads', r.j.ally && r.j.ally.you === 'leader');
  const kA = (await S.A('GET', 'kingdom')).j.save; ok('kingdom saves untouched by the alliance (army, buildings)', kA.units.length === army.length && kA.buildings.length === 2);
  S.stop(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
