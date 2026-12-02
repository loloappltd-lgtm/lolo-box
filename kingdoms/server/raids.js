// LOLO KINGDOMS — kingdom raids on the server (stage 2). The server decides everything that matters:
//  • who may be attacked (similar strength, no shield, not the same child again and again, daily limits)
//  • the battle itself: it re-runs the shared simulator (js/battle-sim.js) from the seed it chose and both armies as
//    they are saved on the server — the game only sends WHEN the attacker retreated, never the result
//  • rewards and losses: written once, as inbox items the games apply (a battle can be finished only once)
// Children's kingdoms are protected: nothing is destroyed (buildings, castle, levels, achievements, soldiers all stay),
// loot is at most 10% of each resource with a small cap, and a shield follows every attack.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const armsPw = require('./arms-pw.js'); // weapon upgrades (Dec 2026)

const RULES = {
  band: { low: 0.6, high: 1.6, flat: 120 },        // a target's power must be within 60%–160% of yours (or ±120 for small kingdoms)
  beginnerLevel: 2,                                 // kingdoms below this level can't be attacked yet
  shieldAfterLoss: 6 * 3600e3, shieldAfterDefense: 1 * 3600e3,
  incomingPerDay: 3,                                // a kingdom is attacked at most 3 times in 24 h
  samePairEvery: 24 * 3600e3,                       // you can attack the same kingdom once a day
  liveFor: 15 * 60e3,                               // a battle not finished in 15 min counts as a retreat
  minUnits: 1, maxUnits: 24,
  lootShare: 0.10, lootCap: { food: 40, wood: 40, stone: 40, gold: 30, iron: 10 },
  winXp: 40, winsWithXpPerDay: 4,                   // attacker
  defendXp: 15, defendGold: 10, defendsRewardedPerDay: 3, retreatDefendXp: 10,
  logKeep: 20,
};
const DAY = 24 * 3600e3, now = () => Date.now();

