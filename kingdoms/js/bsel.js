// LOLO WORLDS — the chosen building (redesign from the owner's barracks picture, Dec 2026). One panel at the bottom
// (picture, name · level, a short line, health, the soldiers it trains, the big Upgrade button) and one row of at most
// five actions (Info, Improve, Train, Gather, Cancel). Each action opens one small window at a time. Everything calls the
// game's existing functions: BuildingManager.upgrade (via game.upgrade), Training.train / cancel, the rally point and
// game.toRally. A glowing frame and a bouncing arrow show which building is chosen in the 3D world.
import * as THREE from 'three';
import { BUILDINGS, upgradeCost, levelMul } from './data/buildings.js';
import { UNITS, UNIT_ORDER, isReady } from './data/units.js';
import { RESOURCES } from './data/resources.js';
import { T as TILE } from './world.js';
import { lang, L, t } from './i18n.js';
import { portrait } from './portraits.js';
import { isDamaged, isRuined, repairCost, repairTime } from './damage.js';
import { rt } from './rally-text.js';
import { thumb } from './thumbs.js';
import { sfx } from './audio.js';
import { at as wt } from './arms.js';
import { TrainingManager } from './training.js';
import { farmKind, ft, PRODUCTS, PRODUCT_ORDER, CROPS, CROP_ORDER, clock, pn } from './farming.js';

