// LOLO KINGDOMS — UIManager: resource bar, action buttons (build / army / map / missions / castle), build sheet,
// placement confirm, building panel, missions panel, map overlay, toasts, start screen.
import { RESOURCES } from './data/resources.js';
import { BUILDINGS, BUILD_MENU, upgradeCost, levelMul } from './data/buildings.js';
import { MISSIONS } from './data/missions.js';
import { N, T } from './world.js';

const $ = (s) => document.querySelector(s);
const costTxt = (c) => Object.entries(c || {}).map(([k, v]) => `${RESOURCES.find((r) => r.id === k).i} ${v}`).join('  ');
const MAPC = { sand: '#f0d49a', grass: '#8fcf5a', water: '#3fb6e8', rock: '#8f8a82', tree: '#3f8f3f', gravel: '#cdb796' };
export class UIManager {
  constructor(game) {
    this.g = game; const root = document.createElement('div'); root.id = 'ui'; root.setAttribute('dir', 'rtl');
    root.innerHTML = `
      <div id="top"><div id="res">${RESOURCES.map((r) => `<div class="res" data-r="${r.id}"><i>${r.i}</i><div><b>0</b><small></small></div></div>`).join('')}</div>
        <div id="kstat"><div class="res" data-r="pop"><i>👥</i><div><b>0</b><small>السكان</small></div></div><div class="res" data-r="happy"><i>😊</i><div><b>0</b><small>السعادة</small></div></div></div></div>
      <div id="cap"></div>
      <div id="side"><button id="bArmy" class="act-btn">⚔️<small>الجيش</small></button><button id="bMap" class="act-btn">🗺️<small>الخريطة</small></button><button id="bMis" class="act-btn">📜<small>المهام</small><em id="misBadge"></em></button><button id="bHome" class="act-btn">🏰<small>القلعة</small></button></div>
      <button id="bBuild">🏗️<span>بناء</span></button>
      <div id="menu" class="sheet"><div class="hd">🏗️ اختار مبنى<button class="x" data-x="menu">✕</button></div><div class="cards">${BUILD_MENU.map((id) => { const d = BUILDINGS[id]; return `<button class="card" data-b="${id}"><span class="ic">${d.i}</span><b>${d.n}</b><small>${costTxt(d.cost)}</small><em>⏱️ ${d.time} ث</em></button>`; }).join('')}</div></div>
      <div id="place"><div class="why"></div><button id="pOk" class="ok">✓ تأكيد</button><button id="pNo" class="no">✕</button></div>
      <div id="info" class="sheet"></div>
      <div id="mis" class="panel"><div class="hd">📜 المهام<button class="x" data-x="mis">✕</button></div><div class="list"></div></div>
      <div id="map" class="panel"><div class="hd">🗺️ خريطة المملكة<button class="x" data-x="map">✕</button></div><canvas id="mapC" width="280" height="280"></canvas><p class="hint">اضغط على أي مكان في الخريطة عشان تروحله</p></div>
      <div id="armyBar"><span class="t"></span><button id="aAll">👥 الكل</button><button id="aNone">✕</button></div>
      <div id="toast"></div>
      <div id="start"><div class="box"><div class="logo">🏰</div><h1>ممالك لولو</h1><p>ابني مملكتك في الصحرا: بيوت ومزارع ومخازن، وجيش يحمي القلعة.</p><button id="sPlay" class="ok">▶ العب</button><button id="sNew" class="ghost">🆕 مملكة جديدة</button><button class="ghost dis">📜 الحملة — قريبًا</button></div></div>
      <div id="confirm" class="modal"><div class="box"><p></p><button class="ok" data-c="1">أيوه</button><button class="ghost" data-c="0">لأ</button></div></div>
      <div id="rot"><div>📱↻<p>لف الموبايل بالعرض عشان تلعب</p></div></div>`;
    document.body.appendChild(root); this.bind();
  }
  closeAll(keep) { for (const id of ['menu', 'info', 'mis', 'map']) if (id !== keep) $('#' + id).classList.remove('on'); if (keep !== 'info') this.infoB = null; }
  bind() {
    const g = this.g;
    $('#bBuild').onclick = () => { g.setArmyMode(false); g.cancelPlace(); const on = !$('#menu').classList.contains('on'); this.closeAll(); $('#menu').classList.toggle('on', on); };
    $('#bArmy').onclick = () => { this.closeAll(); g.cancelPlace(); g.setArmyMode(!g.armyMode); };
    $('#bHome').onclick = () => g.focusCastle();
    $('#bMis').onclick = () => { const on = !$('#mis').classList.contains('on'); this.closeAll(); $('#mis').classList.toggle('on', on); if (on) this.renderMissions(); };
    $('#bMap').onclick = () => { const on = !$('#map').classList.contains('on'); this.closeAll(); $('#map').classList.toggle('on', on); if (on) this.drawMap(); };
    $('#mapC').addEventListener('pointerdown', (e) => { const r = e.target.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - 0.5) * N * T, z = ((e.clientY - r.top) / r.height - 0.5) * N * T; g.cam.focus(x, z); $('#map').classList.remove('on'); });
    document.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => { $('#menu').classList.remove('on'); g.startPlace(b.dataset.b); }));
    document.querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => { $('#' + b.dataset.x).classList.remove('on'); if (b.dataset.x === 'info') this.infoB = null; }));
    $('#pOk').onclick = () => g.confirmPlace(); $('#pNo').onclick = () => g.cancelPlace();
    $('#aAll').onclick = () => g.selectAll(); $('#aNone').onclick = () => g.setArmyMode(false);
    $('#sPlay').onclick = () => { $('#start').classList.add('off'); g.begin(false); };
    $('#sNew').onclick = () => this.ask('تمسح المملكة اللي عندك وتبدأ من الأول؟', (y) => { if (y) { $('#start').classList.add('off'); g.begin(true); } });
    $('#confirm').onclick = (e) => { const b = e.target.closest('[data-c]'); if (!b) return; $('#confirm').classList.remove('on'); this.cb && this.cb(b.dataset.c === '1'); };
    $('#mis').addEventListener('click', (e) => { const b = e.target.closest('[data-claim]'); if (b) { g.claim(b.dataset.claim); this.renderMissions(); } });
  }
  ask(txt, cb) { $('#confirm p').textContent = txt; this.cb = cb; $('#confirm').classList.add('on'); }
  toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => el.classList.remove('on'), 2600); }
  update() {
    const s = this.g.state, eco = this.g.eco, pop = this.g.pop, cap = eco.capacity();
    for (const r of RESOURCES) { const el = document.querySelector(`[data-r="${r.id}"]`), v = Math.floor(s.res[r.id] || 0), rate = (eco.rate[r.id] || 0) * 60; el.querySelector('b').textContent = v; const sm = el.querySelector('small'); sm.textContent = Math.abs(rate) >= 0.5 ? `${rate > 0 ? '+' : ''}${Math.round(rate)}/د` : r.n; sm.className = rate > 0.5 ? 'up' : rate < -0.5 ? 'dn' : ''; el.classList.toggle('full', r.id !== 'gold' && v >= cap); el.classList.toggle('low', r.id === 'food' && eco.hungry); }
    document.querySelector('[data-r="pop"] b').textContent = `${s.pop}/${pop.housing()}`;
    document.querySelector('[data-r="happy"] i').textContent = s.happy > 65 ? '😊' : s.happy > 40 ? '🙂' : s.happy > 20 ? '😟' : '😢';
    document.querySelector('[data-r="happy"] b').textContent = Math.round(s.happy) + '%';
    $('#cap').textContent = `📦 السعة ${cap} · 👷 عمال فاضيين ${pop.available()}`;
    const ready = this.g.missionsReady(); $('#misBadge').textContent = ready || ''; $('#misBadge').style.display = ready ? 'grid' : 'none';
    if (this.infoB) this.renderInfo(this.infoB, true);
    if ($('#mis').classList.contains('on')) this.renderMissions();
    if ($('#map').classList.contains('on')) this.drawMap();
  }
  placeState(on, why) { $('#place').classList.toggle('on', on); $('#bBuild').classList.toggle('hide', on); $('#place .why').textContent = why || '✋ اسحب المبنى أو اضغط على الأرض عشان تحركه'; $('#place').classList.toggle('bad', !!why); $('#pOk').disabled = !!why; }
  armyState(on, n) { $('#armyBar').classList.toggle('on', on); $('#bArmy').classList.toggle('on', on); $('#armyBar .t').textContent = n ? `⚔️ ${n} جندي — اضغط على الأرض عشان يتحركوا` : '⚔️ اسحب بصباعك عشان تحدد الجنود'; }
  openInfo(b) { this.closeAll('info'); this.infoB = b; $('#info').classList.add('on'); this.renderInfo(b); }
  closeInfo() { this.infoB = null; $('#info').classList.remove('on'); }
  renderInfo(b, soft) {
    const d = BUILDINGS[b.type], m = levelMul(b.level), rows = [];
    if (b.progress < 1) rows.push(`🔨 بيتبني… ${Math.round(b.progress * 100)}%`); else if (b.up) rows.push(`⬆️ بيتطوّر… ${Math.round(b.up * 100)}%`);
    if (d.housing) rows.push(`🏠 بيسكّن ${Math.round(d.housing * m)} فرد`);
    if (d.storage) rows.push(`📦 سعة تخزين +${Math.round(d.storage * m)}`);
    if (d.produces) { const k = Object.keys(d.produces)[0], r = RESOURCES.find((x) => x.id === k); rows.push(`${r.i} الإنتاج: ${(d.produces[k] * m * 60 * (b.workers || 0) / d.workers).toFixed(0)} ${r.n} في الدقيقة`); rows.push(`👷 العمال: ${b.workers || 0}/${d.workers}${(b.workers || 0) < d.workers ? ' — ابني بيوت عشان سكان أكتر' : ''}`); }
    rows.push(`❤️ الصحة: ${b.hp}/${d.hp}`);
    const can = b.progress >= 1 && !b.up && b.level < d.maxLevel, uc = upgradeCost(d, b.level);
    const html = `<div class="hd">${d.i} ${d.n} · مستوى ${b.level}<button class="x" id="iX">✕</button></div><p class="d">${d.desc}</p><div class="rows">${rows.map((r) => `<div>${r}</div>`).join('')}</div>${b.level < d.maxLevel ? `<button id="iUp" class="ok" ${can ? '' : 'disabled'}>⬆️ طوّر لمستوى ${b.level + 1} · ${costTxt(uc)}</button>` : '<div class="max">⭐ أعلى مستوى</div>'}`;
    if (soft && this.lastInfo === html) return; this.lastInfo = html; $('#info').innerHTML = html;
    $('#iX').onclick = () => this.closeInfo(); const up = $('#iUp'); if (up) up.onclick = () => this.g.upgrade(b);
  }
  renderMissions() {
    const st = this.g.state.missions;
    const html = MISSIONS.map((m) => { const [c, t] = m.check(this.g), done = st.claimed.includes(m.id), ok = c >= t; return `<div class="mi ${done ? 'done' : ok ? 'ready' : ''}"><span class="ic">${m.i}</span><div class="tx"><b>${m.n}</b><small>${m.d}</small><div class="pr"><i style="width:${Math.min(100, (c / t) * 100)}%"></i></div></div><div class="rw">${done ? '✅' : ok ? `<button class="ok" data-claim="${m.id}">خد ${costTxt(m.reward)}</button>` : `<span>${Math.min(c, t)}/${t}</span><small>${costTxt(m.reward)}</small>`}</div></div>`; }).join('');
    if (this.lastMis === html) return; this.lastMis = html; $('#mis .list').innerHTML = html;
  }
  drawMap() {
    const c = $('#mapC'), g = c.getContext('2d'), w = this.g.world, s = c.width / N;
    if (!this.mapBg) { const bg = document.createElement('canvas'); bg.width = bg.height = c.width; const b = bg.getContext('2d'); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { b.fillStyle = MAPC[w.terrain(i, j)] || '#f0d49a'; b.fillRect(i * s, j * s, s + 0.5, s + 0.5); } this.mapBg = bg; }
    g.drawImage(this.mapBg, 0, 0);
    for (const b of this.g.state.buildings) { const d = BUILDINGS[b.type]; g.fillStyle = b.type === 'castle' ? '#7a3fe0' : b.progress < 1 ? '#ffffff' : '#2f6fd6'; g.fillRect(b.i * s, b.j * s, d.size * s, d.size * s); }
    g.fillStyle = '#ff2a8a'; for (const u of this.g.army.units) { g.beginPath(); g.arc((u.g.position.x / T + N / 2) * s, (u.g.position.z / T + N / 2) * s, 2.6, 0, 7); g.fill(); }
    const cam = this.g.cam, half = (cam.view / cam.zoom) * 0.7; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect((cam.target.x / T + N / 2) * s - half / T * s, (cam.target.z / T + N / 2) * s - half / T * s * 0.6, half * 2 / T * s, half * 1.2 / T * s);
  }
}
