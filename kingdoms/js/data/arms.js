// LOLO WORLDS — weapon upgrades (Dec 2026): the weapons factory (forge) makes stronger weapons for swordsmen, spearmen,
// archers and horsemen; the vehicle factory (workshop) makes stronger catapults. Each level adds `step` to the damage of
// every unit of that type — in the game, in raids, sieges, alliance battles and live wars (the server reads
// save.arms with the same rule, see server/*.js `armsPw`). The best level is the factory's own level (max 3).
// Unit stats (data/units.js, data/combat.js) are not changed: this is only a multiplier on top.
export const ARMS = { step: 0.15, max: 3, cost: (L) => ({ iron: 20 * L, gold: 15 * L }), time: (L) => 40 * L };
export const ARMS_OF = { swordsman: '⚔️', spearman: '🔱', archer: '🏹', cavalry: '🐎', catapult: '🪨' };
// damage multiplier for one unit type of a kingdom (state or save with .arms)
export const armsPower = (s, type) => 1 + ARMS.step * Math.max(0, Math.min(ARMS.max, ((s && s.arms && s.arms[type]) | 0)));
