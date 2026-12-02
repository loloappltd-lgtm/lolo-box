// LOLO KINGDOMS — alliances on the server (Phase 10 prototype). Every rule is checked here, never in the browser:
//  • alliances: names / emblems / mottos only from the preset lists (js/data/alliances.js); a size limit; join requests
//    that the leader (or a deputy) accepts or refuses; roles leader / deputy / member; nobody can take over an alliance
//    or touch another member's kingdom (the leader can only accept, refuse, name deputies, remove members, start campaigns)
//  • chat: preset messages only (an id from the list), a rate limit, reports and an admin mute
//  • campaigns: stages are battles fought by the soldiers several members send; the server runs the shared simulators
//    (js/battle-sim.js for field battles, js/siege-sim.js for a castle), records each member's contribution, and gives
//    each participant the reward once (the member who helped most a bit more). A soldier can't be in two stages at once.
//  • resource help: small parcels, a few a day, the sender always keeps most of what they have; each request has an id so
//    a repeated request is not sent twice; the receiver gets an inbox item that is claimed once. Everything is logged.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const armsPw = require('./arms-pw.js'); // weapon upgrades (Dec 2026)
const now = () => Date.now(), today = () => new Date().toISOString().slice(0, 10), WEEK = 7 * 24 * 3600e3;

