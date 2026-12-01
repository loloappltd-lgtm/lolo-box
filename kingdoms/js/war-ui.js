// LOLO WORLDS — War Map screen (redesign from the owner's picture, Dec 2026). Left: the chosen kingdom's card (picture,
// name, level, power, status, the big action button), the war news and three buttons (ranking, war rules, war rewards).
// Right: the painted map of islands (assets/warmap/map.jpg) that you drag and pinch; the kingdoms' labels, icons and stars
// are HTML on top of it so they always show the real game data. Uses only the existing war (js/war.js), siege and
// live-war systems: nothing new is decided here. The attack window chooses the soldiers (the same choice the siege page
// keeps in state.realm.prep) and then opens the existing castle siege.
import { WAR_CASTLES, castleById, armyCap, tributeOf, armyList, RULES } from './war.js';
import { UNIT_ORDER } from './data/units.js';
import { lang } from './i18n.js';
import { kingdomName } from './data/social.js';
import { portrait } from './portraits.js';
import { armyPower, UNIT_POWER } from './data/sieges.js';
import { sfx } from './audio.js';
import { lw, RULES as LIVE } from './livewar.js';

const T = {
  ar: { btn: 'الحرب', title: 'خريطة الحرب', hint: '10 قلاع على خريطة واحدة. القلاع الحمرا بيلعبها الكمبيوتر — بتكبر وبتحارب بعض وممكن تهجم عليك.', you: 'إنت', bot: '🤖 الكمبيوتر', mine: '🔵 بتاعتك', lv: 'مستوى {l}', power: '⚔️ القوة {p}', army: 'الجيش', attack: '⚔️ هاجم القلعة', yours: 'القلعة دي بتاعتك — بتدفعلك جزية كل 10 دقايق', tribute: 'الجزية', collect: '💰 خد الجزية', nothing: 'مفيش جزية دلوقتي', got: '💰 خدت الجزية: {r}', marching: '🚶 جيش {a} ماشي على {b}', coming: '⚔️ جيش {a} جاي يهاجم قلعتك! هيوصل بعد {s} ثانية', news: 'أخبار الحرب', noNews: 'لسه مفيش أخبار', shield: '🛡️ محمية لحد {h}', meCastle: 'دي قلعتك ومملكتك. جيشك: {n} عسكري', lowLevel: 'الكمبيوتر بيبدأ يهجم عليك من المستوى 2', arrive: 'يوصل بعد {s} ث',
    n_botWin: '{a} كسبت معركة على {d}', n_botLose: '{d} صدّت هجوم {a}', n_meWin: '🏆 إنت أخدت {c}!', n_meLose: '😅 {c} صدّت هجومك', n_lostCastle: '😢 {by} أخدت منك {c}', n_heldCastle: '🛡️ {c} صدّت هجوم {by}', n_meHeld: '🏆 صدّيت هجوم {by} على قلعتك', n_meRaided: '{by} هجموا ومشيوا', n_liveWin: '🏆 كسبت حرب لايف قدام {v}', n_liveLose: '⚔️ خسرت حرب لايف قدام {v}', n_liveDraw: '🤝 تعادل في حرب لايف قدام {v}',
    level: 'المستوى: {l}', pw: 'القوة: {p}', st_me: '🏰 قلعتك', st_mine: '🔵 بتاعتك', st_foe: '🔴 معادية', st_locked: '🔒 مقفولة', st_on: '🟢 متصل الآن', st_off: '⚪ مش متصل', st_busy: '⚔️ في معركة', st_bot: '🤖 الكمبيوتر',
    newN: 'عندك {n} أخبار جديدة', newOne: 'عندك خبر جديد', newNone: 'مفيش أخبار جديدة', rank: 'الترتيب', rules: 'قواعد الحرب', rewards: 'مكافآت الحرب', visit: '🏰 زيارة', locked: '🔒 محمية لحد {h}', offBtn: 'مش متصل دلوقتي', busyBtn: 'في معركة دلوقتي', noTribute: 'مفيش جزية دلوقتي', meNote: 'اختار قلعة على الخريطة عشان تشوف تفاصيلها',
    cfTitle: '⚔️ تأكيد الهجوم', cfThem: 'جيش {c}', cfYou: 'اختار عساكرك (لحد {n})', cfGo: '⚔️ ابدأ الهجوم', cfNone: 'اختار عسكري واحد على الأقل', cfNoArmy: 'معندكش عساكر — درّب جيش في الثكنة الأول', cfVs: '⚔️ قوتك: {a} · 🛡️ قوتهم: {d}', cfNote: 'المعركة هتتلعب هنا على جهازك (حصار القلعة)', cfLocked: 'القلعة دي محمية لحد {h}',
    rkTitle: '🏆 ترتيب الممالك', rkSub: 'حسب القوة الحقيقية دلوقتي', rkName: 'المملكة', rkLv: 'المستوى', rkPw: 'القوة', rkHeld: 'قلاع بتاعتك: {n}',
    ruTitle: '📜 قواعد الحرب', ru: ['الكمبيوتر بيدرّب عسكري جديد كل {grow} دقايق، وبيكبر مستوى كل {lvl} ساعات (لحد مستوى {max}).', 'جيش أي قلعة أقصاه 4 + 2 × مستواها (لحد 20 عسكري).', 'الكمبيوتر بيبعت جيش كل {m1}–{m2} دقايق، والجيش بياخد {t1}–{t2} ثانية لحد ما يوصل.', 'الكمبيوتر مبيهجمش على قلعتك قبل المستوى 2، ولا وإنت في معاهدة سلام.', 'هجومك: بتختار لحد 24 عسكري من جيشك، والمعركة بتتلعب على جهازك.', 'القلعة اللي تكسبها بتبقى محمية {sh} دقيقة، وبتدفعلك جزية كل {tr} دقايق (بتتجمع لحد 6 ساعات).', 'لو الكمبيوتر هجم على قلعة بتاعتك وكان أقوى منها، بياخدها.', 'الحرب اللايف: مع لاعب حقيقي أونلاين على نفس الخريطة. التحدي بيستنى 30 ثانية، ولحد {n} حروب في اليوم.', 'في الحرب اللايف اللي يقفل اللعبة 20 ثانية بيتحسب إنه انسحب، ومحدش بيخسر مباني ولا موارد.'],
    rwTitle: '🎁 مكافآت الحرب', rwTrib: '💰 جزية القلاع بتاعتك', rwTribNone: 'لسه معندكش قلاع — هاجم قلعة واكسبها', rwDue: 'مستنية: ×{n}', rwTake: '💰 خد الجزية', rwWin: '🏰 مكافأة أخذ كل قلعة', rwWinTxt: 'بتوصلك أوتوماتيك لما تكسب الحصار', rwLive: '⚔️ الحرب اللايف', rwLiveTxt: 'الكسبان: 🪙{g} + ⭐{x} خبرة · الخسران: ⭐10 · التعادل: ⭐20 — بتوصل في صندوق الرسايل', close: 'إغلاق' },
  en: { btn: 'War', title: 'War Map', hint: '10 castles on one map. Red castles are played by the computer — they grow, fight each other and may attack you.', you: 'You', bot: '🤖 Computer', mine: '🔵 Yours', lv: 'Level {l}', power: '⚔️ Power {p}', army: 'Army', attack: '⚔️ Attack the castle', yours: 'This castle is yours — it pays you tribute every 10 minutes', tribute: 'Tribute', collect: '💰 Collect tribute', nothing: 'No tribute yet', got: '💰 Tribute collected: {r}', marching: '🚶 {a} army marching on {b}', coming: '⚔️ {a} army is coming to attack your castle! Arrives in {s} s', news: 'War news', noNews: 'No news yet', shield: '🛡️ Protected until {h}', meCastle: 'Your castle and kingdom. Your army: {n} soldiers', lowLevel: 'The computer starts attacking you from level 2', arrive: 'arrives in {s} s',
    n_botWin: '{a} won a battle at {d}', n_botLose: '{d} held off {a}', n_meWin: '🏆 You took {c}!', n_meLose: '😅 {c} held off your attack', n_lostCastle: '😢 {by} took {c} from you', n_heldCastle: '🛡️ {c} held off {by}', n_meHeld: '🏆 You held off {by} at your castle', n_meRaided: '{by} came and left', n_liveWin: '🏆 You won a live war against {v}', n_liveLose: '⚔️ You lost a live war against {v}', n_liveDraw: '🤝 Live war draw against {v}',
    level: 'Level: {l}', pw: 'Power: {p}', st_me: '🏰 Your castle', st_mine: '🔵 Yours', st_foe: '🔴 Enemy', st_locked: '🔒 Locked', st_on: '🟢 Online now', st_off: '⚪ Offline', st_busy: '⚔️ In a battle', st_bot: '🤖 Computer',
    newN: 'You have {n} new reports', newOne: 'You have a new report', newNone: 'No new reports', rank: 'Ranking', rules: 'War rules', rewards: 'War rewards', visit: '🏰 Visit', locked: '🔒 Protected until {h}', offBtn: 'Not online now', busyBtn: 'In a battle now', noTribute: 'No tribute yet', meNote: 'Choose a castle on the map to see it',
    cfTitle: '⚔️ Confirm the attack', cfThem: '{c} army', cfYou: 'Choose your soldiers (up to {n})', cfGo: '⚔️ Start the attack', cfNone: 'Choose at least one soldier', cfNoArmy: 'You have no soldiers — train an army in the barracks first', cfVs: '⚔️ Your power: {a} · 🛡️ Their power: {d}', cfNote: 'The battle is played here on your device (castle siege)', cfLocked: 'This castle is protected until {h}',
    rkTitle: '🏆 Kingdom ranking', rkSub: 'By their real power right now', rkName: 'Kingdom', rkLv: 'Level', rkPw: 'Power', rkHeld: 'Castles you hold: {n}',
    ruTitle: '📜 War rules', ru: ['The computer trains a new soldier every {grow} minutes and grows a level every {lvl} hours (up to level {max}).', 'A castle’s army is at most 4 + 2 × its level (up to 20 soldiers).', 'The computer sends an army every {m1}–{m2} minutes; a march takes {t1}–{t2} seconds.', 'The computer does not attack your castle before level 2, or while you have a peace treaty.', 'Your attack: choose up to 24 soldiers from your army; the battle is played on your device.', 'A castle you win is protected for {sh} minutes and pays you tribute every {tr} minutes (kept up to 6 hours).', 'If the computer attacks a castle you hold and is stronger, it takes it.', 'Live war: against a real player online on the same map. A challenge waits 30 seconds; up to {n} wars a day.', 'In a live war, closing the game for 20 seconds counts as giving up. Nobody loses buildings or resources.'],
    rwTitle: '🎁 War rewards', rwTrib: '💰 Tribute from your castles', rwTribNone: 'You hold no castles yet — attack one and win it', rwDue: 'waiting: ×{n}', rwTake: '💰 Collect tribute', rwWin: '🏰 Reward for taking each castle', rwWinTxt: 'Given automatically when you win the siege', rwLive: '⚔️ Live war', rwLiveTxt: 'Winner: 🪙{g} + ⭐{x} XP · loser: ⭐10 · draw: ⭐20 — sent to your inbox', close: 'Close' },
};
export const wr = (k, p = {}) => { const v = (T[lang()] || T.ar)[k]; return typeof v !== 'string' ? (v == null ? k : v) : v.replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? p[x] : '')); };
const nm = (id) => { const c = castleById(id); return c ? (lang() === 'en' ? c.en : c.n) : id; };
const ico = { gold: '🪙', food: '🍞', wood: '🪵', stone: '🪨', iron: '⛓️' };
const resTxt = (r) => Object.entries(r).map(([k, v]) => `${ico[k]}${v}`).join(' ');
const hhmm = (t) => new Date(t).toLocaleTimeString(lang() === 'en' ? 'en-GB' : 'ar-EG', { hour: '2-digit', minute: '2-digit' });
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const A = 'assets/warmap/';
const plain = (k) => wr(k).replace(/^\S+\s/, ''); // the text without its emoji (the card has its own dot)
// the painted map (design pixels) and where each kingdom's label, owner icon and stars sit on it
export const MAP = { w: 1113, h: 724, kMin: 0.48, at: {
  lion: { icon: [104, 145, 36], pill: [102, 152, 302, 230], stars: [106, 12, 202, 52] }, eagle: { icon: [377, 110, 36], pill: [344, 88, 552, 174], stars: [396, -12, 492, 28] },
  bear: { icon: [654, 138, 36], pill: [624, 113, 826, 194], stars: [676, 4, 772, 42] }, dragon: { icon: [921, 183, 36], pill: [889, 163, 1104, 247], stars: [952, 40, 1046, 82] },
  tiger: { icon: [69, 390, 36], pill: [39, 368, 248, 454], stars: [90, 256, 186, 292] }, fox: { icon: [347, 337, 36], pill: [314, 315, 526, 400], stars: [367, 200, 461, 240] },
  falcon: { icon: [644, 343, 36], pill: [614, 320, 831, 404], stars: [675, 203, 771, 244] }, whale: { icon: [934, 475, 36], pill: [899, 455, 1116, 540], stars: [967, 338, 1061, 377] },
  elephant: { icon: [142, 618, 36], pill: [109, 598, 324, 684], stars: [167, 473, 261, 514] }, me: { icon: null, pill: [522, 594, 702, 682], stars: null } } };
