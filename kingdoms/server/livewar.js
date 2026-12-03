// LOLO WORLDS — live war (phase 3). Players share War Maps of 10 castle seats; a seat nobody holds is a computer
// kingdom on each player's device. Two players who are online can fight a LIVE battle: one asks, the other accepts.
// The server runs the battle (js/battle-sim.js, the same file the game runs) in real time, 10 steps a second, and
// streams the orders and its clock to both games; each game runs the same simulator with the same orders, so both see
// the same battle, and the server's result is the one that counts. Children only choose Attack / Hold / Give up.
// Kid-safe: nothing is lost; the winner gets a small reward, both get a message. No free text.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const armsPw = require('./arms-pw.js'); // weapon upgrades (Dec 2026)

module.exports = function ({ DATA, load, store, pushInbox, sim }) {
  const RULES = { seats: 10, onlineFor: 30e3, inviteFor: 30e3, startIn: +process.env.LIVE_START || 6e3, step: +process.env.LIVE_STEP || 100, lead: 3, dropFor: 20e3, keepDone: 60e3, maxUnits: 20, reward: { gold: 30 }, xp: 40, perDay: 10 };
  const FILE = path.join(DATA, 'livewar.json');
  let S = { maps: [], seatOf: {}, day: '', fights: {} }; try { S = { ...S, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch (e) {}
  const save = () => { try { const tmp = FILE + '.' + process.pid + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(S)); fs.renameSync(tmp, FILE); } catch (e) {} };
  const seen = new Map(), invites = new Map(), battles = new Map();
  const today = () => new Date().toISOString().slice(0, 10);
  const armyOf = (p) => { const out = []; for (const u of (p.save && Array.isArray(p.save.units) ? p.save.units : [])) if (['swordsman', 'spearman', 'archer', 'cavalry', 'catapult'].includes(u.type)) out.push({ type: u.type, pw: armsPw(p.save, u.type) }); return out.slice(0, RULES.maxUnits); }; // pw: weapon upgrades
  const online = (id) => Date.now() - (seen.get(id) || 0) < RULES.onlineFor;
  const pub = (id) => { const p = load(id) || {}; return { id, name: p.name || null, level: p.pub ? p.pub.level : 1, power: p.pub ? p.pub.power : 0, online: online(id), busy: !!battleOf(id) }; };
  const battleOf = (id) => { for (const b of battles.values()) if (!b.done && (b.A.id === id || b.D.id === id)) return b; return null; };
  // a seat on a map: keep the one you have, else the first free seat on the first map with room
  function seat(id) {
    let at = S.seatOf[id]; if (at) return at; let m = S.maps.findIndex((x) => x.filter(Boolean).length < RULES.seats); if (m < 0) { S.maps.push(Array(RULES.seats).fill(null)); m = S.maps.length - 1; }
    const k = S.maps[m].findIndex((x) => !x); S.maps[m][k] = id; at = S.seatOf[id] = [m, k]; save(); return at;
  }
  function hello(me) { seen.set(me.id, Date.now()); const [m, k] = seat(me.id); return state(me, m, k); }
  function state(me, m, k) {
    if (m == null) [m, k] = seat(me.id); seen.set(me.id, Date.now()); const now = Date.now();
    const others = S.maps[m].map((id, s) => (id && id !== me.id ? { seat: s, ...pub(id) } : null)).filter((x) => x && x.name);
    const inv = [...invites.values()].filter((v) => v.to === me.id && now - v.at < RULES.inviteFor).map((v) => ({ id: v.id, from: pub(v.from), left: RULES.inviteFor - (now - v.at) }));
    const b = battleOf(me.id); return { seat: k, map: m, others, invites: inv, battle: b ? { id: b.id, startAt: b.startAt } : null, rules: { onlineFor: RULES.onlineFor, inviteFor: RULES.inviteFor } };
  }
  function challenge(me, to) {
    const o = load(to); if (!o || !o.name || to === me.id) return { error: 'who', code: 400 }; if (!me.name) return { error: 'name', code: 400 };
    const [m] = seat(me.id), [m2] = S.seatOf[to] || []; if (m !== m2) return { error: 'far', code: 400 };
    if (!online(to)) return { error: 'offline', code: 409 }; if (battleOf(to) || battleOf(me.id)) return { error: 'busy', code: 409 };
    if (!armyOf(me).length) return { error: 'noArmy', code: 409 }; dayCount();
    if ((S.fights[me.id] || 0) >= RULES.perDay) return { error: 'daily', code: 429 };
    for (const v of invites.values()) if (v.from === me.id && v.to === to && Date.now() - v.at < RULES.inviteFor) return { ok: true, id: v.id };
    const v = { id: crypto.randomUUID(), from: me.id, to, at: Date.now() }; invites.set(v.id, v); return { ok: true, id: v.id };
  }
  const dayCount = () => { if (S.day !== today()) { S.day = today(); S.fights = {}; } };
  function answer(me, id, ok) {
    const v = invites.get(id); if (!v || v.to !== me.id || Date.now() - v.at > RULES.inviteFor) return { error: 'gone', code: 404 }; invites.delete(id);
    if (!ok) return { ok: true }; const A = load(v.from); if (!online(v.from) || battleOf(v.from) || battleOf(me.id)) return { error: 'busy', code: 409 };
    const aa = armyOf(A), dd = armyOf(me); if (!aa.length || !dd.length) return { error: 'noArmy', code: 409 };
    dayCount(); S.fights[v.from] = (S.fights[v.from] || 0) + 1; S.fights[me.id] = (S.fights[me.id] || 0) + 1; save();
    const b = { id: crypto.randomUUID(), seed: crypto.randomInt(1, 2 ** 31), A: { id: v.from, name: A.name, army: aa }, D: { id: me.id, name: me.name, army: dd }, startAt: Date.now() + RULES.startIn, orders: [], streams: new Set(), lastSeen: { A: Date.now(), D: Date.now() }, done: false };
    b.B = sim.createBattle(b.seed, aa, dd, { stance: { A: 'hold', D: 'hold' } }); battles.set(b.id, b); b.timer = setInterval(() => step(b), RULES.step); return { ok: true, battle: { id: b.id } };
  }
  const sideOf = (b, id) => (b.A.id === id ? 'A' : b.D.id === id ? 'D' : null);
  const send = (b, obj) => { const line = 'data: ' + JSON.stringify(obj) + '\n\n'; for (const r of b.streams) { try { r.write(line); } catch (e) {} } };
  // Dec 2026: special strikes in the live war. The server checks the player's level and each strike's cool-down, turns
  // "copy" into the last strike that side used, and streams it as an order like the others (both games apply it at tick t).
  function strikeOrder(b, side, me, w) {
    const SR = sim.STRIKE_RULES || {}, RC = SR[w]; if (!RC) return { error: 'order', code: 400 }; if (Date.now() < b.startAt) return { error: 'notYet', code: 409 };
    const p = load(me.id) || {}, lvl = +((p.pub && p.pub.level) || (p.save && p.save.level) || 1); if (lvl < RC.lvl) return { error: 'level', code: 403 };
    b.cd = b.cd || { A: {}, D: {} }; b.last = b.last || {}; const now = b.B.t, ready = b.cd[side][w] || 0; if (ready > now) return { error: 'wait', code: 429, left: Math.ceil((ready - now) * sim.SIM.dt) };
    let real = w; if (w === 'copy') { real = b.last[side]; if (!real || real === 'copy') return { error: 'copyNone', code: 409 }; }
    b.cd[side][w] = now + Math.round(RC.cd / sim.SIM.dt); if (w !== 'copy') b.last[side] = w;
    const o = { t: b.B.t + RULES.lead, side, s: 'strike', w: real }; b.orders.push(o); b.B.orders.push(o); send(b, { k: 'o', ...o }); return { ok: true, t: o.t, w: real };
  }
  function order(me, id, s, w) {
    const b = battles.get(id), side = b && sideOf(b, me.id); if (!side) return { error: 'none', code: 404 }; if (b.done) return { error: 'over', code: 409 };
    if (s === 'strike') return strikeOrder(b, side, me, String(w || ''));
    if (!['attack', 'hold', 'retreat'].includes(s)) return { error: 'order', code: 400 }; const o = { t: b.B.t + RULES.lead, side, s }; if (Date.now() < b.startAt) o.t = RULES.lead;
    b.orders.push(o); b.B.orders.push(o); send(b, { k: 'o', ...o }); return { ok: true, t: o.t };
  }
  function step(b) {
    const now = Date.now(); if (b.done) return; if (now < b.startAt) return;
    for (const side of ['A', 'D']) if (now - b.lastSeen[side] > RULES.dropFor && !b.orders.some((o) => o.side === side && o.s === 'retreat')) { const o = { t: b.B.t + RULES.lead, side, s: 'retreat' }; b.orders.push(o); b.B.orders.push(o); send(b, { k: 'o', ...o }); }
    sim.tick(b.B); b.B.events.length = 0; if (b.B.t % 5 === 0 || b.B.over) send(b, { k: 't', t: b.B.t });
    if (b.B.over) finish(b);
  }
  function finish(b) {
    b.done = true; clearInterval(b.timer); const S2 = sim.summarize(b.B), r = b.B.over; // 'win' = A won, 'lose' = D won, 'time' = a draw
    const winner = r === 'win' ? 'A' : r === 'lose' ? 'D' : null; b.result = { result: r, winner, ...S2 };
    for (const side of ['A', 'D']) { const me = load(b[side].id), vs = side === 'A' ? b.D : b.A; if (!me) continue;
      pushInbox(me, { kind: 'liveWar', vs: vs.name, won: winner === side, draw: !winner, reward: winner === side ? RULES.reward : null, xp: winner === side ? RULES.xp : winner ? 10 : 20, battle: b.id }); store(me); }
    send(b, { k: 'end', ...b.result }); setTimeout(() => { for (const r2 of b.streams) { try { r2.end(); } catch (e) {} } battles.delete(b.id); }, RULES.keepDone);
  }
  // the live stream (Server-Sent Events): start data, every order, and the server clock
  function stream(me, id, res, headers) {
    const b = battles.get(id), side = b && sideOf(b, me.id); if (!side) return false;
    res.writeHead(200, { ...headers, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('data: ' + JSON.stringify({ k: 'start', side, seed: b.seed, A: b.A.army, D: b.D.army, names: { A: b.A.name, D: b.D.name }, startAt: b.startAt, now: Date.now(), orders: b.orders, t: b.B.t, over: b.done ? b.result : null }) + '\n\n');
    b.streams.add(res); b.lastSeen[side] = Date.now(); const ping = setInterval(() => { b.lastSeen[side] = Date.now(); try { res.write(': ping\n\n'); } catch (e) {} }, 5000);
    res.on('close', () => { clearInterval(ping); b.streams.delete(res); }); return true;
  }
  return { hello, state: (me) => state(me), challenge, answer, order, stream, RULES, _battles: battles };
};
