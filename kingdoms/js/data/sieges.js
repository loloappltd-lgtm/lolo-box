// LOLO KINGDOMS — castle sieges & territory map (data only; js/siege-sim.js and js/realm.js read it).
// Units: metres. The siege field: the attackers' camp on the left (x < 0), the castle on the right; x points from the
// camp to the castle gate, z goes across. Every castle part is a rectangle [x0, x1] × [z0, z1] that blocks walking
// while it stands; when its health reaches 0 it becomes rubble you can walk over (a breach).
//
// Damage to a castle part = attacker's attack × its `vsBuilding` (js/data/combat.js) × PARTS[kind].by[type]
//   → walls and towers: only the catapult (rocks); the gate: the catapult and, slowly, soldiers with swords / spears.
export const SIEGE = {
  dt: 0.1, maxTicks: 2400,           // 4 minutes at most
  field: { x0: -26, x1: 50, z0: -24, z1: 24 },
  camp: [-23, 0],                    // the attackers' camp (tents, flag) — the army lines up in front of it
  startA: -13, rowGap: 2.4, colGap: 2.2, maxUnits: 24,
  flagR: 2.6, holdTicks: 30,         // raise the flag: one of your soldiers stands next to it for 3 s with no defender left
  maxOrders: 300,                    // catapult orders the game may send for one siege
};
export const PARTS = {
  wall:        { hp: 480, by: { catapult: 0.5 } },
  gate:        { hp: 600, by: { catapult: 0.5, swordsman: 1, spearman: 0.8, cavalry: 0.6 } },
  archerTower: { hp: 360, by: { catapult: 0.5, archer: 1 }, range: 15, attack: 12, every: 1.6, projSpeed: 22 },
  guardTower:  { hp: 480, by: { catapult: 0.5, archer: 1 }, range: 10, attack: 20, every: 2.4, projSpeed: 26 },
  keep:        { hp: 0 },               // the castle's keep can never be damaged
};
// the test castle (Phase 9 prototype). Walls are 2 m thick; towers 4 × 4 m. Courtyard inside: x 21–39, z −11–11.
const W = (id, x0, x1, z0, z1) => ({ id, kind: 'wall', x0, x1, z0, z1 });
export const CASTLES = {
  test: {
    parts: [
      { id: 'tL', kind: 'archerTower', x0: 17, x1: 21, z0: -15, z1: -11 },
      W('wF1', 18, 20, -11, -6),
      { id: 'gL', kind: 'guardTower', x0: 17, x1: 21, z0: -6, z1: -2 },
      { id: 'gate', kind: 'gate', x0: 18, x1: 20, z0: -2, z1: 2 },
      { id: 'gR', kind: 'guardTower', x0: 17, x1: 21, z0: 2, z1: 6 },
      W('wF2', 18, 20, 6, 11),
      { id: 'tR', kind: 'archerTower', x0: 17, x1: 21, z0: 11, z1: 15 },
      W('wL1', 21, 26, -14, -12), W('wL2', 26, 31, -14, -12), W('wL3', 31, 36, -14, -12), W('wL4', 36, 41, -14, -12),
      W('wR1', 21, 26, 12, 14), W('wR2', 26, 31, 12, 14), W('wR3', 31, 36, 12, 14), W('wR4', 36, 41, 12, 14),
      W('wB1', 39, 41, -12, -4), W('wB2', 39, 41, -4, 4), W('wB3', 39, 41, 4, 12),
      { id: 'keep', kind: 'keep', x0: 31, x1: 37, z0: -4, z1: 4 },
    ],
    flag: [27, 0],
    // where the defenders stand (in this order; archers first go up to the front wall's walkway)
    posts: { archer: [[21.6, -8], [21.6, 8], [21.6, -4.6], [21.6, 4.6]], other: [[24, -3], [24, 3], [26, -6], [26, 6], [28, -2], [28, 2], [29, -8], [29, 8]] },
  },
};
// Territory map: regions around your kingdom. `adj` = neighbours (you can only reach a region next to one you own);
// `lvl` = kingdom level needed. Kinds: home (your kingdom), free (empty land: claim it), camp (bandit camp — the
// existing campaign on your kingdom map), castle (an enemy castle: siege it).
export const REGIONS = [
  { id: 'home', kind: 'home', i: '🏰', n: 'مملكتك', en: 'Your kingdom', at: [50, 52], adj: ['meadow', 'oasis', 'quarry'] },
  { id: 'meadow', kind: 'free', i: '🌾', n: 'مرج القمح', en: 'Wheat Meadow', at: [30, 40], adj: ['home', 'wolf'], lvl: 1, res: { food: 60, wood: 30 }, cost: { gold: 20 } },
  { id: 'quarry', kind: 'free', i: '⛏️', n: 'المحجر القديم', en: 'Old Quarry', at: [72, 38], adj: ['home', 'eagle'], lvl: 2, res: { stone: 60, iron: 10 }, cost: { gold: 30 } },
  { id: 'oasis', kind: 'camp', i: '🌴', n: 'واحة النخيل', en: 'Palm Oasis', at: [44, 74], adj: ['home', 'grove'], camp: 'oasis' },
  { id: 'grove', kind: 'free', i: '🌳', n: 'بستان التين', en: 'Fig Grove', at: [14, 62], adj: ['oasis', 'wolf'], lvl: 1, res: { food: 50, wood: 50 }, cost: { gold: 20 } },
  { id: 'wolf', kind: 'castle', i: '🐺', n: 'قلعة الذئب', en: 'Wolf Castle', at: [22, 18], adj: ['meadow', 'grove'], lvl: 2, castle: 'test',
    owner: { n: 'مملكة الذئب', en: 'Wolf Kingdom' }, defense: 2,
    garrison: ['swordsman', 'swordsman', 'spearman', 'spearman', 'archer', 'archer', 'archer', 'catapult'],
    res: { stone: 120, gold: 60, iron: 20 }, xp: 80 },
  { id: 'eagle', kind: 'castle', i: '🦅', n: 'حصن النسر', en: 'Eagle Fort', at: [80, 14], adj: ['quarry'], lvl: 5, castle: 'test',
    owner: { n: 'مملكة النسر', en: 'Eagle Kingdom' }, defense: 3, soon: true,
    garrison: ['swordsman', 'swordsman', 'swordsman', 'spearman', 'spearman', 'archer', 'archer', 'archer', 'archer', 'cavalry', 'catapult', 'catapult'],
    res: { stone: 160, gold: 90, iron: 30 }, xp: 120 },
];
// child-friendly protection rules (the same numbers are used offline and by the server)
export const REALM_RULES = {
  shieldAfterLoss: 2 * 3600e3,   // a castle region you just took is protected for 2 h (nobody can besiege it)
  retryAfterLoss: 10 * 60e3,     // after losing a siege you can try the same castle again in 10 min
  siegesPerDay: 6,               // sieges you can start in a day
  logKeep: 20,
};
// strength shown on the map and in the siege bar (the same numbers the server uses for a kingdom's power)
export const UNIT_POWER = { swordsman: 10, spearman: 10, archer: 12, cavalry: 20, catapult: 30 };
export const armyPower = (list) => list.reduce((n, u) => n + (UNIT_POWER[u.type || u] || 0), 0);
