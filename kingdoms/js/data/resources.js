// LOLO KINGDOMS — resources and starting values for a new kingdom.
export const RESOURCES = [
  { id: 'food', n: 'أكل', i: '🍞' },
  { id: 'wood', n: 'خشب', i: '🪵' },
  { id: 'stone', n: 'حجر', i: '🪨' },
  { id: 'gold', n: 'دهب', i: '🪙' },
  { id: 'iron', n: 'حديد', i: '⛓️' },
];
export const START = { res: { food: 60, wood: 90, stone: 40, gold: 50, iron: 10 }, pop: 6, happy: 70 };
export const FOOD_PER_PERSON = 0.05; // food eaten per person per second (1 every 20 s)
