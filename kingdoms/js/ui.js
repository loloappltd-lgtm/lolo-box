// LOLO KINGDOMS — UIManager: resource bar, build menu, placement confirm, building/army panels, toasts, start screen.
import { RESOURCES } from './data/resources.js';
import { BUILDINGS, BUILD_MENU, upgradeCost, levelMul } from './data/buildings.js';
import { UNITS } from './data/units.js';

const $ = (s) => document.querySelector(s);
const costTxt = (c) => Object.entries(c || {}).map(([k, v]) => `${RESOURCES.find((r) => r.id === k).i}${v}`).join(' ');
export class UIManager {
  constructor(game) {
    this.g = game; const root = document.createElement('div'); root.id = 'ui'; root.setAttribute('dir', 'rtl');
    root.innerHTML = `
      <div id="bar">${RESOURCES.map((r) => `<div class="pill" data-r="${r.id}"><span>${r.i}</span><b>0</b></div>`).join('')}<div class="pill" data-r="pop"><span>👥</span><b>0</b></div><div class="pill" data-r="happy"><span>😊</span><b>0</b></div></div>
      <div id="cap"></div>
      <div id="left"><button id="bBuild" class="big">🏗️<small>بناء</small></button><button id="bArmy" class="big">⚔️<small>الجيش</small></button><button id="bHome" class="big">🏰<small>القلعة</small></button></div>
      <div id="menu" class="sheet"><div class="hd">🏗️ اختار مبنى<button class="x" data-x="menu">✕</button></div><div class="cards">${BUILD_MENU.map((id) => { const d = BUILDINGS[id]; return `<button class="card" data-b="${id}"><span class="ic">${d.i}</span><b>${d.n}</b><small>${costTxt(d.cost)}</small><em>${d.time} ث</em></button>`; }).join('')}</div></div>
      <div id="place"><div class="why"></div><button id="pOk" class="ok">✓ ابني هنا</button><button id="pNo" class="no">✕</button></div>
      <div id="info" class="sheet"></div>
      <div id="armyBar"><span class="t"></span><button id="aAll">👥 الكل</button><button id="aNone">✕ إلغاء</button></div>
      <div id="toast"></div>
      <div id="start"><div class="box"><div class="logo">🏰</div><h1>ممالك لولو</h1><p>ابني مملكتك في الصحرا: بيوت ومزارع ومخازن، وجيش يحمي القلعة.</p><button id="sPlay" class="ok">▶ العب</button><button id="sNew" class="ghost">🆕 مملكة جديدة</button><button class="ghost dis">📜 الحملة — قريبًا</button></div></div>
      <div id="confirm" class="modal"><div class="box"><p></p><button class="ok" data-c="1">أيوه</button><button class="ghost" data-c="0">لأ</button></div></div>
      <div id="rot"><div>📱↻<p>لف الموبايل بالعرض عشان تلعب</p></div></div>`;
    document.body.appendChild(root); this.bind();
  }
  bind() {
    const g = this.g;
    $('#bBuild').onclick = () => { g.setArmyMode(false); this.closeInfo(); $('#menu').classList.toggle('on'); };
    $('#bArmy').onclick = () => { $('#menu').classList.remove('on'); g.cancelPlace(); this.closeInfo(); g.setArmyMode(!g.armyMode); };
    $('#bHome').onclick = () => g.focusCastle();
    document.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => { $('#menu').classList.remove('on'); g.startPlace(b.dataset.b); }));
    document.querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => $('#' + b.dataset.x).classList.remove('on')));
    $('#pOk').onclick = () => g.confirmPlace(); $('#pNo').onclick = () => g.cancelPlace();
    $('#aAll').onclick = () => g.selectAll(); $('#aNone').onclick = () => g.setArmyMode(false);
    $('#sPlay').onclick = () => { $('#start').classList.add('off'); g.begin(false); };
    $('#sNew').onclick = () => this.ask('تمسح المملكة اللي عندك وتبدأ من الأول؟', (y) => { if (y) { $('#start').classList.add('off'); g.begin(true); } });
    $('#confirm').onclick = (e) => { const b = e.target.closest('[data-c]'); if (!b) return; $('#confirm').classList.remove('on'); this.cb && this.cb(b.dataset.c === '1'); };
  }
  ask(txt, cb) { $('#confirm p').textContent = txt; this.cb = cb; $('#confirm').classList.add('on'); }
  toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => el.classList.remove('on'), 2600); }
  update() {
    const s = this.g.state, eco = this.g.eco, pop = this.g.pop, cap = eco.capacity();
    for (const r of RESOURCES) { const el = document.querySelector(`[data-r="${r.id}"]`), v = Math.floor(s.res[r.id] || 0), rate = eco.rate[r.id] || 0; el.querySelector('b').textContent = v + (Math.abs(rate) > 0.01 ? ` ${rate > 0 ? '▲' : '▼'}` : ''); el.classList.toggle('full', r.id !== 'gold' && v >= cap); el.classList.toggle('low', r.id === 'food' && eco.hungry); }
    document.querySelector('[data-r="pop"] b').textContent = `${s.pop}/${pop.housing()}`;
    document.querySelector('[data-r="happy"] span').textContent = s.happy > 65 ? '😊' : s.happy > 40 ? '🙂' : s.happy > 20 ? '😟' : '😢';
    document.querySelector('[data-r="happy"] b').textContent = Math.round(s.happy) + '%';
    $('#cap').textContent = `📦 سعة المخزن: ${cap} · 👷 عمال فاضيين: ${pop.available()}`;
    if (this.infoB) this.renderInfo(this.infoB);
  }
  placeState(on, why) { $('#place').classList.toggle('on', on); $('#place .why').textContent = why || 'اضغط على الأرض عشان تحرك المبنى'; $('#pOk').disabled = !!why; }
  armyState(on, n) { $('#armyBar').classList.toggle('on', on); $('#bArmy').classList.toggle('act', on); $('#armyBar .t').textContent = n ? `⚔️ ${n} جندي متحدد — اضغط على الأرض عشان يتحركوا` : '⚔️ اسحب بصباعك عشان تحدد الجنود، أو اضغط على جندي'; }
  openInfo(b) { this.infoB = b; $('#info').classList.add('on'); this.renderInfo(b); }
  closeInfo() { this.infoB = null; $('#info').classList.remove('on'); }
  renderInfo(b) {
    const d = BUILDINGS[b.type], m = levelMul(b.level), rows = [];
    if (b.progress < 1) rows.push(`🔨 بيتبني… ${Math.round(b.progress * 100)}%`);
    else if (b.up) rows.push(`⬆️ بيتطوّر… ${Math.round(b.up * 100)}%`);
    if (d.housing) rows.push(`🏠 بيسكّن ${Math.round(d.housing * m)} فرد`);
    if (d.storage) rows.push(`📦 سعة تخزين +${Math.round(d.storage * m)}`);
    if (d.produces) { const k = Object.keys(d.produces)[0], r = RESOURCES.find((x) => x.id === k); rows.push(`${r.i} إنتاج: ${(d.produces[k] * m * 60 * (b.workers || 0) / d.workers).toFixed(0)} ${r.n} في الدقيقة`); rows.push(`👷 العمال: ${b.workers || 0}/${d.workers}${(b.workers || 0) < d.workers ? ' — ابني بيوت عشان سكان أكتر' : ''}`); }
    rows.push(`❤️ الصحة: ${b.hp}/${d.hp}`);
    const can = b.progress >= 1 && !b.up && b.level < d.maxLevel, uc = upgradeCost(d, b.level);
    $('#info').innerHTML = `<div class="hd">${d.i} ${d.n} · مستوى ${b.level}<button class="x" id="iX">✕</button></div><p class="d">${d.desc}</p><div class="rows">${rows.map((r) => `<div>${r}</div>`).join('')}</div>${b.level < d.maxLevel ? `<button id="iUp" class="ok" ${can ? '' : 'disabled'}>⬆️ طوّر لمستوى ${b.level + 1} · ${costTxt(uc)}</button>` : '<div class="max">⭐ أعلى مستوى</div>'}`;
    $('#iX').onclick = () => this.closeInfo(); const up = $('#iUp'); if (up) up.onclick = () => this.g.upgrade(b);
  }
}
