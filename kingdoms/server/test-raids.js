// Raid tests with TWO test accounts only (kidA, kidB): node test-raids.js
// Each scenario starts a fresh server (MP_DEV, temp data folder) so the once-a-day rules don't mix scenarios.
const { spawn } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os'), { pathToFileURL } = require('url');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const tok = (id) => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ _id: id, exp: Math.floor(Date.now() / 1000) + 3600 }) + '.x';
let fails = 0, port = 8810; const ok = (name, c, extra) => { console.log((c ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); if (!c) fails++; };
async function server() { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kraid-')), p = ++port; const s = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env: { ...process.env, PORT: p, DATA_DIR: dir, MP_DEV: '1' }, stdio: ['ignore', 'pipe', 'pipe'] }); const logs = []; s.stdout.on('data', (d) => logs.push(String(d))); await new Promise((r) => s.stdout.once('data', r));
  const api = (id) => async (m, u, body) => { const r = await fetch(`http://127.0.0.1:${p}/api/${u}`, { method: m, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok(id) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  return { A: api('kidA'), B: api('kidB'), C: api('kidC'), stop: () => s.kill(), dir, logs }; }
const save = (level, army, res, at = Date.now()) => ({ v: 1, savedAt: at, level, pop: 8, res, buildings: [{ uid: 1, type: 'castle', i: 25, j: 25, level: 1, progress: 1 }, { uid: 2, type: 'house', i: 20, j: 20, level: 1, progress: 1 }, { uid: 3, type: 'farm', i: 18, j: 30, level: 2, progress: 1 }], units: army.map((type, k) => ({ uid: k + 1, type, x: 0, z: 0, hp: null })), camp: { captured: [] }, xp: 10, ach: ['first_house'] });
const strong = ['swordsman', 'swordsman', 'swordsman', 'spearman', 'spearman', 'archer', 'archer', 'archer', 'cavalry', 'cavalry', 'catapult', 'swordsman'];
const weak = ['archer', 'archer'];
async function setup(S, aArmy, bArmy, bRes) { await S.A('POST', 'name', { a: 1, b: 1 }); await S.B('POST', 'name', { a: 2, b: 2 }); await S.A('PUT', 'kingdom', { save: save(3, aArmy, { food: 100, wood: 100, stone: 50, gold: 80, iron: 10 }) }); await S.B('PUT', 'kingdom', { save: save(3, bArmy, bRes || { food: 300, wood: 300, stone: 300, gold: 1000, iron: 500 }) }); }
(async () => {
  const sim = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'battle-sim.js')).href);
  // ---- 1, 2, 3, 6, 7, 8, 9, 10, 12: A (strong) attacks B (weak, not connected) ----
  let S = await server();
  try {
    await setup(S, strong, weak, { food: 300, wood: 55, stone: 300, gold: 1000, iron: 500 });
    const bBefore = (await S.B('GET', 'kingdom')).j.save;
    const T = (await S.A('GET', 'raid/targets')).j; ok('1 target list shows B with level and power, can attack', T.targets.length === 1 && T.targets[0].id === 'kidB' && T.targets[0].can && T.targets[0].level === 3, T.targets[0]);
    ok('cannot attack yourself', (await S.A('POST', 'raid/start', { target: 'kidA' })).j.error === 'self');
    const st = await S.A('POST', 'raid/start', { target: 'kidB' }); const bt = st.j.battle;
    ok('1 attack starts: both armies, no private resources of B', st.s === 200 && bt.A.length === strong.length && bt.D.length === 2 && !JSON.stringify(bt).includes('"res"'), { A: bt.A.length, D: bt.D.length });
    ok('2 offline defense: B never connected, its saved army defends', bt.D.every((u) => u.type === 'archer'));
    // the game shows the same battle the server will compute
    const local = sim.summarize(sim.run(bt.seed, bt.A, bt.D, null));
    const fin = await S.A('POST', 'raid/finish', { id: bt.id, result: 'win', loot: { gold: 99999 }, xp: 5000 }); const R1 = fin.j.result;
    ok('3 attacker wins (server result)', R1.result === 'win' && R1.defendersLeft === 0, R1);
    ok('server result = what the game showed (same seed → same battle)', local.result === R1.result && local.ticks === R1.ticks && local.attackersLeft === R1.attackersLeft, { local: [local.result, local.ticks], server: [R1.result, R1.ticks] });
    ok('6 loot: 10% with caps (food 30, wood 5, stone 30, gold capped 30, iron capped 10)', JSON.stringify(R1.loot) === JSON.stringify({ food: 30, wood: 5, stone: 30, gold: 30, iron: 10 }), R1.loot);
    ok('12 fake result / loot / xp in the request are ignored', R1.loot.gold === 30 && R1.xp === 40);
    const again = await S.A('POST', 'raid/finish', { id: bt.id }); ok('7 finishing twice gives the same result and no new reward', again.j.again === true && JSON.stringify(again.j.result) === JSON.stringify(R1));
    const inA = (await S.A('GET', 'inbox')).j.items.filter((x) => x.kind === 'raidWin'); ok('7 exactly one reward in the attacker inbox', inA.length === 1 && inA[0].xp === 40, inA.length);
    const inB = (await S.B('GET', 'inbox')).j.items.filter((x) => x.kind === 'raided'); ok('B is told what was taken (applied by its game, once)', inB.length === 1 && inB[0].lost.gold === 30 && inB[0].auto === true);
    const c1 = (await S.B('POST', 'inbox/claim', { n: [inB[0].n] })).j.items.length, c2 = (await S.B('POST', 'inbox/claim', { n: [inB[0].n] })).j.items.length; ok('the loss is applied once only', c1 === 1 && c2 === 0);
    const T2 = (await S.A('GET', 'raid/targets')).j.targets[0]; ok('8 shield after the attack (about 6 h)', T2.can === false && T2.why === 'shield' && Math.abs(T2.until - Date.now() - 6 * 3600e3) < 60e3, { why: T2.why });
    ok('9 a shielded kingdom cannot be attacked', (await S.A('POST', 'raid/start', { target: 'kidB' })).j.error === 'shield');
    const bAfter = (await S.B('GET', 'kingdom')).j.save; ok('10 B keeps buildings, castle, level, achievements and soldiers', JSON.stringify(bAfter.buildings) === JSON.stringify(bBefore.buildings) && bAfter.level === 3 && bAfter.units.length === 2 && bAfter.ach.length === 1);
    const logA = (await S.A('GET', 'raid/status')).j.log, logB = (await S.B('GET', 'raid/status')).j.log; ok('battle log for attacker (out) and defender (in)', logA[0].dir === 'out' && logA[0].result === 'win' && logB[0].dir === 'in' && logB[0].lost.gold === 30);
    ok('12 nobody else can finish or see this battle', (await S.B('POST', 'raid/finish', { id: bt.id })).s === 404 && (await S.C('GET', 'raid/battle/' + bt.id)).s === 404);
    ok('12 a made-up battle id is refused', (await S.A('POST', 'raid/finish', { id: '00000000-0000-0000-0000-000000000000' })).s === 404);
    ok('server logged the battle', S.logs.join('').includes('[raid]'));
  } finally { S.stop(); }
  // ---- 4: defender wins (B strong) + defense reward; same pair can't attack again today ----
  S = await server();
  try {
    await setup(S, weak.concat(['swordsman']), strong);
    const bt = (await S.A('POST', 'raid/start', { target: 'kidB' })).j.battle; const R = (await S.A('POST', 'raid/finish', { id: bt.id })).j.result;
    ok('4 defender wins', R.result === 'lose' && R.attackersLeft === 0 && Object.keys(R.loot).length === 0, R);
    const d = (await S.B('GET', 'inbox')).j.items.find((x) => x.kind === 'defended'); ok('defender gets a defense reward (XP 15, gold 10)', d && d.xp === 15 && d.gold === 10, d);
    ok('a short shield (1 h) after a defense', (await S.A('GET', 'raid/targets')).j.targets[0].why === 'shield');
    ok('only one attack on the same kingdom a day', (await S.A('GET', 'raid/targets')).j.targets[0].can === false);
  } finally { S.stop(); }
  // ---- 5: retreat; 11: two phones of the same attacker ----
  S = await server();
  try {
    await setup(S, strong, strong);
    const s1 = (await S.A('POST', 'raid/start', { target: 'kidB' })).j.battle, s2 = await S.A('POST', 'raid/start', { target: 'kidB' });
    ok('11 second phone gets the SAME live battle (no second attack)', s2.j.again === true && s2.j.battle.id === s1.id && s2.j.battle.seed === s1.seed);
    const r1 = (await S.A('POST', 'raid/finish', { id: s1.id, retreatAt: 40 })).j, r2 = (await S.A('POST', 'raid/finish', { id: s1.id })).j;
    ok('5 retreat: no loot, no XP', r1.result.result === 'retreat' && r1.result.ticks === 40 && Object.keys(r1.result.loot).length === 0 && r1.result.xp === 0, r1.result);
    ok('11 the other phone finishing later gets the same retreat (no reward)', r2.again && r2.result.result === 'retreat');
    ok('12 retreat time is limited to the battle length', (() => { const B = sim.run(1, [{ type: 'archer' }], [{ type: 'archer' }], 99999); return B.t <= sim.SIM.maxTicks; })());
    const dd = (await S.B('GET', 'inbox')).j.items.find((x) => x.kind === 'defended'); ok('defender gets the small retreat reward (XP 10)', dd && dd.xp === 10 && dd.how === 'retreat');
  } finally { S.stop(); }
  // ---- protections: beginners, strength band, no army, unknown kingdom ----
  S = await server();
  try {
    await S.A('POST', 'name', { a: 1, b: 1 }); await S.B('POST', 'name', { a: 2, b: 2 });
    await S.A('PUT', 'kingdom', { save: save(3, strong, { food: 10 }) }); await S.B('PUT', 'kingdom', { save: save(1, weak, { food: 10 }) });
    ok('beginner kingdoms (level 1) are protected', (await S.A('POST', 'raid/start', { target: 'kidB' })).j.error === 'beginner');
    await S.B('PUT', 'kingdom', { save: save(9, strong.concat(strong).concat(strong).slice(0, 24), { food: 10 }, Date.now() + 5) });
    ok('a much stronger kingdom is not offered (strength band)', (await S.A('GET', 'raid/targets')).j.targets.length === 0 && (await S.A('POST', 'raid/start', { target: 'kidB' })).j.error === 'band');
    await S.A('PUT', 'kingdom', { save: save(9, [], { food: 10 }, Date.now() + 10) });
    ok('you need soldiers to attack', (await S.A('POST', 'raid/start', { target: 'kidB' })).j.error === 'noArmy');
    ok('unknown kingdom', (await S.A('POST', 'raid/start', { target: 'nobody' })).s === 404);
  } finally { S.stop(); }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
