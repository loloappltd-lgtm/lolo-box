// LOLO WORLDS — Diplomacy (الدبلوماسية). Three things a young king can do with the neighbours:
//  1) Peace treaty: pay gold and the enemy raids on your world stop for a while (the raid timer just waits).
//  2) Neighbours' market: swap resources at fixed fair prices (paid from what you have, limited by storage).
//  3) Friends: shortcuts to the existing alliance and online (visits, gifts, messages) screens.
// Saved: state.camp.truce (seconds of peace left; older saves start without it). Nothing else in saves changes.
import { lang } from './i18n.js';
import { sfx } from './audio.js';

export const TRUCE = { cost: { gold: 40 }, secs: 600 }; // 10 minutes of play without raids
export const TRADES = [
  { id: 'f2g', give: { food: 30 }, get: { gold: 10 } },
  { id: 'w2s', give: { wood: 30 }, get: { stone: 15 } },
  { id: 's2i', give: { stone: 30 }, get: { iron: 10 } },
  { id: 'g2f', give: { gold: 10 }, get: { food: 25 } },
  { id: 'g2w', give: { gold: 10 }, get: { wood: 25 } },
  { id: 'i2g', give: { iron: 10 }, get: { gold: 20 } },
];
const ICON = { gold: '🪙', food: '🍞', wood: '🪵', stone: '🪨', iron: '⛓️' };
const T = {
  ar: { btn: 'الدبلوماسية', title: '🤝 الدبلوماسية', peace: '🕊️ معاهدة سلام', peaceTxt: 'الأعداء مش هيهجموا على عالمك 10 دقايق لعب', sign: 'وقّع المعاهدة', peaceOn: '🕊️ في سلام — فاضل {m}', peaceRaid: 'مينفعش توقّع وفيه هجوم دلوقتي — دافع الأول!', peaceNoRaids: 'لسه مفيش أعداء بيهجموا عليك', signed: '🕊️ اتوقّعت المعاهدة! الأعداء مش هيهجموا 10 دقايق', market: '⚖️ سوق الجيران', marketTxt: 'بدّل مواردك مع الممالك اللي جنبك', swap: 'بدّل', swapped: '⚖️ تم التبديل!', full: 'المخازن مليانة — ابني مخزن', friends: '💌 الأصحاب', ally: 'التحالف', online: 'زيارات وهدايا', need: 'محتاج {c}' },
  en: { btn: 'Diplomacy', title: '🤝 Diplomacy', peace: '🕊️ Peace treaty', peaceTxt: 'Enemies won’t attack your world for 10 minutes of play', sign: 'Sign the treaty', peaceOn: '🕊️ At peace — {m} left', peaceRaid: 'You can’t sign during an attack — defend first!', peaceNoRaids: 'No enemies are attacking you yet', signed: '🕊️ Treaty signed! No attacks for 10 minutes', market: '⚖️ Neighbours’ market', marketTxt: 'Swap resources with the kingdoms next to you', swap: 'Swap', swapped: '⚖️ Swapped!', full: 'Storage is full — build a storehouse', friends: '💌 Friends', ally: 'Alliance', online: 'Visits & gifts', need: 'You need {c}' },
};
export const dt_ = (k, p = {}) => (T[lang()] || T.ar)[k].replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? p[x] : ''));
const cost = (o) => Object.entries(o).map(([k, v]) => `${ICON[k]}${v}`).join(' ');
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class Diplomacy {
  constructor(game) { this.g = game; }
  get st() { return this.g.state.camp || (this.g.state.camp = {}); }
  truceLeft() { return Math.max(0, this.st.truce || 0); }
  tick(dt) { if (this.st.truce > 0) { this.st.truce = Math.max(0, this.st.truce - dt); const e = document.getElementById('dip'); if (e && e.classList.contains('on') && ((this.rt = (this.rt || 0) + dt) > 1)) { this.rt = 0; this.render(); } } }
  // 1) peace treaty
  sign() {
    const E = this.g.enemy, eco = this.g.eco;
    if (E && E.raid) return dt_('peaceRaid'); if (this.truceLeft() > 0) return '';
    if (!eco.spend(TRUCE.cost)) return dt_('need', { c: cost(TRUCE.cost) });
    this.st.truce = TRUCE.secs; if (E && E.warned) E.warned = null; this.g.save(); sfx('coin'); this.g.ui.toast(dt_('signed')); return '';
  }
  // 2) market swap
  swap(id) {
    const o = TRADES.find((x) => x.id === id), eco = this.g.eco; if (!o) return '';
    const [k, v] = Object.entries(o.get)[0];
    if (k !== 'gold' && (this.g.state.res[k] || 0) + v > eco.capacity() + (k === 'food' ? eco.foodCap() : 0)) return dt_('full');
    if (!eco.spend(o.give)) return dt_('need', { c: cost(o.give) });
    eco.add(k, v); this.g.save(); sfx('coin'); this.g.ui.toast(dt_('swapped')); return '';
  }
  el() { let e = document.getElementById('dip'); if (!e) { e = document.createElement('div'); e.id = 'dip'; e.className = 'panel'; document.getElementById('ui').appendChild(e); e.addEventListener('click', (ev) => this.click(ev)); } return e; }
  open() { this.g.ui.closeAll('dip'); this.el().classList.add('on'); this.render(); sfx('click'); }
  close() { const e = document.getElementById('dip'); if (e) e.classList.remove('on'); }
  click(ev) {
    const b = ev.target.closest('button'); if (!b) return; let msg = '';
    if (b.dataset.dx) { this.close(); sfx('click'); return; }
    if (b.dataset.sign) msg = this.sign();
    else if (b.dataset.swap) msg = this.swap(b.dataset.swap);
    else if (b.dataset.go) { this.close(); const t = document.getElementById(b.dataset.go === 'ally' ? 'bAlly' : 'bNet'); if (t) t.click(); return; }
    if (msg) { this.g.ui.toast(msg); sfx('error'); } this.render(); this.g.ui.update();
  }
  render() {
    const left = this.truceLeft(), E = this.g.enemy, raidsOn = E && (this.st.captured || []).length >= 1, res = this.g.state.res;
    const peace = left > 0 ? `<div class="dpeace on">${dt_('peaceOn', { m: mmss(left) })}</div>` : (raidsOn ? `<button class="ok" data-sign="1">${dt_('sign')} · ${cost(TRUCE.cost)}</button>` : `<div class="dpeace">${dt_('peaceNoRaids')}</div>`);
    const market = TRADES.map((o) => { const can = this.g.eco.can(o.give); return `<div class="dtr ${can ? '' : 'no'}"><span>${cost(o.give)}</span><b>${lang() === 'en' ? '➜' : '⬅'}</b><span>${cost(o.get)}</span><button class="ok" data-swap="${o.id}">${dt_('swap')}</button></div>`; }).join('');
    this.el().innerHTML = `<div class="hd"><img class="dico" src="assets/ui/btn_diplomacy.png" alt="" draggable="false" onerror="this.replaceWith('🤝')"> ${dt_('btn')}<button class="x" data-dx="1">✕</button></div>
      <div class="dbody"><section><h3>${dt_('peace')}</h3><p>${dt_('peaceTxt')}</p>${peace}
        <h3>${dt_('friends')}</h3><div class="dfr"><button class="ghost" data-go="ally">🤝 ${dt_('ally')}</button><button class="ghost" data-go="net">🌍 ${dt_('online')}</button></div></section>
        <section><h3>${dt_('market')}</h3><p>${dt_('marketTxt')}</p><div class="dmk">${market}</div></section></div>`;
  }
}