const TX = {
  ar: { repair: 'تصليح', fixing: '🔧 بيتصلّح… {p}%', ruined: '💥 المبنى مكسور ومش شغال — صلّحه', fixTitle: '🔧 تصليح {n}', fixHp: 'الصحة دلوقتي: {a} من {b}', fixTime: '⏱️ التصليح هياخد {s} ثانية', fixGo: '🔧 صلّح دلوقتي', fixOk: '🔧 التصليح بدأ! العمال شغالين', fixDone: '✅ {n} اتصلّح ورجع شغال', fixBusy: 'التصليح شغال فعلًا', fixNone: 'المبنى سليم ومش محتاج تصليح', fixNeed: 'محتاج كمان: {m}', fixHint: 'التصليح بيتدفع من مخزون الحديد ⛓️ والطوب 🧱 بتاعك. الطوب بيتعمل في مصنع الطوب والخشب، والحديد من المنجم.', upRuined: 'صلّح المبنى الأول، وبعدين رقّيه',
        info: 'معلومات', improve: 'تحسين', train: 'تدريب', gather: 'تجميع', cancel: 'إلغاء', upgrade: 'ترقية', lv: 'مستوى {l}', hp: 'الصحة: {a}/{b}', building: '🏗️ بيتبني… {p}%', upgrading: '⬆️ بيتطور… {p}%', max: '⭐ أعلى مستوى', more: 'تفاصيل أكتر',
    s_barracks: 'مكان تدريب الجنود وتجهيز الجيش.', unlock: 'بيتفتح من المستوى {n}', now: 'دلوقتي',
    upTitle: '⬆️ ترقية {n}', upLv: 'المستوى {a} ← المستوى {b}', cost: 'التكلفة', gain: 'اللي هتكسبه', time: '⏱️ وقت الترقية: {s} ثانية', upGo: '⬆️ رقّي دلوقتي', upOk: '✅ الترقية بدأت! استنى شوية', upNeed: 'محتاج كمان: {m}', upMax: 'المبنى ده وصل لأعلى مستوى', upWait: 'استنى لحد ما البنا أو التطوير يخلص', upCastle: 'لازم مستواك يكبر الأول (محتاج المستوى {l})', cap: '👥 حجم الجيش: {n} عسكري',
    trTitle: '🛡️ تدريب الجنود', trArmy: '👥 الجيش: {a}/{b}', trHave: 'عندك {n}', trGo: 'درّب', trOk: '✅ بدأ تدريب {n} {u}', trQueue: '⏳ بيتدربوا دلوقتي (اضغط ✕ ترجّع الموارد)', trEmpty: 'مفيش حد بيتدرب دلوقتي', trTime: '⏱️ {s} ث',
    gaTitle: '👥 تجميع الجيش', gaTxt: 'مكان التجمع هو المكان اللي العساكر بيروحوا له.', gaSet: '📍 حدد مكان التجمع', gaGo: '👥 جمّع كل الجيش هناك', gaOff: '✕ شيل مكان التجمع', gaNone: 'لسه مفيش مكان تجمع', gaOn: '📍 فيه مكان تجمع متحدد', gaSent: '👥 الجيش رايح لمكان التجمع', gaNoArmy: 'معندكش عساكر لسه',
    close: 'إغلاق' },
  en: { repair: 'Repair', fixing: '🔧 Repairing… {p}%', ruined: '💥 Broken and not working — repair it', fixTitle: '🔧 Repair {n}', fixHp: 'Health now: {a} of {b}', fixTime: '⏱️ The repair takes {s} s', fixGo: '🔧 Repair now', fixOk: '🔧 Repair started! The workers are on it', fixDone: '✅ {n} is repaired and working again', fixBusy: 'Already repairing', fixNone: 'This building is not damaged', fixNeed: 'You still need: {m}', fixHint: 'Repairs are paid from your ⛓️ iron and 🧱 bricks. Bricks come from the brick & wood factory, iron from the mine.', upRuined: 'Repair the building first, then upgrade it',
        info: 'Info', improve: 'Improve', train: 'Train', gather: 'Gather', cancel: 'Cancel', upgrade: 'Upgrade', lv: 'Level {l}', hp: 'Health: {a}/{b}', building: '🏗️ Building… {p}%', upgrading: '⬆️ Upgrading… {p}%', max: '⭐ Top level', more: 'More details',
    s_barracks: 'Where soldiers train and the army gets ready.', unlock: 'Unlocks at level {n}', now: 'Now',
    upTitle: '⬆️ Upgrade {n}', upLv: 'Level {a} → level {b}', cost: 'Cost', gain: 'What you get', time: '⏱️ Upgrade time: {s} s', upGo: '⬆️ Upgrade now', upOk: '✅ Upgrade started! Wait a little', upNeed: 'You still need: {m}', upMax: 'This building is at its top level', upWait: 'Wait until building or upgrading is done', upCastle: 'Your level must grow first (level {l} needed)', cap: '👥 Army size: {n} soldiers',
    trTitle: '🛡️ Train soldiers', trArmy: '👥 Army: {a}/{b}', trHave: 'You have {n}', trGo: 'Train', trOk: '✅ Training {n} × {u}', trQueue: '⏳ Training now (tap ✕ to get the resources back)', trEmpty: 'Nobody is training now', trTime: '⏱️ {s} s',
    gaTitle: '👥 Gather the army', gaTxt: 'The rally point is where soldiers walk to.', gaSet: '📍 Choose the rally point', gaGo: '👥 Send the whole army there', gaOff: '✕ Remove the rally point', gaNone: 'No rally point yet', gaOn: '📍 A rally point is set', gaSent: '👥 The army is walking to the rally point', gaNoArmy: 'You have no soldiers yet',
    close: 'Close' },
};
export const bt = (k, p = {}) => ((TX[lang()] || TX.ar)[k] || k).replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? p[x] : ''));
const ICON = Object.fromEntries(RESOURCES.map((r) => [r.id, r.i]));
const costRow = (c, have) => Object.entries(c).map(([k, v]) => `<span class="bc${have && (have[k] || 0) < v ? ' no' : ''}"><i>${ICON[k] || k}</i><b>${v}</b></span>`).join('');
const short = (d) => { const s = L(d, 'desc') || ''; const k = s.search(/[.!؟?]/); return k > 0 ? s.slice(0, k + 1) : s; };

