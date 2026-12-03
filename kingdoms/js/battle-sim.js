// LOLO KINGDOMS — deterministic battle simulator (kingdom raids). The SAME code runs on the server (to decide the real
// result) and in the game (to show it). Given the same seed and the same two armies it always gives the same battle:
// fixed time step, a seeded random generator, and only + − × ÷ and Math.sqrt (no sin/cos/pow), which give identical
// results in every browser and in Node. The player can only add one input: the moment they retreat.
//
// Open field in front of the defender's castle (x: attackers start at −15, defenders at +9; z: across).
// Defenders guard: they wait until an attacker comes within GUARD m, then fight. Attackers advance.
// Targets: each unit picks the enemy with the best "distance ÷ damage bonus" (so spearmen go for horsemen, horsemen
// for archers…). Melee hits land after the wind-up if still in reach; arrows fly to their target; rocks land where the
// target WAS and also hit enemies around (never your own side). Buildings are never touched.
import { COMBAT } from './data/combat.js';
import { UNITS } from './data/units.js';

export const SIM = { dt: 0.1, maxTicks: 900, guard: 12, startA: -15, startD: 9, rowGap: 2.4, colGap: 2.2, maxUnits: 24 };
// small seeded random numbers (mulberry32) — only used for tiny position jitter
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pwOf = (u) => (+u.pw > 1 ? Math.min(1.45, +u.pw) : 1); // weapon upgrades (data/arms.js): damage × pw, at most +45%
const dmgOf = (a, d, m) => { const A = COMBAT[a], D = COMBAT[d]; return Math.max(1, Math.round(A.attack * ((A.bonus || {})[d] || 1) * m * 20 / (20 + D.defense))); };

