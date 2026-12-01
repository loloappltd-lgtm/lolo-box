// LOLO WORLDS — the play screen frame (redesign from the owner's barracks picture, Dec 2026). It only moves and dresses
// the existing HUD pieces (same ids and handlers): logo + king card + one resource bar + bell + settings on top; one rail
// of same-size buttons on the left; the mini map and the big buttons on the right in one column that folds into "⋯"
// when the screen is short. New buttons: Home (closes windows, goes back to the castle), Shop (not open yet — it only says
// so, nothing is sold), the bell (the online inbox) and "+" on resources (the existing neighbours' market).
import { lang } from './i18n.js';
import { sfx } from './audio.js';

const TX = {
  ar: { home: 'الرئيسية', shop: 'المتجر', shopSoon: '🛒 المتجر لسه مقفول — قريبًا', bell: 'الإشعارات', bellOff: '🔔 الإشعارات بتوصل لما تكون أونلاين', more: 'المزيد', less: 'أقل' },
  en: { home: 'Home', shop: 'Shop', shopSoon: '🛒 The shop is not open yet — coming soon', bell: 'Notifications', bellOff: '🔔 Notifications arrive when you are online', more: 'More', less: 'Less' },
};
const ht = (k) => (TX[lang()] || TX.ar)[k];
const RCOL = ['bCamp', 'bNet', 'bRealm', 'bAlly', 'bWar', 'bWorlds', 'bDip'];

export function hudLayout(ui) {
  const $ = (s) => document.querySelector(s), g = ui.g, top = $('#top'); if (!top || top.dataset.hud) return; top.dataset.hud = '1'; document.getElementById('ui').classList.add('hud2');
  // top bar: logo · king · population/happiness · resources (+) · bell · settings
  const logo = document.createElement('img'); logo.id = 'hLogo'; logo.src = 'assets/warmap/logo.png'; logo.alt = ''; logo.draggable = false; top.prepend(logo);
  const king = $('#king'); if (king) top.insertBefore(king, logo.nextSibling); const ks = $('#kstat'); if (ks && king) king.after(ks);
  const gems = $('#king .res.gems'); if (gems) $('#res').appendChild(gems);
  for (const r of document.querySelectorAll('#res .res')) { if (r.classList.contains('gems')) continue; const p = document.createElement('button'); p.className = 'rplus'; p.textContent = '+'; p.setAttribute('aria-label', '+'); p.onclick = (e) => { e.stopPropagation(); sfx('click'); if (g.dip) g.dip.open(); }; r.appendChild(p); }
  const tr = document.createElement('div'); tr.id = 'tR'; tr.innerHTML = `<button id="bBell" aria-label="${ht('bell')}"><img src="assets/ui/hud/bell.png" alt="🔔" draggable="false"><em></em></button>`; top.appendChild(tr); const set = $('#bSet'); if (set) tr.appendChild(set);
  $('#bBell').onclick = () => { if (!(g.net && g.net.me)) { ui.toast(ht('bellOff')); sfx('click'); return; } ui.nt = 'inbox'; ui.toggle('net', () => ui.renderNet('inbox')); };
  setInterval(() => { const n = +(($('#netBadge') || {}).textContent || 0), e = $('#bBell em'); if (e) { e.textContent = n || ''; e.style.display = n ? 'grid' : 'none'; } }, 1500);
  // left rail: Home first, Shop last
  const side = $('#side');
  const home = document.createElement('button'); home.id = 'bMain'; home.className = 'act-btn'; home.innerHTML = `<img class="bimg" src="assets/ui/hud/home.png" alt="" draggable="false"><i class="bemo">🏠</i><small>${ht('home')}</small>`; side.prepend(home);
  home.onclick = () => { ui.closeAll(); ui.closeInfo(); for (const id of ['warp', 'dip', 'worldsp', 'realm', 'ally']) { const e = document.getElementById(id); if (e) e.classList.remove('on'); } if (g.armyMode) { const a = $('#bArmy'); if (a) a.click(); } if (g.focusCastle) g.focusCastle(); sfx('click'); };
  const shop = document.createElement('button'); shop.id = 'bShop'; shop.className = 'act-btn'; shop.innerHTML = `<img class="bimg" src="assets/ui/hud/shop.png" alt="" draggable="false"><i class="bemo">🛒</i><small>${ht('shop')}</small>`; side.appendChild(shop);
  shop.onclick = () => { ui.toast(ht('shopSoon')); sfx('click'); };
  for (const b of side.querySelectorAll('.bimg')) b.addEventListener('error', () => b.parentNode.classList.add('noimg'));
  // right column under the mini map
  const col = document.createElement('div'); col.id = 'rcol'; const mini = $('#mini'); mini.after(col);
  for (const id of RCOL) { const b = document.getElementById(id); if (b) col.appendChild(b); }
  const more = document.createElement('button'); more.id = 'rMore'; more.innerHTML = `<b>⋯</b><small>${ht('more')}</small>`; col.appendChild(more);
  more.onclick = () => { col.classList.toggle('open'); more.querySelector('small').textContent = col.classList.contains('open') ? ht('less') : ht('more'); sfx('click'); fit(); };
  const fit = () => {
    const bs = [...col.children].filter((b) => b !== more), vis = bs.filter((b) => { b.classList.remove('fold'); return getComputedStyle(b).display !== 'none'; });
    const build = $('#bBuild'), r = col.getBoundingClientRect(), info = document.querySelector('#info.on .bp'), bottom = Math.min(build ? build.getBoundingClientRect().top : innerHeight, info ? info.getBoundingClientRect().top : innerHeight) - 8, gap = 6, h = (vis[0] ? vis[0].getBoundingClientRect().height : 40) + gap;
    const room = Math.max(1, Math.floor((bottom - r.top + gap) / h)); if (col.classList.contains('open') || vis.length <= room) { more.style.display = vis.length > room ? '' : 'none'; return; }
    more.style.display = ''; vis.forEach((b, k) => { if (k >= room - 1) b.classList.add('fold'); });
  };
  ui.hudFit = fit; addEventListener('resize', () => setTimeout(fit, 50)); setTimeout(fit, 60); setInterval(fit, 3000);
}
