// LOLO KINGDOMS — ProgressManager: player XP and levels (saved), plus achievements.
// XP comes from real progress: finishing buildings and upgrades, production, missions, achievements and victories.
// Each level needs more XP than the one before, gives a reward and unlocks buildings (data/buildings.js `lvl`).
import { ACHIEVEMENTS } from './data/achievements.js';
import { BUILDINGS } from './data/buildings.js';

export const XP = { build: 10, perSize: 5, upgrade: 25, produce5: 1, mission: 30, victory: 100, raid: 20 };
export const xpForLevel = (l) => Math.round(60 * Math.pow(l, 1.45)); // XP needed to go from level l to l+1
export const levelReward = (l) => ({ gold: 10 + l * 10, wood: 20 + l * 10 });
export const unlocksAt = (l) => Object.values(BUILDINGS).filter((d) => d.lvl === l);

export class ProgressManager {
  constructor(state) { this.s = state; if (!state.xp) state.xp = 0; if (!state.level) state.level = 1; if (!state.ach) state.ach = []; this.events = []; }
  need() { return xpForLevel(this.s.level); }
  add(n, why) {
    if (!(n > 0)) return; this.s.xp += n;
    while (this.s.xp >= this.need()) { this.s.xp -= this.need(); this.s.level++; const rw = levelReward(this.s.level); for (const k in rw) this.s.res[k] = (this.s.res[k] || 0) + rw[k]; this.events.push({ type: 'level', level: this.s.level, reward: rw, unlocks: unlocksAt(this.s.level) }); }
  }
  // achievements are checked every second; a newly reached one pays its reward + XP exactly once (saved in state.ach)
  checkAchievements(game) {
    for (const a of ACHIEVEMENTS) { if (this.s.ach.includes(a.id)) continue; const [c, t] = a.check(game); if (c < t) continue; this.s.ach.push(a.id); for (const k in a.reward) this.s.res[k] = (this.s.res[k] || 0) + a.reward[k]; this.events.push({ type: 'ach', a }); this.add(a.xp, 'ach'); }
  }
  canBuild(type) { const d = BUILDINGS[type]; return !d.lvl || this.s.level >= d.lvl; }
}
