// LOLO WORLDS — special strikes in battles (the 13 action pictures, assets/weapons/<id>.jpg).
// In army mode a tray shows the strikes the player has opened (one more with every level). A tap uses the strike at
// once around your army (the selected soldiers, or all of them), then it waits for its cool-down.
// Only for battles in your own world (enemy camps, practice, enemies attacking you). Raids and castle sieges are
// checked by the server and do not use strikes yet. Nothing is saved: strikes open by level and cool-downs reset.
import { WEAPONS } from './data/worlds.js';
import { lang } from './i18n.js';
import { sfx } from './audio.js';
import { voice } from './voice.js';
import { worldToTile } from './world.js';

const alive = (u) => u && u.hp > 0 && u.state !== 'dead';
// what each strike does. r = reach around your army (world units), cd = seconds before it can be used again
export const STRIKES = {
  freeze:     { lvl: 1,  cd: 22, r: 14, d: 'يجمّد الأعداء القريبين 4 ثواني', dEn: 'Freezes nearby enemies for 4 s' },
  lightning:  { lvl: 2,  cd: 18, r: 22, d: 'صاعقة على أقرب 3 أعداء', dEn: 'Hits the 3 nearest enemies' },
  shield:     { lvl: 3,  cd: 30, r: 0,  d: 'جيشك ياخد ضرر أقل كتير 6 ثواني', dEn: 'Your army takes much less damage for 6 s' },
  speed:      { lvl: 4,  cd: 26, r: 0,  d: 'جيشك يجري أسرع 6 ثواني', dEn: 'Your army runs faster for 6 s' },
  tornado:    { lvl: 5,  cd: 28, r: 13, d: 'إعصار يضرب كل الأعداء القريبين ويزقّهم', dEn: 'Hits and pushes back nearby enemies' },
  iceprison:  { lvl: 6,  cd: 30, r: 26, d: 'يحبس أقوى عدو في الجليد 8 ثواني', dEn: 'Locks the strongest enemy in ice for 8 s' },
  magnet:     { lvl: 7,  cd: 30, r: 26, d: 'يشد الأعداء ويجمعهم قدام جيشك', dEn: 'Pulls enemies together in front of your army' },
  rainbow:    { lvl: 8,  cd: 40, r: 0,  d: 'قوس قزح يعالج جيشك', dEn: 'A rainbow heals your army' },
  chaos:      { lvl: 9,  cd: 30, r: 18, d: 'الأعداء يتلخبطوا وضرباتهم تضعف 6 ثواني', dEn: 'Enemies get muddled and hit softer for 6 s' },
  blackhole:  { lvl: 10, cd: 36, r: 15, d: 'ثقب أسود يشد الأعداء ويضربهم', dEn: 'A black hole pulls in and hits enemies' },
  copy:       { lvl: 11, cd: 30, r: 0,  d: 'يكرر آخر ضربة خاصة استخدمتها', dEn: 'Repeats your last special strike' },
  smasher:    { lvl: 12, cd: 32, r: 24, d: 'ضربة قوية جدًا على أقرب عدو', dEn: 'A very strong hit on the nearest enemy' },
  timefreeze: { lvl: 13, cd: 50, r: 0,  d: 'يوقّف كل الأعداء في الخريطة 5 ثواني', dEn: 'Stops every enemy on the map for 5 s' },
};
// strikes that also break things: how far from the hit point the enemy camp's tents, racks and barrels fall apart
const BREAKS = { lightning: 4, smasher: 6, tornado: 9, blackhole: 8 };
const TXT = { ar: { none: 'مفيش أعداء قريبين من جيشك', wait: 'استنى {s} ثانية', noArmy: 'محتاج جنود', copyNone: 'استخدم ضربة خاصة الأول' }, en: { none: 'No enemies near your army', wait: 'Wait {s} s', noArmy: 'You need soldiers', copyNone: 'Use a special strike first' } };
const tx = (k, p = {}) => (TXT[lang()] || TXT.ar)[k].replace(/\{(\w+)\}/g, (_, x) => p[x]);
export const strikesOpen = (level) => WEAPONS.filter((w) => STRIKES[w.id] && STRIKES[w.id].lvl <= level);

