// LOLO WORLDS — the War Map (خريطة الحرب): one big map with 10 castles far from each other. One is yours; the other
// nine are computer kingdoms (bots) until real players take them (phase 3, live). Bots grow their armies over real time,
// march on each other and on you. You can besiege any bot castle (the existing castle-siege battle, played on this
// device); a castle you win pays you a tribute until a bot takes it back. Saved in state.war (older saves start fresh).
// Child-friendly like the rest of the game: nobody loses buildings; a bot attack on you is a raid you defend at home.
import { UNIT_ORDER } from './data/units.js';
import { armyPower } from './data/sieges.js';

export const WAR_CASTLES = [
  { id: 'me', i: '🏰', n: 'قلعتك', en: 'Your castle', at: [50, 60] },
  { id: 'lion', i: '🦁', n: 'مملكة الأسد', en: 'Lion Kingdom', at: [14, 13], lv: 4 },
  { id: 'eagle', i: '🦅', n: 'مملكة النسر', en: 'Eagle Kingdom', at: [40, 9], lv: 3 },
  { id: 'bear', i: '🐻', n: 'مملكة الدب', en: 'Bear Kingdom', at: [68, 11], lv: 3 },
  { id: 'dragon', i: '🐉', n: 'مملكة التنين', en: 'Dragon Kingdom', at: [90, 18], lv: 5 },
  { id: 'tiger', i: '🐯', n: 'مملكة النمر', en: 'Tiger Kingdom', at: [9, 42], lv: 2 },
  { id: 'fox', i: '🦊', n: 'مملكة الثعلب', en: 'Fox Kingdom', at: [32, 34], lv: 1 },
  { id: 'falcon', i: '🪶', n: 'مملكة الصقر', en: 'Falcon Kingdom', at: [70, 36], lv: 2 },
  { id: 'whale', i: '🐋', n: 'مملكة الحوت', en: 'Whale Kingdom', at: [91, 50], lv: 3 },
  { id: 'elephant', i: '🐘', n: 'مملكة الفيل', en: 'Elephant Kingdom', at: [20, 63], lv: 2 },
];
// roads: every castle links to its nearest neighbours (computed once)
export const ROADS = (() => { const out = new Set(); for (const a of WAR_CASTLES) { const near = WAR_CASTLES.filter((b) => b !== a).sort((p, q) => Math.hypot(p.at[0] - a.at[0], p.at[1] - a.at[1]) - Math.hypot(q.at[0] - a.at[0], q.at[1] - a.at[1])).slice(0, 3); for (const b of near) out.add([a.id, b.id].sort().join('|')); } return [...out].map((k) => k.split('|')); })();
export const RULES = {
  growEvery: 8 * 60e3,          // a bot trains one more soldier every 8 minutes of real time
  levelEvery: 3 * 3600e3,       // and grows one level every 3 hours (up to maxLv)
  maxLv: 8,
  marchEvery: [5 * 60e3, 9 * 60e3], // a bot sets off on a march every 5–9 minutes
  marchTime: [100e3, 180e3],    // a march takes 100–180 seconds on the map
  tributeEvery: 10 * 60e3,      // a castle you hold pays you every 10 minutes (kept up to 6 hours)
  tributeKeep: 36,
  shieldAfterWin: 30 * 60e3,    // a castle you just won can't be attacked by bots for 30 minutes
  catchUp: 6 * 3600e3,          // at most 6 hours of bot life are caught up when the game opens
};
const MIX = ['swordsman', 'spearman', 'archer', 'swordsman', 'archer', 'spearman', 'cavalry', 'archer', 'catapult', 'swordsman', 'cavalry', 'spearman'];
export const castleById = (id) => WAR_CASTLES.find((c) => c.id === id);
export const armyCap = (lv) => Math.min(20, 4 + lv * 2);
const rnd = (a, b) => a + Math.random() * (b - a);
export const armyList = (army) => { const out = []; for (const k of UNIT_ORDER) for (let n = 0; n < (army[k] || 0); n++) out.push(k); return out; };
const count = (army) => UNIT_ORDER.reduce((n, k) => n + (army[k] || 0), 0);
const fill = (army, lv) => { let n = count(army), k = n; while (n < armyCap(lv)) { const ty = MIX[k++ % MIX.length]; if (ty === 'catapult' && lv < 3) continue; if (ty === 'cavalry' && lv < 2) continue; army[ty] = (army[ty] || 0) + 1; n++; } return army; };
export const tributeOf = (lv) => ({ gold: 4 + lv * 2, food: 10 + lv * 3, wood: 8 + lv * 2, stone: 4 + lv });

