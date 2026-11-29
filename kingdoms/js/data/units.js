// LOLO KINGDOMS — unit definitions. model = KayKit Adventurers character (CC0); weapons are attached to the hand slots.
// Phase 1 uses swordsman, spearman and archer; cavalry and catapult are defined for later phases (ready: false).
export const UNITS = {
  swordsman: { id: 'swordsman', n: 'سيّاف',  en: 'Swordsman', i: '🗡️', type: 'infantry', model: 'Knight', right: 'sword_1handed', left: 'shield_badge_color',
    hp: 120, dmg: 12, range: 1.6, speed: 4.2, cooldown: 1.0, cost: { food: 10, gold: 15, iron: 5 }, time: 10, ready: true },
  spearman: { id: 'spearman', n: 'رمّاح', en: 'Spearman', i: '🔱', type: 'infantry', model: 'Barbarian', right: 'sword_1handed', left: null,
    hp: 100, dmg: 10, range: 2.2, speed: 4.4, cooldown: 1.1, cost: { food: 10, wood: 10, gold: 10 }, time: 9, ready: true },
  archer: { id: 'archer', n: 'رامي', en: 'Archer', i: '🏹', type: 'ranged', model: 'Ranger', right: null, left: 'bow_withString',
    hp: 70, dmg: 8, range: 12, speed: 4.0, cooldown: 1.4, cost: { food: 10, wood: 15, gold: 10 }, time: 10, ready: true },
  cavalry: { id: 'cavalry', n: 'فارس', en: 'Cavalry', i: '🐎', type: 'mounted', model: 'Knight', hp: 180, dmg: 14, range: 1.8, speed: 7, cooldown: 1.0, cost: { food: 20, gold: 30, iron: 10 }, time: 16, ready: false },
  catapult: { id: 'catapult', n: 'منجنيق', en: 'Catapult', i: '🪨', type: 'siege', model: null, hp: 200, dmg: 40, range: 18, speed: 2.2, cooldown: 4, cost: { wood: 60, stone: 30, gold: 20 }, time: 25, ready: false },
};
// the starting army of a new kingdom
export const START_ARMY = ['swordsman', 'swordsman', 'swordsman', 'spearman', 'archer', 'archer'];