const mid = (id) => { const p = MAP.at[id].pill; return [(p[0] + p[2]) / 2, (p[1] + p[3]) / 2]; };
const STAR = (on) => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 1.8l3.1 6.4 7 .9-5.1 4.9 1.3 7-6.3-3.4-6.3 3.4 1.3-7L1.9 9.1l7-.9z"/></svg>`;
const starsOf = (lv) => Math.max(1, Math.min(3, Math.ceil((lv || 1) / 2))); // level shown as 1–3 stars (1–2 ★, 3–4 ★★, 5+ ★★★)

export class WarUI {
  constructor(game) { this.g = game; this.sel = 'me'; this.pop = null; this.want = null; this.cam = { s: 0.5, tx: 0, ty: 0 }; }
  get W() { return this.g.war; }
  el() {
    let e = document.getElementById('warp'); if (e) return e;
    e = document.createElement('div'); e.id = 'warp'; e.className = 'panel wm'; document.getElementById('ui').appendChild(e);
    e.innerHTML = `<div class="wm-top"><img class="wm-logo" src="${A}logo.png" alt="" draggable="false"><div class="wm-title"><img src="${A}ribbon.png" alt="" draggable="false"><b></b></div></div>
      <div class="wm-body"><aside class="wm-side"><div class="wdet"></div><button class="wm-news" data-pop="news"></button><div class="wm-btns">
        <button data-pop="rank"><img src="${A}b_rank.png" alt="" draggable="false"><span></span></button><button data-pop="rules"><img src="${A}b_rules.png" alt="" draggable="false"><span></span></button><button data-pop="rewards"><img src="${A}b_rewards.png" alt="" draggable="false"><span></span></button></div></aside>
        <div class="wm-mapwrap"><div class="wm-mapbox wmap"><img class="wm-fill" src="${A}map.jpg" alt="" draggable="false"><div class="wm-world"><img class="wm-art" src="${A}map.jpg" alt="" draggable="false"><div class="wm-nodes"></div></div>
          <div class="wm-zoom"><button data-z="1">+</button><button data-z="-1">−</button></div></div><button class="wm-x x" data-wx="1" aria-label="✕"><img src="${A}close.png" alt="✕" draggable="false"></button></div></div>
      <div class="wm-modal"></div>`;
    e.addEventListener('click', (ev) => this.click(ev)); this.drag(e.querySelector('.wm-mapbox')); addEventListener('resize', () => { if (this.isOpen()) { this.sizes(); this.fit(true); } });
    return e;
  }
  open() { this.g.ui.closeAll('warp'); const e = this.el(); e.classList.add('on'); this.sizes(); this.render(); this.fit(true); sfx('click'); }
  close() { const e = document.getElementById('warp'); if (e) e.classList.remove('on'); this.pop = null; }
  isOpen() { const e = document.getElementById('warp'); return !!(e && e.classList.contains('on')); }
  // screen size → the design unit (the picture is 1672 × 941)
  sizes() { const e = this.el(), u = Math.min(innerHeight / 941, innerWidth / 1672); e.style.setProperty('--u', u + 'px'); e.dir = lang() === 'en' ? 'ltr' : 'rtl'; }

