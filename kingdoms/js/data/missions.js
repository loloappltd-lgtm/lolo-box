// LOLO KINGDOMS — starter missions (sandbox guide). check(game) returns [current, target]; reward is paid on "claim".
const count = (g, t) => g.state.buildings.filter((b) => b.type === t && b.progress >= 1).length;
export const MISSIONS = [
  { id: 'house1', en: 'Build your first house', dEn: 'Houses bring new people to work.', i: '🏠', n: 'ابني أول بيت', d: 'البيوت بتجيب سكان جداد يشتغلوا.', check: (g) => [count(g, 'house'), 1], reward: { wood: 20 } },
  { id: 'farm1', en: 'Build a farm', dEn: 'On green land by the oasis.', i: '🌾', n: 'ابني مزرعة', d: 'على الأرض الخضرا جنب الواحة.', check: (g) => [count(g, 'farm'), 1], reward: { food: 25 } },
  { id: 'wood1', en: 'Build a woodcutter', dEn: 'Near the forest to cut wood.', i: '🪓', n: 'ابني كوخ حطاب', d: 'قريب من الغابة عشان يقطع خشب.', check: (g) => [count(g, 'woodcutter'), 1], reward: { gold: 15 } },
  { id: 'pop15', en: 'Reach 15 people', dEn: 'You need enough homes and food.', i: '👥', n: 'وصّل السكان لـ 15', d: 'محتاج بيوت وأكل كفاية.', check: (g) => [g.state.pop, 15], reward: { wood: 30 } },
  { id: 'ware1', en: 'Build a warehouse', dEn: 'To store more resources.', i: '📦', n: 'ابني مخزن', d: 'عشان تخزّن موارد أكتر.', check: (g) => [count(g, 'warehouse'), 1], reward: { stone: 20 } },
  { id: 'house3', en: 'Build 3 houses', dEn: 'Grow the town around the castle.', i: '🏘️', n: 'ابني 3 بيوت', d: 'كبّر المدينة حوالين القلعة.', check: (g) => [count(g, 'house'), 3], reward: { gold: 20 } },
  { id: 'wood150', en: 'Collect 150 wood', dEn: 'The woodcutter chops and workers carry the logs.', i: '🪵', n: 'جمّع 150 خشب', d: 'الحطاب بيقطع والعامل بينقل الخشب للمخزن.', check: (g) => [Math.floor(g.state.res.wood), 150], reward: { gold: 25 } },
  { id: 'army', en: 'Move your army', dEn: 'Tap Army, select soldiers, tap the ground.', i: '⚔️', n: 'حرّك جيشك', d: 'اضغط زر الجيش، حدد الجنود، واضغط على الأرض.', check: (g) => [g.state.stats && g.state.stats.moves ? 1 : 0, 1], reward: { iron: 10 } },
  { id: 'castle2', en: 'Upgrade the castle to level 2', dEn: 'Tap the castle and choose upgrade.', i: '🏰', n: 'طوّر القلعة لمستوى 2', d: 'اضغط على القلعة واختار تطوير.', check: (g) => [(g.state.buildings.find((b) => b.type === 'castle') || {}).level || 1, 2], reward: { iron: 15, gold: 20 } },
];
