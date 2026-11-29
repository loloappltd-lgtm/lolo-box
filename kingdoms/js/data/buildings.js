// LOLO KINGDOMS — building definitions (data only; logic lives in buildings.js / economy.js / population.js).
// size = footprint in tiles (square). cost/upkeep use resource ids from resources.js.
// ground: which terrain the whole footprint must be on. near: a terrain that must be within `nearR` tiles.
export const BUILDINGS = {
  castle: {
    id: 'castle', n: 'القلعة الرئيسية', en: 'Main Castle', i: '🏰', size: 6, hp: 2000, buildable: false,
    housing: 8, storage: 300, maxLevel: 3,
    desc: 'قلب المملكة: فيها مخزن صغير وبيوت لأول 8 سكان.',
  },
  house: {
    id: 'house', n: 'بيت', en: 'House', i: '🏠', size: 2, hp: 300, cost: { wood: 20 }, time: 8,
    housing: 6, maxLevel: 3, ground: ['sand', 'grass', 'gravel'],
    desc: 'كل بيت بيسكّن 6 أفراد زيادة. السكان بيشتغلوا في المزارع والحطابين.',
  },
  farm: {
    id: 'farm', n: 'مزرعة', en: 'Farm', i: '🌾', size: 3, hp: 250, cost: { wood: 25 }, time: 10,
    workers: 2, produces: { food: 0.5 }, maxLevel: 3, ground: ['grass'],
    desc: 'بتطلع أكل للمملكة. لازم تتبني على أرض خضرا جنب الواحة.',
  },
  warehouse: {
    id: 'warehouse', n: 'مخزن', en: 'Warehouse', i: '📦', size: 3, hp: 500, cost: { wood: 30, stone: 10 }, time: 12,
    storage: 200, maxLevel: 3, ground: ['sand', 'grass', 'gravel'],
    desc: 'بيكبّر سعة التخزين لكل الموارد بـ 200.',
  },
  woodcutter: {
    id: 'woodcutter', n: 'كوخ الحطاب', en: 'Woodcutter', i: '🪓', size: 2, hp: 200, cost: { wood: 15, gold: 5 }, time: 8,
    workers: 2, produces: { wood: 0.4 }, maxLevel: 3, ground: ['sand', 'grass', 'gravel'], near: 'tree', nearR: 6,
    desc: 'بيقطع خشب من الغابة. لازم يتبني قريب من الشجر.',
  },
};
// buildings offered in the build menu, in order
export const BUILD_MENU = ['house', 'farm', 'warehouse', 'woodcutter'];
// upgrade: cost grows x1.6 per level, production/storage/housing grow x1.5 per level
export const upgradeCost = (def, level) => { const out = {}; const base = def.cost || { wood: 80, stone: 40 }; for (const k in base) out[k] = Math.ceil(base[k] * 1.6 * level); return out; };
export const levelMul = (level) => Math.pow(1.5, level - 1);