export class BuildingPanel {
  constructor(ui) { this.ui = ui; this.pop = null; this.want = {}; this.lastHtml = ''; }
  get g() { return this.ui.g; }
  popEl() { let e = document.getElementById('bpop'); if (!e) { e = document.createElement('div'); e.id = 'bpop'; e.className = 'modal'; document.getElementById('ui').appendChild(e); e.addEventListener('click', (ev) => this.popClick(ev)); } return e; }
  // what a building gives at a level (the same formulas as the old info sheet)
  rows(b, level) {
    const d = BUILDINGS[b.type], m = levelMul(level), out = [], en = lang() === 'en';
    if (d.housing) out.push(t('info_house', { n: Math.round(d.housing * m) }));
    if (d.storage) out.push(t('info_store', { n: Math.round(d.storage * m) }));
    if (d.heal) out.push(t('info_heal', { n: Math.round(d.heal.rate * m) }));
    if (d.foodStore) out.push(en ? `🧺 Holds ${Math.round(d.foodStore * m)} more food` : `🧺 بيشيل ${Math.round(d.foodStore * m)} أكل زيادة`);
    if (d.happy) out.push(en ? `😊 Happiness +${Math.round(d.happy * (1 + 0.25 * (level - 1)))}` : `😊 السعادة +${Math.round(d.happy * (1 + 0.25 * (level - 1)))}`);
    if (d.shoot) out.push(en ? `🏹 Shoots enemies up to ${d.shoot.range} m away` : `🏹 بيضرب الأعداء لحد ${d.shoot.range} متر`);
    if (d.produces) for (const k of Object.keys(d.produces)) { const r = RESOURCES.find((x) => x.id === k); out.push(t('info_prod', { i: r.i, n: (d.produces[k] * m * 60).toFixed(0), r: L(r) })); } // every resource it makes (brick + wood)
    if (d.armyCap) out.push(bt('cap', { n: d.armyCap.base + d.armyCap.perLevel * (level - 1) }));
    if (this.g.farm && farmKind(b.type)) out.push(...this.g.farm.rows(b, level)); // farming
    return out;
  }
  upWhy(b) {
    const d = BUILDINGS[b.type], g = this.g; if (b.level >= d.maxLevel) return bt('upMax'); if (b.progress < 1 || b.up || b.fix != null) return bt('upWait'); if (isDamaged(b)) return bt('upRuined');
    if (b.type === 'castle' && b.level + 1 > Math.max(2, g.state.level - 1)) return bt('upCastle', { l: b.level + 2 });
    const c = upgradeCost(d, b.level); if (!g.eco.can(c)) return bt('upNeed', { m: g.eco.missing(c) }); return '';
  }

