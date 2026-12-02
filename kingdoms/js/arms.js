// LOLO WORLDS — ArmsManager (Dec 2026): weapon upgrades in the weapons factory (forge: swordsman, spearman, archer,
// cavalry) and the vehicle factory (workshop: catapult), and the "wall around the castle" tool.
// An upgrade costs iron + gold, takes real time (also while the game is closed: b.res = { id, at, dur }), and when it
// is done state.arms[type] goes up by one; every unit of that type then hits harder (data/arms.js → armsPower), in the
// game (combat.js via army.pw) and in online battles (the server reads save.arms). The best level is the factory level.
import { ARMS, ARMS_OF, armsPower } from './data/arms.js';
import { BUILDINGS } from './data/buildings.js';
import { UNITS } from './data/units.js';
import { factoryAnim } from './factory3d.js';
import { workBar } from './farm3d.js';
import { lang } from './i18n.js';
import { T } from './world.js';

const TX = {
  ar: { arms: 'طوّر الأسلحة', armsCat: 'قوّي المنجنيق', title: '⚒️ مصنع الأسلحة', titleCat: '💥 تقوية المنجنيق', lv: 'المستوى {a}/{b}', power: '💪 الضرب +{p}%', next: 'المستوى الجاي: الضرب +{p}%', go: '⬆️ طوّر', top: '⭐ أعلى مستوى', needF: '🏭 رقّي المصنع للمستوى {n} الأول',
    busy: '⏳ المصنع شغال على تطوير تاني', doing: '{i} بيطوّر {n}… {p}% · باقي {t}', idle: '⚒️ المصنع فاضي: طوّر سلاح', idleCat: '💥 المصنع فاضي: قوّي المنجنيق أو اصنع واحد', started: '⚒️ بدأ تطوير سلاح {n}!', done: '⚒️ سلاح {n} بقى المستوى {l}! الضرب +{p}%',
    need: 'محتاج كمان: {m}', hint: 'كل مستوى بيزوّد ضرب كل الجنود من النوع ده 15%، حتى في المعارك الأونلاين.', time: '⏱️ {t}',
    wall: 'سور', wallTitle: '🧱 سور حوالين القلعة', wallTxt: 'هيتبني سور طوب حوالين القلعة، وهتفضل فتحة قدام البوابة للطريق.', wallN: '🧱 {n} قطعة سور · التكلفة {c} 🧱', wallHave: 'عندك {b} 🧱', wallGo: '🧱 ابني السور', wallPart: '🧱 ابني {n} قطعة بس (الطوب اللي معاك)', wallNone: '✅ السور متبني حوالين القلعة', wallNo: '🧱 محتاج طوب: ابني مصنع الطوب والخشب', wallLock: '🔒 السور بيتفتح من المستوى {n}', wallOk: '🧱 السور بيتبني! {n} قطعة', mm: '{m}:{s}', sec: '{s} ث' },
  en: { arms: 'Upgrade weapons', armsCat: 'Stronger catapult', title: '⚒️ Weapons factory', titleCat: '💥 Stronger catapults', lv: 'Level {a}/{b}', power: '💪 Damage +{p}%', next: 'Next level: damage +{p}%', go: '⬆️ Upgrade', top: '⭐ Top level', needF: '🏭 Upgrade the factory to level {n} first',
    busy: '⏳ The factory is busy with another upgrade', doing: '{i} Upgrading {n}… {p}% · {t} left', idle: '⚒️ The factory is free: upgrade a weapon', idleCat: '💥 The factory is free: make catapults stronger or build one', started: '⚒️ {n} weapon upgrade started!', done: '⚒️ {n} weapons are now level {l}! Damage +{p}%',
    need: 'You still need: {m}', hint: 'Each level makes every unit of that type hit 15% harder, in online battles too.', time: '⏱️ {t}',
    wall: 'Wall', wallTitle: '🧱 Wall around the castle', wallTxt: 'A brick wall is built around the castle, with an opening in front of the gate for the road.', wallN: '🧱 {n} wall pieces · cost {c} 🧱', wallHave: 'You have {b} 🧱', wallGo: '🧱 Build the wall', wallPart: '🧱 Build only {n} pieces (the bricks you have)', wallNone: '✅ The wall around the castle is built', wallNo: '🧱 Bricks needed: build the brick & wood factory', wallLock: '🔒 Walls unlock at level {n}', wallOk: '🧱 The wall is being built! {n} pieces', mm: '{m}:{s}', sec: '{s} s' },
};
export const at = (k, p = {}) => ((TX[lang()] || TX.ar)[k] || k).replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? p[x] : ''));
const un = (k) => (lang() === 'en' ? UNITS[k].en : UNITS[k].n);
const clock = (s) => { s = Math.max(0, Math.ceil(s)); return s >= 60 ? at('mm', { m: Math.floor(s / 60), s: String(s % 60).padStart(2, '0') }) : at('sec', { s }); };
const pct = (L) => Math.round(ARMS.step * L * 100);