// armies: [{type, hp?}] — returns the battle object; step it with tick() or run it with run()
// live war (both players command): opts.stance = { A, D } ('attack' | 'hold'); orders [{t, side, s}] change a side's
// stance at tick t ('retreat' ends the battle: that side gives up). Without opts the raid behaviour is unchanged.
export function createBattle(seed, attackers, defenders, opts) {
  const R = rng(seed), units = [];
  const place = (list, side) => { const n = Math.min(list.length, SIM.maxUnits), x0 = side === 'A' ? SIM.startA : SIM.startD, dir = side === 'A' ? -1 : 1;
    // catapults and archers stand behind, foot soldiers and horsemen in front
    const order = list.slice(0, n).map((u, k) => ({ ...u, k })).sort((p, q) => rank(p.type) - rank(q.type) || p.k - q.k);
    order.forEach((u, k) => { const row = Math.floor(k / 6), col = k % 6, C = COMBAT[u.type]; if (!C || !UNITS[u.type]) return;
      units.push({ id: units.length, side, type: u.type, x: x0 + dir * row * SIM.rowGap + (R() - 0.5) * 0.3, z: (col - 2.5) * SIM.colGap + (R() - 0.5) * 0.3, hp: Math.max(1, Math.min(C.maxHp, u.hp == null ? C.maxHp : u.hp)), maxHp: C.maxHp, r: UNITS[u.type].size.r, speed: UNITS[u.type].speed, cd: R() * 0.5, sw: null, tgt: -1, run: 0, retarget: 0, awake: side === 'A', alive: true, vx: 0, vz: 0, dmgDone: 0, pw: pwOf(u) }); }); };
  place(attackers, 'A'); place(defenders, 'D');
  const B = { seed, t: 0, units, shots: [], events: [], over: null, seq: 0 }; if (opts && opts.stance) { B.stance = { ...opts.stance }; B.orders = []; for (const u of units) u.awake = true; } return B;
}
// Special strikes in the LIVE war (Dec 2026): an order {t, side, s: 'strike', w} uses strike w for that side at tick t.
// The same table as the game's strike tray (js/strikes.js): lvl = player level that opens it, cd = seconds between uses,
// r = reach around the side's army. Timers on units are in ticks: frz (frozen), weak (hits softer), shield, fast.
export const STRIKE_RULES = {
  freeze: { lvl: 1, cd: 22, r: 14 }, lightning: { lvl: 2, cd: 18, r: 22 }, shield: { lvl: 3, cd: 30, r: 0 }, speed: { lvl: 4, cd: 26, r: 0 },
  tornado: { lvl: 5, cd: 28, r: 13 }, iceprison: { lvl: 6, cd: 30, r: 26 }, magnet: { lvl: 7, cd: 30, r: 26 }, rainbow: { lvl: 8, cd: 40, r: 0 },
  chaos: { lvl: 9, cd: 30, r: 18 }, blackhole: { lvl: 10, cd: 36, r: 15 }, copy: { lvl: 11, cd: 30, r: 0 }, smasher: { lvl: 12, cd: 32, r: 24 }, timefreeze: { lvl: 13, cd: 50, r: 0 },
};
function strike(B, side, w) {
  const R = STRIKE_RULES[w]; if (!R || w === 'copy') return; const U = B.units, mine = U.filter((u) => u.alive && u.side === side), foes = U.filter((u) => u.alive && u.side !== side); if (!mine.length) return;
  let cx = 0, cz = 0; for (const u of mine) { cx += u.x; cz += u.z; } cx /= mine.length; cz /= mine.length;
  const dist = (u) => { const dx = u.x - cx, dz = u.z - cz; return Math.sqrt(dx * dx + dz * dz); };
  const near = foes.filter((u) => !R.r || dist(u) <= R.r).sort((a, b) => dist(a) - dist(b) || a.id - b.id); let hits = near;
  const hurt = (d, dmg) => { if (!d.alive) return; dmg = Math.max(1, Math.round(dmg)); d.hp = Math.max(0, d.hp - dmg); d.awake = true; B.events.push({ t: B.t, k: 'hit', a: -1, d: d.id, dmg, strong: true }); if (d.hp <= 0) { d.alive = false; B.events.push({ t: B.t, k: 'die', d: d.id }); } };
  const move = (d, amt) => { const dx = d.x - cx, dz = d.z - cz, L = Math.sqrt(dx * dx + dz * dz) || 1; if (amt < 0) amt = -Math.min(-amt, Math.max(0, L - 3)); d.x = Math.max(-22, Math.min(18, d.x + dx / L * amt)); d.z = Math.max(-9, Math.min(9, d.z + dz / L * amt)); };
  switch (w) {
    case 'freeze': for (const u of near) u.frz = Math.max(u.frz || 0, 40); break;
    case 'lightning': hits = near.slice(0, 3); for (const u of hits) hurt(u, u.maxHp * 0.35 + 20); break;
    case 'shield': for (const u of mine) u.shield = 60; hits = []; break;
    case 'speed': for (const u of mine) u.fast = 60; hits = []; break;
    case 'tornado': for (const u of near) { hurt(u, 22); move(u, 5); } break;
    case 'iceprison': { const s = near.slice().sort((a, b) => b.hp - a.hp || a.id - b.id)[0]; hits = s ? [s] : []; if (s) s.frz = Math.max(s.frz || 0, 80); break; }
    case 'magnet': for (const u of near) move(u, -8); break;
    case 'rainbow': for (const u of mine) { const h = Math.round(u.maxHp * 0.4); u.hp = Math.min(u.maxHp, u.hp + h); B.events.push({ t: B.t, k: 'heal', d: u.id, n: h }); } hits = []; break;
    case 'chaos': for (const u of near) u.weak = 60; break;
    case 'blackhole': for (const u of near) { hurt(u, 30); move(u, -6); } break;
    case 'smasher': hits = near.slice(0, 1); for (const u of hits) hurt(u, u.maxHp * 0.6 + 30); break;
    case 'timefreeze': for (const u of foes) u.frz = Math.max(u.frz || 0, 50); hits = foes; break;
  }
  B.events.push({ t: B.t, k: 'strike', side, w, x: cx, z: cz, hits: hits.map((u) => u.id) });
}
const rank = (t) => ({ cavalry: 0, swordsman: 1, spearman: 2, archer: 3, catapult: 4 })[t] ?? 2;
const edge = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return Math.sqrt(dx * dx + dz * dz) - a.r - b.r; };

