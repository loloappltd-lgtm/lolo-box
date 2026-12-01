// LOLO KINGDOMS — PopulationManager: housing, growth, workers assignment and happiness.
// Good management (food, free housing) raises happiness and grows the kingdom; hunger makes people leave.
import { BUILDINGS, levelMul } from './data/buildings.js';

export class PopulationManager {
  constructor(state, eco) { this.s = state; this.eco = eco; this.tGrow = 0; this.tLeave = 0; this.events = []; }
  housing() { let h = 0; for (const b of this.s.buildings) { if (b.progress < 1) continue; const d = BUILDINGS[b.type]; if (d.housing) h += Math.round(d.housing * levelMul(b.level)); } return h; }
  assigned() { let a = 0; for (const b of this.s.buildings) a += b.workers || 0; return a; }
  available() { return Math.max(0, this.s.pop - this.assigned()); }
  // give workers to production buildings in the order they were built; take them back if the population shrank
  assign() {
    let free = this.s.pop;
    for (const b of this.s.buildings) { const d = BUILDINGS[b.type]; if (!d.workers || b.progress < 1) { b.workers = 0; continue; } const want = d.workers; b.workers = Math.min(want, free); free -= b.workers; }
  }
  tick(dt) {
    const s = this.s, cap = this.housing(), hungry = this.eco.hungry;
    // happiness drifts toward a target set by food and space
    let target = 70; if (hungry) target = 15; else if (s.res.food > s.pop * 3) target += 15; if (s.pop >= cap) target -= 10; if (this.available() > 4) target -= 5;
    let fun = 0; for (const b of s.buildings) { if (b.progress < 1) continue; const d = BUILDINGS[b.type]; if (d.happy) fun += d.happy * (1 + 0.25 * ((b.level || 1) - 1)); } target += Math.min(30, fun); // bakery, butcher, fun park, mosque
    s.happy += (target - s.happy) * Math.min(1, dt * 0.15); s.happy = Math.max(0, Math.min(100, s.happy));
    this.tGrow += dt; this.tLeave += dt;
    if (this.tGrow > 6) { this.tGrow = 0; if (s.pop < cap && !hungry && s.happy >= 45 && s.res.food >= 5) { s.pop++; this.events.push('grow'); } }
    if (this.tLeave > 15) { this.tLeave = 0; if ((s.happy < 25 || s.pop > cap) && s.pop > 2) { s.pop--; this.events.push('leave'); } }
    this.assign();
  }
}
