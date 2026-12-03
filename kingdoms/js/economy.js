// LOLO KINGDOMS — EconomyManager: balances, storage capacity, production from staffed buildings, food upkeep.
// Balances never go below zero: spending checks first, upkeep stops at zero (hunger then lowers happiness).
import { RESOURCES, FOOD_PER_PERSON } from './data/resources.js';
import { BUILDINGS, levelMul } from './data/buildings.js';

export class EconomyManager {
  constructor(state) { this.s = state; this.rate = {}; this.hungry = false; }
  get res() { return this.s.res; }
  capacity() { let c = 0; for (const b of this.s.buildings) { if (b.progress < 1) continue; const d = BUILDINGS[b.type]; if (d.storage) c += d.storage * levelMul(b.level); } return Math.round(c); }
  can(cost) { for (const k in cost || {}) if ((this.s.res[k] || 0) < cost[k]) return false; return true; }
  missing(cost) { const out = []; for (const k in cost || {}) { const have = Math.floor(this.s.res[k] || 0); if (have < cost[k]) out.push(`${RESOURCES.find((r) => r.id === k).i} ${cost[k] - have}`); } return out.join(' · '); }
  spend(cost) { if (!this.can(cost)) return false; for (const k in cost) this.s.res[k] -= cost[k]; return true; }
  foodCap() { let c = 0; for (const b of this.s.buildings) { if (b.progress < 1) continue; const d = BUILDINGS[b.type]; if (d.foodStore) c += d.foodStore * levelMul(b.level); } return Math.round(c); } // granaries: food only
  add(k, v) { const cap = this.capacity() + (k === 'food' ? this.foodCap() : 0); this.s.res[k] = Math.max(0, Math.min(k === 'gold' ? Infinity : cap, (this.s.res[k] || 0) + v)); }
  // one simulation step of dt seconds
  tick(dt) {
    const rate = {}; for (const r of RESOURCES) rate[r.id] = 0; // every resource (brick too)
    for (const b of this.s.buildings) { if (b.progress < 1 || (b.hp <= 0 && b.type !== 'castle')) continue; /* a ruined building stops working until repaired (js/damage.js) */ const d = BUILDINGS[b.type]; if (!d.produces) continue; const staff = d.workers ? (b.workers || 0) / d.workers : 1; for (const k in d.produces) { const v = d.produces[k] * levelMul(b.level) * staff; rate[k] += v; if (v > 0 && this.onProduce && (this.s.res[k] || 0) < this.capacity()) this.onProduce(b, k, v * dt); } }
    const eat = this.s.pop * FOOD_PER_PERSON; rate.food -= eat;
    for (const k in rate) if (rate[k]) this.add(k, rate[k] * dt);
    this.hungry = this.s.res.food <= 0.01 && eat > 0; this.rate = rate;
  }
}