  // ---------- the map camera: drag, pinch, wheel, glide to a kingdom ----------
  box() { const b = this.el().querySelector('.wm-mapbox'); return [b.clientWidth, b.clientHeight]; }
  limits() { const [bw, bh] = this.box(); const cover = Math.max(bw / MAP.w, bh / MAP.h), fit = Math.min(bw / MAP.w, bh / MAP.h); return { cover, min: fit, max: Math.max(cover * 2.4, 1.3) }; }
  fit(keep) { const L = this.limits(), c = this.cam; if (!keep || !this.fitted) { c.s = L.min; /* the whole map, like the picture; drag and pinch to come closer */ const [bw, bh] = this.box(); c.tx = (bw - MAP.w * c.s) / 2; c.ty = (bh - MAP.h * c.s) / 2; } c.s = Math.min(L.max, Math.max(L.min, c.s)); this.fitted = true; this.apply(); }
  clamp() { const c = this.cam, [bw, bh] = this.box(), W = MAP.w * c.s, H = MAP.h * c.s; c.tx = W <= bw ? (bw - W) / 2 : Math.min(0, Math.max(bw - W, c.tx)); c.ty = H <= bh ? (bh - H) / 2 : Math.min(0, Math.max(bh - H, c.ty)); }
  apply(anim) { this.clamp(); const w = this.el().querySelector('.wm-world'), c = this.cam; w.classList.toggle('anim', !!anim); w.style.transform = `translate(${c.tx}px,${c.ty}px) scale(${c.s})`; w.style.setProperty('--k', Math.max(1, MAP.kMin / c.s)); }
  zoomAt(f, px, py) { const c = this.cam, L = this.limits(), s = Math.min(L.max, Math.max(L.min, c.s * f)); c.tx = px - (px - c.tx) * (s / c.s); c.ty = py - (py - c.ty) * (s / c.s); c.s = s; this.apply(); }
  focus(id, anim = true) { if (!MAP.at[id]) return; const [x, y] = mid(id), [bw, bh] = this.box(), c = this.cam; c.tx = bw / 2 - x * c.s; c.ty = bh / 2 - y * c.s; this.apply(anim); }
  drag(box) {
    const P = new Map(); let start = null, moved = 0, pinch = null;
    const pt = (ev) => { const r = box.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    box.addEventListener('pointerdown', (ev) => { if (ev.target.closest('.wm-zoom')) return; if (ev.isPrimary) P.clear(); /* a new gesture: forget fingers whose 'up' got lost */ P.set(ev.pointerId, pt(ev)); if (P.size === 1) { start = pt(ev); moved = 0; this.dragged = false; } pinch = null; });
    box.addEventListener('pointermove', (ev) => {
      if (!P.has(ev.pointerId)) return; const prev = P.get(ev.pointerId), now = pt(ev); P.set(ev.pointerId, now);
      if (P.size === 1) { moved += Math.abs(now[0] - prev[0]) + Math.abs(now[1] - prev[1]); this.cam.tx += now[0] - prev[0]; this.cam.ty += now[1] - prev[1]; this.apply(); }
      else if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pinch) { this.zoomAt(d / pinch.d, m[0], m[1]); this.cam.tx += m[0] - pinch.m[0]; this.cam.ty += m[1] - pinch.m[1]; this.apply(); } pinch = { d, m }; moved += 99; }
      if (moved > 8 && !this.dragged) { this.dragged = true; for (const id of P.keys()) { try { box.setPointerCapture(id); } catch (e) {} } } }); // capture only a real drag, so a tap still reaches the kingdom
    const up = (ev) => { P.delete(ev.pointerId); pinch = null; if (!P.size) setTimeout(() => { this.dragged = false; }, 0); };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('wheel', (ev) => { ev.preventDefault(); const [x, y] = pt(ev); this.zoomAt(ev.deltaY < 0 ? 1.15 : 1 / 1.15, x, y); }, { passive: false });
  }

  // ---------- taps ----------
  click(ev) {
    const b = ev.target.closest('button,[data-c]'); if (!b) return; const d = b.dataset;
    if (d.wx) { this.close(); sfx('click'); return; }
    if (d.mx) { this.pop = null; this.renderPop(); sfx('click'); return; }
    if (d.c) { if (this.dragged) return; this.sel = d.c; this.render(); this.focus(d.c); sfx('click'); return; }
    if (d.z) { const [bw, bh] = this.box(); this.zoomAt(d.z === '1' ? 1.3 : 1 / 1.3, bw / 2, bh / 2); sfx('click'); return; }
    if (d.pop) { this.pop = d.pop; if (d.pop === 'news') { this.W.w.newsSeen = Date.now(); this.g.save(); } this.renderPop(); this.render(); sfx('click'); return; }
    if (d.live) { const L = this.g.live, o = L && L.byCastle()[d.live]; if (o) L.challenge(o.id, o.name); return; }
    if (d.visit) { this.g.visit(d.visit); return; }
    if (d.attack) { this.want = null; this.pop = 'attack:' + d.attack; this.renderPop(); sfx('click'); return; }
    if (d.plus || d.minus) { const k = d.plus || d.minus, have = this.have(), tot = Object.values(this.want).reduce((a, x) => a + x, 0); if (d.plus && (this.want[k] || 0) < (have[k] || 0) && tot < 24) this.want[k] = (this.want[k] || 0) + 1; if (d.minus) this.want[k] = Math.max(0, (this.want[k] || 0) - 1); this.renderPop(); sfx('click'); return; }
    if (d.go) { const tot = Object.values(this.want || {}).reduce((a, x) => a + x, 0); if (!tot) { this.g.ui.toast(wr('cfNone')); sfx('error'); return; } const x = this.W.bot(d.go); if (!x || x.owner === 'me' || x.shieldUntil > Date.now()) { sfx('error'); return; }
      const r = this.g.state.realm || (this.g.state.realm = {}); r.prep = { ...this.want }; this.g.save(); this.g.goWar(d.go); return; }
    if (d.collect) { const r = this.W.collect(); if (!Object.keys(r).length) { this.g.ui.toast(wr('nothing')); sfx('error'); return; } for (const k in r) this.g.eco.add(k, r[k]); this.g.ui.toast(wr('got', { r: resTxt(r) })); sfx('coin'); this.g.save(); this.g.ui.update(); this.render(); this.renderPop(); }
  }
  have() { const c = {}; for (const u of this.g.army ? this.g.army.units : []) if (UNIT_ORDER.includes(u.type)) c[u.type] = (c[u.type] || 0) + 1; return c; }

  // ---------- what each kingdom is right now (real data only) ----------
  info(id) {
    const W = this.W, now = Date.now(), P = this.g.live ? this.g.live.byCastle() : {}, c = castleById(id);
    if (id === 'me') { const me = this.g.net && this.g.net.me; return { id, kind: 'me', name: me && me.name ? kingdomName(me.name, lang()) : nm('me'), pin: nm('me'), lv: this.g.state.level, power: Math.round(W.power('me')), st: me && navigator.onLine !== false ? 'on' : 'off', pst: 'me', icon: null }; }
    const p = P[id]; if (p) return { id, kind: 'player', p, name: kingdomName(p.name, lang()), pin: kingdomName(p.name, lang()), lv: p.level || 1, power: Math.round(p.power || 0), st: p.busy ? 'busy' : p.online ? 'on' : 'off', icon: A + 'ic_player.png' };
    const x = W.bot(id), locked = x.owner !== 'me' && x.shieldUntil > now;
    return { id, kind: x.owner === 'me' ? 'mine' : 'bot', x, name: nm(id), pin: nm(id), lv: x.lv, power: Math.round(W.power(id) + (x.owner === 'me' ? 0 : x.lv * 6)), st: x.owner === 'me' ? 'mine' : locked ? 'locked' : 'foe', locked, icon: id === 'lion' ? null : A + 'ic_' + id + '.png', emoji: c.i };
  }
  render() {
    const e = this.el(), W = this.W, w = W.w, now = Date.now(); e.querySelector('.wm-title b').textContent = wr('title');
    e.querySelectorAll('.wm-btns span').forEach((s, k) => { s.textContent = wr(['rank', 'rules', 'rewards'][k]); });
    // the kingdoms on the map
    let html = '';
    for (const c of WAR_CASTLES) { const I = this.info(c.id), L = MAP.at[c.id], [x0, y0, x1, y1] = L.pill, sel = c.id === this.sel ? ' sel' : '';
      if (L.stars) { const [a, b, a2, b2] = L.stars, n = starsOf(I.lv); html += `<span class="wst${sel}" data-c="${c.id}" style="left:${a}px;top:${b}px;width:${a2 - a}px;height:${b2 - b}px">${STAR(n >= 1)}${STAR(n >= 3)}${STAR(n >= 2)}</span>`; }
      const [gx, gy] = mid(c.id), pad = L.icon ? Math.max(12, L.icon[0] + L.icon[2] - x0 + 4) : 12; html += `<div class="wkg" style="left:${gx}px;top:${gy}px">`; // the label and the owner icon grow together when the map is small
      if (L.icon) { const [cx, cy, r] = L.icon; html += `<span class="wic ${I.kind}${sel}" data-c="${c.id}" style="left:${cx - r - gx}px;top:${cy - r - gy}px;width:${2 * r}px;height:${2 * r}px">${I.icon ? `<img src="${I.icon}" alt="" draggable="false">` : `<i>${I.emoji}</i>`}</span>`; }
      html += `<button class="wcs ${I.kind}${I.kind === 'player' && I.st === 'on' ? ' live' : ''}${sel}" data-c="${c.id}" dir="auto" style="left:${x0 - gx}px;top:${y0 - gy}px;width:${x1 - x0}px;height:${y1 - y0}px;padding-left:${pad}px"><b>${esc(I.pin)}</b><small>${wr('lv', { l: I.lv })}</small><em>${I.kind === 'me' ? '⚔️ ' + I.power : wr('st_' + I.st)}</em></button></div>`; }
    for (const m of w.marches) { const [ax, ay] = mid(m.from), [bx, by] = mid(m.to), k = Math.min(1, (now - m.at) / (m.arrive - m.at)); html += `<span class="wmarch ${m.to === 'me' ? 'tome' : ''}" data-m="${m.id}" style="left:${ax + (bx - ax) * k}px;top:${ay + (by - ay) * k}px" title="${esc(nm(m.from))} → ${esc(nm(m.to))}">⚔️</span>`; }
    e.querySelector('.wm-nodes').innerHTML = html;
    // the chosen kingdom's card
    const I = this.info(this.sel) || this.info('me'), pic = I.kind === 'me' || I.kind === 'player' ? `<img class="wpor" src="${A}portrait.png" alt="" draggable="false">` : `<span class="wpor bot">${I.icon ? `<img src="${I.icon}" alt="" draggable="false">` : `<i>${I.emoji}</i>`}</span>`;
    const dot = { me: 'on', off: 'off', mine: 'on', on: 'on', off: 'off', busy: 'busy', foe: 'foe', locked: 'off' }[I.st];
    let act = '', extra = '';
    if (I.kind === 'me') { const due = W.dueTotal(); act = due ? `<button class="wbig ok" data-collect="1">${wr('collect')} ×${due}</button>` : `<button class="wbig ok" disabled>${wr('noTribute')}</button>`; extra = `<p class="wnote">${this.g.state.level < 2 ? wr('lowLevel') : wr('meNote')}</p>`; }
    else if (I.kind === 'player') { act = I.st === 'on' ? `<button class="wbig ok" data-live="${I.id}">${lw('ask')}</button>` : `<button class="wbig ok" disabled>${wr(I.st === 'busy' ? 'busyBtn' : 'offBtn')}</button>`; extra = `<button class="wsm ghost" data-visit="${esc(I.p.id)}">${wr('visit')}</button>`; }
    else if (I.kind === 'mine') act = I.x.due ? `<button class="wbig ok" data-collect="1">${wr('collect')} ×${I.x.due}</button>` : `<button class="wbig ok" disabled>${wr('noTribute')}</button>`;
    else act = I.locked ? `<button class="wbig ok" disabled>${wr('locked', { h: hhmm(I.x.shieldUntil) })}</button>` : `<button class="wbig ok" data-attack="${I.id}">${wr('attack')}</button>`;
    e.querySelector('.wdet').innerHTML = `<div class="wcard">${pic}<ul><li dir="auto"><img src="${A}i_person.png" alt="">${esc(I.name)}</li><li><span class="lvb">${STAR(true)}<b>${I.lv}</b></span>${wr('level', { l: I.lv })}</li><li><img src="${A}i_swords.png" alt="">${wr('pw', { p: `<b class="pv">${I.power}</b>` })}</li><li><i class="wdot ${dot}"></i>${(I.kind === 'bot' ? plain('st_bot') + ' · ' : '') + plain('st_' + I.st)}</li></ul></div>${act}${extra}`;
    // the news card
    const seen = w.newsSeen || 0, unread = w.log.filter((x) => x.at > seen).length, coming = w.marches.filter((m) => m.to === 'me');
    const list = [...coming.map((m) => `<li class="warn">${wr('coming', { a: esc(nm(m.from)), s: Math.max(0, Math.ceil((m.arrive - now) / 1000)) })}</li>`), ...w.log.slice(0, 3).map((x) => `<li class="${x.at > seen ? 'new' : ''}">${this.newsTxt(x)}</li>`)].join('');
    e.querySelector('.wm-news').innerHTML = `<span class="wscr"><img src="${A}scroll.png" alt="">${unread ? `<i>${unread}</i>` : ''}</span><span class="wnt"><b>${wr('news')}</b><small>${coming.length ? wr('coming', { a: esc(nm(coming[0].from)), s: Math.max(0, Math.ceil((coming[0].arrive - now) / 1000)) }) : unread > 1 ? wr('newN', { n: unread }) : unread ? wr('newOne') : wr('newNone')}</small><ul class="wnl">${list}</ul></span><b class="wchev">‹</b>`;
    if (this.pop && this.pop !== 'news' && !this.pop.startsWith('attack')) this.renderPop();
  }
  newsTxt(x) { return `${wr('n_' + x.k, { a: esc(nm(x.a)), d: esc(nm(x.d)), c: esc(nm(x.c)), by: esc(nm(x.by)), v: esc(x.v || '') })} · <small>${hhmm(x.at)}</small>`; }
  // the moving armies only (called every second while the screen is open)
  moveMarches() { const now = Date.now(); for (const m of this.W.w.marches) { const e = document.querySelector(`#warp [data-m="${m.id}"]`); if (!e) { this.render(); return; } const [ax, ay] = mid(m.from), [bx, by] = mid(m.to), k = Math.min(1, (now - m.at) / (m.arrive - m.at)); e.style.left = (ax + (bx - ax) * k) + 'px'; e.style.top = (ay + (by - ay) * k) + 'px'; } if (this.W.w.marches.length !== document.querySelectorAll('#warp [data-m]').length) this.render(); }

  // ---------- windows: news, ranking, rules, rewards, attack ----------
  renderPop() {
    const m = this.el().querySelector('.wm-modal'); if (!this.pop) { m.classList.remove('on'); m.innerHTML = ''; return; }
    const W = this.W, w = W.w, card = (title, body) => `<div class="wm-card"><div class="wm-ch"><b>${title}</b><button class="x" data-mx="1">✕</button></div><div class="wm-cb">${body}</div></div>`;
    let h = '';
    if (this.pop === 'news') { const seen = this.lastSeen || 0, coming = w.marches.filter((x) => x.to === 'me').map((x) => `<li class="warn">${wr('coming', { a: esc(nm(x.from)), s: Math.max(0, Math.ceil((x.arrive - Date.now()) / 1000)) })}</li>`).join('');
      h = card('📜 ' + wr('news'), `<ul class="wm-list">${coming}${w.log.map((x) => `<li>${this.newsTxt(x)}</li>`).join('') || (coming ? '' : `<li class="none">${wr('noNews')}</li>`)}</ul>`); }
    else if (this.pop === 'rank') {
      const rows = WAR_CASTLES.map((c) => this.info(c.id)).sort((a, b) => b.power - a.power).map((I, k) => `<tr class="${I.kind === 'me' ? 'me' : ''}"><td>${k + 1}</td><td dir="auto">${I.kind === 'player' ? '👤' : I.kind === 'me' ? '🏰' : castleById(I.id).i} ${esc(I.name)}</td><td>${I.lv}</td><td>${I.power}</td><td>${wr('st_' + I.st)}</td></tr>`).join('');
      const held = Object.values(w.castles).filter((x) => x.owner === 'me').length;
      h = card(wr('rkTitle'), `<p class="wm-sub">${wr('rkSub')} · ${wr('rkHeld', { n: held })}</p><table class="wm-tab"><tr><th>#</th><th>${wr('rkName')}</th><th>${wr('rkLv')}</th><th>${wr('rkPw')}</th><th></th></tr>${rows}</table>`); }
    else if (this.pop === 'rules') { const p = { grow: RULES.growEvery / 60e3, lvl: RULES.levelEvery / 3600e3, max: RULES.maxLv, m1: RULES.marchEvery[0] / 60e3, m2: RULES.marchEvery[1] / 60e3, t1: RULES.marchTime[0] / 1e3, t2: RULES.marchTime[1] / 1e3, sh: RULES.shieldAfterWin / 60e3, tr: RULES.tributeEvery / 60e3, n: LIVE.perDay };
      h = card(wr('ruTitle'), `<ol class="wm-list">${wr('ru').map((s) => `<li>${s.replace(/\{(\w+)\}/g, (_, x) => p[x])}</li>`).join('')}</ol>`); }
    else if (this.pop === 'rewards') {
      const own = Object.entries(w.castles).filter(([, x]) => x.owner === 'me'), due = W.dueTotal();
      const trib = own.length ? own.map(([id, x]) => `<li>${castleById(id).i} ${esc(nm(id))} · ${resTxt(tributeOf(x.lv))} <small>${wr('rwDue', { n: x.due || 0 })}</small></li>`).join('') : `<li class="none">${wr('rwTribNone')}</li>`;
      const wins = Object.entries(w.castles).filter(([id, x]) => x.owner !== 'me' && !(this.g.live && this.g.live.byCastle()[id])).map(([id]) => { const R = W.siegeRegion(id); return `<li>${castleById(id).i} ${esc(nm(id))} · ${resTxt(R.res)} · ⭐${R.xp}</li>`; }).join('');
      h = card(wr('rwTitle'), `<h4>${wr('rwTrib')}</h4><ul class="wm-list">${trib}</ul>${own.length ? `<button class="ok" data-collect="1" ${due ? '' : 'disabled'}>${due ? wr('rwTake') + ' ×' + due : wr('noTribute')}</button>` : ''}
        <h4>${wr('rwWin')}</h4><p class="wm-sub">${wr('rwWinTxt')}</p><ul class="wm-list">${wins}</ul><h4>${wr('rwLive')}</h4><p class="wm-sub">${wr('rwLiveTxt', { g: LIVE.reward.gold, x: LIVE.xp })}</p>`); }
    else if (this.pop.startsWith('attack:')) {
      const id = this.pop.slice(7), x = W.bot(id), have = this.have(); if (!x) { this.pop = null; return this.renderPop(); }
      if (!this.want) { const prep = (this.g.state.realm && this.g.state.realm.prep) || null; this.want = {}; let n = 0; for (const k of UNIT_ORDER) { this.want[k] = Math.min(have[k] || 0, prep ? prep[k] || 0 : have[k] || 0, 24 - n); n += this.want[k]; } }
      const tot = Object.values(this.want).reduce((a, b) => a + b, 0), mine = UNIT_ORDER.reduce((n, k) => n + (this.want[k] || 0) * UNIT_POWER[k], 0), garrison = armyList(x.army).slice(0, 20), theirs = armyPower(garrison);
      const them = UNIT_ORDER.filter((k) => x.army[k]).map((k) => `<span><img src="${portrait(k)}" alt="">×${x.army[k]}</span>`).join('') || '—';
      const pick = UNIT_ORDER.filter((k) => have[k]).map((k) => `<div class="wpr"><img src="${portrait(k)}" alt=""><button data-minus="${k}" ${!this.want[k] ? 'disabled' : ''}>−</button><b>${this.want[k] || 0}<small>/${have[k]}</small></b><button data-plus="${k}" ${(this.want[k] || 0) >= have[k] || tot >= 24 ? 'disabled' : ''}>+</button></div>`).join('');
      const locked = x.shieldUntil > Date.now();
      h = card(wr('cfTitle'), `<div class="wm-tgt">${id === 'lion' ? `<i>${castleById(id).i}</i>` : `<img src="${A}ic_${id}.png" alt="">`}<div><b>${esc(nm(id))}</b><small>${wr('lv', { l: x.lv })} · ${wr('power', { p: theirs })} · ${Object.values(x.army).reduce((a, b) => a + b, 0)}/${armyCap(x.lv)}</small></div></div>
        <p class="wm-sub">${wr('cfThem', { c: esc(nm(id)) })}</p><div class="warmy">${them}</div><h4>${wr('cfYou', { n: 24 })}</h4>${pick ? `<div class="wpick">${pick}</div>` : `<p class="wnote">${wr('cfNoArmy')}</p>`}
        <p class="wm-vs">${wr('cfVs', { a: mine, d: theirs })}</p><p class="wm-sub">${locked ? wr('cfLocked', { h: hhmm(x.shieldUntil) }) : wr('cfNote')}</p><button class="ok wbig" data-go="${id}" ${!tot || locked ? 'disabled' : ''}>${wr('cfGo')}</button>`); }
    m.innerHTML = h; m.classList.add('on');
  }
}