export class Strikes {
  constructor(game) { this.g = game; this.cd = {}; this.last = null; this.t = 0; }
  get C() { return this.g.combat; } get A() { return this.g.army; }
  mine() { const A = this.A, sel = [...A.sel].filter(alive); return sel.length ? sel : A.units.filter(alive); }
  center(list) { let x = 0, z = 0; for (const u of list) { x += u.g.position.x; z += u.g.position.z; } return [x / list.length, z / list.length]; }
  foesNear(c, r) { return this.A.foes.filter((u) => alive(u) && (!r || Math.hypot(u.g.position.x - c[0], u.g.position.z - c[1]) <= r)); }
  hurt(t, dmg) { if (!alive(t)) return; const C = this.C, A = this.A; dmg = Math.max(1, Math.round(dmg)); t.hp = Math.max(0, t.hp - dmg); A.setHp(t); C.lastFightT = C.t; C.burst(t.g.position, t.d.size.h * 0.6, 1.3); C.number(t, dmg, true); t.flashT = 0.16; if (t.hp <= 0) { A.kill(t); sfx('poof'); } }
  // move an enemy away from (d > 0) or toward (d < 0) a point, never into water or buildings
  push(t, from, d) { const p = t.g.position, dx = p.x - from[0], dz = p.z - from[1], L = Math.hypot(dx, dz) || 1, W = this.g.world; if (d < 0) d = -Math.min(-d, Math.max(0, L - 3)); for (let k = 10; k > 0; k--) { const nx = p.x + dx / L * d * k / 10, nz = p.z + dz / L * d * k / 10, [i, j] = worldToTile(nx, nz); if (W.walkable(i, j)) { p.x = nx; p.z = nz; return; } } }
  tick(dt) { this.t += dt; for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    for (const u of this.A.all()) { if (u.frozenT > 0 || u.iced) { const on = u.frozenT > 0 && alive(u); if (on && !u.flashT) for (const m of u.mats || []) m.emissive.setRGB(0.12, 0.35, 0.7); if (!on && u.iced && !u.flashT) for (const m of u.mats || []) m.emissive.setRGB(0, 0, 0); u.iced = on; } } } // frozen enemies look icy
  left(id) { return Math.ceil(this.cd[id] || 0); }
  // use a strike; returns a short message for the toast, or '' when it worked
  use(id) {
    const S = STRIKES[id]; if (!S || (this.g.state.level || 1) < S.lvl) return '';
    if (this.cd[id] > 0) return tx('wait', { s: this.left(id) });
    const mine = this.mine(); if (!mine.length) return tx('noArmy'); const c = this.center(mine);
    let real = id; if (id === 'copy') { if (!this.last || this.last === 'copy') return tx('copyNone'); real = this.last; }
    const R = STRIKES[real], foes = real === 'timefreeze' ? this.foesNear(c, 0) : this.foesNear(c, R.r);
    const needFoes = !['shield', 'speed', 'rainbow'].includes(real); if (needFoes && !foes.length) return tx('none');
    const near = (n) => foes.slice().sort((a, b) => Math.hypot(a.g.position.x - c[0], a.g.position.z - c[1]) - Math.hypot(b.g.position.x - c[0], b.g.position.z - c[1])).slice(0, n);
    let hit = foes; // the soldiers the effect is drawn on
    switch (real) {
      case 'freeze': for (const u of foes) u.frozenT = Math.max(u.frozenT || 0, 4); break;
      case 'lightning': hit = near(3); for (const u of hit) this.hurt(u, u.maxHp * 0.35 + 20); sfx('boom'); break;
      case 'shield': for (const u of mine) u.shieldT = 6; break;
      case 'speed': for (const u of mine) u.speedT = 6; break;
      case 'tornado': for (const u of foes) { this.hurt(u, 22); this.push(u, c, 5); } break;
      case 'iceprison': { const s = foes.slice().sort((a, b) => b.hp - a.hp)[0]; s.frozenT = 8; hit = [s]; break; }
      case 'magnet': for (const u of foes) this.push(u, c, -8); break;
      case 'rainbow': for (const u of mine) { const h = Math.round(u.maxHp * 0.4); u.hp = Math.min(u.maxHp, u.hp + h); this.A.setHp(u); if (this.C.plus) this.C.plus(u, h); } break;
      case 'chaos': for (const u of foes) u.weakT = 6; break;
      case 'blackhole': for (const u of foes) { this.hurt(u, 30); this.push(u, c, -6); } sfx('boom'); break;
      case 'smasher': hit = near(1); for (const u of hit) this.hurt(u, u.maxHp * 0.6 + 30); sfx('boom'); break;
      case 'timefreeze': for (const u of foes) u.frozenT = Math.max(u.frozenT || 0, 5); break;
    }
    const FX = this.g.strikeFx; if (FX) FX.play(real, c, hit.map((u) => u.g.position), mine.map((u) => u.g.position), R.r || 8);
    if (BREAKS[real]) this.breakCamps(real === 'smasher' || real === 'lightning' ? hit.map((u) => [u.g.position.x, u.g.position.z]) : [c], BREAKS[real]);
    this.cd[id] = S.cd; if (id !== 'copy') this.last = id; else this.cd.copy = S.cd;
    sfx('launch'); voice('attack', { force: true }); this.flash(real); return '';
  }
  // tents, weapon racks, barrels and drums of an enemy camp near the hit fall apart (flag, fire and the red circle stay)
  breakCamps(points, reach) {
    const E = this.g.enemy, FX = this.g.strikeFx; if (!E || !E.camps) return;
    for (const cp of E.camps) for (const ch of cp.g.children) {
      if (!ch.visible || ch === cp.flag || ch === cp.fire || ch === cp.ring || ch === cp.label || ch.isSprite || ch.userData.broken) continue;
      const wx = cp.x + ch.position.x, wz = cp.z + ch.position.z; if (!points.some(([x, z]) => Math.hypot(wx - x, wz - z) < reach + 2)) continue;
      ch.userData.broken = true; ch.visible = false; if (FX) FX.breakAt(wx, wz, 2);
    }
  }
  // the strike picture pops up for a moment in the middle of the screen
  flash(id) {
    const e = document.createElement('div'); e.className = 'strikefx'; const w = WEAPONS.find((x) => x.id === id);
    e.innerHTML = `<img src="assets/weapons/${id}.jpg" alt=""><b>${w ? (lang() === 'en' ? w.en : w.n) : ''}</b>`; document.body.appendChild(e); setTimeout(() => e.remove(), 1100);
  }
}