export function warState(save) {
  const w = save.war || (save.war = {}); if (!w.castles || typeof w.castles !== 'object') w.castles = {};
  for (const c of WAR_CASTLES) { if (c.id === 'me') continue; const x = w.castles[c.id] || (w.castles[c.id] = { owner: 'bot', lv: c.lv, army: fill({}, c.lv), grownAt: Date.now(), lvAt: Date.now() }); if (!x.army) x.army = fill({}, x.lv || 1); }
  if (!Array.isArray(w.marches)) w.marches = []; if (!Array.isArray(w.log)) w.log = []; if (!w.nextMarch) w.nextMarch = Date.now() + rnd(60e3, 120e3); if (!w.t) w.t = Date.now();
  return w;
}

export class War {
  constructor(game) { this.g = game; }
  get w() { return warState(this.g.state); }
  bot(id) { return this.w.castles[id]; }
  power(id) { if (id === 'me') { const c = {}; for (const u of this.g.army ? this.g.army.units : []) c[u.type] = (c[u.type] || 0) + 1; return armyPower(armyList(c)); } return armyPower(armyList(this.bot(id).army)); }
  name(id, en) { const c = castleById(id); return c ? (en ? c.en : c.n) : id; }
  log(item) { const w = this.w; w.log.unshift({ at: Date.now(), ...item }); w.log = w.log.slice(0, 12); }
  // the game asks every second: bots grow, march and fight; owned castles pay tribute
  tick(now = Date.now()) {
    const w = this.w; if (now - w.t > RULES.catchUp) w.t = now - RULES.catchUp; w.t = now; const ev = [];
    for (const [id, x] of Object.entries(w.castles)) {
      if (x.owner === 'me') { if (!x.paidAt) x.paidAt = now; const n = Math.floor((now - x.paidAt) / RULES.tributeEvery); if (n > 0) { x.due = Math.min(RULES.tributeKeep, (x.due || 0) + n); x.paidAt += n * RULES.tributeEvery; } continue; }
      while (now - x.lvAt >= RULES.levelEvery && x.lv < RULES.maxLv) { x.lv++; x.lvAt += RULES.levelEvery; }
      if (now - x.lvAt >= RULES.levelEvery) x.lvAt = now;
      while (now - x.grownAt >= RULES.growEvery) { x.grownAt += RULES.growEvery; if (count(x.army) < armyCap(x.lv)) { const k = count(x.army), ty = MIX[k % MIX.length]; x.army[ty] = (x.army[ty] || 0) + 1; } }
    }
    // a bot sets off on a march
    if (now >= w.nextMarch) { w.nextMarch = now + rnd(...RULES.marchEvery); const m = this.newMarch(now); if (m) ev.push({ k: 'march', m }); }
    // marches that arrived
    for (const m of w.marches.slice()) if (now >= m.arrive) { w.marches.splice(w.marches.indexOf(m), 1); const r = this.arrive(m, now); if (r) ev.push(r); }
    return ev;
  }
  newMarch(now) {
    const w = this.w, ply = this.g.live ? this.g.live.taken() : new Set(), bots = Object.entries(w.castles).filter(([id, x]) => x.owner === 'bot' && !ply.has(id) && count(x.army) >= 4 && !w.marches.some((m) => m.from === id)); if (!bots.length) return null;
    const [from, fx] = bots[Math.floor(Math.random() * bots.length)], A = castleById(from).at;
    const lvl = (this.g.state && this.g.state.level) || 1, peace = this.g.state.camp && this.g.state.camp.truce > 0;
    const targets = WAR_CASTLES.filter((c) => c.id !== from && !ply.has(c.id) && !(c.id === 'me' && (lvl < 2 || peace)) && !(c.id !== 'me' && this.bot(c.id).shieldUntil > now)).sort((a, b) => Math.hypot(a.at[0] - A[0], a.at[1] - A[1]) - Math.hypot(b.at[0] - A[0], b.at[1] - A[1])).slice(0, 3);
    if (!targets.length) return null; const to = targets[Math.floor(Math.random() * targets.length)].id;
    const army = {}, send = Math.max(2, Math.min(8, Math.floor(count(fx.army) * 0.5))); let n = 0; for (const ty of armyList(fx.army).sort(() => Math.random() - 0.5)) { if (n >= send) break; if (ty === 'catapult') continue; army[ty] = (army[ty] || 0) + 1; fx.army[ty]--; n++; }
    if (!n) return null; const m = { id: Math.random().toString(36).slice(2, 8), from, to, army, at: now, arrive: now + rnd(...RULES.marchTime) }; w.marches.push(m); return m;
  }
  // a march reached its target: bot vs bot is decided by strength (with some luck); a march on you becomes a raid at home
  arrive(m, now) {
    const back = (id, army) => { const x = this.bot(id); if (x && x.owner === 'bot') for (const k in army) x.army[k] = (x.army[k] || 0) + army[k]; };
    if (m.to === 'me') return { k: 'raid', m };
    const D = this.bot(m.to), pa = armyPower(armyList(m.army)) * rnd(0.7, 1.3), pd = (armyPower(armyList(D.army)) + D.lv * 6) * rnd(0.7, 1.3);
    if (D.owner === 'me') { // a bot attacks a castle you hold: your garrison there is the castle's own walls
      if (pa > pd) { D.owner = 'bot'; D.army = { ...m.army }; this.log({ k: 'lostCastle', c: m.to, by: m.from }); return { k: 'lostCastle', m }; }
      this.log({ k: 'heldCastle', c: m.to, by: m.from }); return { k: 'heldCastle', m }; }
    if (pa > pd) { // the defenders lose half their soldiers; winners go home
      for (const k in D.army) D.army[k] = Math.floor(D.army[k] / 2); back(m.from, m.army); this.log({ k: 'botWin', a: m.from, d: m.to }); }
    else { const half = {}; for (const k in m.army) half[k] = Math.floor(m.army[k] / 2); back(m.from, half); this.log({ k: 'botLose', a: m.from, d: m.to }); }
    return null;
  }
  // the raid on you is over (won, or they left): the survivors go home
  raidDone(m, won) { this.log({ k: won ? 'meHeld' : 'meRaided', by: m.from }); }
  // siege result (played on the siege page)
  winCastle(id) { const x = this.bot(id); x.owner = 'me'; x.army = {}; x.paidAt = Date.now(); x.due = 1; x.shieldUntil = Date.now() + RULES.shieldAfterWin; this.w.marches = this.w.marches.filter((m) => m.from !== id); this.log({ k: 'meWin', c: id }); }
  loseCastle(id, lostSome) { const x = this.bot(id); for (const k in lostSome || {}) x.army[k] = Math.max(0, (x.army[k] || 0) - lostSome[k]); this.log({ k: 'meLose', c: id }); }
  collect() { const out = {}; for (const [id, x] of Object.entries(this.w.castles)) { if (x.owner !== 'me' || !x.due) continue; const t = tributeOf(x.lv); for (const k in t) out[k] = (out[k] || 0) + t[k] * x.due; x.due = 0; } return out; }
  dueTotal() { let n = 0; for (const x of Object.values(this.w.castles)) if (x.owner === 'me') n += x.due || 0; return n; }
  // siege data for a bot castle (used by the siege page)
  siegeRegion(id) { const c = castleById(id), x = this.bot(id); if (!c || !x) return null;
    return { id: 'war_' + id, war: id, kind: 'castle', i: c.i, n: c.n, en: c.en, at: c.at, adj: ['home'], lvl: 1, castle: 'test', owner: { n: c.n, en: c.en }, defense: Math.min(3, 1 + (x.lv >> 2)), garrison: armyList(x.army).slice(0, 20), res: { ...tributeOf(x.lv), gold: 20 + x.lv * 8 }, xp: 40 + x.lv * 10 }; }
}