export class ArmsManager {
  constructor(game) {
    this.g = game; const s = game.state; if (!s.arms || typeof s.arms !== 'object') s.arms = {};
    game.army.pw = (type) => armsPower(this.g.state, type); // combat.js: the player's units hit harder
    const bm = game.bm, m0 = bm.onMesh, f0 = bm.onFrame; bm.onMesh = (b, v) => { if (m0) m0(b, v); this.dress(b, v); }; bm.onFrame = (b, v, t, cam) => { if (f0) f0(b, v, t, cam); this.frame(b, v, t, cam); };
    for (const b of s.buildings) { const v = bm.view.get(b.uid); if (v) this.dress(b, v); }
  }
  level(type) { return Math.max(0, Math.min(ARMS.max, (this.g.state.arms[type] | 0))); }
  types(b) { return BUILDINGS[b.type].arms || []; }
  status(b) { const j = b.res; if (!j) return null; const k = Math.min(1, (Date.now() - j.at) / 1000 / j.dur); return { id: j.id, k, left: Math.max(0, j.dur - (Date.now() - j.at) / 1000) }; }
  // why this weapon can't be upgraded now ('' = it can)
  why(b, type) {
    const L = this.level(type); if (L >= ARMS.max) return at('top'); if (b.progress < 1 || b.up) return at('busy'); if (b.res) return at('busy'); if (L + 1 > b.level) return at('needF', { n: L + 1 });
    const c = ARMS.cost(L + 1); if (!this.g.eco.can(c)) return at('need', { m: this.g.eco.missing(c) }); return '';
  }
  start(b, type) { const w = this.why(b, type); if (w) return w; const L = this.level(type); this.g.eco.spend(ARMS.cost(L + 1)); b.res = { id: type, at: Date.now(), dur: ARMS.time(L + 1) }; return ''; }
  tick() { for (const b of this.g.state.buildings) { const st = this.status(b); if (!st || st.k < 1) continue; const L = this.level(st.id) + 1; this.g.state.arms[st.id] = Math.min(ARMS.max, L); b.res = undefined; if (this.g.ui) this.g.ui.toast(at('done', { n: un(st.id), l: L, p: pct(L) })); if (this.onDone) this.onDone(b, st.id, L); this.g.save(); } }
  line(b) { const st = this.status(b); if (st) return at('doing', { i: ARMS_OF[st.id], n: un(st.id), p: Math.round(st.k * 100), t: clock(st.left) }); return this.types(b).includes('catapult') ? at('idleCat') : at('idle'); }
  // the upgrade window (cards: picture, level, damage now / next, cost, button)
  html(b, portrait, costRow) {
    const st = this.status(b); return `<p class="bsub">${at('hint')}</p><div class="btrain">${this.types(b).map((k) => { const L = this.level(k), w = this.why(b, k), c = L < ARMS.max ? ARMS.cost(L + 1) : null, busy = st && st.id === k;
      return `<div class="btu${w && !busy ? ' no' : ''}"><img src="${portrait(k)}" alt=""><b>${ARMS_OF[k]} ${un(k)}</b><small class="astars">${'★'.repeat(L)}${'☆'.repeat(ARMS.max - L)} · ${at('lv', { a: L, b: ARMS.max })}</small><small>${at('power', { p: pct(L) })}</small>
        ${c ? `<small>${at('next', { p: pct(L + 1) })}</small><small class="bcost">${costRow(c, this.g.state.res)}</small><small>${at('time', { t: clock(ARMS.time(L + 1)) })}</small>` : ''}
        ${busy ? `<span class="bbar abar"><i style="width:${Math.round(st.k * 100)}%"></i></span><small>${clock(st.left)}</small>` : w ? `<em>${w}</em>` : `<button class="ok" data-ar="${k}">${at('go')}</button>`}</div>`; }).join('')}</div>`;
  }
  // ---------- the wall around the castle ----------
  ring() {
    const g = this.g, c = g.castle, cs = BUILDINGS.castle.size, M = 2; if (!c) return []; const i0 = c.i - M - 1, i1 = c.i + cs + M, j0 = c.j - M - 1, j1 = c.j + cs + M + 3, out = [];
    for (let i = i0; i <= i1; i++) out.push([i, j0]); for (let j = j0 + 1; j <= j1; j++) out.push([i1, j]); for (let i = i1 - 1; i >= i0; i--) out.push([i, j1]); for (let j = j1 - 1; j > j0; j--) out.push([i0, j]);
    return out.filter(([i, j]) => !g.bm.check('wall', i, j));
  }
  wallHtml() {
    const g = this.g, d = BUILDINGS.wall, lvl = g.state.level || 1, R = this.ring(), per = d.cost.brick, have = Math.floor(g.state.res.brick || 0), can = Math.min(R.length, Math.floor(have / per));
    if (d.lvl && lvl < d.lvl) return `<p class="bmsg no">${at('wallLock', { n: d.lvl })}</p>`; if (!R.length) return `<p class="bmsg">${at('wallNone')}</p>`;
    return `<p>${at('wallTxt')}</p><p class="bsub">${at('wallN', { n: R.length, c: R.length * per })}</p><p class="bsub">${at('wallHave', { b: have })}</p>${can ? `<button class="ok bgo" data-wr="1">${can < R.length ? at('wallPart', { n: can }) : at('wallGo')}</button>` : `<p class="bmsg no">${at('wallNo')}</p>`}`;
  }
  buildWall() { const g = this.g, d = BUILDINGS.wall; if (d.lvl && (g.state.level || 1) < d.lvl) return 0; let n = 0; for (const [i, j] of this.ring()) { const r = g.bm.place('wall', i, j); if (!r.ok) break; n++; } return n; }
  // ---------- 3D: fire / smoke, and a work bar while upgrading ----------
  dress(b, v) { const fu = v.g.userData.inner && v.g.userData.inner.userData.factory; if (!fu || b.progress < 1 || !BUILDINGS[b.type].arms) { v.arms = fu ? { fu } : null; return; } const bar = workBar(); bar.position.y = BUILDINGS[b.type].size * T * 0.75 + 0.8; bar.visible = false; v.g.add(bar); v.arms = { fu, bar }; }
  frame(b, v, t, cam) { const a = v.arms; if (!a) return; const st = this.status(b), busy = !!st || (b.q && b.q.length > 0) || (BUILDINGS[b.type].produces && (b.workers || 0) > 0); factoryAnim(a.fu, t, busy); if (a.bar) { a.bar.visible = !!st && !b.up; if (st) { a.bar.userData.set(st.k); if (cam) a.bar.quaternion.copy(cam.quaternion); } } }
}
