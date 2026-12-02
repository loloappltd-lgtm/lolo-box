// LOLO KINGDOMS — deterministic castle-siege simulator. Like js/battle-sim.js (raids) the SAME code runs in the game (to
// show the siege live) and on the server (to decide the real result). Fixed time step, a seeded random generator and
// only + − × ÷ and Math.sqrt, so every browser and Node give exactly the same siege.
//
// The player's inputs are the only thing that can change a siege, and they are replayed by the server:
//   • catapult orders  { t, u, p }  — at tick t, catapult u (unit index) aims at castle part p (index; −1 = choose itself)
//   • the tick when the player retreats
// The browser never sends health, damage or the result: a changed game can't make the server's siege different.
//
// The castle: walls, a gate and towers (js/data/sieges.js), each with its own health. Walls and towers are only hurt by
// rocks; the gate also by swords and spears. A part at 0 health becomes rubble you can walk over (a breach); the paths
// are recomputed then. Units never walk through a standing part or the keep. Towers shoot at attackers in range.
// Defenders stay inside; their archers shoot from the wall walkway. Win: no defender left and one of your soldiers
// stands at the flag for 3 s. The keep can never be damaged.
import { COMBAT } from './data/combat.js';
import { UNITS } from './data/units.js';
import { SIEGE, PARTS, CASTLES } from './data/sieges.js';

