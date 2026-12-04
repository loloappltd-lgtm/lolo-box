// LOLO WORLDS — the worlds screen: the 21 worlds, each with its hero and its tool. A world opens at its level
// (one new world with every level). Display only: reads the player's level, changes nothing in the game or saves.
// Which worlds the player has already looked at is kept on this device only (for the "new" mark).
import { WORLDS, worldPic, worldsOpen } from './data/worlds.js';
import { lang } from './i18n.js';
import { sfx } from './audio.js';

const T = {
  ar: { title: '🌍 عوالم ممالك لولو', btn: 'العوالم', open: 'مفتوح', lock: '🔒 المستوى {l}', hero: 'بطل العالم', tool: 'أداة العالم', soon: 'قريبًا تقدر تدخل العالم ده وتلعب فيه مع بطله', locked: 'العالم ده بيتفتح لما توصل للمستوى {l}', got: '{o} من {a} عالم مفتوح', newW: '🌍 عالم جديد اتفتح: {n}' },
  en: { title: '🌍 Lolo Kingdoms worlds', btn: 'Worlds', open: 'Open', lock: '🔒 Level {l}', hero: 'World hero', tool: 'World tool', soon: 'Soon you can enter this world and play with its hero', locked: 'This world opens at level {l}', got: '{o} of {a} worlds open', newW: '🌍 New world unlocked: {n}' },
};
export const wt = (k, p = {}) => (T[lang()] || T.ar)[k].replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? p[x] : ''));
const N = (o) => (lang() === 'en' ? o.en : o.n);
const KEY = 'lolo_worlds_seen';
const seen = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { return new Set(); } };
const markSeen = (ids) => { try { const s = seen(); ids.forEach((i) => s.add(i)); localStorage.setItem(KEY, JSON.stringify([...s])); } catch (e) {} };

export class WorldsUI {
  constructor(game) { this.g = game; this.sel = null; }
  level() { return (this.g.state && this.g.state.level) || 1; }
  el() { let e = document.getElementById('worldsp'); if (!e) { e = document.createElement('div'); e.id = 'worldsp'; e.className = 'panel'; document.getElementById('ui').appendChild(e); e.addEventListener('click', (ev) => this.click(ev)); } return e; }
  newCount() { const s = seen(); return worldsOpen(this.level()).filter((w) => !s.has(w.id)).length; }
  badge() { const b = document.getElementById('worldsBadge'); if (!b) return; const n = this.newCount(); b.textContent = n || ''; b.style.display = n ? 'grid' : 'none'; }
  open() { this.g.ui.closeAll('worldsp'); const open = worldsOpen(this.level()); if (!this.sel) this.sel = (open[open.length - 1] || WORLDS[0]).id; this.el().classList.add('on'); this.render(); sfx('click'); }
  close() { const e = document.getElementById('worldsp'); if (e) e.classList.remove('on'); }
  click(ev) {
    if (ev.target.closest('[data-wx]')) { this.close(); sfx('click'); return; }
    const c = ev.target.closest('[data-w]'); if (c) { this.sel = c.dataset.w; this.render(); sfx('click'); }
  }
  render() {
    const lv = this.level(), open = new Set(worldsOpen(lv).map((w) => w.id)), w = WORLDS.find((x) => x.id === this.sel) || WORLDS[0], isOpen = open.has(w.id), s = seen();
    const grid = WORLDS.map((x) => { const o = open.has(x.id); return `<button class="wc ${o ? 'o' : 'l'} ${x.id === w.id ? 'sel' : ''}" data-w="${x.id}"><span class="wi" style="background-image:url(${worldPic(x.id, 'world')})"></span><b>${N(x)}</b><small>${o ? (s.has(x.id) ? '' : '<em class="nw">NEW</em>') : wt('lock', { l: x.lvl })}</small></button>`; }).join('');
    const det = `<div class="wd ${isOpen ? '' : 'locked'}">
      <div class="wart" style="background-image:url(${worldPic(w.id, 'world')})"><span class="wname">${N(w)}</span>${isOpen ? '' : `<span class="wlock">🔒</span>`}</div>
      <div class="wrow">
        <div class="whero"><img src="${worldPic(w.id, 'hero')}" alt="" draggable="false" onerror="this.style.visibility='hidden'"><div><small>${wt('hero')}</small><b>${N(w.hero)}</b><p>${lang() === 'en' ? w.hero.dEn : w.hero.d}</p></div></div>
        <div class="wtool"><img src="${worldPic(w.id, 'tool')}" alt="" draggable="false" onerror="this.style.visibility='hidden'"><div><small>${wt('tool')}</small><b>${N(w.tool)}</b></div></div>
      </div>
      <p class="wnote">${isOpen ? wt('soon') : wt('locked', { l: w.lvl })}</p></div>`;
    this.el().innerHTML = `<div class="hd">${wt('title')} <small class="wcount">${wt('got', { o: open.size, a: WORLDS.length })}</small><button class="x" data-wx="1">✕</button></div><div class="wbody"><div class="wgrid">${grid}</div>${det}</div>`;
    if (isOpen) markSeen([w.id]); this.badge();
  }
}
