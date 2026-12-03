// LOLO KINGDOMS — UIManager: king + level bar, resource bar, mini map, side buttons (army / map / missions / castle /
// achievements), settings, build menu with categories, placement confirm, building panel, missions, achievements,
// level-up card, toasts, start screen. All texts go through i18n (Arabic / English).
import { wr } from './war-ui.js';
import { rt } from './rally-text.js';
import { dt_ } from './diplomacy.js';
import { strikesOpen, STRIKES } from './strikes.js';
import { wt } from './worlds-ui.js';
import { worldAt } from './data/worlds.js';
import { voice } from './voice.js';
import { BuildingPanel } from './bsel.js';
import { hudLayout } from './hud.js';
import { BuildMenu } from './buildmenu.js';
import { portrait } from './portraits.js';
import { RESOURCES } from './data/resources.js';
import { startResIcons } from './res-icons.js';
import { BUILDINGS, BUILD_CATS, upgradeCost, levelMul } from './data/buildings.js';
import { MISSIONS } from './data/missions.js';
import { ACHIEVEMENTS } from './data/achievements.js';
import { UNITS, UNIT_ORDER, isReady } from './data/units.js';
import { BUILDINGS as BD } from './data/buildings.js';
import { NAME_A, NAME_B, EMOTES, GIFT_RES, kingdomName } from './data/social.js';
const lootLine = (o) => Object.entries(o || {}).map(([k, n]) => n + ' ' + ({ food: '🍞', wood: '🪵', stone: '🪨', gold: '🪙', iron: '⛓️' })[k]).join(' ') || '—';
import { N, T } from './world.js';
import { TERRITORIES, CAMP } from './data/campaign.js';
import { t, L, lang, setLang } from './i18n.js';
import { settings, saveSettings, sfx, music } from './audio.js';