  // ---------- the bottom panel + the actions row ----------
  render(b, soft) {
    const d = BUILDINGS[b.type], g = this.g, look = !!g.foreign, pic = thumb(b.type, g.renderer, () => { this.lastHtml = ''; if (this.ui.infoB === b) this.render(b); });
    const status = b.progress < 1 ? bt('building', { p: Math.round(b.progress * 100) }) : b.up ? bt('upgrading', { p: Math.round(b.up * 100) }) : b.fix != null ? bt('fixing', { p: Math.round(b.fix * 100) }) : isRuined(b) ? bt('ruined') : '';
    const hp = Math.max(0, Math.round(b.hp)), hpPct = Math.max(0, Math.min(100, (b.hp / d.hp) * 100));
    const units = d.trains ? `<div class="bu">${UNIT_ORDER.filter((k) => isReady(k) && TrainingManager.place(k) === b.type).slice(0, 3).map((k) => `<button class="bun" data-a="train" title="${L(UNITS[k])}"><img src="${portrait(k)}" alt=""></button>`).join('')}</div>` : '';
    const can = !look && b.level < d.maxLevel, qn = (b.q || []).length, F = !look && g.farm && farmKind(b.type) ? g.farm : null, fa = F && F.action(b), fst = F && b.progress >= 1 && !b.up ? F.status(b) : null; // farming
    const acts = [['info', 'ℹ️', bt('info')], ...(!look && isDamaged(b) && b.fix == null ? [['repair', '🔧', bt('repair')]] : []), ...(look ? [] : [['improve', '⬆️', bt('improve')]]), ...(d.trains && !look ? [['train', '⚔️', bt('train') + (qn ? ` <em>${qn}</em>` : '')]] : []), ...(d.trains && !look && !d.arms ? [['gather', '👥', bt('gather')]] : []), ...(fa ? [fa] : []), ...(F ? [['fstore', '🏚️', ft('store')]] : []), ...(!look && g.arms && d.arms && b.progress >= 1 ? [['arms', d.arms.includes('catapult') ? '💥' : '⚒️', d.arms.includes('catapult') ? wt('armsCat') : wt('arms')]] : []), ...(!look && g.arms && b.type === 'castle' ? [['wallring', '🧱', wt('wall')]] : []), ['cancel', '✖️', bt('cancel')]];
    const html = `<div class="bp"><div class="bpic">${pic ? `<img src="${pic}" alt="" draggable="false">` : `<i>${d.i}</i>`}</div>
      <div class="bmain"><h3><i class="bsh">🛡️</i>${L(d)} · ${bt('lv', { l: b.level })}</h3><p>${b.type === 'barracks' ? bt('s_barracks') : short(d)}</p>
        ${!status && !look && g.arms && d.arms && b.progress >= 1 ? `<div class="bst farm"><span class="bbar"><i style="width:${Math.round(((g.arms.status(b) || {}).k || 0) * 100)}%"></i></span>${g.arms.line(b)}</div>` : !status && fst && fst.state ? `<div class="bst farm"><span class="bbar"><i style="width:${Math.round((fst.state === 'empty' ? 0 : fst.k) * 100)}%"></i></span>${F.line(b)}</div>` : status ? `<div class="bst"><span class="bbar"><i style="width:${Math.round((b.progress < 1 ? b.progress : b.up ? b.up : b.fix || 0) * 100)}%"></i></span>${status}</div>` : `<div class="bhp"><b>❤️</b>${bt('hp', { a: hp, b: d.hp })}<span class="bbar hp"><i style="width:${hpPct}%"></i></span></div>`}</div>
      ${units}${can ? `<button class="bup" data-a="improve" ${this.upWhy(b) ? 'data-no="1"' : ''}><b>⬆️</b><span>${bt('upgrade')}</span></button>` : b.level >= d.maxLevel ? `<div class="bmax">${bt('max')}</div>` : ''}</div>
      <div class="bacts">${acts.map(([a, i, s]) => `<button data-a="${a}"><i>${i}</i><span>${s}</span></button>`).join('')}</div>`;
    const el = document.getElementById('info'); if (!soft || html !== this.lastHtml) { this.lastHtml = html; el.innerHTML = html; el.onclick = (ev) => { const x = ev.target.closest('[data-a]'); if (x) this.act(x.dataset.a, b); }; }
    if (this.pop && this.popFor === b) { if (this.pop === 'train') this.trainProgress(b); else if (!soft) this.renderPop(b); }
  }
  act(a, b) {
    sfx('click');
    if (a === 'cancel') { this.ui.closeInfo(); return; }
    if (a === 'fharvest' || a === 'ffeed' || a === 'fmake') { this.farmDo(a, b); return; } // farming: one tap, no window
    this.pop = a; this.popFor = b; this.want = {}; this.renderPop(b);
  }
  open(b) { this.lastHtml = ''; this.glow(b); this.gate(b); setTimeout(() => this.ui.hudFit && this.ui.hudFit(), 320); setTimeout(() => this.ui.hudFit && this.ui.hudFit(), 900); } // the right column folds above the panel
  // the Royal Castle opens its gate while it is chosen, and closes it again after
  gate(b) { const g = this.g, bm = g.bm; if (!bm || !bm.view) return; for (const c of g.state.buildings) { if (c.type !== 'castle') continue; const v = bm.view.get(c.uid); if (v && v.g.userData.gate) v.g.userData.gate(c === b); } }
  close() { this.gate(null); this.pop = null; this.popFor = null; const e = document.getElementById('bpop'); if (e) { e.classList.remove('on'); e.innerHTML = ''; } this.glow(null); setTimeout(() => this.ui.hudFit && this.ui.hudFit(), 320); }

