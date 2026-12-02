// LOLO WORLDS — weapon upgrades on the server (Dec 2026): the same rule as js/data/arms.js (armsPower), read from the
// kingdom's save (save.arms = { swordsman: 0..3, … }). The simulators (js/battle-sim.js, js/siege-sim.js) multiply a
// unit's damage by `pw` (and never by more than 1.45).
const STEP = 0.15, MAX = 3;
module.exports = (save, type) => 1 + STEP * Math.max(0, Math.min(MAX, ((save && save.arms && save.arms[type]) | 0)));
