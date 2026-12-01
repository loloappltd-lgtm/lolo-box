// LOLO WORLDS — War Map screen: the 10 castles, roads, marching armies, the chosen castle and the war news.
import { WAR_CASTLES, ROADS, castleById, armyCap, tributeOf, RULES } from './war.js';
import { UNIT_ORDER } from './data/units.js';
import { UNITS } from './data/units.js';
import { lang } from './i18n.js';
import { kingdomName } from './data/social.js';
import { portrait } from './portraits.js';
import { sfx } from './audio.js';
import { lw } from './livewar.js';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const T = {
  ar: { btn: 'الحرب', title: '⚔️ خريطة الحرب', hint: '10 قلاع على خريطة واحدة. القلاع الحمرا بيلعبها الكمبيوتر — بتكبر وبتحارب بعض وممكن تهجم عليك.', you: 'إنت', bot: '🤖 الكمبيوتر', mine: '🔵 بتاعتك', lv: 'مستوى {l}', power: '⚔️ القوة {p}', army: 'الجيش', attack: '⚔️ هاجم القلعة', yours: 'القلعة دي بتاعتك — بتدفعلك جزية كل 10 دقايق', tribute: 'الجزية', collect: '💰 خد الجزية', nothing: 'مفيش جزية دلوقتي', got: '💰 خدت الجزية: {r}', marching: '🚶 جيش {a} ماشي على {b}', coming: '⚔️ جيش {a} جاي يهاجم قلعتك! هيوصل بعد {s} ثانية', news: '📜 أخبار الحرب', noNews: 'لسه مفيش أخبار', shield: '🛡️ محمية لحد {h}', meCastle: 'دي قلعتك ومملكتك. جيشك: {n} عسكري', lowLevel: 'الكمبيوتر بيبدأ يهجم عليك من المستوى 2', arrive: 'يوصل بعد {s} ث',
    n_botWin: '{a} كسبت معركة على {d}', n_botLose: '{d} صدّت هجوم {a}', n_meWin: '🏆 إنت أخدت {c}!', n_meLose: '😅 {c} صدّت هجومك', n_lostCastle: '😢 {by} أخدت منك {c}', n_heldCastle: '🛡️ {c} صدّت هجوم {by}', n_meHeld: '🏆 صدّيت هجوم {by} على قلعتك', n_meRaided: '{by} هجموا ومشيوا' },
  en: { btn: 'War', title: '⚔️ War Map', hint: '10 castles on one map. Red castles are played by the computer — they grow, fight each other and may attack you.', you: 'You', bot: '🤖 Computer', mine: '🔵 Yours', lv: 'Level {l}', power: '⚔️ Power {p}', army: 'Army', attack: '⚔️ Attack the castle', yours: 'This castle is yours — it pays you tribute every 10 minutes', tribute: 'Tribute', collect: '💰 Collect tribute', nothing: 'No tribute yet', got: '💰 Tribute collected: {r}', marching: '🚶 {a} army marching on {b}', coming: '⚔️ {a} army is coming to attack your castle! Arrives in {s} s', news: '📜 War news', noNews: 'No news yet', shield: '🛡️ Protected until {h}', meCastle: 'Your castle and kingdom. Your army: {n} soldiers', lowLevel: 'The computer starts attacking you from level 2', arrive: 'arrives in {s} s',
    n_botWin: '{a} won a battle at {d}', n_botLose: '{d} held off {a}', n_meWin: '🏆 You took {c}!', n_meLose: '😅 {c} held off your attack', n_lostCastle: '😢 {by} took {c} from you', n_heldCastle: '🛡️ {c} held off {by}', n_meHeld: '🏆 You held off {by} at your castle', n_meRaided: '{by} came and left' },
};
export const wr = (k, p = {}) => (T[lang()] || T.ar)[k].replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? p[x] : ''));
const nm = (id) => { const c = castleById(id); return c ? (lang() === 'en' ? c.en : c.n) : id; };
const ico = { gold: '🪙', food: '🍞', wood: '🪵', stone: '🪨', iron: '⛓️' };
const resTxt = (r) => Object.entries(r).map(([k, v]) => `${ico[k]}${v}`).join(' ');
const hhmm = (t) => new Date(t).toLocaleTimeString(lang() === 'en' ? 'en-GB' : 'ar-EG', { hour: '2-digit', minute: '2-digit' });