  // ---------- the windows: info / upgrade / train / gather (one at a time) ----------
  renderPop(b) {
    const e = this.popEl(), d = BUILDINGS[b.type], g = this.g; if (!this.pop) { e.classList.remove('on'); return; }
    const card = (title, body) => `<div class="bcard"><div class="bch"><b>${title}</b><button class="x" data-px="1">✕</button></div><div class="bcb">${body}</div></div>`;
    let h = '';
    if (this.pop === 'info') {
      const rows = this.rows(b, b.level); if (d.produces) rows.push(t('info_workers', { a: b.workers || 0, b: d.workers }) + ((b.workers || 0) < d.workers ? t('info_moreHouses') : ''));
      rows.push(t('info_hp', { a: Math.round(b.hp), b: d.hp }));
      h = card(`${d.i} ${L(d)} · ${bt('lv', { l: b.level })}`, `<p>${L(d, 'desc')}</p><ul class="blist">${rows.map((r) => `<li>${r}</li>`).join('')}</ul>${d.lvl ? `<p class="bsub">🔓 ${bt('unlock', { n: d.lvl })}</p>` : ''}<p class="bsub">${t('lvShort')} ${b.level}/${d.maxLevel}</p>`);
    } else if (this.pop === 'improve') {
      if (b.level >= d.maxLevel) h = card(bt('upTitle', { n: L(d) }), `<p class="bmsg">${bt('upMax')}</p>`);
      else { const c = upgradeCost(d, b.level), why = this.upWhy(b), now = this.rows(b, b.level), next = this.rows(b, b.level + 1);
        const gain = next.map((r, k) => `<li><small>${bt('now')}: ${now[k] || '—'}</small><b>${r}</b></li>`).join('');
        h = card(bt('upTitle', { n: L(d) }), `<p class="blv"><span>${b.level}</span><b>${lang() === 'en' ? '→' : '←'}</b><span class="nx">${b.level + 1}</span></p><p class="bsub">${bt('upLv', { a: b.level, b: b.level + 1 })}</p>
          <h4>${bt('cost')}</h4><div class="bcost">${costRow(c, g.state.res)}</div><p class="bsub">${bt('time', { s: Math.round((d.time ? d.time * 0.8 : 10)) })}</p><h4>${bt('gain')}</h4><ul class="blist gain">${gain}</ul>
          ${why ? `<p class="bmsg no">${why}</p>` : ''}<button class="ok bgo" data-up="1" ${why ? 'disabled' : ''}>${bt('upGo')}</button>`); }
    } else if (this.pop === 'train') {
      const T = g.train, q = b.q || [];
      const cards = UNIT_ORDER.filter((k) => TrainingManager.place(k) === b.type).map((k) => { const u = UNITS[k], w = T.why(b, k), have = g.army.units.filter((x) => x.type === k).length, max = this.maxTrain(b, k), n = Math.min(this.want[k] == null ? (max ? 1 : 0) : this.want[k], max);
        this.want[k] = n; return `<div class="btu${w && !max ? ' no' : ''}"><img src="${portrait(k)}" alt=""><b>${L(u)}</b><small class="bcost">${costRow(u.cost, g.state.res)}</small><small>${bt('trTime', { s: u.time })} · ${bt('trHave', { n: have })}</small>
          <div class="bstep"><button data-m="${k}" ${n <= (max ? 1 : 0) ? 'disabled' : ''}>−</button><b>${n}</b><button data-p="${k}" ${n >= max ? 'disabled' : ''}>+</button></div>${w && !max ? `<em>${w}</em>` : `<button class="ok" data-tr="${k}" ${!n ? 'disabled' : ''}>${bt('trGo')}</button>`}</div>`; }).join('');
      const qs = q.length ? q.map((x, k) => `<button class="bqi" data-un="${k}" title="✕"><img src="${portrait(x.type)}" alt=""><i></i><s>✕</s></button>`).join('') : `<small>${bt('trEmpty')}</small>`;
      h = card(bt('trTitle'), `<p class="bsub">${bt('trArmy', { a: T.size() + T.queued(), b: T.cap() })}</p><div class="btrain">${cards}</div><h4>${bt('trQueue')}</h4><div class="bq">${qs}</div>`);
    } else if (this.pop === 'arms') { h = card(d.arms && d.arms.includes('catapult') ? wt('titleCat') : wt('title'), g.arms.html(b, portrait, costRow));
    } else if (this.pop === 'wallring') { h = card(wt('wallTitle'), g.arms.wallHtml());
    } else if (this.pop === 'plant' || this.pop === 'fstore') { h = card(this.pop === 'plant' ? ft('plTitle') : ft('stTitle'), this.pop === 'plant' ? this.plantHtml(b) : this.storeHtml());
    } else if (this.pop === 'repair') {
      if (!isDamaged(b) || b.fix != null) h = card(bt('fixTitle', { n: L(d) }), `<p class="bmsg">${b.fix != null ? bt('fixBusy') : bt('fixNone')}</p>`);
      else { const c = repairCost(b), why = g.eco.can(c) ? '' : bt('fixNeed', { m: g.eco.missing(c) }), pct = Math.max(0, Math.min(100, (b.hp / d.hp) * 100));
        h = card(bt('fixTitle', { n: L(d) }), `${isRuined(b) ? `<p class="bmsg no">${bt('ruined')}</p>` : ''}<p class="bsub">${bt('fixHp', { a: Math.max(0, Math.round(b.hp)), b: d.hp })}</p><span class="bbar"><i style="width:${pct}%"></i></span>
          <h4>${bt('cost')}</h4><div class="bcost">${costRow(c, g.state.res)}</div><p class="bsub">${bt('fixTime', { s: repairTime(b) })}</p><p class="bsub">${bt('fixHint')}</p>
          ${why ? `<p class="bmsg no">${why}</p>` : ''}<button class="ok bgo" data-fix="1" ${why ? 'disabled' : ''}>${bt('fixGo')}</button>`); }
    } else if (this.pop === 'gather') {
      h = card(bt('gaTitle'), `<p>${bt('gaTxt')}</p><p class="bsub">${b.rally ? bt('gaOn') : bt('gaNone')}</p><div class="bcol"><button class="ok" data-ga="set">${bt('gaSet')}</button>${b.rally ? `<button class="ok" data-ga="go">${bt('gaGo')}</button><button class="ghost" data-ga="off">${bt('gaOff')}</button>` : ''}</div>`);
    }
    e.innerHTML = h; e.classList.add('on'); if (this.pop === 'train') this.trainProgress(b);
  }
  // ---------- farming (js/farming.js): plant window, farm store window, one-tap actions ----------
  farmDo(a, b) { const g = this.g, F = g.farm; if (a === 'fharvest') { const r = F.collect(b); if (r.why) { g.ui.toast(r.why); sfx('error'); if (r.full) { this.pop = 'fstore'; this.popFor = b; this.renderPop(b); } return; } sfx('coin'); g.progress.add(2, 'produce'); }
    else { const why = a === 'ffeed' ? F.feed(b) : F.make(b); if (why) { g.ui.toast(why); sfx('error'); return; } g.ui.toast(ft(a === 'ffeed' ? 'fed' : 'made')); sfx('build'); }
    this.lastHtml = ''; this.render(b); g.ui.update(); g.save(); }
  plantHtml(b) { const m = levelMul(b.level), F = this.g.farm, slow = F.slow(b);
    return `<div class="btrain fcrops">${CROP_ORDER.map((id) => { const c = CROPS[id], P = PRODUCTS[id]; return `<div class="btu"><i class="fbig">${P.i}</i><b>${pn(id)}</b><small>${ft('plTime', { t: clock(c.time * slow) })}</small><small>${ft('plGets', { n: Math.round(c.yield * m) })} ${P.i}</small><button class="ok" data-fp="${id}">${ft('plGo')}</button></div>`; }).join('')}</div>`; }
  storeHtml() { const F = this.g.farm, it = F.items, have = PRODUCT_ORDER.filter((id) => (it[id] || 0) > 0);
    const rows = have.map((id) => { const P = PRODUCTS[id], n = it[id]; return `<div class="fst"><i>${P.i}</i><div><b>${pn(id)} × ${n}</b><small>${ft('each', { g: P.gold, f: P.food })}</small></div><span><button class="ok" data-fs="${id}:1">${ft('sell1')}</button><button class="ok" data-fs="${id}:all">${ft('sellAll')}</button><button class="ghost" data-fe="${id}:${Math.min(n, 10)}">🍞 ${ft('eat')}</button></span></div>`; }).join('');
    const tot = F.total(), cap = F.cap(); return `<p class="bsub">${ft('stCap', { a: tot, b: cap })}</p><span class="bbar fcap"><i style="width:${Math.min(100, (tot / cap) * 100)}%"></i></span><p class="bsub">${ft('stHint')}</p>${rows || `<p class="bmsg">${ft('stEmpty')}</p>`}`; }
  // how many of a unit can be trained right now (queue room, army room and resources) — the same rules as Training.why
  maxTrain(b, k) {
    const T = this.g.train, u = UNITS[k], d = BUILDINGS[b.type]; if (!u || !isReady(k) || b.progress < 1 || TrainingManager.place(k) !== b.type) return 0;
    let n = Math.min(d.queueMax - (b.q || []).length, T.cap() - T.size() - T.queued()); for (const r in u.cost) n = Math.min(n, Math.floor((this.g.state.res[r] || 0) / u.cost[r])); return Math.max(0, n);
  }
  trainProgress(b) { const q = b.q || []; document.querySelectorAll('#bpop .bqi i').forEach((el, k) => { const x = q[k]; el.style.width = x && k === 0 ? Math.min(100, (x.t / UNITS[x.type].time) * 100) + '%' : '0%'; }); if (this.pop === 'train' && document.querySelectorAll('#bpop .bqi').length !== q.length) this.renderPop(b); }
  popClick(ev) {
    const x = ev.target.closest('button'); if (!x) { if (ev.target.id === 'bpop') { this.pop = null; this.renderPop(this.popFor); } return; } const d = x.dataset, b = this.popFor, g = this.g; if (!b) return;
    if (d.px) { this.pop = null; this.renderPop(b); sfx('click'); return; }
    if (d.fix) { const r = g.damage ? g.damage.repair(b) : { ok: false }; if (!r.ok) { g.ui.toast('🚫 ' + (r.need ? bt('fixNeed', { m: r.need }) : r.busy ? bt('fixBusy') : bt('fixNone'))); sfx('error'); this.renderPop(b); return; } g.ui.toast(bt('fixOk')); sfx('build'); this.pop = null; this.renderPop(b); this.lastHtml = ''; this.render(b); g.ui.update(); g.save(); return; }
    if (d.up) { const why = this.upWhy(b); if (why) { g.ui.toast('🚫 ' + why); sfx('error'); this.renderPop(b); return; } const lv = b.level; g.upgrade(b); if (b.up > 0 && b.level === lv) { this.pop = null; this.renderPop(b); g.ui.toast(bt('upOk')); } this.lastHtml = ''; this.render(b); return; }
    if (d.p || d.m) { const k = d.p || d.m; this.want[k] = Math.max(0, Math.min(this.maxTrain(b, k), (this.want[k] || 0) + (d.p ? 1 : -1))); sfx('click'); this.renderPop(b); return; }
    if (d.tr) { const k = d.tr, n = this.want[k] || 0; let done = 0; for (let i = 0; i < n; i++) { if (!g.train.train(b, k)) break; done++; } if (done) { g.ui.toast(bt('trOk', { n: done, u: L(UNITS[k]) })); g.save(); } this.want[k] = null; this.renderPop(b); this.lastHtml = ''; this.render(b); g.ui.update(); return; }
    if (d.un) { g.train.cancel(b, +d.un); this.renderPop(b); g.ui.update(); return; }
    if (d.ar) { const why = g.arms.start(b, d.ar); if (why) { g.ui.toast('🚫 ' + why); sfx('error'); this.renderPop(b); return; } g.ui.toast(wt('started', { n: L(UNITS[d.ar]) })); sfx('build'); this.renderPop(b); this.lastHtml = ''; this.render(b); g.ui.update(); g.save(); return; }
    if (d.wr) { const n = g.arms.buildWall(); if (n) { g.ui.toast(wt('wallOk', { n })); sfx('build'); } else { g.ui.toast(wt('wallNo')); sfx('error'); } this.renderPop(b); g.ui.update(); g.save(); return; }
    if (d.fp) { const why = g.farm.plant(b, d.fp); if (why) { g.ui.toast(why); sfx('error'); return; } g.ui.toast(ft('planted', { n: pn(d.fp) })); sfx('build'); this.pop = null; this.renderPop(b); this.lastHtml = ''; this.render(b); g.save(); return; }
    if (d.fs || d.fe) { const [id, n0] = (d.fs || d.fe).split(':'), n = n0 === 'all' ? g.farm.items[id] || 0 : +n0; if (d.fs) { const gold = g.farm.sell(id, n); if (gold) { g.ui.toast(ft('stSold', { n, p: pn(id), g: gold })); sfx('coin'); } } else { const k = g.farm.eat(id, n); if (k) { g.ui.toast(ft('stAte', { n: k, p: pn(id), f: k * PRODUCTS[id].food })); sfx('coin'); } else { g.ui.toast(ft('foodFull')); sfx('error'); } } this.renderPop(b); g.ui.update(); g.save(); return; }
    if (d.ga === 'set') { g.pickRally = b; this.ui.closeInfo(); g.ui.toast(rt('rallyHow')); sfx('click'); return; }
    if (d.ga === 'go') { if (!g.army.units.length) { g.ui.toast(bt('gaNoArmy')); sfx('error'); return; } g.army.sel && g.army.sel.clear && g.army.sel.clear(); g.toRally(); g.ui.toast(bt('gaSent')); this.ui.closeInfo(); return; }
    if (d.ga === 'off') { b.rally = undefined; g.rallyFlags(); g.save(); this.renderPop(b); sfx('click'); }
  }

