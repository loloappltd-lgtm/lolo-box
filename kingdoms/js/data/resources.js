// LOLO KINGDOMS — resources and starting values for a new kingdom.
export const RESOURCES = [
  { id: 'food', n: 'أكل', en: 'Food', i: '🍞' },
  { id: 'wood', n: 'خشب', en: 'Wood', i: '🪵' },
  { id: 'stone', n: 'حجر', en: 'Stone', i: '🪨' },
  { id: 'brick', n: 'طوب', en: 'Bricks', i: '🧱' }, // Dec 2026: made by the brick & wood factory, walls are built with it
  { id: 'gold', n: 'دهب', en: 'Gold', i: '🪙' },
  { id: 'iron', n: 'حديد', en: 'Iron', i: '⛓️' },
];
export const START = { res: { food: 60, wood: 90, stone: 40, brick: 20, gold: 50, iron: 10 }, pop: 6, happy: 70 };
export const FOOD_PER_PERSON = 0.05; // food eaten per person per second (1 every 20 s)