export class WarUI {
  constructor(game) { this.g = game; this.sel = 'me'; }
  get W() { return this.g.war; }
  el() { let e = document.getElementById('warp'); if (!e) { e = document.createElement('div'); e.id = 'warp'; e.className = 'panel'; document.getElementById('ui').appendChild(e); e.addEventListener('click', (ev) => this.click(ev)); } return e; }
  open() { this.g.ui.closeAll('warp'); this.el().classList.add('on'); this.render(); sfx('click'); }
  close() { const e = document.getElementById('warp'); if (e) e.classList.remove('on'); }
  isOpen() { const e = document.getElementById('warp'); return !!(e && e.classList.contains('on')); }
  click(ev) {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.wx) { this.close(); sfx('click'); return; }
    if (b.dataset.c) { this.sel = b.dataset.c; this.render(); sfx('click'); return; }
    if (b.dataset.live) { const L = this.g.live, o = L && L.byCastle()[b.dataset.live]; if (o) L.challenge(o.id, o.name); return; }
    if (b.dataset.attack) { this.g.goWar(b.dataset.attack); return; }
    if (b.dataset.collect) { const r = this.W.collect(); if (!Object.keys(r).length) { this.g.ui.toast(wr('nothing')); sfx('error'); return; } for (const k in r) this.g.eco.add(k, r[k]); this.g.ui.toast(wr('got', { r: resTxt(r) })); sfx('coin'); this.g.save(); this.g.ui.update(); this.render(); }
  }
  // the moving armies only (called every second while the screen is open)
  moveMarches() { const now = Date.now(); for (const m of this.W.w.marches) { const e = document.querySelector(`#warp [data-m="${m.id}"]`); if (!e) { this.render(); return; } const a = castleById(m.from).at, b = castleById(m.to).at, k = Math.min(1, (now - m.at) / (m.arrive - m.at)); e.style.left = (a[0] + (b[0] - a[0]) * k) + '%'; e.style.top = (a[1] + (b[1] - a[1]) * k) / 0.7 + '%'; } if (this.W.w.marches.length !== document.querySelectorAll('#warp [data-m]').length) this.render(); }
  render() {
    const W = this.W, w = W.w, now = Date.now(), sel = castleById(this.sel) || WAR_CASTLES[0], en = lang() === 'en', P = this.g.live ? this.g.live.byCastle() : {}, np = Object.keys(P).length;
    const roads = ROADS.map(([a, b]) => { const A = castleById(a).at, B = castleById(b).at; return `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/>`; }).join('');
    const nodes = WAR_CASTLES.map((c) => { const p = P[c.id]; if (p) return `<button class="wcs ply ${p.online ? 'live' : ''} ${c.id === sel.id ? 'sel' : ''}" data-c="${c.id}" style="left:${c.at[0]}%;top:${c.at[1] / 0.7}%"><i>👤</i><b>${esc(kingdomName(p.name, lang()))}</b><small>${p.online ? '🟢 ' : ''}${wr('lv', { l: p.level || 1 })}</small></button>`; const x = c.id === 'me' ? null : W.bot(c.id), own = c.id === 'me' ? 'me' : x.owner === 'me' ? 'mine' : 'bot', lv = c.id === 'me' ? this.g.state.level : x.lv;
      return `<button class="wcs ${own} ${c.id === sel.id ? 'sel' : ''}" data-c="${c.id}" style="left:${c.at[0]}%;top:${c.at[1] / 0.7}%"><i>${c.i}</i><b>${nm(c.id)}</b><small>${wr('lv', { l: lv })}</small></button>`; }).join('');
    const marches = w.marches.map((m) => { const a = castleById(m.from).at, b = castleById(m.to).at, k = Math.min(1, (now - m.at) / (m.arrive - m.at)); return `<span class="wmarch ${m.to === 'me' ? 'tome' : ''}" data-m="${m.id}" style="left:${a[0] + (b[0] - a[0]) * k}%;top:${(a[1] + (b[1] - a[1]) * k) / 0.7}%" title="${nm(m.from)} → ${nm(m.to)}">⚔️</span>`; }).join('');
    let det = '';
    if (sel.id === 'me') { det = `<h3>${sel.i} ${nm('me')}</h3><p>${wr('meCastle', { n: this.g.army ? this.g.army.units.length : 0 })}</p><p class="pw">${wr('power', { p: Math.round(W.power('me')) })}</p>${this.g.state.level < 2 ? `<p class="note">${wr('lowLevel')}</p>` : ''}`;
      const due = W.dueTotal(); if (due) det += `<button class="ok" data-collect="1">${wr('collect')} ×${due}</button>`; }
    else if (P[sel.id]) { const p = P[sel.id]; det = `<h3>👤 ${esc(kingdomName(p.name, lang()))}</h3><p class="own">${lw('player')} · ${wr('lv', { l: p.level || 1 })}</p><p class="pw">${lw('power', { p: Math.round(p.power || 0) })}</p><p>${p.busy ? lw('busy') : p.online ? lw('online') : lw('offline')}</p>${p.online && !p.busy ? `<button class="ok" data-live="${sel.id}">${lw('ask')}</button>` : ''}`; }
    else { const x = W.bot(sel.id), list = UNIT_ORDER.filter((k) => x.army[k]).map((k) => `<span><img src="${portrait(k)}" alt="">×${x.army[k]}</span>`).join('') || '—';
      det = `<h3>${sel.i} ${nm(sel.id)}</h3><p class="own">${x.owner === 'me' ? wr('mine') : wr('bot')} · ${wr('lv', { l: x.lv })}</p>`;
      if (x.owner === 'me') det += `<p>${wr('yours')}</p><p class="pw">${wr('tribute')}: ${resTxt(tributeOf(x.lv))}</p>${x.due ? `<button class="ok" data-collect="1">${wr('collect')} ×${x.due}</button>` : ''}`;
      else det += `<p class="pw">${wr('power', { p: Math.round(W.power(sel.id) + x.lv * 6) })}</p><div class="warmy">${wr('army')}: ${list} <small>(${Object.values(x.army).reduce((a, b) => a + b, 0)}/${armyCap(x.lv)})</small></div>${x.shieldUntil > now ? `<p class="note">${wr('shield', { h: hhmm(x.shieldUntil) })}</p>` : ''}<button class="ok" data-attack="${sel.id}">${wr('attack')}</button>`; }
    const coming = w.marches.filter((m) => m.to === 'me').map((m) => `<li class="warn">${wr('coming', { a: nm(m.from), s: Math.max(0, Math.ceil((m.arrive - now) / 1000)) })}</li>`).join('');
    const news = w.log.slice(0, 6).map((x) => `<li>${wr('n_' + x.k, { a: nm(x.a), d: nm(x.d), c: nm(x.c), by: nm(x.by) })} · <small>${hhmm(x.at)}</small></li>`).join('');
    this.el().innerHTML = `<div class="hd">${wr('title')}<button class="x" data-wx="1">✕</button></div>
      <div class="wbody2"><div class="wmap"><svg viewBox="0 0 100 70" preserveAspectRatio="none"><path class="river" d="M0,30 C20,26 30,48 50,44 S80,24 100,30"/><g class="roads">${roads}</g></svg>${nodes}${marches}</div>
      <div class="wside"><div class="wdet">${det}</div><div class="wnews"><b>${wr('news')}</b><ul>${coming}${news || (coming ? '' : `<li class="none">${wr('noNews')}</li>`)}</ul></div></div></div><p class="whint">${np ? lw('players', { n: np }) + ' · ' : ''}${wr('hint')}</p>`;
  }
}