  // ---------- the glowing frame + arrow in the 3D world ----------
  glow(b) {
    const g = this.g; if (!this.fx) { if (!b || !g.scene) return; this.fx = this.makeFx(); g.scene.add(this.fx); }
    const fx = this.fx; fx.visible = !!b; if (!b) return; const d = BUILDINGS[b.type], [x, z] = g.bm.center(b), s = d.size * TILE;
    fx.position.set(x, 0, z); fx.userData.frame.scale.set(s * 1.22, s * 1.22, 1); fx.userData.arrow.userData.h = Math.max(4, s * 0.95) + 2.2;
    if (!this.raf) { const tick = () => { this.raf = null; if (!this.fx || !this.fx.visible) return; const k = performance.now() / 1000; fx.userData.frame.material.opacity = 0.65 + 0.35 * Math.sin(k * 4); const a = fx.userData.arrow; a.position.y = a.userData.h + Math.abs(Math.sin(k * 3)) * 0.9; a.rotation.y = k * 1.6; this.raf = requestAnimationFrame(tick); }; this.raf = requestAnimationFrame(tick); }
  }
  makeFx() {
    const grp = new THREE.Group(), cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
    c.shadowColor = '#ffe14a'; c.shadowBlur = 26; c.strokeStyle = '#fff3a0'; c.lineWidth = 14; const r = 34, p = 34, w = 256 - 2 * p;
    c.beginPath(); c.moveTo(p + r, p); c.arcTo(p + w, p, p + w, p + w, r); c.arcTo(p + w, p + w, p, p + w, r); c.arcTo(p, p + w, p, p, r); c.arcTo(p, p, p + w, p, r); c.closePath(); c.stroke(); c.stroke();
    c.globalAlpha = 0.18; c.fillStyle = '#ffe14a'; c.fill();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    frame.rotation.x = -Math.PI / 2; frame.position.y = 0.12; frame.renderOrder = 5; grp.add(frame);
    const arrow = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false }), rim = new THREE.MeshBasicMaterial({ color: '#b07800', toneMapped: false });
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.3, 4), mat); head.rotation.x = Math.PI; head.position.y = 0.65; const stem = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1, 0.55), mat); stem.position.y = 1.75;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.98, 0.25, 4), rim); shade.rotation.x = Math.PI; shade.position.y = 1.32; arrow.add(head, stem, shade); grp.add(arrow);
    grp.userData = { frame, arrow }; return grp;
  }
}
