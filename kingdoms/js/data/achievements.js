// LOLO KINGDOMS — achievements. check(game) returns [current, target]. Unlocked ones are saved; the reward is paid once.
const count = (g, t) => g.state.buildings.filter((b) => b.progress >= 1 && (t ? b.type === t : b.type !== 'castle')).length;
const st = (g, k) => Math.floor((g.state.stats && g.state.stats[k]) || 0);
export const ACHIEVEMENTS = [
  { id: 'firstBuilding', i: '🏗️', n: 'أول مبنى', en: 'First building', check: (g) => [Math.max(count(g), st(g, 'built')), 1], reward: { gold: 10 }, xp: 20 },
  { id: 'firstHouse', i: '🏠', n: 'أول منزل', en: 'First house', check: (g) => [count(g, 'house'), 1], reward: { wood: 15 }, xp: 20 },
  { id: 'firstFarm', i: '🌾', n: 'أول مزرعة', en: 'First farm', check: (g) => [count(g, 'farm'), 1], reward: { food: 20 }, xp: 20 },
  { id: 'pop10', i: '👥', n: 'أول 10 سكان', en: 'First 10 people', check: (g) => [Math.max(g.state.pop, st(g, 'maxPop')), 10], reward: { gold: 15 }, xp: 30 },
  { id: 'pop100', i: '🏙️', n: 'الوصول إلى 100 ساكن', en: 'Reach 100 people', check: (g) => [Math.max(g.state.pop, st(g, 'maxPop')), 100], reward: { gold: 100, iron: 20 }, xp: 200 },
  { id: 'build10', i: '🧱', n: 'بناء 10 مباني', en: 'Build 10 buildings', check: (g) => [Math.max(count(g), st(g, 'built')), 10], reward: { stone: 40, gold: 30 }, xp: 80 },
  { id: 'food100', i: '🍞', n: 'إنتاج 100 وحدة طعام', en: 'Produce 100 food', check: (g) => [st(g, 'foodMade'), 100], reward: { gold: 20 }, xp: 50 },
  { id: 'wood100', i: '🪵', n: 'جمع 100 وحدة خشب', en: 'Collect 100 wood', check: (g) => [st(g, 'woodMade'), 100], reward: { gold: 20 }, xp: 50 },
  { id: 'mission1', i: '📜', n: 'إكمال أول مهمة', en: 'Complete a mission', check: (g) => [st(g, 'missionsDone'), 1], reward: { gold: 10 }, xp: 25 },
  { id: 'win1', i: '⚔️', n: 'تحقيق أول انتصار', en: 'First victory', check: (g) => [st(g, 'wins'), 1], reward: { gold: 50, iron: 10 }, xp: 100 },
];