export { SIEGE };
const F = SIEGE.field, NX = F.x1 - F.x0, NZ = F.z1 - F.z0, INF = 1e9;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pwOf = (u) => (+u.pw > 1 ? Math.min(1.45, +u.pw) : 1); // weapon upgrades (data/arms.js): damage × pw, at most +45%
const dmgOf = (a, d, m) => { const A = COMBAT[a], D = COMBAT[d]; return Math.max(1, Math.round(A.attack * ((A.bonus || {})[d] || 1) * m * 20 / (20 + D.defense))); };
const rank = (t) => ({ cavalry: 0, swordsman: 1, spearman: 2, archer: 3, catapult: 4 })[t] ?? 2;
const cellOf = (x, z) => { const i = Math.floor(x - F.x0), j = Math.floor(z - F.z0); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
const cellX = (c) => F.x0 + (c % NX) + 0.5, cellZ = (c) => F.z0 + Math.floor(c / NX) + 0.5;

// armies: [{type, hp?}]; castle: id in CASTLES; orders: [{t, u, p}] (sorted by t)
export function createSiege(seed, attackers, defenders, castle = 'test', orders = []) {
  const R = rng(seed), C = CASTLES[castle] || CASTLES.test, units = [];
  const parts = C.parts.map((p, k) => { const P = PARTS[p.kind]; return { k, id: p.id, kind: p.kind, x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, cx: (p.x0 + p.x1) / 2, cz: (p.z0 + p.z1) / 2, hp: P.hp, maxHp: P.hp, alive: true, cd: 1 + k * 0.1 }; });
  const mk = (u, side, x, z) => { const Cb = COMBAT[u.type]; units.push({ id: units.length, side, type: u.type, x, z, sx: x, sz: z, hp: Math.max(1, Math.min(Cb.maxHp, u.hp == null ? Cb.maxHp : u.hp)), maxHp: Cb.maxHp, r: UNITS[u.type].size.r, speed: UNITS[u.type].speed, cd: R() * 0.5, sw: null, tgt: -1, tp: -1, order: -1, run: 0, retarget: 0, alive: true, vx: 0, vz: 0, px: x, pz: z, dmgDone: 0, pw: pwOf(u) }); };
  const ok = (u) => u && COMBAT[u.type] && UNITS[u.type];
  // attackers: in rows in front of their camp — horsemen and swords first, catapults last
  attackers.filter(ok).slice(0, SIEGE.maxUnits).map((u, k) => ({ ...u, k })).sort((p, q) => rank(p.type) - rank(q.type) || p.k - q.k)
    .forEach((u, k) => { const row = Math.floor(k / 6), col = k % 6; mk(u, 'A', SIEGE.startA - row * SIEGE.rowGap + (R() - 0.5) * 0.3, (col - 2.5) * SIEGE.colGap + (R() - 0.5) * 0.3); });
  // defenders: archers on the front walkway, the others in the courtyard
  let na = 0, no = 0; for (const u of defenders.filter(ok).slice(0, SIEGE.maxUnits)) {
    const list = u.type === 'archer' && na < C.posts.archer.length ? C.posts.archer : C.posts.other, n = list === C.posts.archer ? na++ : no++, p = list[n % list.length], extra = Math.floor(n / list.length);
    mk(u, 'D', p[0] + extra * 1.6, p[1] + (extra % 2 ? 0.9 : -0.9) * Math.min(1, extra)); units[units.length - 1].post = [units[units.length - 1].x, units[units.length - 1].z]; }
  const B = { seed, castle, t: 0, units, parts, shots: [], events: [], over: null, seq: 0, hold: 0, open: false, charge: false, flag: C.flag, orders: orders.slice(), oi: 0, ver: 0, fields: new Map(), blocked: new Uint8Array(NX * NZ), partAt: new Int16Array(NX * NZ).fill(-1), R };
  for (const p of parts) mark(B, p, 1);
  return B;
}
function mark(B, p, on) { for (let z = Math.floor(p.z0); z < Math.ceil(p.z1); z++) for (let x = Math.floor(p.x0); x < Math.ceil(p.x1); x++) { const c = cellOf(x + 0.5, z + 0.5); if (c < 0) continue; B.blocked[c] = on; B.partAt[c] = on ? p.k : -1; } }
const blockedAt = (B, x, z) => { const c = cellOf(x, z); return c < 0 || B.blocked[c] === 1; };
const hitsWall = (B, x, z, r) => { const k = r * 0.7; return blockedAt(B, x, z) || blockedAt(B, x + k, z + k) || blockedAt(B, x - k, z + k) || blockedAt(B, x + k, z - k) || blockedAt(B, x - k, z - k); };
function clearLine(B, x0, z0, x1, z1) { const dx = x1 - x0, dz = z1 - z0, d = Math.sqrt(dx * dx + dz * dz), n = Math.ceil(d * 2); for (let k = 1; k <= n; k++) if (blockedAt(B, x0 + dx * k / n, z0 + dz * k / n)) return false; return true; }
// distance map to a goal cell (Dijkstra, 8 directions, no cutting corners); cached until a castle part falls
const NB = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
function field(B, goal) {
  let f = B.fields.get(goal); if (f) return f; f = new Int32Array(NX * NZ).fill(INF); B.fields.set(goal, f); if (goal < 0) return f;
  const heap = [], push = (d, c) => { heap.push([d, c]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] < d || (heap[p][0] === d && heap[p][1] <= c)) break; heap[i] = heap[p]; heap[p] = [d, c]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; const lt = (a, b) => heap[a][0] < heap[b][0] || (heap[a][0] === heap[b][0] && heap[a][1] < heap[b][1]); if (l < heap.length && lt(l, m)) m = l; if (r < heap.length && lt(r, m)) m = r; if (m === i) break; const t = heap[i]; heap[i] = heap[m]; heap[m] = t; i = m; } } return top; };
  f[goal] = 0; push(0, goal);
  while (heap.length) { const [d, c] = pop(); if (d > f[c]) continue; const ci = c % NX, cj = Math.floor(c / NX);
    for (const [di, dj, w] of NB) { const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const n = j * NX + i; if (B.blocked[n]) continue;
      if (di && dj && (B.blocked[cj * NX + i] || B.blocked[j * NX + ci])) continue; const nd = d + w + (near(B, i, j) ? 16 : 0); if (nd < f[n]) { f[n] = nd; push(nd, n); } } }
  return f;
}
// a free cell next to a standing part costs more, so paths go through the middle of a gate or breach
function near(B, i, j) { for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < NX && b < NZ && B.blocked[b * NX + a]) return true; } return false; }
const reach = (B, from, x, z) => { const c = cellOf(from.x, from.z); return c >= 0 && field(B, cellOf(x, z))[c] < INF; };
// set the unit's velocity toward (gx, gz): straight if nothing is in the way, otherwise along the distance map
function steer(B, u, gx, gz, stopAt = 0.2) {
  const dx = gx - u.x, dz = gz - u.z, d = Math.sqrt(dx * dx + dz * dz); if (d <= stopAt) return true;
  if (clearLine(B, u.x, u.z, gx, gz)) { u.vx = dx / d * u.speed; u.vz = dz / d * u.speed; u.run += u.speed * SIEGE.dt; return true; }
  const f = field(B, cellOf(gx, gz)), c = cellOf(u.x, u.z); if (c < 0) return false; const ci = c % NX, cj = Math.floor(c / NX); let best = f[c], bn = -1;
  for (const [di, dj] of NB) { const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const n = j * NX + i; if (B.blocked[n] || (di && dj && (B.blocked[cj * NX + i] || B.blocked[j * NX + ci]))) continue; if (f[n] < best) { best = f[n]; bn = n; } }
  if (bn < 0) return best < INF; const tx = cellX(bn) - u.x, tz = cellZ(bn) - u.z, td = Math.sqrt(tx * tx + tz * tz) || 1; u.vx = tx / td * u.speed; u.vz = tz / td * u.speed; u.run += u.speed * SIEGE.dt; return true;
}
const edge = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return Math.sqrt(dx * dx + dz * dz) - a.r - b.r; };
const partDist = (u, p) => { const dx = Math.max(p.x0 - u.x, 0, u.x - p.x1), dz = Math.max(p.z0 - u.z, 0, u.z - p.z1); return Math.sqrt(dx * dx + dz * dz) - u.r; };
const canHurt = (type, p) => p.alive && p.kind !== 'keep' && !!(PARTS[p.kind].by || {})[type];
const inside = (B, u) => u.x > 20 && u.x < 39.5 && u.z > -12 && u.z < 12;
function hit(B, a, d, m, share) {
  if (!d.alive) return; const dmg = a.tower ? Math.max(1, Math.round(a.attack * 20 / (20 + COMBAT[d.type].defense))) : Math.max(1, Math.round(dmgOf(a.type, d.type, m * (a.pw || 1)) * (share || 1)));
  d.hp = Math.max(0, d.hp - dmg); if (!a.tower) a.dmgDone += dmg; B.events.push({ t: B.t, k: 'hit', a: a.tower ? -1 : a.id, tw: a.tower ? a.k : -1, d: d.id, dmg, strong: m >= 1.5 });
  if (d.hp <= 0) { d.alive = false; B.events.push({ t: B.t, k: 'die', d: d.id }); }
}
function hurtPart(B, a, p, m = 1) {
  if (!canHurt(a.type, p)) return; const dmg = Math.max(1, Math.round(COMBAT[a.type].attack * COMBAT[a.type].vsBuilding * PARTS[p.kind].by[a.type] * m));
  p.hp = Math.max(0, p.hp - dmg); a.dmgDone += dmg; B.events.push({ t: B.t, k: 'phit', a: a.id, p: p.k, dmg, hp: p.hp });
  if (p.hp <= 0) { p.alive = false; mark(B, p, 0); B.fields.clear(); B.ver++; B.events.push({ t: B.t, k: 'breach', p: p.k, kind: p.kind }); }
}
function mult(u, t) { const C = COMBAT[u.type]; let m = 1; if (C.charge && u.run >= C.chargeRun) m *= C.charge; u.run = 0; if (C.flank && t.tgt >= 0 && t.tgt !== u.id && t.sw) m *= C.flank; if (C.closePenalty && edge(u, t) < 2) m *= C.closePenalty; return m; }
// nearest living enemy unit (optionally within a range, optionally only those `ok` accepts)
function nearest(B, u, side, range, okFn) { let best = -1, bs = INF; for (const e of B.units) { if (!e.alive || e.side !== side || (okFn && !okFn(e))) continue; const d = edge(u, e); if (d <= range && d < bs - 1e-9) { bs = d; best = e.id; } } return best; }
// the part a catapult aims at when the child didn't choose: a tower it can reach, else the gate, else the nearest part
function autoPart(B, u) { const C = COMBAT[u.type]; let best = -1, bs = INF;
  for (const p of B.parts) { if (!canHurt(u.type, p)) continue; const d = partDist(u, p), pri = p.kind === 'archerTower' || p.kind === 'guardTower' ? (d <= C.range ? 0 : 60) : p.kind === 'gate' ? 30 : 90; if (pri + d < bs) { bs = pri + d; best = p.k; } } return best; }
