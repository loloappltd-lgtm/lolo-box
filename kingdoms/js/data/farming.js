// LOLO WORLDS — farming (Dec 2026, the owner's request: "like Happy Farm"): plant, wait, harvest; feed the cows and milk
// them; turn milk into Roumy cheese. Everything goes into the farm store, where it can be sold for gold or turned into
// food for the kingdom. Data only — the logic is in js/farming.js, the 3D look in js/farm3d.js.
// Times are in seconds; `yield` is at building level 1 (levelMul from data/buildings.js makes higher levels give more).

// what the farm store holds: gold when sold, food when the kingdom eats it
export const PRODUCTS = {
  wheat: { id: 'wheat', i: '🌾', n: 'قمح', en: 'Wheat', gold: 1, food: 5 },
  tomato: { id: 'tomato', i: '🍅', n: 'طماطم', en: 'Tomatoes', gold: 2, food: 10 },
  veg: { id: 'veg', i: '🥬', n: 'خضار', en: 'Vegetables', gold: 3, food: 14 },
  milk: { id: 'milk', i: '🥛', n: 'لبن', en: 'Milk', gold: 3, food: 8 },
  cheese: { id: 'cheese', i: '🧀', n: 'جبن رومي', en: 'Roumy cheese', gold: 12, food: 30 },
};
export const PRODUCT_ORDER = ['wheat', 'tomato', 'veg', 'milk', 'cheese'];

// what a field (the farm building) can grow
export const CROPS = {
  wheat: { id: 'wheat', time: 60, yield: 8, lvl: 1 },
  tomato: { id: 'tomato', time: 120, yield: 6, lvl: 1 },
  veg: { id: 'veg', time: 180, yield: 6, lvl: 1 },
};
export const CROP_ORDER = ['wheat', 'tomato', 'veg'];

// cow barn: eat `feed`, then give milk after `time`
export const COWS = { feed: { wheat: 3 }, time: 90, yield: 3, product: 'milk', cows: 3 };
// cheese dairy: `use` becomes `yield` cheese after `time`
export const DAIRY = { use: { milk: 2 }, time: 120, yield: 1, product: 'cheese' };

// the farm store: the castle keeps a little, every farm store building adds more (× levelMul)
export const STORE = { base: 50, perBarn: 100 };
// a new kingdom starts with a few things in the farm store
export const FARM_START = { wheat: 6 };
// a field with only one of its two workers grows this much slower
export const HALF_STAFF_SLOW = 1.5;
