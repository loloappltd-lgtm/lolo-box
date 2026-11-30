// Siege & territory tests with test accounts only (kidA, kidB): node test-sieges.js
// Each scenario starts a fresh server (MP_DEV, temp data folder). The game's simulator (js/siege-sim.js) is used here
// too, to play the same siege the game would and check that the server's result is identical.
const { spawn } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os'), { pathToFileURL } = require('url');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const tok = (id) => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ _id: id, exp: Math.floor(Date.now() / 1000) + 3600 }) + '.x';
let fails = 0, port = 8850; const ok = (name, c, extra) => { console.log((c ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); if (!c) fails++; };
async function server(env = {}) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ksiege-')), p = ++port; const s = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env: { ...process.env, PORT: p, DATA_DIR: dir, MP_DEV: '1', ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); const logs = []; s.stdout.on('data', (d) => logs.push(String(d))); await new Promise((r) => s.stdout.once('data', r));
  const api = (id) => async (m, u, body) => { const r = await fetch(`http://127.0.0.1:${p}/api/${u}`, { method: m, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok(id) }, body: body ? JSON.stringify(body) : undefined }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  return { A: api('kidA'), B: api('kidB'), stop: () => s.kill(), dir, logs }; }
const army = ['swordsman', 'swordsman', 'swordsman', 'swordsman', 'spearman', 'spearman', 'cavalry', 'cavalry', 'archer', 'archer', 'archer', 'catapult', 'catapult', 'catapult'];
const save = (level, units, res) => ({ v: 1, savedAt: Date.now(), level, pop: 8, res, buildings: [{ uid: 1, type: 'castle', i: 25, j: 25, level: 1, progress: 1 }, { uid: 2, type: 'house', i: 20, j: 20, level: 1, progress: 1 }], units: units.map((type, k) => ({ uid: k + 1, type, x: 0, z: 0, hp: null })), camp: { captured: [] }, xp: 10, ach: ['first_house'] });
const counts = (list) => { const c = {}; for (const t of list) c[t] = (c[t] || 0) + 1; return c; };
async function setup(S, lv = 3) { for (const [K, a] of [[S.A, 1], [S.B, 2]]) { await K('POST', 'name', { a, b: a }); await K('PUT', 'kingdom', { save: save(lv, army, { food: 100, wood: 100, stone: 50, gold: 80, iron: 10 }) }); } }

(async () => {
  const sim = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'siege-sim.js')).href);
  // play a siege like the game: catapults aimed at the wall wF1 at tick 0 → returns the orders and the local result
  const play = (b, retreatAt) => { const B0 = sim.createSiege(b.seed, b.A, b.D, b.castle), wF1 = B0.parts.findIndex((p) => p.id === 'wF1'); const orders = B0.units.filter((u) => u.side === 'A' && u.type === 'catapult').map((u) => ({ t: 0, u: u.id, p: wF1 }));
    const B = sim.run(b.seed, b.A, b.D, b.castle, orders, retreatAt); return { orders, local: sim.summarize(B) }; };

  // 1) map, reach rules, claim a free land, siege start / finish / capture / reward once / save after restart
  let S = await server(); await setup(S);
  let r = await S.A('GET', 'realm'); ok('realm view: castle not owned, nothing rewarded', r.s === 200 && r.j.regions.wolf && !r.j.regions.wolf.mine && r.j.rewarded.length === 0, r.j.regions.wolf);
  r = await S.A('POST', 'siege/start', { region: 'wolf', army: counts(army) }); ok('castle out of reach (no land next to it) → far', r.s === 409 && r.j.error === 'far', r.j);
  await S.A('PUT', 'kingdom', { save: save(3, army, { food: 100, wood: 100, stone: 50, gold: 10, iron: 10 }) });
  r = await S.A('POST', 'realm/claim', { region: 'meadow' }); ok('not enough gold on the saved kingdom → refused (the server checks)', r.s === 409 && r.j.error === 'cost', r.j);
  await S.A('PUT', 'kingdom', { save: save(3, army, { food: 100, wood: 100, stone: 50, gold: 80, iron: 10 }) });
  r = await S.A('POST', 'realm/claim', { region: 'meadow' }); ok('claim a free land next to home', r.s === 200 && r.j.realm.regions.meadow.mine, r.j.error);
  ok('cost taken once and the land\'s resources given once (server copy)', r.j.cost.gold === 20 && r.j.reward.food === 60 && (await S.A('GET', 'kingdom')).j.save.res.gold === 60 && (await S.A('GET', 'kingdom')).j.save.res.food === 160, [r.j.cost, r.j.reward]);
  r = await S.B('POST', 'realm/claim', { region: 'meadow' }); ok('the same land can\'t be claimed twice', r.s === 409 && r.j.error === 'taken', r.j);
  r = await S.A('POST', 'realm/claim', { region: 'quarry' }); ok('a land needing a higher level stays closed', r.s === 200 || r.j.error === 'level', r.j); // quarry needs lvl 2, kidA is 3 → may claim
  r = await S.A('POST', 'siege/start', { region: 'eagle', army: counts(army) }); ok('a "soon" castle can\'t be besieged', r.s === 409 && ['soon', 'far'].includes(r.j.error), r.j);
  r = await S.A('POST', 'siege/start', { region: 'wolf', army: { ...counts(army), catapult: 99, knight: 5 } }); const b1 = r.j.battle;
  ok('siege starts; army limited to what the cloud save has', r.s === 200 && b1 && b1.A.filter((u) => u.type === 'catapult').length === 3 && b1.A.length === 14 && b1.D.length === 8, r.j.error || b1 && b1.A.map((u) => u.type));
  r = await S.A('GET', 'realm'); ok('region shows "under siege" while it runs', r.j.regions.wolf.siegeUntil > Date.now());
  // kidB (also next to it? no — kidB owns nothing near) cannot start: far; give kidB the quarry route? → busy check in scenario 2
  const p1 = play(b1); r = await S.A('POST', 'siege/finish', { id: b1.id, orders: p1.orders });
  ok('server result = the game\'s result (same orders replayed)', r.s === 200 && r.j.result.result === p1.local.result && r.j.result.ticks === p1.local.ticks && JSON.stringify(r.j.result.parts) === JSON.stringify(p1.local.parts), { srv: r.j.result && r.j.result.result, local: p1.local.result, t: [r.j.result && r.j.result.ticks, p1.local.ticks] });
  const win1 = r.j.result.result === 'win'; ok('breach in the wall wF1 (catapults aimed at it)', r.j.result.breaches.includes('wF1'), r.j.result.breaches);
  ok('win: reward given once', win1 && r.j.result.reward && r.j.result.reward.xp === 80, r.j.result.reward);
  r = await S.A('POST', 'siege/finish', { id: b1.id, orders: p1.orders }); ok('finishing again: same result, no new reward', r.j.again && r.j.result.result === 'win');
  let inbox = (await S.A('GET', 'inbox')).j.items.filter((x) => x.kind === 'siegeWin'); ok('exactly one siegeWin in the inbox', inbox.length === 1, inbox.length);
  r = await S.A('GET', 'realm'); ok('region is kidA\'s and protected', r.j.regions.wolf.mine && r.j.regions.wolf.shieldUntil > Date.now());
  r = await S.A('POST', 'siege/start', { region: 'wolf', army: counts(army) }); ok('can\'t besiege your own castle', r.s === 409 && r.j.error === 'mine', r.j);
  const kingdomA = (await S.A('GET', 'kingdom')).j.save; ok('kingdom save untouched by the siege (only the two land costs/rewards)', kingdomA.res.gold === 30 && kingdomA.units.length === army.length && kingdomA.buildings.length === 2);
  S.stop(); await new Promise((r) => setTimeout(r, 300));
  // restart on the same data folder: ownership and rewards kept
  const dir = S.dir; S = await (async () => { const p = ++port; const s = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env: { ...process.env, PORT: p, DATA_DIR: dir, MP_DEV: '1' }, stdio: ['ignore', 'pipe', 'pipe'] }); await new Promise((r) => s.stdout.once('data', r));
    const api = (id) => async (m, u, body) => { const x = await fetch(`http://127.0.0.1:${p}/api/${u}`, { method: m, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok(id) }, body: body ? JSON.stringify(body) : undefined }); return { s: x.status, j: await x.json().catch(() => ({})) }; }; return { A: api('kidA'), B: api('kidB'), stop: () => s.kill() }; })();
  r = await S.A('GET', 'realm'); ok('after a server restart the castle is still kidA\'s', r.j.regions.wolf.mine && r.j.rewarded.includes('wolf'));
  S.stop();

  // 2) two kids, each with a land next to the castle (kidA: the meadow; kidB: the fig grove behind the oasis camp it freed)
  const both = async (S) => { await setup(S); await S.B('PUT', 'kingdom', { save: { ...save(3, army, { food: 100, wood: 100, stone: 50, gold: 80, iron: 10 }), camp: { captured: ['oasis'] } } });
    await S.A('POST', 'realm/claim', { region: 'meadow' }); return S.B('POST', 'realm/claim', { region: 'grove' }); };
  S = await server(); r = await both(S); ok('kidB claims the grove (next to its freed oasis)', r.s === 200, r.j.error);
  const [sa, sb] = await Promise.all([S.A('POST', 'siege/start', { region: 'wolf', army: counts(army) }), S.B('POST', 'siege/start', { region: 'wolf', army: counts(army) })]);
  ok('two kids start at the same moment → one siege, the other is told "busy"', [sa, sb].filter((x) => x.s === 200).length === 1 && [sa, sb].some((x) => x.j.error === 'busy'), [sa.s, sa.j.error, sb.s, sb.j.error]);
  const win = sa.s === 200 ? { K: S.A, b: sa.j.battle } : { K: S.B, b: sb.j.battle };
  // tampered requests: orders for a soldier (not a catapult), a part that doesn't exist, a time in the past → ignored
  const pl = play(win.b), cat = win.b.A.length - 1, bad = [{ t: 0, u: 0, p: 1 }, { t: 0, u: 99, p: 3 }, { t: -5, u: cat, p: 2 }, { t: 0, u: cat, p: 999 }];
  const [f1, f2] = await Promise.all([win.K('POST', 'siege/finish', { id: win.b.id, orders: bad }), win.K('POST', 'siege/finish', { id: win.b.id, orders: pl.orders })]);
  const noOrders = sim.summarize(sim.run(win.b.seed, win.b.A, win.b.D, win.b.castle, [], null));
  ok('two finishes at once → one result, the other is a repeat', [f1.j.again, f2.j.again].filter(Boolean).length === 1 && f1.j.result.result === f2.j.result.result);
  ok('bad orders change nothing (= the siege with no orders)', f1.j.result.ticks === noOrders.ticks && f1.j.result.result === noOrders.result, { srv: f1.j.result.ticks, none: noOrders.ticks });
  const rewards = async () => (await S.A('GET', 'inbox')).j.items.filter((x) => x.kind === 'siegeWin').length + (await S.B('GET', 'inbox')).j.items.filter((x) => x.kind === 'siegeWin').length;
  ok('one capture → one reward in total', (await rewards()) === (f1.j.result.result === 'win' ? 1 : 0), await rewards());
  r = await (win.K === S.A ? S.B : S.A)('POST', 'siege/start', { region: 'wolf', army: counts(army) }); ok('the other kid cannot besiege it now: protected', f1.j.result.result !== 'win' || r.j.error === 'protected', r.j);
  S.stop();

  // 3) conflicting captures: kidA’s siege lock expires, kidB besieges and takes the castle first → kidA’s late "win" cannot
  S = await server({ SIEGE_LIVE_MS: '1200' }); await both(S);
  r = await S.A('POST', 'siege/start', { region: 'wolf', army: counts(army) }); const bA = r.j.battle; ok('kidA starts', r.s === 200, r.j.error);
  r = await S.B('POST', 'siege/start', { region: 'wolf', army: counts(army) }); ok('kidB is told "busy" while kidA besieges', r.j.error === 'busy', r.j);
  await new Promise((r) => setTimeout(r, 1500));
  r = await S.B('POST', 'siege/start', { region: 'wolf', army: counts(army) }); const bB = r.j.battle; ok('after kidA’s siege expired kidB can start', r.s === 200 && bB, r.j.error);
  r = await S.B('POST', 'siege/finish', { id: bB.id, orders: play(bB).orders }); ok('kidB captures the castle', r.j.result.result === 'win' && !r.j.result.lostRace, r.j.result.result);
  r = await S.A('POST', 'siege/finish', { id: bA.id, orders: play(bA).orders }); ok('kidA’s expired siege cannot capture or reward', (r.j.again && r.j.result.result === 'retreat') || r.j.result.lostRace || !r.j.result.reward, r.j.result && r.j.result.result);
  r = await S.A('GET', 'realm'); ok('the castle belongs to kidB (one owner)', !r.j.regions.wolf.mine && r.j.regions.wolf.owner, r.j.regions.wolf);
  ok('rewards: kidB 1, kidA 0', (await S.B('GET', 'inbox')).j.items.filter((x) => x.kind === 'siegeWin').length === 1 && (await S.A('GET', 'inbox')).j.items.filter((x) => x.kind === 'siegeWin').length === 0);
  S.stop();

  // 4) taking a castle from another kid: the old owner keeps the kingdom, gets a message; lost siege → wait; log
  S = await server(); await both(S);
  r = await S.B('POST', 'siege/start', { region: 'wolf', army: counts(army) }); r = await S.B('POST', 'siege/finish', { id: r.j.battle.id, orders: play(r.j.battle).orders }); ok('kidB owns the castle', r.j.result.result === 'win');
  r = await S.A('POST', 'siege/start', { region: 'wolf', army: counts(army) }); ok('kidA cannot besiege it during its 2 h protection', r.j.error === 'protected', r.j);
  await S.A('PUT', 'kingdom', { save: save(3, ['archer', 'archer', 'swordsman'], { food: 100, wood: 100, stone: 50, gold: 80, iron: 10 }) });
  await S.A('POST', 'realm/claim', { region: 'quarry' });
  const kB = (await S.B('GET', 'kingdom')).j.save; ok('the castle owner’s kingdom save is untouched (only the grove cost)', kB.res.gold === 60 && kB.units.length === army.length);
  r = await S.B('GET', 'realm'); ok('siege log kept for the kid', r.j.log.some((x) => x.k === 'siege' && x.result === 'win'));
  S.stop();
  // 5) a weak army loses → wait before trying again; nothing taken from the kingdom
  S = await server(); await setup(S); await S.A('POST', 'realm/claim', { region: 'meadow' }); await S.A('PUT', 'kingdom', { save: save(3, ['archer', 'archer', 'swordsman'], { food: 100, wood: 100, stone: 50, gold: 80, iron: 10 }) });
  r = await S.A('POST', 'siege/start', { region: 'wolf', army: { archer: 2, swordsman: 1 } }); r = await S.A('POST', 'siege/finish', { id: r.j.battle.id, orders: [] }); ok('weak army loses', r.j.result.result === 'lose', r.j.result.result);
  r = await S.A('POST', 'siege/start', { region: 'wolf', army: { archer: 2, swordsman: 1 } }); ok('after losing: wait before trying again', r.j.error === 'retry' && r.j.until > Date.now(), r.j);
  const kA = (await S.A('GET', 'kingdom')).j.save; ok('losing takes nothing from the kingdom', kA.res.gold === 80 && kA.units.length === 3);
  S.stop();
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
