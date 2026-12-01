// LOLO WORLDS — Build menu (redesign from the owner's picture, Dec 2026). Title ribbon, one row of category tabs, the
// prince-and-dragon picture, and one card per building (picture, name, real cost and time from data/buildings.js,
// an ⓘ button and a Build button). Build only checks (lock level, resources, how many are allowed) and then starts the
// game's existing placing mode (game.startPlace): the see-through model is green on good ground and red on bad ground,
// ✓ / ✕ confirm or cancel, and the resources are taken once, by BuildingManager.place, only when the child confirms.
import { BUILDINGS, BUILD_CATS } from './data/buildings.js';
import { RESOURCES } from './data/resources.js';
import { lang, L, t } from './i18n.js';
import { thumb } from './thumbs.js';
import { sfx } from './audio.js';

const TX = {
  ar: { title: 'قائمة البناء', build: 'بناء', sec: 'ث', lock: '🔒 بيتفتح من المستوى {n}', soon: '⏳ قريبًا', max: 'وصلت للعدد الأقصى ({n})', need: 'محتاج كمان: {m}', info: 'معلومات',
    i_job: 'بيعمل إيه', i_eff: 'تأثيره على مملكتك', i_req: 'المطلوب عشان تبنيه', i_open: 'شرط الفتح', i_have: 'عندك منه', i_none: 'لسه مبنتش منه', i_lv: 'أعلى مستوى عندك: {a} من {b}', i_ground: 'بيتبني على: {g}', i_free: 'مفتوح من الأول', i_size: 'المساحة: {n}×{n} مربعات', i_time: '⏱️ وقت البناء: {s} ثانية', i_max: 'أقصى عدد: {n}', close: 'إغلاق',
    g_sand: 'رمل', g_grass: 'عشب', g_gravel: 'حصى', g_water: 'مية', g_soil: 'تربة' },
  en: { title: 'Build menu', build: 'Build', sec: 's', lock: '🔒 Unlocks at level {n}', soon: '⏳ Coming soon', max: 'You have the most allowed ({n})', need: 'You still need: {m}', info: 'Info',
    i_job: 'What it does', i_eff: 'What it gives your kingdom', i_req: 'What you need to build it', i_open: 'Unlocks', i_have: 'You have', i_none: 'You have none yet', i_lv: 'Your top level: {a} of {b}', i_ground: 'Built on: {g}', i_free: 'Open from the start', i_size: 'Size: {n}×{n} tiles', i_time: '⏱️ Build time: {s} seconds', i_max: 'Most allowed: {n}', close: 'Close',
    g_sand: 'sand', g_grass: 'grass', g_gravel: 'gravel', g_water: 'water', g_soil: 'soil' },
};
export const mt = (k, p = {}) => ((TX[lang()] || TX.ar)[k] || k).replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? p[x] : ''));
const ICON = Object.fromEntries(RESOURCES.map((r) => [r.id, r.i]));
const TAB_PIC = { homes: 1, farms: 1, city: 1, industry: 1, storage: 1, defense: 1, military: 1 };
const A = 'assets/ui/buildmenu/';