const $ = (s) => document.querySelector(s);
const costTxt = (c) => Object.entries(c || {}).map(([k, v]) => `${RESOURCES.find((r) => r.id === k).i} ${v}`).join('  ');
const MAPC = { sand: '#f0d49a', grass: '#8fcf5a', water: '#3fb6e8', rock: '#8f8a82', tree: '#3f8f3f', gravel: '#cdb796' };
// original cartoon king (kid with a crown), drawn as SVG so it stays sharp on every screen
export const KING_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#f2a900"/></linearGradient></defs>
<circle cx="50" cy="54" r="44" fill="#7a3fe0"/><path d="M14 92c6-18 20-26 36-26s30 8 36 26z" fill="#2f6fd6"/><path d="M38 70l12 10 12-10" fill="#fff"/>
<ellipse cx="50" cy="52" rx="22" ry="23" fill="#f6c7a1"/><path d="M28 46c2-12 12-18 22-18s20 6 22 18c-6-4-14-6-22-6s-16 2-22 6z" fill="#5a3418"/>
<circle cx="41" cy="54" r="3.4" fill="#2a1f5c"/><circle cx="59" cy="54" r="3.4" fill="#2a1f5c"/><circle cx="42.2" cy="52.8" r="1.1" fill="#fff"/><circle cx="60.2" cy="52.8" r="1.1" fill="#fff"/>
<path d="M42 64q8 7 16 0" stroke="#b5462f" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="35" cy="61" r="3.5" fill="#ff9aa8" opacity=".6"/><circle cx="65" cy="61" r="3.5" fill="#ff9aa8" opacity=".6"/>
<path d="M27 36l7-20 9 12 7-16 7 16 9-12 7 20z" fill="url(#kg)" stroke="#c98f12" stroke-width="2" stroke-linejoin="round"/><circle cx="50" cy="28" r="4" fill="#ff5fa8"/><circle cx="36" cy="31" r="2.6" fill="#2fc4ff"/><circle cx="64" cy="31" r="2.6" fill="#36e07a"/></svg>`;

export class UIManager {
  constructor(game) { this.g = game; this.bp = new BuildingPanel(this); this.bmenu = new BuildMenu(this); this.build(); }
  build() {
    const old = $('#ui'); if (old) old.remove(); this.lastInfo = this.lastMis = this.lastAch = null; this.mapBg = null;
    const root = document.createElement('div'); root.id = 'ui'; root.setAttribute('dir', lang() === 'ar' ? 'rtl' : 'ltr');
    root.innerHTML = `
      <div id="top"><div id="res">${RESOURCES.map((r) => `<div class="res" data-r="${r.id}"><i>${r.i}</i><div><b>0</b><small></small></div></div>`).join('')}</div>
        <div id="kstat"><div class="res" data-r="pop"><i>👥</i><div><b>0</b><small>${t('pop')}</small></div></div><div class="res" data-r="happy"><i>😊</i><div><b>0</b><small>${t('happy')}</small></div></div></div>
        <div id="king"><div class="av"><img class="kimg" src="assets/ui/king_portrait.png" alt="" draggable="false" onerror="this.parentNode.classList.add('noimg')">${KING_SVG}</div><div class="lv"><b id="lvT"><span class="lvw">${t('level')}</span> <span class="lvb"><img src="assets/ui/level_badge.png" alt="" draggable="false" onerror="this.parentNode.classList.add('noimg')"><em id="lvN">1</em></span></b><div class="xb"><img class="xbf" src="assets/ui/xp_bar.png" alt="" draggable="false" onerror="this.parentNode.classList.add('noimg')"><span class="xtr"><i id="xpB"></i></span></div><small id="xpT">0/0</small></div><div class="res gems" data-r="gems"><i><img class="gemi" src="assets/resources/res_gems.png" alt="💎" draggable="false" onerror="this.replaceWith('💎')"></i><div><b>0</b><small>${t('gems')}</small></div></div></div></div>
      <div id="cap"></div>
      <div id="side"><button id="bArmy" class="act-btn"><img class="bimg" src="assets/ui/btn_army.png" alt="" draggable="false"><i class="bemo">⚔️</i><small>${t('army')}</small></button><button id="bMap" class="act-btn on"><img class="bimg" src="assets/ui/btn_map.png" alt="" draggable="false"><i class="bemo">🗺️</i><small>${t('map')}</small></button><button id="bMis" class="act-btn"><img class="bimg" src="assets/ui/btn_missions.png" alt="" draggable="false"><i class="bemo">📜</i><small>${t('missions')}</small><em id="misBadge"></em></button><button id="bHome" class="act-btn"><img class="bimg" src="assets/ui/btn_castle.png" alt="" draggable="false"><i class="bemo">🏰</i><small>${t('castle')}</small></button><button id="bAch" class="act-btn"><img class="bimg" src="assets/ui/btn_achievements.png" alt="" draggable="false"><i class="bemo">🏆</i><small>${t('achievements')}</small></button></div>
      <button id="bBuild"><img class="bimg" src="assets/ui/btn_build.png" alt="" draggable="false"><i class="bemo">🏗️</i><span>${t('build')}</span></button>
      <button id="bSet" aria-label="${t('settings')}"><img class="bimg" src="assets/ui/btn_settings.png" alt="" draggable="false"><i class="bemo">⚙️</i></button><button id="bCamp" aria-label="${t('campaign')}"><img class="bimg" src="assets/ui/btn_campaign.png" alt="" draggable="false"><i class="bemo">🚩</i><small>${t('campaign')}</small><em id="campBadge"></em></button><button id="bNet" aria-label="${t('online')}"><img class="bimg" src="assets/ui/btn_online.png" alt="" draggable="false"><i class="bemo">🌍</i><small>${t('online')}</small><em id="netBadge"></em></button><button id="bRealm" aria-label="${t('realmBtn')}"><img class="bimg" src="assets/ui/btn_world_map.png" alt="" draggable="false"><i class="bemo">🗺️</i><small>${t('realmBtn')}</small></button><button id="bAlly" aria-label="${t('allyBtn')}"><img class="bimg" src="assets/ui/btn_alliance.png" alt="" draggable="false"><i class="bemo">🤝</i><small>${t('allyBtn')}</small></button><button id="bWorlds" aria-label="${wt('btn')}"><i class="wglobe">🌍</i><small>${wt('btn')}</small><em id="worldsBadge"></em></button><button id="bWar" aria-label="${wr('btn')}"><i class="wglobe">⚔️</i><small>${wr('btn')}</small></button><button id="bDip" aria-label="${dt_('btn')}"><img class="bimg" src="assets/ui/btn_diplomacy.png" alt="" draggable="false"><i class="bemo">🕊️</i><small>${dt_('btn')}</small></button>
      <div id="net" class="panel"><div class="hd">${t('onlineTitle')}<button class="x" data-x="net">✕</button></div><div class="ntabs"><button data-nt="board" class="on">🏆 ${t('ntBoard')}</button><button data-nt="inbox">📬 ${t('ntInbox')}</button><button data-nt="raid">⚔️ ${t('ntRaid')}</button><button data-nt="name">🏰 ${t('ntName')}</button></div><div class="list"></div></div>
      <div id="visit"></div><div id="raidHud"></div><div id="raidRes" class="modal"></div>
      <div id="camp" class="panel"><div class="hd">${t('campTitle')}<button class="x" data-x="camp">✕</button></div><div class="inc"></div><div class="list"></div></div>
      <div id="menu"><div class="tabs">${BUILD_CATS.map((c, k) => `<button class="tab${k ? '' : ' on'}" data-cat="${c.id}"><i>${c.i}</i><span>${L(c)}</span></button>`).join('')}</div><div class="cards"></div><button class="x mx" data-x="menu">✕</button></div>
      <div id="place"><button id="pNo" class="pbtn no"><b>✕</b><span>${t('cancel')}</span></button><div class="why"></div><button id="pOk" class="pbtn yes"><b>✓</b><span>${t('confirm')}</span></button></div>
      <div id="info" class="sheet"></div>
      <div id="mis" class="panel"><div class="hd">${t('missionsTitle')}<button class="x" data-x="mis">✕</button></div><div class="list"></div></div>
      <div id="ach" class="panel"><div class="hd">${t('achTitle')}<button class="x" data-x="ach">✕</button></div><div class="list"></div></div>
      <div id="set" class="panel"><div class="hd">${t('setTitle')}<button class="x" data-x="set">✕</button></div><div class="list"></div></div>
      <div id="mini" class="on"><canvas id="mapC" width="224" height="224"></canvas><button id="mBig">⤢</button><button id="mHide">✕</button></div>
      <div id="strikes"></div>
      <div id="armyBar"><div class="ah"><b>⚔️ ${t('armyTitle')}</b><em class="tot"></em><span class="t"></span></div><div class="types"></div><div class="acts"><button id="aAll">👥<span>${t('selAll')}</span></button><button id="aStop">✋<span>${t('stop')}</span></button><button id="aClear">⭕<span>${t('deselect')}</span></button><button id="aRally">📍<span>${rt('rallyGo')}</span></button></div><button class="x mx" id="aNone">✕</button></div>
      <div id="combat"><button id="cAtk" class="atk">⚔️<span>${t('attack')}</span></button><button id="cDef">🛡️<span>${t('defend')}</span></button><button id="aHome">🏃<span>${t('retreat')}</span></button><button id="cPr">🎯<span>${t('practice')}</span></button></div>
      <div id="toast"></div>
      <div id="lvUp" class="modal"><div class="box"><div class="kav">${KING_SVG}</div><h2>${t('levelUp')}</h2><p class="m"></p><div class="rw"></div><button class="ok" id="lvOk">${t('ok')}</button></div></div>
      <div id="start"${this.g.playing ? ' class="off"' : ''}><div class="homeart" aria-hidden="true"><button class="hs" data-fw="#sPlay" style="left:36.8%;top:51.6%;width:26.4%;height:7%"></button><button class="hs" data-fw="#sNew" style="left:37%;top:59.1%;width:26%;height:5.4%"></button><button class="hs" data-fw="#sCamp" style="left:37%;top:64.7%;width:26%;height:5.4%"></button><button class="hs" data-fw='[data-lang="en"]' style="left:43.4%;top:70.6%;width:6.6%;height:5.4%"></button><button class="hs" data-fw='[data-lang="ar"]' style="left:50.4%;top:70.6%;width:6.2%;height:5.4%"></button><div id="sDl" class="sdl"></div></div><div class="box royal"><div class="kav"><img class="kimg" src="assets/ui/king_portrait.png" alt="" draggable="false" onerror="this.parentNode.classList.add('noimg')">${KING_SVG}</div><h1><svg class="lau" viewBox="0 0 40 64" aria-hidden="true"><defs><linearGradient id="lg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#e59a00"/></linearGradient></defs><path d="M30 62C14 52 8 36 12 6" fill="none" stroke="url(#lg1)" stroke-width="3.5" stroke-linecap="round"/><g fill="url(#lg1)" stroke="#b97300" stroke-width=".8"><ellipse cx="9" cy="12" rx="4" ry="8" transform="rotate(-25 9 12)"/><ellipse cx="20" cy="15" rx="3.6" ry="7.5" transform="rotate(35 20 15)"/><ellipse cx="7" cy="26" rx="4" ry="8" transform="rotate(-35 7 26)"/><ellipse cx="20" cy="29" rx="3.6" ry="7.5" transform="rotate(40 20 29)"/><ellipse cx="9" cy="41" rx="4" ry="8" transform="rotate(-48 9 41)"/><ellipse cx="23" cy="43" rx="3.6" ry="7" transform="rotate(48 23 43)"/><ellipse cx="17" cy="55" rx="4" ry="7.5" transform="rotate(-62 17 55)"/></g></svg><span>${t('title')}</span><svg class="lau r" viewBox="0 0 40 64" aria-hidden="true"><defs><linearGradient id="lg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#e59a00"/></linearGradient></defs><path d="M30 62C14 52 8 36 12 6" fill="none" stroke="url(#lg2)" stroke-width="3.5" stroke-linecap="round"/><g fill="url(#lg2)" stroke="#b97300" stroke-width=".8"><ellipse cx="9" cy="12" rx="4" ry="8" transform="rotate(-25 9 12)"/><ellipse cx="20" cy="15" rx="3.6" ry="7.5" transform="rotate(35 20 15)"/><ellipse cx="7" cy="26" rx="4" ry="8" transform="rotate(-35 7 26)"/><ellipse cx="20" cy="29" rx="3.6" ry="7.5" transform="rotate(40 20 29)"/><ellipse cx="9" cy="41" rx="4" ry="8" transform="rotate(-48 9 41)"/><ellipse cx="23" cy="43" rx="3.6" ry="7" transform="rotate(48 23 43)"/><ellipse cx="17" cy="55" rx="4" ry="7.5" transform="rotate(-62 17 55)"/></g></svg></h1><p>${t('tagline')}</p><button id="sPlay" class="ok">${t('play')}</button><button id="sNew" class="ghost">${t('newKingdom')}</button><button id="sCamp" class="ghost">${t('campaignStart')}</button><div class="langs"><button data-lang="ar">عربي</button><button data-lang="en">English</button></div></div></div>
      <div id="confirm" class="modal"><div class="box"><p></p><button class="ok" data-c="1">${t('yes')}</button><button class="ghost" data-c="0">${t('no')}</button></div></div>
      <div id="rot"><div>📱↻<p>${t('rotate')}</p></div></div>`;
    document.body.appendChild(root); startResIcons(); { const hb = new Image(); hb.onload = () => { const st = document.getElementById('start'); if (st && lang() === 'ar') st.classList.add('art'); }; hb.src = 'assets/ui/home_bg.jpg'; } if (UIManager.lvPic === undefined) { UIManager.lvPic = false; const lp = new Image(); lp.onload = () => { UIManager.lvPic = true; }; lp.src = 'assets/ui/level_up_popup.png'; } { const f = new Image(); f.onload = () => { const m = $('#mis'); if (m) m.classList.add('fr'); }; f.src = 'assets/ui/panel_frame/frame.png'; } this.bind(); hudLayout(this); // asset 05: designed frame on the missions panel when its picture loads if (this.g.playing) this.update();
  }
  closeAll(keep) { for (const id of ['menu', 'info', 'mis', 'ach', 'set', 'camp', 'net']) if (id !== keep) $('#' + id).classList.remove('on'); const rl = document.getElementById('realm'); if (rl && keep !== 'realm') rl.classList.remove('on'); const al = document.getElementById('ally'); if (al && keep !== 'ally') al.classList.remove('on'); const wp = document.getElementById('worldsp'); if (wp && keep !== 'worldsp') wp.classList.remove('on'); const dp = document.getElementById('dip'); if (dp && keep !== 'dip') dp.classList.remove('on'); const wa = document.getElementById('warp'); if (wa && keep !== 'warp') wa.classList.remove('on'); if (keep !== 'info') { if (this.infoB && this.bp) this.bp.close(); this.infoB = null; } }
  toggle(id, render) { const on = !$('#' + id).classList.contains('on'); this.closeAll(); $('#' + id).classList.toggle('on', on); if (on && render) render(); sfx('click'); }
  bind() {
    const g = this.g;
    // picture buttons (assets/ui): if a picture can't load, the button shows its emoji instead
    for (const im of document.querySelectorAll('img.bimg')) { const bad = () => im.parentNode.classList.add('noimg'); im.addEventListener('error', bad); if (im.complete && !im.naturalWidth) bad(); }
    $('#bBuild').onclick = () => { g.setArmyMode(false); g.cancelPlace(); this.toggle('menu', () => this.showCat(this.cat || 'homes')); };
    $('#bArmy').onclick = () => { this.closeAll(); g.cancelPlace(); g.setArmyMode(!g.armyMode); sfx('click'); };
    $('#bHome').onclick = () => { g.focusCastle(); sfx('click'); };
    $('#bMis').onclick = () => this.toggle('mis', () => this.renderMissions());
    $('#start').addEventListener('click', (e) => { const h = e.target.closest('.hs[data-fw]'); if (!h) return; const b = document.querySelector('#start ' + h.dataset.fw); if (b) b.click(); }); // home picture: its buttons do what the real ones do
    $('#bWar').onclick = () => { if (g.warui) g.warui.open(); }; // war map (10 castles)
    $('#bDip').onclick = () => { if (g.dip) g.dip.open(); }; // diplomacy
    $('#bWorlds').onclick = () => { if (g.wui) g.wui.open(); }; // the 21 worlds
    $('#strikes').addEventListener('click', (e) => { const b = e.target.closest('[data-sk]'); if (!b || !g.strikes) return; const msg = g.strikes.use(b.dataset.sk); if (msg) { this.toast(msg); sfx('error'); } this.renderStrikes(); }); // special strikes
    $('#bAch').onclick = () => this.toggle('ach', () => this.renderAch());
    $('#bSet').onclick = () => this.toggle('set', () => this.renderSettings());
    $('#bCamp').onclick = () => this.toggle('camp', () => this.renderCamp());
    $('#bRealm').onclick = () => { if (!g.sui) return; this.closeAll(); sfx('click'); g.sui.openRealm(); };
    $('#bAlly').onclick = () => { if (!g.aui) return; this.closeAll(); sfx('click'); g.aui.open(); };
    $('#bNet').onclick = () => this.toggle('net', () => this.renderNet(this.nt || 'board'));
    document.querySelectorAll('[data-nt]').forEach((b) => (b.onclick = () => { this.renderNet(b.dataset.nt); sfx('click'); }));
    $('#net').addEventListener('click', (e) => { const v = e.target.closest('[data-visit]'); if (v) { g.visit(v.dataset.visit); return; } const ra = e.target.closest('[data-raid]'); if (ra) { ra.disabled = true; g.startRaid(ra.dataset.raid); return; }
      const c = e.target.closest('[data-claim-n]'); if (c) { g.claimInbox([+c.dataset.claimN]).then(() => this.renderNet('inbox')); return; }
      const all = e.target.closest('[data-claim-all]'); if (all) { g.claimInbox(this.inboxOpen || []).then(() => this.renderNet('inbox')); return; }
      const w = e.target.closest('[data-wa]'); if (w) { this.pick = Object.assign(this.pick || {}, { a: +w.dataset.wa }); this.renderNet('name'); sfx('click'); return; }
      const w2 = e.target.closest('[data-wb]'); if (w2) { this.pick = Object.assign(this.pick || {}, { b: +w2.dataset.wb }); this.renderNet('name'); sfx('click'); return; }
      if (e.target.closest('#nameOk')) { const p = this.pick || {}; g.net.setName(p.a, p.b).then((nm) => { this.toast(t('nameSaved', { n: kingdomName(nm, lang()) })); sfx('coin'); g.save(); this.renderNet('name'); }).catch(() => this.toast(t('netFail'))); } });
    $('#camp').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { $('#camp').classList.remove('on'); g.enemy.goTo(b.dataset.go); sfx('click'); } });
    $('#sCamp').onclick = () => { $('#start').classList.add('off'); g.begin(false).then(() => { $('#camp').classList.add('on'); this.renderCamp(); }); };
    const mini = $('#mini'), setMini = (on, big) => { mini.classList.toggle('on', on); if (big !== undefined) mini.classList.toggle('big', big); $('#bMap').classList.toggle('on', on); if (on) this.drawMap(); };
    $('#bMap').onclick = () => setMini(!mini.classList.contains('on'), false); $('#mHide').onclick = () => setMini(false, false); $('#mBig').onclick = () => setMini(true, !mini.classList.contains('big'));
    $('#mapC').addEventListener('pointerdown', (e) => { const r = e.target.getBoundingClientRect(), dir = lang() === 'ar' ? 1 : 1, x = ((e.clientX - r.left) / r.width - 0.5) * N * T * dir, z = ((e.clientY - r.top) / r.height - 0.5) * N * T; g.cam.focus(x, z); if (mini.classList.contains('big')) setMini(true, false); });
    document.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { this.showCat(b.dataset.cat); sfx('click'); }));
    $('#menu .cards').addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) { if (b.classList.contains('lock')) { this.toast(t('lockedLevel', { l: BUILDINGS[b.dataset.b].lvl })); sfx('error'); return; } $('#menu').classList.remove('on'); g.startPlace(b.dataset.b); return; } if (e.target.closest('.soon')) { this.toast(t('lockedPhase')); sfx('error'); } });
    this.showCat(this.cat || 'homes');
    document.querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => { $('#' + b.dataset.x).classList.remove('on'); if (b.dataset.x === 'info') this.infoB = null; }));
    $('#pOk').onclick = () => g.confirmPlace(); $('#pNo').onclick = () => g.cancelPlace();
    $('#aAll').onclick = () => { g.selectAll(); sfx('click'); }; $('#aRally').onclick = () => g.toRally(); $('#aNone').onclick = () => { g.setArmyMode(false); sfx('click'); };
    $('#aStop').onclick = () => g.armyStop(); $('#aHome').onclick = () => g.armyHome(); $('#cAtk').onclick = () => g.armyAttack(); $('#cDef').onclick = () => g.armyDefend(); $('#cPr').onclick = () => g.togglePractice(); $('#aClear').onclick = () => { g.army.clear(); this.armyState(true); sfx('click'); };
    $('#armyBar .types').addEventListener('click', (e) => { const b = e.target.closest('[data-ut]'); if (b) { g.army.selectType(b.dataset.ut); this.armyState(true); sfx('click'); } });
    $('#sPlay').onclick = () => { $('#start').classList.add('off'); g.begin(false); };
    $('#sNew').onclick = () => this.ask(t('newQ'), (y) => { if (y) { $('#start').classList.add('off'); g.begin(true); } });
    document.querySelectorAll('[data-lang]').forEach((b) => (b.onclick = () => { setLang(b.dataset.lang); this.build(); }));
    $('#confirm').onclick = (e) => { const b = e.target.closest('[data-c]'); if (!b) return; $('#confirm').classList.remove('on'); this.cb && this.cb(b.dataset.c === '1'); };
    $('#mis').addEventListener('click', (e) => { const b = e.target.closest('[data-claim]'); if (b) { g.claim(b.dataset.claim); this.renderMissions(); } });
    $('#lvOk').onclick = () => { this.nextCard(); sfx('click'); };
    $('#info').addEventListener('click', (e) => { const b = this.infoB; if (!b || !g.train) return; const tr = e.target.closest('[data-train]'); if (tr) { g.train.train(b, tr.dataset.train); this.renderInfo(b, true); return; } const un = e.target.closest('[data-untrain]'); if (un) { g.train.cancel(b, +un.dataset.untrain); this.renderInfo(b, true); } });
    $('#set').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b) return; const k = b.dataset.s, v = b.dataset.v; sfx('click');
      if (k === 'sound') { settings.sound = v === '1'; saveSettings(); }
      else if (k === 'music') { settings.music = v === '1'; saveSettings(); music(settings.music && g.playing); }
      else if (k === 'quality') { settings.quality = v; saveSettings(); g.applyQuality(); }
      else if (k === 'lang') { setLang(v); this.build(); $('#set').classList.add('on'); this.renderSettings(); return; }
      else if (k === 'save') { g.save(); this.toast(t('saved')); }
      else if (k === 'menu') { this.ask(t('toMenuQ'), (y) => { if (y) g.toMenu(); }); return; }
      this.renderSettings(); });
  }
  // the build menu: the new menu (js/buildmenu.js); the older cards are kept below as showCatClassic
  showCat(id) { return this.bmenu.show(id); }
  showCatClassic(id) {
    const c = BUILD_CATS.find((x) => x.id === id); document.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('on', b.dataset.cat === id));
    const eco = this.g.eco, lvl = this.g.state ? this.g.state.level || 1 : 1;
    $('#menu .cards').innerHTML = c.items.map((bid) => { const d = BUILDINGS[bid], ok = !eco || eco.can(d.cost), lock = d.lvl && lvl < d.lvl; return `<button class="card${ok ? '' : ' poor'}${lock ? ' lock' : ''}" data-b="${bid}"><span class="ic">${d.i}</span><b>${L(d)}</b><small>${lock ? t('needLevel', { n: d.lvl }) : costTxt(d.cost)}</small><em>⏱️ ${d.time} ${t('sec')}</em></button>`; }).join('') + (c.soon || []).map(([i, n, en]) => `<div class="card soon"><span class="ic">${i}</span><b>${lang() === 'en' ? en : n}</b><small>${t('soon')}</small></div>`).join('');
    $('#menu .cards').scrollLeft = 0; this.cat = id;
  }
  ask(txt, cb) { $('#confirm p').textContent = txt; this.cb = cb; $('#confirm').classList.add('on'); }
  toast(s) { const el = $('#toast'); el.textContent = s; el.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => el.classList.remove('on'), 2600); }
  // big cards (level up, land freed) share one window: if one is open the next waits until OK is pressed
  card(render) { this.mq = this.mq || []; if ($('#lvUp').classList.contains('on')) { this.mq.push(render); return; } render(); $('#lvUp').classList.add('on'); }
  nextCard() { $('#lvUp').classList.remove('on'); const n = (this.mq || []).shift(); if (n) setTimeout(() => this.card(n), 250); }
  levelUp(e) { this.card(() => this.renderLevelUp(e)); sfx('level'); setTimeout(() => voice('levelup', { force: true }), 700); }
  renderLevelUp(e) {
    $('#lvUp .box').classList.toggle('pop', !!UIManager.lvPic); // asset 19: designed level-up background, only for a real level up (display only)
    $('#lvUp h2').textContent = t('levelUp'); $('#lvUp .m').textContent = t('levelUpMsg', { l: e.level });
    $('#lvUp .rw').innerHTML = `<div>${t('reward')} ${costTxt(e.reward)}</div>` + (e.unlocks.length ? `<div>${t('unlocked')} ${e.unlocks.map((d) => d.i + ' ' + L(d)).join('، ')}</div>` : ''); { const nw = worldAt(e.level); if (nw) $('#lvUp .rw').innerHTML += `<div class="nwl">${wt('newW', { n: lang() === 'en' ? nw.en : nw.n })}</div>`; } // a new world opens with this level
  }
  update() {
    const s = this.g.state, eco = this.g.eco, pop = this.g.pop, cap = eco.capacity();
    for (const r of RESOURCES) { const el = document.querySelector(`[data-r="${r.id}"]`), v = Math.floor(s.res[r.id] || 0), rate = (eco.rate[r.id] || 0) * 60; el.querySelector('b').textContent = v; const sm = el.querySelector('small'); sm.textContent = Math.abs(rate) >= 0.5 ? `${rate > 0 ? '+' : ''}${Math.round(rate)}${t('perMin')}` : L(r); sm.className = rate > 0.5 ? 'up' : rate < -0.5 ? 'dn' : ''; el.classList.toggle('full', r.id !== 'gold' && v >= cap); el.classList.toggle('low', r.id === 'food' && eco.hungry); }
    document.querySelector('[data-r="pop"] b').textContent = `${s.pop}/${pop.housing()}`;
    document.querySelector('[data-r="happy"] i').textContent = s.happy > 65 ? '😊' : s.happy > 40 ? '🙂' : s.happy > 20 ? '😟' : '😢';
    document.querySelector('[data-r="happy"] b').textContent = Math.round(s.happy) + '%';
    const pr = this.g.progress; $('#lvN').textContent = s.level; if (document.body.classList.contains('armymode')) this.renderStrikes(); if (this.g.wui) this.g.wui.badge(); const gq = document.querySelector('[data-r="gems"] b'); if (gq) gq.textContent = Math.floor(s.gems || 0); $('#xpB').style.width = Math.min(100, (s.xp / pr.need()) * 100) + '%'; $('#xpT').textContent = `${Math.floor(s.xp)}/${pr.need()} XP`;
    $('#cap').textContent = t('capLine', { cap, free: pop.available() });
    const ready = this.g.missionsReady(); $('#misBadge').textContent = ready || ''; $('#misBadge').style.display = ready ? 'grid' : 'none';
    if (this.infoB) this.renderInfo(this.infoB, true);
    if ($('#mis').classList.contains('on')) this.renderMissions();
    if ($('#ach').classList.contains('on')) this.renderAch();
    if ($('#camp').classList.contains('on')) this.renderCamp();
    if (this.g.enemy) { const open = TERRITORIES.filter((d) => this.g.enemy.status(d.id) === 'open').length; $('#campBadge').textContent = open ? '⚔️' : ''; $('#campBadge').style.display = open ? 'grid' : 'none'; }
    if ($('#mini').classList.contains('on')) this.drawMap();
    if (this.g.armyMode) this.armyState(true);
  }
  placeState(on, why) { $('#place').classList.toggle('on', on); $('#bBuild').classList.toggle('hide', on); document.body.classList.toggle('placing', on); $('#place .why').textContent = why || t('dragHint'); $('#place').classList.toggle('bad', !!why); $('#pOk').disabled = !!why; }
  // special strikes tray (army mode): the strikes opened by level, with their cool-down
  renderStrikes() { const el = $('#strikes'), S = this.g.strikes; if (!el || !S) return; const L = strikesOpen(this.g.state.level || 1), key = L.map((w) => w.id).join(',') + lang();
    if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = L.map((w) => `<button class="sk" data-sk="${w.id}" title="${lang() === 'en' ? STRIKES[w.id].dEn : STRIKES[w.id].d}"><img src="assets/weapons/${w.id}.jpg" alt="" draggable="false"><span class="cdv"></span><small>${lang() === 'en' ? w.en : w.n}</small></button>`).join(''); }
    for (const b of el.querySelectorAll('[data-sk]')) { const id = b.dataset.sk, left = S.cd[id] || 0, full = STRIKES[id].cd; b.classList.toggle('wait', left > 0); b.querySelector('.cdv').style.setProperty('--p', (left / full * 100).toFixed(1) + '%'); b.querySelector('.cdv').textContent = left > 0 ? Math.ceil(left) : ''; } }
  armyState(on) {
    $('#armyBar').classList.toggle('on', on); $('#bArmy').classList.toggle('on', on); document.body.classList.toggle('armymode', on); if (on) this.renderStrikes(); if (!on || !this.g.army) return;
    const a = this.g.army, n = a.sel.size, c = a.counts(), total = a.units.length;
    // status line: what to do next, or the selected soldier's health and state
    const st = (u) => t('st_' + (u.healing ? 'healing' : u.state || 'idle')), one = n === 1 ? [...a.sel][0] : null;
    let line = n ? t('armySel', { n }) : t('armyHint');
    if (this.g.attackArmed) line = t('pickFoe');
    else if (one) line = `${one.d.i} ${L(one.d)} ❤️ ${Math.round(one.hp)}/${one.maxHp} · ${st(one)}`;
    else if (n) { const by = {}; for (const u of a.sel) { const k = u.healing ? 'healing' : u.state || 'idle'; by[k] = (by[k] || 0) + 1; } line = t('nSel', { n }) + ' · ' + Object.entries(by).map(([k, v]) => `${v} ${t('st_' + k)}`).join('، '); }
    $('#armyBar .t').textContent = line;
    $('#cAtk').classList.toggle('on', !!this.g.attackArmed); $('#cPr').classList.toggle('on', !!this.g.practice); $('#cPr span').textContent = this.g.practice ? t('practiceEnd') : t('practice');
    // one chip per unit type (portrait, icon, name, selected/all); locked types show a lock and can't be tapped
    const html = UNIT_ORDER.map((k) => { const u = UNITS[k], x = c[k] || { all: 0, sel: 0 }, lock = !isReady(k); return `<button class="ut${x.sel ? ' on' : ''}${lock ? ' lock' : ''}" data-ut="${k}" title="${L(u)}" ${x.all && !lock ? '' : 'disabled'}><span class="pf"><img src="${portrait(k)}" alt="" onerror="this.remove()"><i>${lock ? '🔒' : u.i}</i></span><span class="nm">${L(u)}</span><b>${x.sel ? x.sel + '/' : ''}${x.all}</b></button>`; }).join('');
    $('#armyBar .tot').innerHTML = `👥 <b>${n}</b>/${total}`; $('#armyBar .tot').title = t('selTotal');
    if (this.lastArmy !== html) { this.lastArmy = html; $('#armyBar .types').innerHTML = html; }
    $('#aStop').disabled = $('#aClear').disabled = $('#cAtk').disabled = $('#cDef').disabled = !n; $('#aHome').disabled = !total;
  }
  openInfo(b) { this.closeAll('info'); if (this.infoB !== b) this.bp.close(); this.infoB = b; $('#info').classList.add('on'); this.bp.open(b); this.renderInfo(b); sfx('click'); }
  closeInfo() { this.infoB = null; $('#info').classList.remove('on'); this.bp.close(); }
  // barracks: one button per unit (portrait, cost, time), then the queue — progress bars are updated without re-drawing
  trainHtml(b) {
    const T = this.g.train; if (!T || b.progress < 1) return ''; const q = b.q || [];
    const btns = UNIT_ORDER.map((k) => { const u = UNITS[k], w = T.why(b, k); return `<button class="tu${w ? ' no' : ''}" data-train="${k}" title="${w}"><img src="${portrait(k)}" alt=""><b>${L(u)}</b><small>${costTxt(u.cost)}</small><em>⏱️ ${u.time}${t('sec')}</em></button>`; }).join('');
    const qs = q.map((x, k) => `<button class="qi" data-untrain="${k}" title="${t('untrain')}"><img src="${portrait(x.type)}" alt=""><i></i></button>`).join('') + Array.from({ length: BD.barracks.queueMax - q.length }, () => '<span class="qe"></span>').join('');
    return `<div class="trh">${t('trainTitle')} <span>${t('armyCap', { a: T.size() + T.queued(), b: T.cap() })}</span></div><div class="rly"><button class="ghost" id="iRally">${rt('rally')}</button>${b.rally ? `<small>${rt('rallyOn')}</small><button class="ghost" id="iRallyOff">✕</button>` : `<small>${rt('rallyHow')}</small>`}</div><div class="train">${btns}</div><div class="tq">${qs}</div>`;
  }
  trainProgress(b) { const q = b.q || []; document.querySelectorAll('#info .qi i').forEach((el, k) => { const x = q[k]; el.style.width = x && k === 0 ? Math.min(100, (x.t / UNITS[x.type].time) * 100) + '%' : '0%'; }); }
  // the chosen building: the new bottom panel (js/bsel.js); the older sheet is kept below as renderInfoClassic
  renderInfo(b, soft) { return this.bp.render(b, soft); }
  renderInfoClassic(b, soft) {
    const d = BUILDINGS[b.type], m = levelMul(b.level), rows = [];
    if (b.progress < 1) rows.push(t('info_build', { p: Math.round(b.progress * 100) })); else if (b.up) rows.push(t('info_up', { p: Math.round(b.up * 100) }));
    if (d.housing) rows.push(t('info_house', { n: Math.round(d.housing * m) }));
    if (d.storage) rows.push(t('info_store', { n: Math.round(d.storage * m) }));
    if (d.heal) rows.push(t('info_heal', { n: Math.round(d.heal.rate * m) }));
    if (d.foodStore) rows.push((lang() === 'en') ? `🧺 Holds ${Math.round(d.foodStore * m)} more food` : `🧺 بيشيل ${Math.round(d.foodStore * m)} أكل زيادة`);
    if (d.happy) rows.push((lang() === 'en') ? `😊 Happiness +${Math.round(d.happy * (1 + 0.25 * (b.level - 1)))}` : `😊 السعادة +${Math.round(d.happy * (1 + 0.25 * (b.level - 1)))}`);
    if (d.shoot) rows.push((lang() === 'en') ? `🏹 Shoots enemies up to ${d.shoot.range} m away` : `🏹 بيضرب الأعداء لحد ${d.shoot.range} متر`);
    if (d.produces) { const k = Object.keys(d.produces)[0], r = RESOURCES.find((x) => x.id === k); rows.push(t('info_prod', { i: r.i, n: (d.produces[k] * m * 60 * (b.workers || 0) / d.workers).toFixed(0), r: L(r) })); rows.push(t('info_workers', { a: b.workers || 0, b: d.workers }) + ((b.workers || 0) < d.workers ? t('info_moreHouses') : '')); }
    rows.push(t('info_hp', { a: b.hp, b: d.hp }));
    const can = b.progress >= 1 && !b.up && b.level < d.maxLevel, uc = upgradeCost(d, b.level);
    const html = `<div class="hd">${d.i} ${L(d)} · ${t('lvShort')} ${b.level}<button class="x" id="iX">✕</button></div><p class="d">${L(d, 'desc')}</p><div class="rows">${rows.map((r) => `<div>${r}</div>`).join('')}</div>${d.trains ? this.trainHtml(b) : ''}${b.level < d.maxLevel ? `<button id="iUp" class="ok" ${can ? '' : 'disabled'}>${t('upTo', { l: b.level + 1, c: costTxt(uc) })}</button>` : `<div class="max">${t('maxLv')}</div>`}`;
    if (soft && this.lastInfo === html) return; this.lastInfo = html; $('#info').innerHTML = html;
    $('#iX').onclick = () => this.closeInfo(); const up = $('#iUp'); if (up) up.onclick = () => this.g.upgrade(b);
    if (d.trains) this.trainProgress(b);
    const rl = $('#iRally'); if (rl) rl.onclick = () => { this.g.pickRally = b; this.closeInfo(); this.toast(rt('rallyHow')); sfx('click'); }; const ro = $('#iRallyOff'); if (ro) ro.onclick = () => { b.rally = undefined; this.g.rallyFlags(); this.g.save(); this.lastInfo = ''; this.renderInfo(b); sfx('click'); };
  }
  renderMissions() {
    const st = this.g.state.missions;
    const html = MISSIONS.map((m) => { const [c, tt] = m.check(this.g), done = st.claimed.includes(m.id), ok = c >= tt; return `<div class="mi ${done ? 'done' : ok ? 'ready' : ''}"><span class="ic">${m.i}</span><div class="tx"><b>${L(m)}</b><small>${L(m, 'd')}</small><div class="pr"><i style="width:${Math.min(100, (c / tt) * 100)}%"></i></div></div><div class="rw">${done ? t('done') : ok ? `<button class="ok" data-claim="${m.id}">${t('take')} ${costTxt(m.reward)}</button>` : `<span>${Math.min(c, tt)}/${tt}</span><small>${costTxt(m.reward)}</small>`}</div></div>`; }).join('');
    if (this.lastMis === html) return; this.lastMis = html; $('#mis .list').innerHTML = html;
  }
  renderAch() {
    const got = this.g.state.ach;
    const html = ACHIEVEMENTS.map((a) => { const [c, tt] = a.check(this.g), done = got.includes(a.id); return `<div class="mi ${done ? 'ready' : ''}"><span class="ic">${done ? a.i : '🔒'}</span><div class="tx"><b>${L(a)}</b><small>${costTxt(a.reward)} · ⭐ ${a.xp} XP</small><div class="pr"><i style="width:${done ? 100 : Math.min(100, (c / tt) * 100)}%"></i></div></div><div class="rw">${done ? '<span class="achb"><img src="assets/ui/achievement_badge.png" alt="" draggable="false" onerror="this.parentNode.classList.add(\'noimg\')"><i>🏆</i></span>' : `<span>${Math.min(c, tt)}/${tt}</span>`}</div></div>`; }).join('');
    if (this.lastAch === html) return; this.lastAch = html; $('#ach .list').innerHTML = html;
  }
  // ---------- online ----------
  netState() { const N = this.g.net, me = N.me, b = $('#netBadge'); $('#bNet').classList.toggle('off', !me); const n = me ? me.unread || 0 : 0; b.textContent = n || ''; b.style.display = n ? 'grid' : 'none'; if ($('#net').classList.contains('on')) this.renderNet(this.nt); }
  async renderNet(tab) {
    this.nt = tab; document.querySelectorAll('[data-nt]').forEach((b) => b.classList.toggle('on', b.dataset.nt === tab)); const N = this.g.net, L0 = $('#net .list');
    if (!N.canLogin) { L0.innerHTML = `<div class="nmsg">${t('needLolo')}</div>`; return; }
    if (!N.me) { await N.hello(); if (!N.me) { L0.innerHTML = `<div class="nmsg">${t('offline')}</div>`; return; } }
    if (tab === 'name' || !N.me.name) { if (tab !== 'name') { this.nt = 'name'; document.querySelectorAll('[data-nt]').forEach((b) => b.classList.toggle('on', b.dataset.nt === 'name')); }
      const p = this.pick || (N.me.name ? { a: N.me.name.a, b: N.me.name.b } : { a: 0, b: 0 }); this.pick = p; const en = lang() === 'en';
      L0.innerHTML = `<div class="nmsg">${N.me.name ? t('yourName') + ' <b>' + kingdomName(N.me.name, lang()) + '</b>' : t('pickName')}</div><div class="words">${NAME_A.map((w, k) => `<button data-wa="${k}" class="${p.a === k ? 'on' : ''}">${en ? w[1] : w[0]}</button>`).join('')}</div><div class="words">${NAME_B.map((w, k) => `<button data-wb="${k}" class="${p.b === k ? 'on' : ''}">${en ? w[1] : w[0]}</button>`).join('')}</div><div class="nprev">${kingdomName({ a: p.a, b: p.b, n: '…' }, lang())}</div><button id="nameOk" class="ok">${t('nameSave')}</button>`; return; }
    if (tab === 'board') { let B; try { B = await N.board(); } catch (e) { L0.innerHTML = `<div class="nmsg">${t('offline')}</div>`; return; }
      const row = (x, mine) => `<div class="mi lb${mine ? ' me' : ''}"><span class="ic">${x.rank <= 3 ? ['🥇', '🥈', '🥉'][x.rank - 1] : x.rank}</span><div class="tx"><b>${kingdomName(x.name, lang())}</b><small>${t('lvShort')} ${x.level} · ⚡ ${x.power} · 🏳️ ${x.freed}</small></div><div class="rw">${mine ? `<small>${t('you')}</small>` : `<button class="ok" data-visit="${x.id}">👀 ${t('visitBtn')}</button>`}</div></div>`;
      L0.innerHTML = B.top.map((x) => row(x, x.id === N.me.id)).join('') + (B.me && B.me.rank > B.top.length ? row(B.me, true) : '') + (B.top.length ? '' : `<div class="nmsg">${t('boardEmpty')}</div>`); return; }
    if (tab === 'raid') { let T; try { T = await N.raidTargets(); } catch (e) { L0.innerHTML = `<div class="nmsg">${t('offline')}</div>`; return; }
      const hm = (ms) => { const d = new Date(ms); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); }, army = (a) => UNIT_ORDER.filter((k) => a && a[k]).map((k) => UNITS[k].i + a[k]).join(' ') || '—';
      const why = (x) => x.why === 'shield' ? t('rs_shield', { t: hm(x.until) }) : x.why === 'daily' ? t('rs_daily', { t: hm(x.until) }) : t('rs_' + x.why);
      const rows = T.targets.map((x) => `<div class="mi lb"><span class="ic">🏰</span><div class="tx"><b>${kingdomName(x.name, lang())}</b><small>${t('lvShort')} ${x.level} · ⚡ ${x.power} · ${army(x.army)}</small></div><div class="rw">${x.can ? `<button class="ok atk" data-raid="${x.id}">⚔️ ${t('attackBtn')}</button>` : `<small class="why">${why(x)}</small>`}</div></div>`).join('');
      const logs = (T.log || []).slice(0, 8).map((l) => `<div class="lg">${t('log_' + l.dir + '_' + l.result, { n: kingdomName(l.vs, lang()), l: lootLine(l.dir === 'in' ? l.lost : l.loot) })}</div>`).join('');
      L0.innerHTML = `<div class="nmsg small">${t('raidIntro')}${T.shieldUntil > Date.now() ? '<br>' + t('myShield', { t: hm(T.shieldUntil) }) : ''}</div>${rows || `<div class="nmsg">${t('raidNone')}</div>`}${logs ? `<div class="lgt">${t('logTitle')}</div>${logs}` : ''}`; return; }
    if (tab === 'inbox') { let I; try { I = await N.inbox(); } catch (e) { L0.innerHTML = `<div class="nmsg">${t('offline')}</div>`; return; }
      this.inboxOpen = I.filter((x) => !x.done).map((x) => x.n);
      const line = (x) => x.kind === 'raidWin' ? t('inRaidWin', { n: kingdomName(x.vs, lang()), l: lootLine(x.loot), x: x.xp }) : x.kind === 'raided' ? t('inRaided', { n: kingdomName(x.vs, lang()), l: lootLine(x.lost) }) : x.kind === 'defended' ? t('inDefended', { n: kingdomName(x.vs, lang()), x: x.xp, g: x.gold }) : x.kind === 'raidLost' ? t('inRaidLost', { n: kingdomName(x.vs, lang()) }) : x.kind === 'gift' ? t('gotGift', { f: kingdomName(x.fromName, lang()), n: x.amount, r: RESOURCES.find((r) => r.id === x.res).i }) : (() => { const e = EMOTES.find((m) => m.id === x.e) || EMOTES[0]; return `${e.i} ${kingdomName(x.fromName, lang())}: «${L(e)}»`; })();
      L0.innerHTML = (this.inboxOpen.length ? `<button class="ok wide" data-claim-all="1">${t('claimAll')}</button>` : '') + (I.length ? I.map((x) => `<div class="mi${x.done ? ' done' : ''}"><div class="tx"><b>${line(x)}</b></div><div class="rw">${x.done ? '✅' : `<button class="ok" data-claim-n="${x.n}">${x.kind === 'gift' ? t('take') : t('ok')}</button>`}</div></div>`).join('') : `<div class="nmsg">${t('inboxEmpty')}</div>`); }
  }
  // ---------- raid battle screen ----------
  raidHud(b) { const el = $('#raidHud'); el.innerHTML = `<div class="rtop"><div class="side a"><b>⚔️ ${t('raidYou')}</b><div class="bar"><i id="rhA"></i></div><small id="rhAn"></small></div><div class="clock" id="rhT">0</div><div class="side d"><b>🛡️ ${kingdomName(b.def.name, lang())}</b><div class="bar"><i id="rhD"></i></div><small id="rhDn"></small></div></div><div class="rbtm"><button id="rhSpeed">⏩ x2</button><button id="rhRet">🏳️ ${t('retreatBtn')}</button></div>`;
    el.classList.add('on'); $('#rhRet').onclick = () => { sfx('click'); this.g.finishRaid(true); }; $('#rhSpeed').onclick = () => { const R = this.g.raid; if (!R) return; R.speed = R.speed === 1 ? 2 : 1; $('#rhSpeed').textContent = R.speed === 1 ? '⏩ x2' : '▶️ x1'; sfx('click'); }; this.raidHudUpdate(); }
  raidHudUpdate() { const R = this.g.raid; if (!R) return; const T = R.totals(); $('#rhA').style.width = (100 * T.A[0] / Math.max(1, T.A[1])) + '%'; $('#rhD').style.width = (100 * T.D[0] / Math.max(1, T.D[1])) + '%'; $('#rhAn').textContent = T.A[2] + '/' + T.A[3]; $('#rhDn').textContent = T.D[2] + '/' + T.D[3]; $('#rhT').textContent = Math.floor(R.seconds) + t('sec'); }
  raidResult(r, already) { const el = $('#raidRes'), win = r.result === 'win';
    el.innerHTML = `<div class="card ${r.result}"><h2>${t('res_' + r.result)}</h2><p>${t('resArmies', { a: r.attackersLeft, A: r.attackers, d: r.defendersLeft, D: r.defenders, s: r.seconds })}</p>${win ? `<p class="big">${t('resLoot', { l: lootLine(r.loot) })}</p><p>${t('resXp', { x: r.xp })}</p><p class="small">${t('resAt')}</p>` : ''}<p class="small">${t('resNote')}</p>${already ? `<p class="small">${t('resAlready')}</p>` : ''}<button class="ok" id="rrHome">🏠 ${t('myKingdom')}</button></div>`;
    el.classList.add('on'); $('#raidHud').classList.remove('on'); $('#rrHome').onclick = () => this.g.goHome(); sfx(win ? 'level' : 'click'); }
  // the bar shown while visiting another kingdom: its name, preset messages, gifts, and the way home
  visitBar(k) { const el = $('#visit'), id = k.id;
    el.innerHTML = `<div class="vh"><b>🏰 ${kingdomName(k.name, lang())}</b><small>${t('lvShort')} ${k.level} · ⚡ ${k.power} · 🏳️ ${k.freed}</small></div><div class="vrow">${EMOTES.map((e) => `<button data-emo="${e.id}" title="${L(e)}">${e.i}</button>`).join('')}</div><div class="vrow">${GIFT_RES.map((r) => `<button data-gift="${r}" class="g">🎁${RESOURCES.find((x) => x.id === r).i}</button>`).join('')}</div><button class="home" id="vHome">🏠 ${t('myKingdom')}</button>`;
    el.classList.add('on'); el.onclick = (e) => { const m = e.target.closest('[data-emo]'); if (m) return this.g.sendEmote(id, m.dataset.emo); const gb = e.target.closest('[data-gift]'); if (gb) return this.g.sendGift(id, gb.dataset.gift); if (e.target.closest('#vHome')) this.g.goHome(); }; }
  // campaign: every territory with its enemy army, a hint, the reward and the income it gives once free
  renderCamp() {
    const E = this.g.enemy; if (!E) return; const inc = E.incomeTotal(), incTxt = Object.keys(inc).length ? Object.entries(inc).map(([k, v]) => `${RESOURCES.find((r) => r.id === k).i} +${v}`).join('  ') + t('perMin') : '—';
    const html = TERRITORIES.map((d, k) => { const st = E.status(d.id), army = {}; for (const u of d.army) army[u] = (army[u] || 0) + 1;
      const foes = Object.entries(army).map(([u, n]) => `<span class="fu"><img src="${portrait(u)}" alt="">×${n}</span>`).join('');
      const right = st === 'free' ? `<b class="ok2">${t('campFree')}</b>` : st === 'open' ? `<button class="ok" data-go="${d.id}">${t('campGo')}</button>` : `<small>${t('campLocked', { n: L(TERRITORIES[k - 1]) })}</small>`;
      return `<div class="mi tr ${st}"><span class="ic">${st === 'locked' ? '🔒' : d.i}</span><div class="tx"><b>${L(d)}</b>${st === 'locked' ? '' : `<div class="foes">${foes}</div><small>💡 ${lang() === 'en' ? d.hintEn : d.hint}</small>`}<small>${t('campReward')} ${costTxt(d.reward)} · ${t('campIncome')} ${costTxt(d.income)}${t('perMin')}</small></div><div class="rw">${right}</div></div>`; }).join('');
    $('#camp .inc').textContent = t('campIncomeNow') + ' ' + incTxt;
    if (this.lastCamp === html) return; this.lastCamp = html; $('#camp .list').innerHTML = html;
  }
  captured(d) { this.card(() => { $('#lvUp .box').classList.remove('pop'); $('#lvUp h2').textContent = t('capturedTitle'); $('#lvUp .m').textContent = d.i + ' ' + L(d); $('#lvUp .rw').innerHTML = `<div>${t('reward')} ${costTxt(d.reward)}</div><div>${t('campIncome')} ${costTxt(d.income)}${t('perMin')}</div>`; }); }
  renderSettings() {
    const row = (label, key, opts) => `<div class="srow"><b>${label}</b><div class="seg">${opts.map(([v, txt, on]) => `<button data-s="${key}" data-v="${v}" class="${on ? 'on' : ''}">${txt}</button>`).join('')}</div></div>`;
    $('#set .list').innerHTML = row(t('sound'), 'sound', [['1', t('on'), settings.sound], ['0', t('off'), !settings.sound]]) + row(t('music'), 'music', [['1', t('on'), settings.music], ['0', t('off'), !settings.music]]) + row(t('quality'), 'quality', [['high', t('qHigh'), settings.quality === 'high'], ['low', t('qLow'), settings.quality === 'low']]) + row(t('lang'), 'lang', [['ar', 'عربي', lang() === 'ar'], ['en', 'English', lang() === 'en']]) + `<div class="sbtns"><button class="ok" data-s="save">${t('saveGame')}</button><button class="ghost" data-s="menu">${t('toMenu')}</button></div><p class="credits">${t('credits')}</p>`;
  }
  drawMap() {
    const c = $('#mapC'), g = c.getContext('2d'), w = this.g.world, s = c.width / N;
    if (!this.mapBg) { const bg = document.createElement('canvas'); bg.width = bg.height = c.width; const b = bg.getContext('2d'); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { b.fillStyle = MAPC[w.terrain(i, j)] || '#f0d49a'; b.fillRect(i * s, j * s, s + 0.5, s + 0.5); } this.mapBg = bg; }
    g.drawImage(this.mapBg, 0, 0);
    for (const b of this.g.state.buildings) { const d = BUILDINGS[b.type]; g.fillStyle = b.type === 'castle' ? '#7a3fe0' : b.progress < 1 ? '#ffffff' : '#2f6fd6'; g.fillRect(b.i * s, b.j * s, d.size * s, d.size * s); }
    if (this.g.enemy) for (const c of this.g.enemy.camps) { const st = this.g.enemy.status(c.d.id), px = (c.x / T + N / 2) * s, pz = (c.z / T + N / 2) * s; g.fillStyle = st === 'free' ? 'rgba(47,111,214,.35)' : st === 'open' ? 'rgba(255,59,59,.3)' : 'rgba(120,120,120,.25)'; g.beginPath(); g.arc(px, pz, CAMP.aggro / T * s, 0, 7); g.fill(); g.font = '14px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(st === 'locked' ? '🔒' : st === 'free' ? '🚩' : '⛺', px, pz); }
    g.fillStyle = '#ff3b3b'; for (const u of this.g.army.foes) { g.beginPath(); g.arc((u.g.position.x / T + N / 2) * s, (u.g.position.z / T + N / 2) * s, 3, 0, 7); g.fill(); }
    g.fillStyle = '#ff2a8a'; for (const u of this.g.army.units) { g.beginPath(); g.arc((u.g.position.x / T + N / 2) * s, (u.g.position.z / T + N / 2) * s, 2.6, 0, 7); g.fill(); }
    const cam = this.g.cam, half = (cam.view / cam.zoom) * 0.7; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect((cam.target.x / T + N / 2) * s - half / T * s, (cam.target.z / T + N / 2) * s - half / T * s * 0.6, half * 2 / T * s, half * 1.2 / T * s);
  }
}