module.exports = function alliances({ DATA, load, store, all, pushInbox, bsim, ssim, data }) {
  const { ALLY_A, ALLY_B, EMBLEMS, MOTTOS, SIZES, CHAT, PERMS, AID, CAMPAIGNS, SIEGE_TARGETS, ALLY_RULES: RULES } = data;
  const file = path.join(DATA, 'alliances.json'); let db = null; try { db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {}
  if (!db || !db.list) db = { seq: 0, list: {}, reports: [], mutes: {}, battles: {}, log: [] };
  const save = () => { const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(db)); fs.renameSync(tmp, file); };
  const log = (item) => { db.log.unshift({ at: now(), ...item }); db.log = db.log.slice(0, 500); };
  const me = (p) => { const r = p.ally || (p.ally = {}); if (!r.day || r.day.d !== today()) r.day = { d: today(), req: 0, chat: 0, sends: 0, recv: 0, camps: 0 }; if (!r.reqIds) r.reqIds = []; if (!r.reserved) r.reserved = {}; return r; };
  const A = (id) => (id && db.list[id]) || null, role = (a, pid) => (a.leader === pid ? 'leader' : a.deputies.includes(pid) ? 'deputy' : a.members.some((m) => m.id === pid) ? 'member' : null);
  const can = (a, pid, perm) => { const r = role(a, pid); if (r === 'deputy' && perm === 'accept' && a.deputyAccept === false) return false; return !!r && PERMS[r].includes(perm); }; // the leader decides if deputies may accept
  const err = (e, code = 409, extra) => ({ error: e, code, ...extra });
  const pw = (pid) => { const o = load(pid); return (o && o.pub && o.pub.power) || 0; };
  const active = (pid) => { const o = load(pid); return !!o && now() - (o.updatedAt || o.created || 0) < WEEK; };
  const units = (save) => (Array.isArray(save && save.units) ? save.units : []).filter((u) => u && ['swordsman', 'spearman', 'archer', 'cavalry', 'catapult'].includes(u.type));
  const rank = (t) => ({ cavalry: 0, swordsman: 1, spearman: 2, archer: 3, catapult: 4 })[t] ?? 2;
  const nameUsed = (n, skip) => Object.values(db.list).some((a) => a.id !== skip && a.name.a === n.a && a.name.b === n.b && a.name.n === n.n);
  const level = (a) => 1 + Math.floor((a.points || 0) / 100);
  function power(a) { return a.members.reduce((n, m) => n + pw(m.id), 0); }
  // what members see (no private data: names from the preset lists, levels, power, roles)
  function view(a, pid) {
    const r = role(a, pid), camp = a.campaign ? { ...a.campaign, joined: Object.fromEntries(Object.entries(a.campaign.joined || {}).map(([k, v]) => [k, { n: v.units.length, types: v.units.map((u) => u.type), at: v.at }])) } : null;
    return { id: a.id, name: a.name, emblem: a.emblem, motto: a.motto, size: a.size, level: level(a), points: a.points || 0, power: power(a), done: a.done || 0, badges: a.badges || [], regions: regionsOf(a).map((x) => { const o = load(x.owner); return { region: x.region, ownerName: o && o.name }; }),
      members: a.members.map((m) => { const o = load(m.id); return { id: m.id, name: o && o.name, level: o && o.pub ? o.pub.level : 1, power: pw(m.id), role: role(a, m.id), contrib: m.contrib || 0, active: active(m.id), badges: m.badges || [] }; }),
      requests: r === 'leader' || r === 'deputy' ? a.requests.map((q) => { const o = load(q.id); return { id: q.id, name: o && o.name, level: o && o.pub ? o.pub.level : 1, power: pw(q.id), at: q.at }; }) : [],
      chat: a.chat.slice(-40), deputyAccept: a.deputyAccept !== false, campaign: camp, history: (a.history || []).slice(0, 10), you: r, perms: r ? PERMS[r] : [] };
  }
  const brief = (a) => ({ id: a.id, name: a.name, emblem: a.emblem, motto: a.motto, size: a.size, count: a.members.length, level: level(a), power: power(a), open: a.members.length < a.size });
  function regionsOf(a) { let realm = null; try { realm = JSON.parse(fs.readFileSync(path.join(DATA, 'realm.json'), 'utf8')); } catch (e) {} const ids = new Set(a.members.map((m) => m.id)), out = [];
    for (const [rid, x] of Object.entries((realm && realm.regions) || {})) if (x.owner && ids.has(x.owner)) out.push({ region: rid, owner: x.owner }); return out; }

  function mine(p) { const r = me(p), a = A(r.id); if (r.id && !a) r.id = null; return a; }
  function get(p) { const a = mine(p); return { ally: a ? view(a, p.id) : null, open: a ? [] : Object.values(db.list).map(brief).filter((x) => x.open).sort((x, y) => y.power - x.power).slice(0, 20), pending: Object.keys(me(p).reqs || {}) }; }
  function create(p, b) {
    if (mine(p)) return err('inAlly'); if (!p.name) return err('needName');
    const a = +b.a, bb = +b.b; if (!(a >= 0 && a < ALLY_A.length && bb >= 0 && bb < ALLY_B.length)) return err('name', 400);
    if (!EMBLEMS.includes(b.emblem) || !MOTTOS.some((m) => m.id === b.motto) || !SIZES.includes(+b.size)) return err('preset', 400);
    let n = 1; while (nameUsed({ a, b: bb, n })) n++;
    const id = 'A' + (++db.seq).toString(36) + crypto.randomBytes(3).toString('hex');
    db.list[id] = { id, name: { a, b: bb, n }, emblem: b.emblem, motto: b.motto, size: +b.size, leader: p.id, deputies: [], members: [{ id: p.id, joined: now(), contrib: 0, badges: ['founder'] }], requests: [], chat: [], seq: 0, points: 0, done: 0, badges: [], history: [], created: now() };
    const r = me(p); r.id = id; r.reqs = {}; log({ k: 'create', ally: id, who: p.id }); save(); store(p); return { ok: true, ally: view(db.list[id], p.id) };
  }
  function request(p, id) {
    const a = A(id); if (!a) return err('none', 404); if (mine(p)) return err('inAlly'); if (!p.name) return err('needName'); const r = me(p);
    if (a.members.length >= a.size) return err('full'); if (a.requests.some((q) => q.id === p.id)) return { ok: true, again: true }; if (r.day.req >= RULES.joinRequestsPerDay) return err('daily', 429);
    a.requests.push({ id: p.id, at: now() }); r.reqs = { ...(r.reqs || {}), [id]: now() }; r.day.req++; log({ k: 'request', ally: id, who: p.id }); save(); store(p); return { ok: true };
  }
  function decide(p, pid, ok) {
    const a = mine(p); if (!a) return err('noAlly'); if (!can(a, p.id, 'accept')) return err('perm', 403); const q = a.requests.find((x) => x.id === pid); if (!q) return err('none', 404);
    a.requests = a.requests.filter((x) => x.id !== pid); const o = load(pid);
    if (ok) { if (a.members.length >= a.size) { save(); return err('full'); } if (!o || mine(o)) { save(); return err('inAlly'); } a.members.push({ id: pid, joined: now(), contrib: 0, badges: [] }); const r = me(o); r.id = a.id; r.reqs = {};
      for (const other of Object.values(db.list)) other.requests = other.requests.filter((x) => x.id !== pid); pushInbox(o, { kind: 'allyJoined', ally: a.id, name: a.name }); store(o); }
    else if (o) { pushInbox(o, { kind: 'allyRefused', ally: a.id, name: a.name }); const r = me(o); if (r.reqs) delete r.reqs[a.id]; store(o); }
    log({ k: ok ? 'accept' : 'refuse', ally: a.id, who: p.id, player: pid }); save(); return { ok: true, ally: view(a, p.id) };
  }
  function deputy(p, pid, on) { const a = mine(p); if (!a) return err('noAlly'); if (!can(a, p.id, 'deputy')) return err('perm', 403); if (pid === a.leader || !a.members.some((m) => m.id === pid)) return err('none', 404);
    a.deputies = a.deputies.filter((x) => x !== pid); if (on) a.deputies.push(pid); log({ k: 'deputy', ally: a.id, who: p.id, player: pid, on: !!on }); save(); return { ok: true, ally: view(a, p.id) }; }
  function drop(a, pid) { a.members = a.members.filter((m) => m.id !== pid); a.deputies = a.deputies.filter((x) => x !== pid); const o = load(pid); if (o) { const r = me(o); r.id = null; r.reserved = {}; store(o); }
    if (a.campaign && a.campaign.joined) delete a.campaign.joined[pid];
    if (a.leader === pid) { const next = a.deputies[0] || (a.members[0] && a.members[0].id); if (next) { a.leader = next; a.deputies = a.deputies.filter((x) => x !== next); } else delete db.list[a.id]; } }
  function remove(p, pid) { const a = mine(p); if (!a) return err('noAlly'); if (!can(a, p.id, 'remove')) return err('perm', 403); if (pid === a.leader || !a.members.some((m) => m.id === pid)) return err('none', 404);
    drop(a, pid); const o = load(pid); if (o) { pushInbox(o, { kind: 'allyRemoved', ally: a.id, name: a.name }); store(o); } log({ k: 'remove', ally: a.id, who: p.id, player: pid }); save(); return { ok: true, ally: view(a, p.id) }; }
  function leave(p) { const a = mine(p); if (!a) return err('noAlly'); drop(a, p.id); log({ k: 'leave', ally: a.id, who: p.id }); save(); store(p); return { ok: true }; }
  function settings(p, b) { const a = mine(p); if (!a) return err('noAlly'); if (!can(a, p.id, 'settings')) return err('perm', 403);
    if (b.emblem != null) { if (!EMBLEMS.includes(b.emblem)) return err('preset', 400); a.emblem = b.emblem; } if (b.motto != null) { if (!MOTTOS.some((m) => m.id === b.motto)) return err('preset', 400); a.motto = b.motto; }
    if (b.deputyAccept != null) a.deputyAccept = !!b.deputyAccept;
    if (b.size != null) { if (!SIZES.includes(+b.size) || +b.size < a.members.length) return err('preset', 400); a.size = +b.size; } log({ k: 'settings', ally: a.id, who: p.id }); save(); return { ok: true, ally: view(a, p.id) }; }
  // chat: an id from the preset list — anything else is refused (no free text, links, numbers, pictures)
  function chat(p, m) { const a = mine(p); if (!a) return err('noAlly'); const r = me(p), t = now();
    const C = CHAT.find((c) => c.id === m); if (!C) return err('preset', 400); if (C.perm && !can(a, p.id, C.perm)) return err('perm', 403); if ((db.mutes[p.id] || 0) > t) return err('muted', 403, { until: db.mutes[p.id] });
    if (t - (r.lastChat || 0) < RULES.chatEvery) return err('slow', 429); if (r.day.chat >= RULES.chatPerDay) return err('daily', 429);
    r.lastChat = t; r.day.chat++; a.seq = (a.seq || 0) + 1; a.chat.push({ n: a.seq, at: t, from: p.id, fromName: p.name, m }); a.chat = a.chat.slice(-100); save(); store(p); return { ok: true, n: a.seq }; }
  function report(p, n) { const a = mine(p); if (!a) return err('noAlly'); const msg = a.chat.find((x) => x.n === +n); if (!msg) return err('none', 404); if (msg.from === p.id) return err('self');
    if (db.reports.some((x) => x.ally === a.id && x.n === msg.n && x.by === p.id)) return { ok: true, again: true };
    db.reports.push({ id: crypto.randomBytes(5).toString('hex'), at: now(), ally: a.id, n: msg.n, m: msg.m, from: msg.from, by: p.id, open: true }); log({ k: 'report', ally: a.id, who: p.id, n: msg.n }); save(); return { ok: true }; }
  // ---------- campaigns ----------
  function startCampaign(p, tid) {
    const a = mine(p); if (!a) return err('noAlly'); if (!can(a, p.id, 'campaign')) return err('perm', 403); const T = CAMPAIGNS.find((c) => c.id === tid); if (!T) return err('none', 404);
    expire(a); if (a.campaign && a.campaign.status === 'active') return err('busy'); const r = me(p); if (r.day.camps >= RULES.campaignsPerDay) return err('daily', 429);
    if (power(a) < T.needPower) return err('power', 409, { need: T.needPower, have: power(a) });
    a.campaign = { id: 'C' + crypto.randomBytes(5).toString('hex'), t: tid, status: 'active', stage: 0, startedAt: now(), endsAt: now() + T.hours * 3600e3, by: p.id, joined: {}, contrib: {}, battles: [], rewarded: [] };
    r.day.camps++; log({ k: 'campaign', ally: a.id, who: p.id, t: tid, id: a.campaign.id }); save(); store(p); return { ok: true, ally: view(a, p.id) };
  }
  function expire(a) { const c = a.campaign; if (c && c.status === 'active' && now() > c.endsAt) { c.status = 'failed'; release(a); (a.history = a.history || []).unshift({ id: c.id, t: c.t, status: 'failed', at: now() }); } }
  function release(a) { const c = a.campaign; if (!c) return; for (const pid of Object.keys(c.joined || {})) { const o = load(pid); if (o) { const r = me(o); for (const k of Object.keys(r.reserved)) if (r.reserved[k] === c.id) delete r.reserved[k]; store(o); } } c.joined = {}; }
  // send soldiers to the current stage: only soldiers of your saved army that are not already in an active battle
  function join(p, counts) {
    const a = mine(p); if (!a) return err('noAlly'); expire(a); const c = a.campaign; if (!c || c.status !== 'active') return err('noCampaign'); const r = me(p);
    const free = units(p.save).filter((u) => u.uid != null && !r.reserved[u.uid]), taken = [], want = counts || {};
    for (const k of ['cavalry', 'swordsman', 'spearman', 'archer', 'catapult']) { const L = free.filter((u) => u.type === k).sort((x, y) => (+y.hp || 1e9) - (+x.hp || 1e9)); for (let i = 0; i < Math.min(L.length, Math.floor(+want[k]) || 0); i++) taken.push(L[i]); }
    const had = (c.joined[p.id] && c.joined[p.id].units) || [], room = RULES.unitsPerMemberStage - had.length, add = taken.slice(0, Math.max(0, room));
    if (!add.length) return err(had.length ? 'busyUnits' : 'noArmy');
    for (const u of add) r.reserved[u.uid] = c.id; c.joined[p.id] = { units: had.concat(add.map((u) => ({ uid: u.uid, type: u.type, hp: +u.hp || undefined, pw: armsPw(p.save, u.type) }))), at: now() };
    log({ k: 'join', ally: a.id, who: p.id, n: add.length, c: c.id }); save(); store(p); return { ok: true, ally: view(a, p.id) };
  }
  // the leader (or a deputy) launches the stage: the server runs it with everybody's soldiers
  function fight(p, target) {
    const a = mine(p); if (!a) return err('noAlly'); if (!can(a, p.id, 'campaign') && !can(a, p.id, 'fight')) return err('perm', 403); expire(a); const c = a.campaign; if (!c || c.status !== 'active') return err('noCampaign');
    const who = Object.keys(c.joined); if (who.length < RULES.minMembersStage) return err('needMembers', 409, { need: RULES.minMembersStage, have: who.length });
    const T = CAMPAIGNS.find((x) => x.id === c.t), S = T.stages[c.stage], list = [];
    for (const pid of who) for (const u of c.joined[pid].units) list.push({ type: u.type, hp: u.hp, owner: pid, pw: u.pw });
    list.sort((x, y) => rank(x.type) - rank(y.type)); const army = list.slice(0, 24), seed = crypto.randomInt(1, 2 ** 31), foe = S.foe.map((type) => ({ type }));
    let B, sum, orders = []; if (S.kind === 'siege') { // the leader's choice: every catapult aims at that part first (tick 0); else they choose themselves
      if (target != null && !SIEGE_TARGETS.some((x) => x.id === target)) return err('target', 400);
      if (target) { const B0 = ssim.createSiege(seed, army, foe, S.castle), k = B0.parts.findIndex((q) => q.id === target); if (k >= 0) orders = B0.units.filter((u) => u.side === 'A' && u.type === 'catapult').map((u) => ({ t: 0, u: u.id, p: k })); }
      B = ssim.run(seed, army, foe, S.castle, orders, null); sum = ssim.summarize(B); } else { B = bsim.run(seed, army, foe, null); sum = bsim.summarize(B); }
    const result = sum.result === 'win' ? 'win' : 'lose', share = {};
    B.units.filter((u) => u.side === 'A').forEach((u, i) => { const o = army[i] && army[i].owner; if (o) share[o] = (share[o] || 0) + u.dmgDone + 5; });
    for (const [pid, v] of Object.entries(share)) { c.contrib[pid] = (c.contrib[pid] || 0) + v; const m = a.members.find((x) => x.id === pid); if (m) m.contrib = (m.contrib || 0) + v; }
    const bid = 'B' + crypto.randomBytes(6).toString('hex'); db.battles[bid] = { id: bid, ally: a.id, c: c.id, stage: c.stage, kind: S.kind, castle: S.castle || null, seed, orders, target: target || null, A: army.map((u) => ({ type: u.type, hp: u.hp, owner: u.owner })), D: foe, result, sum, share, at: now() };
    c.battles.push({ id: bid, stage: c.stage, result, share }); release(a);
    let done = false; if (result === 'win') { c.stage++; if (c.stage >= T.stages.length) { done = true; finishCampaign(a, c, T); } }
    log({ k: 'fight', ally: a.id, who: p.id, c: c.id, stage: c.stage, result, bid }); save(); console.log(`[ally] ${a.id} ${c.t} stage ${S.kind}: ${result} (${who.length} members, ${army.length} soldiers)`);
    return { ok: true, battle: { id: bid, result, sum, share }, done, ally: view(a, p.id) };
  }
  function finishCampaign(a, c, T) {
    c.status = 'done'; c.endedAt = now(); a.done = (a.done || 0) + 1; a.points = (a.points || 0) + 50 + 10 * T.stages.length; if (!a.badges.includes(T.badge)) a.badges.push(T.badge);
    const ids = Object.keys(c.contrib).filter((k) => c.contrib[k] > 0), top = ids.sort((x, y) => c.contrib[y] - c.contrib[x])[0];
    for (const pid of ids) { if (c.rewarded.includes(pid)) continue; c.rewarded.push(pid); const o = load(pid); if (!o) continue; const k = pid === top ? 1 + RULES.topBonus : 1, res = {};
      for (const [r, v] of Object.entries(T.reward.res)) res[r] = Math.round(v * k); pushInbox(o, { kind: 'allyReward', ally: a.id, campaign: c.id, t: T.id, res, xp: Math.round(T.reward.xp * k), top: pid === top, badge: T.badge });
      const m = a.members.find((x) => x.id === pid); if (m && pid === top && !m.badges.includes('hero')) m.badges.push('hero'); store(o); }
    (a.history = a.history || []).unshift({ id: c.id, t: c.t, status: 'done', at: now(), top });
  }
  const battle = (p, id) => { const b = db.battles[id], a = mine(p); if (!b || !a || b.ally !== a.id) return null; return b; };
  // ---------- resource help ----------
  function aid(p, to, res, amount, req) {
    const a = mine(p); if (!a) return err('noAlly'); if (!can(a, p.id, 'aid')) return err('perm', 403); const r = me(p);
    if (typeof req !== 'string' || !/^[\w-]{8,40}$/.test(req)) return err('req', 400); if (r.reqIds.includes(req)) return { ok: true, again: true }; // the same request twice → sent once
    if (to === p.id || !a.members.some((m) => m.id === to)) return err('who', 400); if (!AID.res.includes(res) || !(AID.amounts[res] || []).includes(+amount)) return err('preset', 400);
    if (r.day.sends >= AID.sendsPerDay) return err('daily', 429); const o = load(to), ro = me(o); if (ro.day.recv >= AID.receivePerDay) return err('full', 429);
    const have = +((p.save && p.save.res) || {})[res] || 0; if (amount > have * AID.maxShare || have - amount < AID.keepAtLeast) return err('tooMuch', 409, { have: Math.floor(have) });
    r.reqIds.push(req); r.reqIds = r.reqIds.slice(-50); r.day.sends++; ro.day.recv++; p.save.res[res] = have - amount; // the server's copy of the save follows at once (the game takes it off too)
    pushInbox(o, { kind: 'aid', ally: a.id, from: p.id, fromName: p.name, res, amount: +amount, req }); log({ k: 'aid', ally: a.id, who: p.id, to, res, amount: +amount, req });
    const m = a.members.find((x) => x.id === p.id); if (m) { m.contrib = (m.contrib || 0) + 2; if (!m.badges.includes('helper') && r.day.sends >= 3) m.badges.push('helper'); }
    a.points = (a.points || 0) + 1; save(); store(p); store(o); return { ok: true, left: AID.sendsPerDay - r.day.sends };
  }
  // ---------- ranking: balanced so it isn't just "most players" or "most soldiers" ----------
  function ranking() {
    return Object.values(db.list).map((a) => { const act = a.members.filter((m) => active(m.id)).length, pow = power(a), reg = regionsOf(a).length;
      const score = Math.round(10 * (a.done || 0) + 6 * reg + 3 * Math.min(act, 10) + Math.sqrt(pow) + (a.points || 0) / 10);
      return { id: a.id, name: a.name, emblem: a.emblem, level: level(a), members: a.members.length, active: act, power: pow, done: a.done || 0, regions: reg, points: a.points || 0, score }; })
      .sort((x, y) => y.score - x.score || x.id.localeCompare(y.id)).map((x, i) => ({ rank: i + 1, ...x })).slice(0, 50);
  }
  // ---------- admin (needs ADMIN_KEY on the server) ----------
  const admin = {
    reports: () => db.reports.filter((x) => x.open).slice(0, 100).map((x) => { const f = load(x.from), b = load(x.by), a = db.list[x.ally]; return { ...x, fromName: f && f.name, byName: b && b.name, allyName: a && a.name, muted: (db.mutes[x.from] || 0) > now() }; }),
    mute: (pid, hours) => { db.mutes[pid] = now() + Math.max(1, Math.min(720, +hours || 24)) * 3600e3; for (const x of db.reports) if (x.from === pid) x.open = false; log({ k: 'mute', player: pid, hours }); save(); return { ok: true, until: db.mutes[pid] }; },
    kick: (pid) => { for (const a of Object.values(db.list)) if (a.members.some((m) => m.id === pid)) drop(a, pid); log({ k: 'adminKick', player: pid }); save(); return { ok: true }; },
    close: (id) => { for (const x of db.reports) if (x.id === String(id)) x.open = false; log({ k: 'closeReport', id }); save(); return { ok: true }; },
  };
  return { get, create, request, decide, deputy, remove, leave, settings, chat, report, startCampaign, join, fight, battle, aid, ranking, admin, db: () => db };
};
