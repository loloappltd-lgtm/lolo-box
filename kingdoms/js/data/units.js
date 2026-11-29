// LOLO KINGDOMS — unit types (data only). Placeholders: KayKit Adventurers characters (CC0) with weapons in the hand
// slots, a code-built horse for the cavalry, and the Kenney Castle Kit catapult (CC0) for siege.
// spear: true = code-built spear in the right hand
// body: 'character' (animated person), 'mounted' (rider on a horse), 'vehicle' (no skeleton, rolls on wheels)
// kind: infantry / ranged / mounted / siege · status: 'available' or 'locked'
// range, dmg, cooldown, cost and time are stored for the combat / training phases and are NOT used yet.
// size.r = collision radius (m), size.h = height (m) · speed in m/s
export const UNITS = {
  swordsman: { id: 'swordsman', n: 'سيّاف', en: 'Swordsman', i: '🗡️', kind: 'infantry', body: 'character', model: 'Knight', right: 'sword_1handed', left: 'shield_badge_color',
    hp: 120, speed: 4.2, range: 1.6, dmg: 12, cooldown: 1.0, cost: { food: 10, gold: 15, iron: 5 }, time: 10, size: { r: 0.55, h: 1.6 }, status: 'available' },
  spearman: { id: 'spearman', n: 'رمّاح', en: 'Spearman', i: '🔱', kind: 'infantry', body: 'character', model: 'Barbarian', right: null, left: null, spear: true,
    hp: 100, speed: 4.4, range: 2.2, dmg: 10, cooldown: 1.1, cost: { food: 10, wood: 10, gold: 10 }, time: 9, size: { r: 0.55, h: 1.6 }, status: 'available' },
  archer: { id: 'archer', n: 'رامي', en: 'Archer', i: '🏹', kind: 'ranged', body: 'character', model: 'Ranger', right: null, left: 'bow_withString',
    hp: 70, speed: 4.0, range: 12, dmg: 8, cooldown: 1.4, cost: { food: 10, wood: 15, gold: 10 }, time: 10, size: { r: 0.5, h: 1.6 }, status: 'available' },
  cavalry: { id: 'cavalry', n: 'فارس', en: 'Cavalry', i: '🐎', kind: 'mounted', body: 'mounted', model: 'Knight', right: 'sword_1handed', left: 'shield_badge_color',
    hp: 180, speed: 7.2, range: 1.8, dmg: 14, cooldown: 1.0, cost: { food: 20, gold: 30, iron: 10 }, time: 16, size: { r: 0.95, h: 2.5 }, status: 'available' },
  catapult: { id: 'catapult', n: 'منجنيق', en: 'Catapult', i: '🪨', kind: 'siege', body: 'vehicle', vehicle: 'assets/castle/siege-catapult.glb',
    hp: 200, speed: 1.8, range: 18, dmg: 40, cooldown: 4, cost: { wood: 60, stone: 30, gold: 20 }, time: 25, size: { r: 1.3, h: 2.2, len: 3.2 }, status: 'available' },
};
export const UNIT_ORDER = ['swordsman', 'spearman', 'archer', 'cavalry', 'catapult'];
export const isReady = (k) => UNITS[k] && UNITS[k].status === 'available';
// the starting army of a new kingdom
export const START_ARMY = ['swordsman', 'swordsman', 'swordsman', 'spearman', 'archer', 'archer', 'cavalry', 'catapult'];
// units added once to kingdoms saved before cavalry/catapult existed (army version 2)
export const ARMY_V2_GIFT = ['cavalry', 'catapult'];