export class BuildMenu {
  constructor(ui) { this.ui = ui; this.scroll = {}; }
  get g() { return this.ui.g; }
  skeleton() {
    const m = document.getElementById('menu'); if (m.dataset.bm) return m; m.dataset.bm = '1'; m.classList.add('bm2');
    m.innerHTML = `<div class="bmt"><img src="${A}title.png" alt="" draggable="false"><b></b></div><button class="bmx" aria-label="✕"><img src="assets/warmap/close.png" alt="✕" draggable="false"></button>
      <div class="tabs">${BUILD_CATS.map((c) => `<button class="tab" data-cat="${c.id}">${TAB_PIC[c.id] ? `<img src="${A}t_${c.id}.png" alt="" draggable="false">` : `<i>${c.i}</i>`}<span>${L(c)}</span></button>`).join('')}</div>
      <div class="bmbody"><img class="bmill" src="${A}illu.jpg" alt="" draggable="false"><div class="cards"></div></div>`;
    m.querySelector('.bmx').onclick = () => { m.classList.remove('on'); sfx('click'); };
    m.addEventListener('click', (e) => this.click(e));
    m.querySelector('.cards').addEventListener('scroll', (e) => { if (this.cat) this.scroll[this.cat] = e.target.scrollLeft; }, { passive: true });
    return m;
  }
  why(id) {
    const d = BUILDINGS[id], g = this.g, lvl = g.state ? g.state.level || 1 : 1;
    if (d.lvl && lvl < d.lvl) return mt('lock', { n: d.lvl });
    if (d.max && g.state.buildings.filter((b) => b.type === id).length >= d.max) return mt('max', { n: d.max });
    if (g.eco && !g.eco.can(d.cost)) return mt('need', { m: g.eco.missing(d.cost) });
    return '';
  }
  show(id) {
    const m = this.skeleton(), c = BUILD_CATS.find((x) => x.id === id) || BUILD_CATS[0], g = this.g, lvl = g.state ? g.state.level || 1 : 1, res = (g.state && g.state.res) || {};
    if (this.cat && this.cat !== c.id) this.scroll[this.cat] = m.querySelector('.cards').scrollLeft;
    m.querySelector('.bmt b').textContent = mt('title');
    m.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('on', b.dataset.cat === c.id));
    const cards = c.items.map((bid) => { const d = BUILDINGS[bid], lock = d.lvl && lvl < d.lvl, full = d.max && g.state.buildings.filter((b) => b.type === bid).length >= d.max, pic = thumb(bid, g.renderer, () => { if (this.cat === c.id && m.classList.contains('on')) this.show(c.id); });
      const cost = Object.entries(d.cost || {}).map(([k, v]) => `<span class="${(res[k] || 0) < v ? 'lack' : ''}"><i>${ICON[k] || k}</i><b>${v}</b></span>`).join('');
      return `<div class="bcd${lock ? ' lock' : ''}${full ? ' full' : ''}" data-id="${bid}"><button class="bci" data-binfo="${bid}" aria-label="${mt('info')}">i</button><div class="bcp">${pic ? `<img src="${pic}" alt="" draggable="false">` : `<i>${d.i}</i>`}${lock ? '<s class="bclk">🔒</s>' : ''}</div><b class="bcn">${L(d)}</b>
        <div class="bcc">${cost}</div><div class="bct">⏱️ ${d.time} ${mt('sec')}</div>${lock ? `<div class="bcl">${mt('lock', { n: d.lvl })}</div>` : full ? `<div class="bcl">${mt('max', { n: d.max })}</div>` : `<button class="bcb" data-bb="${bid}"><i>🔨</i>${mt('build')}</button>`}</div>`; }).join('')
      + (c.soon || []).map(([i, n, en]) => `<div class="bcd soon"><div class="bcp"><i>${i}</i></div><b class="bcn">${lang() === 'en' ? en : n}</b><div class="bcl">${mt('soon')}</div></div>`).join('');
    const box = m.querySelector('.cards'); box.innerHTML = cards; this.cat = c.id; this.ui.cat = c.id; box.scrollLeft = this.scroll[c.id] || 0;
  }
  click(e) {
    const bb = e.target.closest('[data-bb]'), bi = e.target.closest('[data-binfo]'), g = this.g;
    const tb = e.target.closest('[data-cat]'); if (tb) { this.show(tb.dataset.cat); sfx('click'); return; }
    if (bi) { e.stopPropagation(); this.info(bi.dataset.binfo); sfx('click'); return; }
    if (bb) { e.stopPropagation(); const id = bb.dataset.bb, why = this.why(id); if (why) { this.ui.toast('🚫 ' + why); sfx('error'); return; } document.getElementById('menu').classList.remove('on'); g.startPlace(id); }
  }
  info(id) {
    const d = BUILDINGS[id], g = this.g, mine = g.state.buildings.filter((b) => b.type === id), top = mine.reduce((n, b) => Math.max(n, b.level || 1), 0);
    let e = document.getElementById('bminfo'); if (!e) { e = document.createElement('div'); e.id = 'bminfo'; e.className = 'modal'; document.getElementById('ui').appendChild(e); e.addEventListener('click', (ev) => { if (ev.target === e || ev.target.closest('[data-mx]')) { e.classList.remove('on'); sfx('click'); } }); }
    const eff = this.ui.bp ? this.ui.bp.rows({ type: id }, 1) : [], cost = Object.entries(d.cost || {}).map(([k, v]) => `<span class="bc${(g.state.res[k] || 0) < v ? ' no' : ''}"><i>${ICON[k] || k}</i><b>${v}</b></span>`).join('');
    const ground = (d.ground || []).map((x) => mt('g_' + x)).join('، ');
    e.innerHTML = `<div class="bcard"><div class="bch"><b>${d.i} ${L(d)}</b><button class="x" data-mx="1">✕</button></div><div class="bcb">
      <h4>${mt('i_job')}</h4><p>${L(d, 'desc')}</p>${eff.length ? `<h4>${mt('i_eff')}</h4><ul class="blist">${eff.map((r) => `<li>${r}</li>`).join('')}</ul>` : ''}
      <h4>${mt('i_req')}</h4><div class="bcost">${cost}</div><p class="bsub">${mt('i_time', { s: d.time })} · ${mt('i_size', { n: d.size })}${ground ? ' · ' + mt('i_ground', { g: ground }) : ''}${d.max ? ' · ' + mt('i_max', { n: d.max }) : ''}</p>
      <h4>${mt('i_open')}</h4><p>${d.lvl ? mt('lock', { n: d.lvl }) : mt('i_free')}</p>
      <h4>${mt('i_have')}</h4><p>${mine.length ? `${mine.length} · ${mt('i_lv', { a: top, b: d.maxLevel || 1 })}` : mt('i_none')}</p></div></div>`;
    e.classList.add('on');
  }
}