function pick(B, u) { const C = COMBAT[u.type]; let best = -1, bs = 1e9; for (const e of B.units) { if (!e.alive || e.side === u.side) continue; const s = Math.max(0.1, edge(u, e)) / ((C.bonus || {})[e.type] || 1); if (s < bs - 1e-9) { bs = s; best = e.id; } } return best; }
function hit(B, a, d, m, share) {
  if (!d.alive) return; let dmg = Math.max(1, Math.round(dmgOf(a.type, d.type, m * (a.pw || 1) * (a.weak > 0 ? 0.6 : 1)) * (share || 1))); if (d.shield > 0) dmg = Math.max(1, Math.round(dmg * 0.4));
  d.hp = Math.max(0, d.hp - dmg); a.dmgDone += dmg; d.awake = true; B.events.push({ t: B.t, k: 'hit', a: a.id, d: d.id, dmg, strong: m >= 1.5 });
  if (d.hp <= 0) { d.alive = false; B.events.push({ t: B.t, k: 'die', d: d.id }); }
}
function mult(u, t) { const C = COMBAT[u.type]; let m = 1; if (C.charge && u.run >= C.chargeRun) m *= C.charge; u.run = 0; if (C.flank && t.tgt >= 0 && t.tgt !== u.id && t.sw) m *= C.flank; if (C.closePenalty && edge(u, t) < 2) m *= C.closePenalty; return m; }