function applyOrders(B) {
  while (B.oi < B.orders.length && B.orders[B.oi].t <= B.t) { const o = B.orders[B.oi++]; if (o.u === -1) { if (!B.charge) { B.charge = true; B.events.push({ t: B.t, k: 'charge' }); } continue; } const u = B.units[o.u];
    if (!u || !u.alive || u.side !== 'A' || u.type !== 'catapult') continue; const p = B.parts[o.p]; u.order = p && canHurt('catapult', p) ? p.k : -1; u.tp = u.order; u.tgt = -1;
    B.events.push({ t: B.t, k: 'order', u: u.id, p: u.order }); }
}
// one fixed step of the siege
export function tick(B) {
  if (B.over) return; const dt = SIEGE.dt, U = B.units, P = B.parts; applyOrders(B); B.t++;
  const flagC = cellOf(B.flag[0], B.flag[1]), opened = (u) => { const c = cellOf(u.x, u.z); return c >= 0 && field(B, flagC)[c] < INF; };
  if (!B.charge && !B.open && !U.some((u) => u.alive && u.side === 'A' && u.type === 'catapult')) { B.charge = true; B.events.push({ t: B.t, k: 'charge' }); } // no catapult: the soldiers go for the gate
  if (!B.open && field(B, flagC)[cellOf(SIEGE.camp[0] + 6, SIEGE.camp[1])] < INF) { B.open = true; B.events.push({ t: B.t, k: 'open' }); } // a way into the castle (breach or gate)
  for (const u of U) {
    if (!u.alive) continue; const C = COMBAT[u.type]; u.cd = Math.max(0, u.cd - dt); u.vx = 0; u.vz = 0; u.px = u.x; u.pz = u.z;
    // wind-up finished: the hit lands (melee) or the shot leaves (ranged) — against a unit or a castle part
    if (u.sw) { u.sw.t -= dt; if (u.sw.t <= 0) { const s = u.sw; u.sw = null; const id = ++B.seq;
      if (s.p >= 0) { const p = P[s.p]; if (p.alive) { if (C.projectile) { const jx = (B.R() - 0.5) * 1.2, jz = (B.R() - 0.5) * 1.2, x = p.cx + jx * Math.min(1, (p.x1 - p.x0) / 2), z = p.cz + jz * Math.min(1, (p.z1 - p.z0) / 2), dx = x - u.x, dz = z - u.z, d = Math.sqrt(dx * dx + dz * dz);
            B.shots.push({ id, a: u.id, p: p.k, d: -1, kind: C.projectile, x, z, left: d / C.projSpeed }); B.events.push({ t: B.t, k: 'shot', a: u.id, p: p.k, d: -1, kind: C.projectile, fly: d / C.projSpeed, x, z }); }
          else if (partDist(u, p) <= C.range + 0.6) { B.events.push({ t: B.t, k: 'swing', a: u.id, p: p.k }); hurtPart(B, u, p); } } }
      else { const t = U[s.tgt]; if (t && t.alive) { if (C.projectile) { const dx = t.x - u.x, dz = t.z - u.z, d = Math.sqrt(dx * dx + dz * dz); B.shots.push({ id, a: u.id, d: t.id, p: -1, kind: C.projectile, x: t.x, z: t.z, left: d / C.projSpeed, m: mult(u, t) }); B.events.push({ t: B.t, k: 'shot', a: u.id, d: t.id, p: -1, kind: C.projectile, fly: d / C.projSpeed, x: t.x, z: t.z }); }
        else if (edge(u, t) <= C.range + 0.8) { B.events.push({ t: B.t, k: 'swing', a: u.id, d: t.id }); hit(B, u, t, mult(u, t)); } } } } }
    if (u.sw) continue; const foe = u.side === 'A' ? 'D' : 'A';
    const attackUnit = (t) => { const e = edge(u, t); if (C.minRange && e < C.minRange) { const dx = u.x - t.x, dz = u.z - t.z, d = Math.sqrt(dx * dx + dz * dz) || 1; u.vx = dx / d * u.speed; u.vz = dz / d * u.speed; return; }
      if (e > C.range + 0.15) { if (C.projectile || u.side === 'A' || !u.post) steer(B, u, t.x, t.z); return; } if (u.cd <= 0) { u.cd = 1 / C.attackSpeed; u.sw = { t: C.windup, tgt: t.id, p: -1 }; B.events.push({ t: B.t, k: 'aim', a: u.id, d: t.id }); } };
    const attackPart = (p) => { const e = partDist(u, p); if (C.minRange && e < C.minRange) { u.vx = -u.speed; return; }
      if (e > C.range + 0.15) { if (C.projectile) { const d = Math.sqrt((p.cx - u.x) * (p.cx - u.x) + (p.cz - u.z) * (p.cz - u.z)) || 1; u.vx = (p.cx - u.x) / d * u.speed; u.vz = (p.cz - u.z) / d * u.speed; if (hitsWall(B, u.x + u.vx * dt, u.z + u.vz * dt, u.r + 0.3)) { u.vx = 0; u.vz = 0; } }
        else steer(B, u, Math.min(p.x0 - u.r - 0.2, Math.max(p.x1 + u.r + 0.2, u.x)), Math.min(p.z1 - 0.5, Math.max(p.z0 + 0.5, u.z)), 0.05); return; }
      if (u.cd <= 0) { u.cd = 1 / C.attackSpeed; u.sw = { t: C.windup, tgt: -1, p: p.k }; B.events.push({ t: B.t, k: 'aim', a: u.id, p: p.k }); } };
    if (u.side === 'A') {
      // until there is a way in, the soldiers wait out of the towers' reach (or hit the gate when the child says so);
      // the catapults break towers, walls or the gate (the child's choice, or a tower first, then the gate)
      const stage = () => steer(B, u, u.sx + 10, u.sz, 0.4);
      if (u.type === 'catapult') {
        if (u.order >= 0 && !P[u.order].alive) { u.order = -1; u.tp = -1; }
        if (u.order >= 0) { attackPart(P[u.order]); continue; }
        if (B.open) { // a siege engine: it breaks towers, never aims at soldiers (the soldiers must go in)
          let tw = -1, bs = INF; for (const p of P) if (p.alive && PARTS[p.kind].range) { const d = partDist(u, p); if (d < bs) { bs = d; tw = p.k; } }
          if (tw >= 0) { u.tp = tw; attackPart(P[tw]); continue; } u.tp = -1; if (!U.some((e) => e.alive && e.side === foe)) steer(B, u, B.flag[0], B.flag[1], 1); continue; }
        const p = autoPart(B, u); u.tp = p; if (p >= 0) attackPart(P[p]); continue; }
      if (u.type === 'archer') { const t = nearest(B, u, foe, C.range); if (t >= 0) { attackUnit(U[t]); continue; }
        if (B.open) { const n = nearest(B, u, foe, INF); if (n >= 0) steer(B, u, U[n].x, U[n].z); else steer(B, u, B.flag[0], B.flag[1], 1); } else stage(); continue; }
      // swords, spears, horses: through the gate or a breach to the defenders and then the flag
      if (B.open) { if (u.retarget <= 0 || u.tgt < 0 || !U[u.tgt].alive) { u.tgt = nearest(B, u, foe, INF); u.retarget = 1; } else u.retarget -= dt;
        if (u.tgt >= 0) attackUnit(U[u.tgt]); else steer(B, u, B.flag[0], B.flag[1], 0.6); continue; }
      const gate = P.find((p) => p.kind === 'gate' && p.alive); if (B.charge && gate && canHurt(u.type, gate)) attackPart(gate); else stage();
    } else {
      // defenders: archers and catapults shoot from their posts; foot soldiers come out of their post only for
      // attackers who got in (through the gate or a breach) and go back afterwards
      if (C.projectile) { const t = nearest(B, u, foe, C.range); if (t >= 0) attackUnit(U[t]); continue; }
      if (u.retarget <= 0 || u.tgt < 0 || !U[u.tgt].alive) { u.tgt = -1; let bs = INF; for (const e of U) { if (!e.alive || e.side !== 'A') continue; const dpx = e.x - u.post[0], dpz = e.z - u.post[1], dp = Math.sqrt(dpx * dpx + dpz * dpz); if (dp < 16 && (inside(B, e) || (opened(e) && dp < 9)) && dp < bs) { bs = dp; u.tgt = e.id; } } u.retarget = 0.5; } else u.retarget -= dt;
      if (u.tgt >= 0) { const t = U[u.tgt], e = edge(u, t); if (e > C.range + 0.15) steer(B, u, t.x, t.z); else if (u.cd <= 0) { u.cd = 1 / C.attackSpeed; u.sw = { t: C.windup, tgt: t.id, p: -1 }; B.events.push({ t: B.t, k: 'aim', a: u.id, d: t.id }); } }
      else steer(B, u, u.post[0], u.post[1], 0.3);
    }
  }
  // towers shoot the nearest attacker in range
  for (const p of P) { const T = PARTS[p.kind]; if (!p.alive || !T.range) continue; p.cd = Math.max(0, p.cd - dt); if (p.cd > 0) continue;
    let best = -1, bs = INF; for (const e of U) { if (!e.alive || e.side !== 'A') continue; const d = partDist(e, p); if (d <= T.range && d < bs - 1e-9) { bs = d; best = e.id; } }
    if (best < 0) continue; const e = U[best], dx = e.x - p.cx, dz = e.z - p.cz, d = Math.sqrt(dx * dx + dz * dz); p.cd = T.every; const id = ++B.seq;
    B.shots.push({ id, tw: p.k, d: e.id, p: -1, kind: 'arrow', x: e.x, z: e.z, left: d / T.projSpeed }); B.events.push({ t: B.t, k: 'tshot', tw: p.k, d: e.id, fly: d / T.projSpeed }); }
  // keep units apart; never inside a standing wall, tower, gate or the keep
  for (let i = 0; i < U.length; i++) { const a = U[i]; if (!a.alive) continue; for (let j = i + 1; j < U.length; j++) { const b = U[j]; if (!b.alive) continue; const dx = a.x - b.x, dz = a.z - b.z, d = Math.sqrt(dx * dx + dz * dz), R0 = a.r + b.r; if (d > 0 && d < R0) { const p = (R0 - d) * 0.5 / d; a.vx += dx * p / dt * 0.5; a.vz += dz * p / dt * 0.5; b.vx -= dx * p / dt * 0.5; b.vz -= dz * p / dt * 0.5; } } }
  for (const u of U) if (u.alive) { const nx = Math.max(F.x0 + 1, Math.min(F.x1 - 1, u.x + u.vx * dt)), nz = Math.max(F.z0 + 1, Math.min(F.z1 - 1, u.z + u.vz * dt)); if (!hitsWall(B, nx, u.z, u.r)) u.x = nx; if (!hitsWall(B, u.x, nz, u.r)) u.z = nz; }
  // projectiles: arrows follow their target; rocks land where they were aimed (castle part and/or splash on enemies)
  B.shots = B.shots.filter((s) => { s.left -= dt; if (s.left > 0) return true;
    if (s.tw != null) { const t = U[s.d]; if (t && t.alive) hit(B, { tower: true, k: s.tw, attack: PARTS[P[s.tw].kind].attack }, t, 1); return false; }
    const a = U[s.a], C = COMBAT[a.type];
    if (s.kind === 'rock') { if (s.p >= 0) { const p = P[s.p]; if (p.alive && s.x >= p.x0 - 0.8 && s.x <= p.x1 + 0.8 && s.z >= p.z0 - 0.8 && s.z <= p.z1 + 0.8) hurtPart(B, a, p); }
      for (const e of U) { if (!e.alive || e.side === a.side) continue; const dx = e.x - s.x, dz = e.z - s.z, dd = Math.sqrt(dx * dx + dz * dz) - e.r; if (dd <= 0.4) hit(B, a, e, s.m || 1); else if (dd <= C.splash.r) hit(B, a, e, s.m || 1, C.splash.share); }
      B.events.push({ t: B.t, k: 'land', x: s.x, z: s.z, p: s.p }); }
    else if (s.p >= 0) hurtPart(B, a, P[s.p]); else { const t = U[s.d]; if (t && t.alive) hit(B, a, t, s.m); } return false; });
  // the flag: no defender left and one of your soldiers next to it (3 s in a row)
  const aliveA = U.some((u) => u.alive && u.side === 'A'), aliveD = U.some((u) => u.alive && u.side === 'D');
  if (!aliveD && U.some((u) => u.alive && u.side === 'A' && (u.x - B.flag[0]) * (u.x - B.flag[0]) + (u.z - B.flag[1]) * (u.z - B.flag[1]) <= SIEGE.flagR * SIEGE.flagR)) B.hold++; else B.hold = 0;
  // nobody left who can still do something (e.g. only catapults with no tower to break, or only archers in front of a
  // closed castle): the siege is lost now instead of waiting for the clock
  const towers = P.some((p) => p.alive && PARTS[p.kind].range), gate = P.find((p) => p.kind === 'gate' && p.alive);
  const useful = (u) => u.alive && u.side === 'A' && (B.open ? u.type !== 'catapult' || towers : u.type === 'catapult' || (gate && canHurt(u.type, gate)));
  const stuck = aliveA && aliveD && !U.some(useful);
  if (B.hold >= SIEGE.holdTicks) B.over = 'win'; else if (!aliveA || stuck) B.over = 'lose'; else if (B.t >= SIEGE.maxTicks) B.over = 'time';
}
// orders from the game: keep only well-formed ones, in time order (the server calls this before replaying)
export function cleanOrders(list) {
  if (!Array.isArray(list)) return []; const out = []; let last = 0;
  for (const o of list.slice(0, SIEGE.maxOrders)) { const t = Math.floor(+o.t), u = Math.floor(+o.u), p = Math.floor(+o.p); if (!(t >= last && t <= SIEGE.maxTicks && u >= 0 && u < SIEGE.maxUnits * 2 && p >= -1 && p < 64)) continue; out.push({ t, u, p }); last = t; }
  return out;
}
// run to the end, or until the attacker retreats at tick `retreatAt`
export function run(seed, attackers, defenders, castle, orders, retreatAt) {
  const B = createSiege(seed, attackers, defenders, castle, cleanOrders(orders)); const stop = retreatAt == null ? Infinity : Math.max(0, Math.min(SIEGE.maxTicks, retreatAt | 0));
  while (!B.over && B.t < stop) tick(B); if (!B.over) B.over = 'retreat';
  return B;
}
// progress shown in the game (0–100): a way in (30) + defenders beaten (50) + the flag (20)
export function progress(B) {
  const D = B.units.filter((u) => u.side === 'D'), tot = D.reduce((n, u) => n + u.maxHp, 0) || 1, lost = D.reduce((n, u) => n + (u.alive ? u.maxHp - u.hp : u.maxHp), 0);
  const open = B.parts.some((p) => !p.alive && p.kind !== 'keep');
  return Math.min(100, Math.round((open ? 30 : 0) + 50 * lost / tot + 20 * Math.min(1, B.hold / SIEGE.holdTicks)));
}
export function summarize(B) {
  const side = (s) => B.units.filter((u) => u.side === s), A = side('A'), D = side('D');
  return { result: B.over, ticks: B.t, seconds: Math.round(B.t * SIEGE.dt), attackersLeft: A.filter((u) => u.alive).length, defendersLeft: D.filter((u) => u.alive).length, attackers: A.length, defenders: D.length,
    parts: B.parts.filter((p) => p.kind !== 'keep').map((p) => ({ id: p.id, kind: p.kind, hp: p.hp, maxHp: p.maxHp })), breaches: B.parts.filter((p) => !p.alive && p.kind !== 'keep').map((p) => p.id), progress: progress(B) };
}
