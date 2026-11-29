// LOLO KINGDOMS — starter missions (sandbox guide). check(game) returns [current, target]; reward is paid on "claim".
const count = (g, t) => g.state.buildings.filter((b) => b.type === t && b.progress >= 1).length;
export const MISSIONS = [
  { id: 'house1', i: '🏠', n: 'ابني أول بيت', d: 'البيوت بتجيب سكان جداد يشتغلوا.', check: (g) => [count(g, 'house'), 1], reward: { wood: 20 } },
  { id: 'farm1', i: '🌾', n: 'ابني مزرعة', d: 'على الأرض الخضرا جنب الواحة.', check: (g) => [count(g, 'farm'), 1], reward: { food: 25 } },
  { id: 'wood1', i: '🪓', n: 'ابني كوخ حطاب', d: 'قريب من الغابة عشان يقطع خشب.', check: (g) => [count(g, 'woodcutter'), 1], reward: { gold: 15 } },
  { id: 'pop15', i: '👥', n: 'وصّل السكان لـ 15', d: 'محتاج بيوت وأكل كفاية.', check: (g) => [g.state.pop, 15], reward: { wood: 30 } },
  { id: 'ware1', i: '📦', n: 'ابني مخزن', d: 'عشان تخزّن موارد أكتر.', check: (g) => [count(g, 'warehouse'), 1], reward: { stone: 20 } },
  { id: 'house3', i: '🏘️', n: 'ابني 3 بيوت', d: 'كبّر المدينة حوالين القلعة.', check: (g) => [count(g, 'house'), 3], reward: { gold: 20 } },
  { id: 'wood150', i: '🪵', n: 'جمّع 150 خشب', d: 'الحطاب بيقطع والعامل بينقل الخشب للمخزن.', check: (g) => [Math.floor(g.state.res.wood), 150], reward: { gold: 25 } },
  { id: 'army', i: '⚔️', n: 'حرّك جيشك', d: 'اضغط زر الجيش، حدد الجنود، واضغط على الأرض.', check: (g) => [g.state.stats && g.state.stats.moves ? 1 : 0, 1], reward: { iron: 10 } },
  { id: 'castle2', i: '🏰', n: 'طوّر القلعة لمستوى 2', d: 'اضغط على القلعة واختار تطوير.', check: (g) => [(g.state.buildings.find((b) => b.type === 'castle') || {}).level || 1, 2], reward: { iron: 15, gold: 20 } },
];