// one fixed step of the battle (dt seconds)
export function tick(B) {
  if (B.over) return; const dt = SIM.dt, U = B.units; B.t++;
  if (B.stance) { for (const o of B.orders) if (o.t === B.t) { if (o.s === 'strike') { strike(B, o.side, o.w); continue; } if (o.s === 'retreat') { B.over = o.side === 'A' ? 'lose' : 'win'; B.gaveUp = o.side; B.events.push({ t: B.t, k: 'stance', side: o.side, s: o.s }); return; } B.stance[o.side] = o.s; B.events.push({ t: B.t, k: 'stance', side: o.side, s: o.s }); } }
  // defenders wake up when an attacker comes close to any of them (or when hit)
  for (const u of U) if (u.alive && !u.awake) for (const e of U) if (e.alive && e.side !== u.side && edge(u, e) < SIM.guard) { u.awake = true; break; }
  for (const u of U) {
    if (!u.alive) continue; const C = COMBAT[u.type]; u.vx = 0; u.vz = 0;
    if (u.weak > 0) u.weak--; if (u.shield > 0) u.shield--; if (u.fast > 0) u.fast--; if (u.frz > 0) { u.frz--; continue; } // live-war strikes (frozen: no move, no attack)
    u.cd = Math.max(0, u.cd - dt); const spd = u.speed * (u.fast > 0 ? 1.6 : 1);
    // wind-up finished → the hit lands (melee) or the shot leaves (ranged)
    if (u.sw) { u.sw.t -= dt; if (u.sw.t <= 0) { const t = U[u.sw.tgt], id = ++B.seq; u.sw = null;
      if (t && t.alive) { if (C.projectile) { const dx = t.x - u.x, dz = t.z - u.z, d = Math.sqrt(dx * dx + dz * dz); B.shots.push({ id, a: u.id, d: t.id, kind: C.projectile, x0: u.x, z0: u.z, x: t.x, z: t.z, left: d / C.projSpeed, m: mult(u, t) }); B.events.push({ t: B.t, k: 'shot', a: u.id, d: t.id, kind: C.projectile, fly: d / C.projSpeed, x: t.x, z: t.z }); }
        else if (edge(u, t) <= C.range + 0.8) { B.events.push({ t: B.t, k: 'swing', a: u.id, d: t.id }); hit(B, u, t, mult(u, t)); } } } }
    if (!u.awake) continue;
    if (u.retarget <= 0 || u.tgt < 0 || !U[u.tgt].alive) { u.tgt = pick(B, u); u.retarget = 1.0; } else u.retarget -= dt;
    const t = u.tgt >= 0 ? U[u.tgt] : null; if (!t) continue; const e = edge(u, t), dx = t.x - u.x, dz = t.z - u.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
    if (C.minRange && e < C.minRange) { u.vx = -dx / d * spd; u.vz = -dz / d * spd; }
    else if (e > C.range + 0.15) { if (B.stance && B.stance[u.side] === 'hold' && e > C.range + 3) continue; u.vx = dx / d * spd; u.vz = dz / d * spd; u.run += spd * dt; }
    else if (u.cd <= 0 && !u.sw) { u.cd = 1 / C.attackSpeed; u.sw = { t: C.windup, tgt: t.id }; B.events.push({ t: B.t, k: 'aim', a: u.id, d: t.id }); }
  }
  // keep units apart (same side pushes, enemies don't walk through each other)
  for (let i = 0; i < U.length; i++) { const a = U[i]; if (!a.alive) continue; for (let j = i + 1; j < U.length; j++) { const b = U[j]; if (!b.alive) continue; const dx = a.x - b.x, dz = a.z - b.z, d = Math.sqrt(dx * dx + dz * dz), R0 = a.r + b.r; if (d > 0 && d < R0) { const p = (R0 - d) * 0.5 / d; a.vx += dx * p / dt * 0.5; a.vz += dz * p / dt * 0.5; b.vx -= dx * p / dt * 0.5; b.vz -= dz * p / dt * 0.5; } } }
  for (const u of U) if (u.alive) { u.x += u.vx * dt; u.z += u.vz * dt; u.z = Math.max(-9, Math.min(9, u.z)); u.x = Math.max(-22, Math.min(18, u.x)); }
  // projectiles: arrows follow their target, rocks land where they were aimed (splash)
  B.shots = B.shots.filter((s) => { s.left -= dt; if (s.left > 0) return true; const a = U[s.a], C = COMBAT[a.type];
    if (s.kind === 'rock') { for (const e of U) { if (!e.alive || e.side === a.side) continue; const dx = e.x - s.x, dz = e.z - s.z, dd = Math.sqrt(dx * dx + dz * dz) - e.r; if (dd <= 0.4) hit(B, a, e, s.m); else if (dd <= C.splash.r) hit(B, a, e, s.m, C.splash.share); } B.events.push({ t: B.t, k: 'land', x: s.x, z: s.z }); }
    else { const t = U[s.d]; if (t && t.alive) hit(B, a, t, s.m); } return false; });
  const aliveA = U.some((u) => u.alive && u.side === 'A'), aliveD = U.some((u) => u.alive && u.side === 'D');
  if (!aliveD) B.over = 'win'; else if (!aliveA) B.over = 'lose'; else if (B.t >= SIM.maxTicks) B.over = 'time';
}
// run to the end, or until the attacker retreats at tick `retreatAt`
export function run(seed, attackers, defenders, retreatAt) {
  const B = createBattle(seed, attackers, defenders); const stop = retreatAt == null ? Infinity : Math.max(0, Math.min(SIM.maxTicks, retreatAt | 0));
  while (!B.over && B.t < stop) tick(B); if (!B.over) B.over = 'retreat';
  return B;
}
// short summary used by the server for the result and by the game for the result card
export function summarize(B) {
  const side = (s) => B.units.filter((u) => u.side === s), sum = (L, f) => L.reduce((n, u) => n + f(u), 0), A = side('A'), D = side('D');
  return { result: B.over, ticks: B.t, seconds: Math.round(B.t * SIM.dt), attackersLeft: A.filter((u) => u.alive).length, defendersLeft: D.filter((u) => u.alive).length, attackers: A.length, defenders: D.length,
    defeatedShare: D.length ? Math.round(100 * sum(D, (u) => u.maxHp - u.hp) / sum(D, (u) => u.maxHp)) / 100 : 1 };
}
