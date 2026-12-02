// LOLO KINGDOMS — TrainingManager: the barracks trains new soldiers.
// Tap the barracks → pick a unit → its cost is paid at once and it joins the barracks queue (max 5). The first soldier
// in the queue trains for the unit's time (data/units.js), then walks out of the barracks door and joins the army.
// Tap a waiting soldier in the queue to cancel it and get its cost back. The army has a size limit that grows with the
// barracks level (data/buildings.js → armyCap). The queue is saved with the barracks.
// Dec 2026: the vehicle factory (workshop) trains too — each unit is made where data/units.js `at` says (default: the
// barracks), so catapults come out of the workshop.
import { voice } from './voice.js';
import { BUILDINGS } from './data/buildings.js';
import { UNITS, isReady } from './data/units.js';
import { T, worldToTile, tileToWorld } from './world.js';
import { nearestFree } from './path.js';
import { t, L, lang } from './i18n.js';
import { sfx } from './audio.js';

export class TrainingManager {
  constructor(game) { this.g = game; }
  barracks() { return this.g.state.buildings.filter((b) => b.type === 'barracks' && b.progress >= 1); }
  trainers() { return this.g.state.buildings.filter((b) => BUILDINGS[b.type] && BUILDINGS[b.type].trains && b.progress >= 1); }
  static place(type) { return (UNITS[type] && UNITS[type].at) || 'barracks'; }
  makes(b, type) { return TrainingManager.place(type) === b.type; }
  cap() { const B = this.barracks(), c = BUILDINGS.barracks.armyCap; return B.length ? Math.max(...B.map((b) => c.base + c.perLevel * (b.level - 1))) : 0; }
  queued() { return this.g.state.buildings.reduce((s, b) => s + (b.q ? b.q.length : 0), 0); }
  size() { return this.g.army.units.length + this.g.army.fallen.length; } // soldiers who fell come back, so they count
  // why this unit can't be trained right now ('' = it can)
  why(b, type) {
    const d = BUILDINGS[b.type], u = UNITS[type]; if (!u || !isReady(type)) return t('lockedPhase'); if (b.progress < 1) return t('why_wait');
    if (!this.makes(b, type)) { const p = BUILDINGS[TrainingManager.place(type)]; return (lang() === 'en' ? 'Made in the ' : 'بيتصنع في ') + p.i + ' ' + L(p); } // made in another building
    if ((b.q || []).length >= d.queueMax) return t('why_queue', { n: d.queueMax });
    if (this.size() + this.queued() >= this.cap()) return t('why_cap', { n: this.cap() });
    if (!this.g.eco.can(u.cost)) return t('why_need', { m: this.g.eco.missing(u.cost) });
    return '';
  }
  train(b, type) { const w = this.why(b, type); if (w) { this.g.ui.toast('🚫 ' + w); sfx('error'); return false; } this.g.eco.spend(UNITS[type].cost); (b.q = b.q || []).push({ type, t: 0 }); sfx('build'); this.g.save(); return true; }
  // cancel a queued soldier: the full cost comes back
  cancel(b, k) { const q = b.q || [], it = q[k]; if (!it) return; q.splice(k, 1); const c = UNITS[it.type].cost; for (const r in c) this.g.state.res[r] = (this.g.state.res[r] || 0) + c[r]; sfx('click'); this.g.save(); }
  door(b) { const [x, z] = this.g.bm.center(b), d = BUILDINGS[b.type]; return [x, z + d.size * T / 2 + 1.5]; }
  tick(dt) {
    for (const b of this.trainers()) {
      const q = b.q; if (!q || !q.length) continue; const it = q[0]; it.t += dt; if (it.t < UNITS[it.type].time) continue;
      const [dx, dz] = this.door(b), f = nearestFree(this.g.world, ...worldToTile(dx, dz), 6); if (!f) continue; const [x, z] = tileToWorld(...f);
      const u = this.g.army.spawn(it.type, x, z); if (!u) continue; q.shift(); u.yaw = 0; u.g.rotation.y = 0; if (b.rally) this.g.army.moveGroup([u], b.rally[0], b.rally[1]); // walk to the rally point
      this.g.ui.toast(t('trained', { i: UNITS[it.type].i, n: L(UNITS[it.type]) })); sfx('done'); voice('ready'); this.g.save();
    }
  }
}