module.exports = function raids({ DATA, load, store, all, pushInbox, summary, sim }) {
  const dir = path.join(DATA, 'battles'); fs.mkdirSync(dir, { recursive: true });
  const bfile = (id) => path.join(dir, id + '.json');
  const loadB = (id) => { try { return JSON.parse(fs.readFileSync(bfile(id), 'utf8')); } catch (e) { return null; } };
  const saveB = (b) => { const f = bfile(b.id), tmp = f + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(b)); fs.renameSync(tmp, f); };
  const R = (p) => (p.raid || (p.raid = { shieldUntil: 0, incoming: [], pairs: {}, active: null, lockedBy: null, winsDay: { d: '', n: 0 }, defDay: { d: '', n: 0 }, log: [] }));
  const day = () => new Date().toISOString().slice(0, 10);
  const army = (save) => (Array.isArray(save && save.units) ? save.units : []).filter((u) => u && ['swordsman', 'spearman', 'archer', 'cavalry', 'catapult'].includes(u.type)).slice(0, RULES.maxUnits).map((u) => ({ type: u.type, hp: +u.hp || undefined, pw: armsPw(save, u.type) })); // pw: weapon upgrades
  const powerOf = (p) => (p.pub ? p.pub.power : 0);
  const log = (p, item) => { const r = R(p); r.log.unshift({ at: now(), ...item }); r.log = r.log.slice(0, RULES.logKeep); };
  // finish battles nobody finished (closed app, lost connection) as a retreat at the start
  function sweep(b) { if (b && b.status === 'live' && now() - b.startedAt > RULES.liveFor) return finish(load(b.att), b.id, 0, true); return null; }

  // why `me` can't attack `o` right now ('' = they can). `until` = when it becomes possible (shield, limits)
  function why(me, o) {
    const t = now(), r = R(o), mr = R(me); if (o.id === me.id) return { why: 'self' };
    if (!o.name || !o.save || !o.pub) return { why: 'none' };
    if ((o.pub.level || 1) < RULES.beginnerLevel) return { why: 'beginner' };
    const mp = powerOf(me), op = powerOf(o); if (op < Math.min(mp * RULES.band.low, mp - RULES.band.flat) || op > Math.max(mp * RULES.band.high, mp + RULES.band.flat)) return { why: 'band' };
    if (r.shieldUntil > t) return { why: 'shield', until: r.shieldUntil };
    const inc = r.incoming.filter((x) => t - x < DAY); if (inc.length >= RULES.incomingPerDay) return { why: 'daily', until: Math.min(...inc) + DAY };
    const last = mr.pairs[o.id] || 0; if (t - last < RULES.samePairEvery) return { why: 'again', until: last + RULES.samePairEvery };
    if (r.lockedBy && (loadB(r.lockedBy) || {}).status === 'live' && !sweep(loadB(r.lockedBy))) return { why: 'busy' };
    return { why: '' };
  }
  function targets(me) {
    const out = []; for (const o of all()) { if (o.id === me.id || !o.name || !o.pub) continue; const w = why(me, o); if (w.why === 'band' || w.why === 'none' || w.why === 'self') continue;
      out.push({ id: o.id, name: o.name, level: o.pub.level, power: o.pub.power, army: o.pub.units, can: !w.why, why: w.why, until: w.until || 0 }); }
    const mp = powerOf(me); return out.sort((a, b) => (b.can - a.can) || Math.abs(a.power - mp) - Math.abs(b.power - mp)).slice(0, 12);
  }
  function view(b) { return { id: b.id, seed: b.seed, att: b.attName, def: { id: b.def, name: b.defName, level: b.defLevel, power: b.defPower, buildings: b.defBuildings }, A: b.A, D: b.D, maxTicks: sim.SIM.maxTicks, status: b.status, result: b.result || null }; }

  function start(me, targetId) {
    const mr = R(me);
    // already in a battle (e.g. started on the other phone): give the same battle back
    if (mr.active) { const b = loadB(mr.active); if (b && b.status === 'live' && !sweep(b)) return { ok: true, battle: view(b), again: true }; mr.active = null; }
    const o = /^[\w-]{1,40}$/.test(String(targetId || '')) && load(targetId); if (!o) return { error: 'none', code: 404 };
    const A = army(me.save); if (A.length < RULES.minUnits) return { error: 'noArmy', code: 409 }; // first: the clearest message for a child
    const w = why(me, o); if (w.why) return { error: w.why, until: w.until, code: 409 };
    const b = { id: crypto.randomUUID(), seed: crypto.randomInt(1, 2 ** 31), att: me.id, def: o.id, attName: me.name, defName: o.name, defLevel: o.pub.level, defPower: o.pub.power, defBuildings: (o.pub.buildings || []).slice(0, 200),
      A, D: army(o.save), startedAt: now(), status: 'live' };
    saveB(b); mr.active = b.id; mr.shieldUntil = 0; mr.pairs[o.id] = now(); R(o).lockedBy = b.id; store(me); store(o);
    return { ok: true, battle: view(b) };
  }
  // the attacker ends the battle: watched to the end (retreatAt = null) or retreated at tick retreatAt.
  // The result comes from the server's own run of the simulator. Calling it again returns the same result, no new rewards.
  function finish(me, id, retreatAt, expired) {
    const b = /^[\w-]{36}$/.test(String(id || '')) && loadB(id); if (!b || !me || b.att !== me.id) return { error: 'none', code: 404 };
    if (b.status === 'done') return { ok: true, result: b.result, again: true };
    const at = retreatAt == null ? null : Math.max(0, Math.min(sim.SIM.maxTicks, Math.floor(+retreatAt) || 0));
    const B = sim.run(b.seed, b.A, b.D, at), S = sim.summarize(B), o = load(b.def), t = now(), mr = R(me), orr = R(o), d = day();
    const res = { result: S.result === 'time' ? 'lose' : S.result, seconds: S.seconds, ticks: S.ticks, attackersLeft: S.attackersLeft, defendersLeft: S.defendersLeft, attackers: S.attackers, defenders: S.defenders, loot: {}, xp: 0, defXp: 0, defGold: 0 };
    if (res.result === 'win') {
      const have = (o.save && o.save.res) || {}; for (const k in RULES.lootCap) { const n = Math.floor(Math.min((+have[k] || 0) * RULES.lootShare, RULES.lootCap[k])); if (n > 0) res.loot[k] = n; }
      if (mr.winsDay.d !== d) mr.winsDay = { d, n: 0 }; if (mr.winsDay.n < RULES.winsWithXpPerDay) { res.xp = RULES.winXp; mr.winsDay.n++; }
      orr.shieldUntil = t + RULES.shieldAfterLoss;
      pushInbox(me, { kind: 'raidWin', bid: b.id, vs: o.name, loot: res.loot, xp: res.xp });
      pushInbox(o, { kind: 'raided', bid: b.id, vs: me.name, lost: res.loot, auto: true });
    } else {
      if (orr.defDay.d !== d) orr.defDay = { d, n: 0 }; if (orr.defDay.n < RULES.defendsRewardedPerDay) { res.defXp = res.result === 'retreat' ? RULES.retreatDefendXp : RULES.defendXp; res.defGold = res.result === 'retreat' ? 0 : RULES.defendGold; orr.defDay.n++; }
      orr.shieldUntil = Math.max(orr.shieldUntil, t + RULES.shieldAfterDefense);
      pushInbox(o, { kind: 'defended', bid: b.id, vs: me.name, xp: res.defXp, gold: res.defGold, how: res.result });
      pushInbox(me, { kind: 'raidLost', bid: b.id, vs: o.name, how: res.result });
    }
    orr.incoming.push(t); orr.incoming = orr.incoming.filter((x) => t - x < DAY); orr.lockedBy = null; mr.active = null;
    log(me, { dir: 'out', bid: b.id, vs: o.name, result: res.result, loot: res.loot, xp: res.xp }); log(o, { dir: 'in', bid: b.id, vs: me.name, result: res.result, lost: res.loot, xp: res.defXp });
    b.status = 'done'; b.result = res; b.endedAt = t; b.retreatAt = at; b.expired = !!expired; saveB(b); store(me); store(o);
    console.log(`[raid] ${b.id} ${b.att} -> ${b.def}: ${res.result} in ${res.seconds}s, loot ${JSON.stringify(res.loot)}${expired ? ' (expired)' : ''}`);
    return { ok: true, result: res };
  }
  const battle = (me, id) => { const b = /^[\w-]{36}$/.test(String(id || '')) && loadB(id); if (!b || (b.att !== me.id && b.def !== me.id)) return null; sweep(b); return view(loadB(id)); };
  const status = (me) => { const r = R(me); return { shieldUntil: r.shieldUntil, active: r.active, log: r.log }; };
  return { targets, start, finish, battle, status, RULES };
};
