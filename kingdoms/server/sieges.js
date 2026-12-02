// LOLO KINGDOMS — territory map & castle sieges on the server (Phase 9 prototype). The server decides everything that
// matters, the game only shows it:
//  • who owns each region of the shared map (one owner per region; claims and captures are checked and saved here)
//  • whether a siege may start: the region is reachable (next to one of yours, level), not yours, not protected, not
//    already under siege (a lock), daily limit, retry wait after a lost siege, and a real army from your cloud save
//  • the siege itself: it re-runs the shared simulator (js/siege-sim.js) from the seed it chose, with the armies it
//    saved and the catapult orders the game sends (each with its tick); a changed game can't change the result
//  • the capture: only if nobody changed the region since the siege started (version check), so two sieges that end
//    at the same time can't both take it; the reward only the first time a player takes that region, ever
// Children are protected: a siege never touches anybody's kingdom (castle, buildings, resources, levels, soldiers);
// losing a region you had only moves the region; a region just taken is protected for 2 h. Everything is logged.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const armsPw = require('./arms-pw.js'); // weapon upgrades (Dec 2026)
const DAY = 24 * 3600e3, now = () => Date.now(), today = () => new Date().toISOString().slice(0, 10);

module.exports = function sieges({ DATA, load, store, pushInbox, sim, data }) {
  const { REGIONS, REALM_RULES } = data, RULES = { ...REALM_RULES, liveFor: +process.env.SIEGE_LIVE_MS || 15 * 60e3, minUnits: 1, maxUnits: 24, logKeep: 40 };
  const dir = path.join(DATA, 'sieges'); fs.mkdirSync(dir, { recursive: true });
  const bfile = (id) => path.join(dir, id + '.json'), mfile = path.join(DATA, 'realm.json');
  const loadB = (id) => { try { return JSON.parse(fs.readFileSync(bfile(id), 'utf8')); } catch (e) { return null; } };
  const saveB = (b) => { const f = bfile(b.id), tmp = f + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(b)); fs.renameSync(tmp, f); };
  let map = null; try { map = JSON.parse(fs.readFileSync(mfile, 'utf8')); } catch (e) {} if (!map || !map.regions) map = { regions: {}, log: [] };
  const saveMap = () => { const tmp = mfile + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(map)); fs.renameSync(tmp, mfile); };
  const reg = (id) => map.regions[id] || (map.regions[id] = { owner: null, ownerName: null, since: 0, shieldUntil: 0, lockedBy: null, lockUntil: 0, ver: 0 });
  const byId = (id) => REGIONS.find((r) => r.id === id);
  const P = (p) => { const r = p.realm || (p.realm = {}); if (!Array.isArray(r.rewarded)) r.rewarded = []; if (!r.retry) r.retry = {}; if (!r.day) r.day = { d: '', n: 0 }; if (!Array.isArray(r.log)) r.log = []; return r; };
  const logMap = (item) => { map.log.unshift({ at: now(), ...item }); map.log = map.log.slice(0, 200); };
  const logP = (p, item) => { const r = P(p); r.log.unshift({ at: now(), ...item }); r.log = r.log.slice(0, RULES.logKeep); };
  const lvl = (p) => (p.pub && p.pub.level) || (p.save && p.save.level) || 1;
  function mine(p, id) { const r = byId(id); if (!r) return false; if (r.kind === 'home') return true; if (r.kind === 'camp') return (((p.save || {}).camp || {}).captured || []).includes(r.camp); return reg(id).owner === p.id; }
  function reach(p, r) { if (r.soon) return 'soon'; if (lvl(p) < (r.lvl || 1)) return 'level'; if (!r.adj.some((a) => mine(p, a))) return 'far'; return ''; }
  // a siege nobody finished (closed app, lost connection) ends as a retreat
  function sweep(b) { if (b && b.status === 'live' && now() - b.startedAt > RULES.liveFor) { const p = load(b.att); if (p) finish(p, b.id, [], 0, true); return true; } return false; }
  const locked = (x) => { if (!x.lockedBy) return false; const b = loadB(x.lockedBy); if (!b || b.status !== 'live' || sweep(b)) { x.lockedBy = null; return false; } return true; };

  function view(p) {
    const t = now(), out = {};
    for (const r of REGIONS) { if (r.kind === 'home' || r.kind === 'camp') continue; const x = reg(r.id), lk = locked(x);
      out[r.id] = { mine: x.owner === p.id, owner: !!x.owner, ownerName: x.owner && x.owner !== p.id ? x.ownerName : null, shieldUntil: x.shieldUntil > t ? x.shieldUntil : 0, siegeUntil: lk ? x.lockUntil : 0 }; }
    const r = P(p); return { regions: out, rewarded: r.rewarded, retry: r.retry, day: r.day, log: r.log.slice(0, 10), rules: { siegesPerDay: RULES.siegesPerDay, shieldAfterLoss: RULES.shieldAfterLoss } };
  }
  // claim a free land next to yours (the game pays its small cost from the kingdom)
  function claim(p, id) {
    const r = byId(id); if (!r || r.kind !== 'free') return { error: 'none', code: 404 }; const w = reach(p, r); if (w) return { error: w, code: 409 };
    const x = reg(id); if (x.owner === p.id) return { error: 'mine', code: 409 }; if (x.owner) return { error: 'taken', code: 409 };
    // the cost is checked against the kingdom saved on the server (the game pushes it first) and taken off once
    const res = (p.save && p.save.res) || {}, cost = r.cost || {}; for (const k in cost) if ((+res[k] || 0) < cost[k]) return { error: 'cost', need: cost, code: 409 };
    for (const k in cost) res[k] = (+res[k] || 0) - cost[k];
    const pr = P(p); let reward = null; if (!pr.rewarded.includes(id)) { pr.rewarded.push(id); reward = { ...(r.res || {}) }; for (const k in reward) res[k] = (+res[k] || 0) + reward[k]; } // the land's resources: the first time only
    x.owner = p.id; x.ownerName = p.name; x.since = now(); x.ver++; saveMap(); logMap({ k: 'claim', region: id, who: p.id, cost }); logP(p, { k: 'claim', region: id }); store(p);
    return { ok: true, cost, reward, realm: view(p) };
  }
  const army = (save, counts) => { const U = (Array.isArray(save && save.units) ? save.units : []).filter((u) => u && ['swordsman', 'spearman', 'archer', 'cavalry', 'catapult'].includes(u.type)), out = [];
    for (const k of ['swordsman', 'spearman', 'archer', 'cavalry', 'catapult']) { const L = U.filter((u) => u.type === k).sort((a, b) => (+b.hp || 1e9) - (+a.hp || 1e9)), n = Math.max(0, Math.min(L.length, Math.floor(+(counts || {})[k]) || 0));
      for (let i = 0; i < n && out.length < RULES.maxUnits; i++) out.push({ type: k, hp: +L[i].hp || undefined, pw: armsPw(save, k) }); } return out; }; // pw: weapon upgrades
  const bview = (b) => ({ id: b.id, seed: b.seed, region: b.region, castle: b.castle, A: b.A, D: b.D, maxTicks: sim.SIEGE.maxTicks, status: b.status, result: b.result || null });

  function start(p, id, counts) {
    const pr = P(p);
    if (pr.active) { const b = loadB(pr.active); if (b && b.status === 'live' && !sweep(b)) return { ok: true, battle: bview(b), again: true }; pr.active = null; }
    const r = byId(id); if (!r || r.kind !== 'castle') return { error: 'none', code: 404 }; const w = reach(p, r); if (w) return { error: w, code: 409 };
    const x = reg(id), t = now(); if (x.owner === p.id) return { error: 'mine', code: 409 }; if (x.shieldUntil > t) return { error: 'protected', until: x.shieldUntil, code: 409 };
    if (locked(x)) return { error: 'busy', code: 409 }; const d = today(); if (pr.day.d !== d) pr.day = { d, n: 0 }; if (pr.day.n >= RULES.siegesPerDay) return { error: 'daily', code: 429 };
    if ((pr.retry[id] || 0) > t) return { error: 'retry', until: pr.retry[id], code: 409 };
    const A = army(p.save, counts); if (A.length < RULES.minUnits) return { error: 'noArmy', code: 409 };
    const b = { id: crypto.randomUUID(), seed: crypto.randomInt(1, 2 ** 31), att: p.id, attName: p.name, region: id, castle: r.castle, A, D: r.garrison.map((type) => ({ type })), ver: x.ver, startedAt: t, status: 'live' };
    saveB(b); x.lockedBy = b.id; x.lockUntil = t + RULES.liveFor; pr.active = b.id; pr.day.n++; saveMap(); store(p); logMap({ k: 'start', region: id, who: p.id, bid: b.id });
    return { ok: true, battle: bview(b) };
  }
  // the attacker ends the siege. The result is the server's own replay; calling again returns the same result.
  function finish(p, id, orders, retreatAt, expired) {
    const b = /^[\w-]{36}$/.test(String(id || '')) && loadB(id); if (!b || !p || b.att !== p.id) return { error: 'none', code: 404 };
    if (b.status === 'done') return { ok: true, result: b.result, again: true };
    const ord = sim.cleanOrders(orders), at = retreatAt == null ? null : Math.max(0, Math.min(sim.SIEGE.maxTicks, Math.floor(+retreatAt) || 0));
    const B = sim.run(b.seed, b.A, b.D, b.castle, ord, at), S = sim.summarize(B), x = reg(b.region), pr = P(p), r = byId(b.region), t = now();
    const res = { ...S, result: S.result === 'time' ? 'lose' : S.result, reward: null, lostRace: false };
    if (res.result === 'win') {
      if (x.ver === b.ver && (x.lockedBy === b.id || !x.lockedBy)) { // nobody took it meanwhile: it's yours
        const prev = x.owner; x.owner = p.id; x.ownerName = p.name; x.since = t; x.shieldUntil = t + RULES.shieldAfterLoss; x.ver++;
        if (prev && prev !== p.id) { const o = load(prev); if (o) { pushInbox(o, { kind: 'regionLost', region: b.region, vs: p.name, bid: b.id }); logP(o, { k: 'lost', region: b.region, vs: p.name }); store(o); } }
        if (!pr.rewarded.includes(b.region)) { pr.rewarded.push(b.region); res.reward = { res: { ...(r.res || {}) }, xp: r.xp || 0 }; pushInbox(p, { kind: 'siegeWin', region: b.region, res: res.reward.res, xp: res.reward.xp, bid: b.id }); }
      } else res.lostRace = true;
    } else if (res.result !== 'retreat') pr.retry[b.region] = t + RULES.retryAfterLoss;
    if (x.lockedBy === b.id) { x.lockedBy = null; x.lockUntil = 0; } pr.active = null;
    b.status = 'done'; b.result = res; b.endedAt = t; b.orders = ord; b.retreatAt = at; b.expired = !!expired; saveB(b); saveMap(); store(p);
    logP(p, { k: 'siege', region: b.region, result: res.result, bid: b.id, reward: !!res.reward, lostRace: res.lostRace }); logMap({ k: 'finish', region: b.region, who: p.id, bid: b.id, result: res.result, captured: res.result === 'win' && !res.lostRace });
    console.log(`[siege] ${b.id} ${b.att} -> ${b.region}: ${res.result}${res.lostRace ? ' (region changed meanwhile: not captured)' : ''} in ${res.seconds}s, ${ord.length} orders${expired ? ' (expired)' : ''}`);
    return { ok: true, result: res };
  }
  const battle = (p, id) => { const b = /^[\w-]{36}$/.test(String(id || '')) && loadB(id); if (!b || b.att !== p.id) return null; sweep(b); return bview(loadB(id)); };
  return { view, claim, start, finish, battle, RULES, map: () => map };
};
