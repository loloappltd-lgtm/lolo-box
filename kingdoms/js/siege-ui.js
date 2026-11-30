// LOLO KINGDOMS — screens for the territory map and castle sieges: the map panel (regions, owners, strength, status),
// the siege bar (both kingdoms, their strength, walls, progress, castle mini map, prepare / start / charge / retreat)
// the "prepare the army" sheet and the result card. Landscape phone first; big buttons; purple / gold / blue.
import { portrait } from './portraits.js';
import { REGIONS, PARTS, UNIT_POWER, armyPower } from './data/sieges.js';
import { UNIT_ORDER } from './data/units.js';
import { RESOURCES } from './data/resources.js';
import { kingdomName } from './data/social.js';
import { regionById } from './realm.js';
import { L, lang } from './i18n.js';
import { sfx } from './audio.js';

const $ = (q) => document.querySelector(q);
const AR = {
  realm: 'خريطة الأراضي', realmBtn: 'الأراضي', online: '🌍 أونلاين: الأراضي مشتركة مع كل اللاعبين والسيرفر هو اللي بيحكم', offline: '🧪 وضع تجريبي على الجهاز ده (من غير سيرفر)',
  st_mine: 'ملكك', st_free: 'حرة', st_owned: 'مملوكة', st_protected: 'محمية 🛡️', st_siege: 'تحت الحصار ⚔️', owner: 'المالك', you: 'أنت', bandits: 'قطاع الطرق', nobody: 'مفيش',
  defense: 'الدفاع', strength: 'قوة الجيش', resources: 'الموارد', goSiege: '⚔️ جهّز الحصار', claim: '🚩 ضمّها', openCamp: '⛺ افتح الحملات', soon: 'قريبًا', reward: 'المكافأة (أول مرة بس)',
  why_level: 'محتاج مستوى {l}', why_far: 'لازم يكون جنبها أرض بتاعتك', why_soon: 'هتفتح قريبًا', why_protected: 'محمية لحد {h}', why_busy: 'في حد بيحاصرها دلوقتي', why_daily: 'خلّصت حصارات النهارده — تعالى بكرة',
  why_retry: 'تقدر تحاول تاني الساعة {h}', why_noArmy: 'محتاج جنود الأول', why_mine: 'دي بتاعتك 🎉', why_taken: 'مملوكة لمملكة تانية', why_none: '—', why_cost: 'محتاج {c}', why_net: 'مش قادر أوصل للسيرفر', why_x: 'مش متاح دلوقتي',
  log: '📜 سجل الحصار', you2: 'جيشك', start: '⚔️ ابدأ الحصار', prep: '🛡️ تجهيز الجيش', back: '🏠 رجوع', charge: '⚔️ على البوابة!', retreat: '🏳️ انسحاب', hint: '🎯 دوس على منجنيق وبعدين على سور أو برج',
  hintReady: 'جيشك في المعسكر. جهّز الجيش وبعدين ابدأ الحصار', walls: 'الأسوار', towers: 'الأبراج', gate: 'البوابة', progress: 'تقدم الحصار', o1: '🧱 طريق', o2: '⚔️ المدافعين', o3: '🚩 العلم',
  prepTitle: '🛡️ تجهيز جيش الحصار', prepHint: 'المنجنيق بس هو اللي بيهدّ الأسوار والأبراج. السيافين بيضربوا البوابة. المدافعين جوّه القلعة.', prepYou: 'قوة جيشك', prepThem: 'قوة المدافعين', ok: 'تمام',
  siegeOpen: '🧱 الطريق اتفتح! جنودك داخلين القلعة', siegeBreach: '💥 ثغرة في السور!', siegeGateDown: '🚪 البوابة وقعت!', siegeTowerDown: '🗼 برج وقع!', siegeCharge: '⚔️ جنودك بيهجموا على البوابة', catSel: '🎯 المنجنيق جاهز — دوس على سور أو برج أو البوابة',
  aimed: '🎯 المنجنيق بيضرب الهدف ده', noCat: 'مفيش منجنيق في جيشك', catOff: 'لغيت اختيار المنجنيق',
  res_win: '🏆 القلعة بقت بتاعتك!', res_lose: '😅 الأسوار صمدت', res_time: '⏳ الوقت خلص', res_retreat: '🏳️ انسحبت من الحصار', resArmy: 'جيشك: {a} من {A} · المدافعين: {d} من {D} · {s} ثانية',
  resParts: 'اتهدّ: {n} من {N} جزء', resReward: '🎁 {r} و⭐ {x} خبرة', resRewardHome: 'المكافأة هتوصلك أول ما ترجع مملكتك', resNoReward: 'المكافأة اتاخدت قبل كده (مرة واحدة بس)',
  resSafe: 'جنودك رجعوا سالمين، ومفيش أي حاجة اتاخدت من مملكتك', resTest: '🧪 وضع تجريبي: النتيجة محفوظة على الجهاز ده بس', resRetry: 'تقدر تحاول تاني بعد 10 دقايق', resLost: 'القلعة اتاخدت قبلك — المكافأة مش ليك المرة دي', home: '🏠 مملكتي',
  w_win: '🏆 التحالف كسب المعركة!', w_lose: '😅 المعركة كانت صعبة', w_time: '⏳ الوقت خلص', w_retreat: '🏳️ انسحاب', sec: 'ث', claimed: '🚩 {n} بقت بتاعتك! {r}', siegeWait: '⏳ لحظة…',
};
const EN = {
  realm: 'Territory map', realmBtn: 'Lands', online: '🌍 Online: lands are shared by all players and the server decides', offline: '🧪 Test mode on this device (no server)',
  st_mine: 'Yours', st_free: 'Free', st_owned: 'Owned', st_protected: 'Protected 🛡️', st_siege: 'Under siege ⚔️', owner: 'Owner', you: 'You', bandits: 'Bandits', nobody: 'Nobody',
  defense: 'Defense', strength: 'Army strength', resources: 'Resources', goSiege: '⚔️ Prepare the siege', claim: '🚩 Claim it', openCamp: '⛺ Open campaign', soon: 'Soon', reward: 'Reward (first time only)',
  why_level: 'Needs level {l}', why_far: 'You need a land next to it', why_soon: 'Opens soon', why_protected: 'Protected until {h}', why_busy: 'Someone is besieging it now', why_daily: 'No more sieges today — come back tomorrow',
  why_retry: 'You can try again at {h}', why_noArmy: 'You need soldiers first', why_mine: 'It is yours 🎉', why_taken: 'Owned by another kingdom', why_none: '—', why_cost: 'Needs {c}', why_net: 'Can’t reach the server', why_x: 'Not available now',
  log: '📜 Siege log', you2: 'Your army', start: '⚔️ Start the siege', prep: '🛡️ Prepare army', back: '🏠 Back', charge: '⚔️ To the gate!', retreat: '🏳️ Retreat', hint: '🎯 Tap a catapult, then a wall or tower',
  hintReady: 'Your army is at the camp. Prepare it, then start the siege', walls: 'Walls', towers: 'Towers', gate: 'Gate', progress: 'Siege progress', o1: '🧱 Way in', o2: '⚔️ Defenders', o3: '🚩 Flag',
  prepTitle: '🛡️ Prepare the siege army', prepHint: 'Only catapults break walls and towers. Swordsmen hit the gate. The defenders wait inside.', prepYou: 'Your strength', prepThem: 'Defenders', ok: 'OK',
  siegeOpen: '🧱 The way is open! Your soldiers go in', siegeBreach: '💥 A breach in the wall!', siegeGateDown: '🚪 The gate fell!', siegeTowerDown: '🗼 A tower fell!', siegeCharge: '⚔️ Your soldiers attack the gate', catSel: '🎯 Catapult ready — tap a wall, tower or the gate',
  aimed: '🎯 The catapult aims there', noCat: 'No catapult in your army', catOff: 'Catapult unselected',
  res_win: '🏆 The castle is yours!', res_lose: '😅 The walls held', res_time: '⏳ Time is up', res_retreat: '🏳️ You retreated', resArmy: 'Your army: {a} of {A} · defenders: {d} of {D} · {s} s',
  resParts: 'Broken: {n} of {N} parts', resReward: '🎁 {r} and ⭐ {x} XP', resRewardHome: 'The reward arrives when you go back to your kingdom', resNoReward: 'Reward already taken before (only once)',
  resSafe: 'Your soldiers came back safe and nothing was taken from your kingdom', resTest: '🧪 Test mode: the result is saved on this device only', resRetry: 'You can try again in 10 minutes', resLost: 'Someone took the castle first — no reward this time', home: '🏠 My kingdom',
  w_win: '🏆 The alliance won the battle!', w_lose: '😅 A tough battle', w_time: '⏳ Time is up', w_retreat: '🏳️ Retreat', sec: 's', claimed: '🚩 {n} is yours! {r}', siegeWait: '⏳ One moment…',
};
export const st = (k, v) => { let s = (lang() === 'en' ? EN : AR)[k] ?? AR[k] ?? k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
const resTxt = (o) => Object.entries(o || {}).map(([k, n]) => n + ' ' + (RESOURCES.find((r) => r.id === k) || { i: k }).i).join(' ') || '—';
const hhmm = (t) => new Date(t).toLocaleTimeString(lang() === 'en' ? 'en-GB' : 'ar-EG', { hour: '2-digit', minute: '2-digit' });
const stars = (n) => '⭐'.repeat(Math.max(1, n || 1));
const armyLine = (list) => { const c = {}; for (const u of list) { const ty = u.type || u; c[ty] = (c[ty] || 0) + 1; } return UNIT_ORDER.filter((k) => c[k]).map((k) => `<span class="fu"><img src="${portrait(k)}" alt="">×${c[k]}</span>`).join(''); };

export class SiegeUI {
  constructor(game) { this.g = game; this.sel = 'wolf'; }
  el(id, cls) { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; if (cls) e.className = cls; $('#ui').appendChild(e); } return e; }
  toast(k) { this.g.ui.toast(st(k)); }
  why(k, i) { return st('why_' + k, { l: (i && i.r && i.r.lvl) || '', h: i ? hhmm(k === 'retry' ? (this.g.realm.s.retry[i.r.id] || 0) : i.shieldUntil || 0) : '' }); }
  // ---------- territory map ----------
  async openRealm() { const p = this.el('realm', 'panel'); p.classList.add('on'); this.renderRealm(); await this.g.realm.sync(); this.renderRealm(); }
  renderRealm() {
    const R = this.g.realm, p = this.el('realm', 'panel'); if (!R) return; const sel = regionById(this.sel) || REGIONS[0], I = R.info(sel.id);
    const lines = []; for (const r of REGIONS) for (const a of r.adj) if (r.id < a) { const b = regionById(a); lines.push(`<line x1="${r.at[0]}" y1="${r.at[1]}" x2="${b.at[0]}" y2="${b.at[1]}"/>`); }
    const nodes = REGIONS.map((r) => { const i = R.info(r.id); return `<button class="rg ${i.status} ${i.reach ? '' : 'far'} ${r.id === sel.id ? 'sel' : ''}" data-rg="${r.id}" style="left:${r.at[0]}%;top:${r.at[1]}%"><span class="ic">${r.i}</span><b>${L(r)}</b><em>${r.kind === 'home' ? st('you') : st('st_' + i.status)}</em></button>`; }).join('');
    const owner = I.owner === 'me' ? st('you') : I.owner === 'bandits' ? st('bandits') : I.owner === 'player' ? kingdomName(I.ownerName, lang()) : I.owner === 'ai' ? L(sel.owner) : st('nobody');
    let act = ''; if (sel.kind === 'castle') { const w = R.canSiege(sel.id); act = w ? `<p class="why">${this.why(w, I)}</p>` : `<button class="ok" data-siege="${sel.id}">${st('goSiege')}</button>`; }
    else if (sel.kind === 'free') { const w = R.canClaim(sel.id); act = w ? `<p class="why">${this.why(w, I)}</p>` : `<button class="ok" data-claim="${sel.id}">${st('claim')} (${resTxt(sel.cost)})</button>`; }
    else if (sel.kind === 'camp') act = `<button class="ghost" data-camp="1">${st('openCamp')}</button>`;
    const thumb = `<div class="th" style="background-image:url(assets/ui/realm/${sel.id}.jpg)"><span>${sel.i}</span></div>`;
    const info = `<div class="rinfo">${thumb}<div class="rt"><b>${sel.i} ${L(sel)}</b><span class="chip ${I.status}">${sel.kind === 'home' ? st('you') : st('st_' + I.status)}</span></div>
      <p>👑 ${st('owner')}: <b>${owner}</b></p>${sel.garrison ? `<p>🛡️ ${st('defense')}: ${stars(sel.defense)} · ⚡ ${st('strength')}: <b>${I.power}</b></p><div class="foes">${armyLine(sel.garrison)}</div>` : ''}
      ${sel.res ? `<p>📦 ${st(sel.kind === 'castle' ? 'reward' : 'resources')}: <b>${resTxt(sel.res)}</b>${sel.xp ? ` · ⭐ ${sel.xp}` : ''}</p>` : ''}${act}</div>`;
    const log = R.s.log.slice(0, 4).map((x) => `<li>${x.result === 'win' ? '🏆' : x.result === 'retreat' ? '🏳️' : '😅'} ${L(regionById(x.region) || { n: x.region })} · ${hhmm(x.at)}</li>`).join('');
    const html = `<div class="hd">🗺️ ${st('realm')}<button class="x" data-x="realm">✕</button></div><div class="mode ${R.online ? 'on' : ''}">${st(R.online ? 'online' : 'offline')}</div>
      <div class="rbody"><div class="rmap"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join('')}</svg>${nodes}</div>${info}</div>${log ? `<div class="rlog"><b>${st('log')}</b><ul>${log}</ul></div>` : ''}`;
    if (this.lastRealm === html) return; this.lastRealm = html; p.innerHTML = html;
    p.onclick = (e) => { const x = e.target.closest('[data-x]'); if (x) { p.classList.remove('on'); sfx('click'); return; } const n = e.target.closest('[data-rg]'); if (n) { this.sel = n.dataset.rg; sfx('click'); this.renderRealm(); return; }
      const s = e.target.closest('[data-siege]'); if (s) return this.g.goSiege(s.dataset.siege); const c = e.target.closest('[data-claim]'); if (c) return this.g.claimRegion(c.dataset.claim).then(() => this.renderRealm());
      if (e.target.closest('[data-camp]')) { p.classList.remove('on'); $('#bCamp').click(); } };
  }
  // ---------- siege bar ----------
  hud(attName, def) {
    const el = this.el('siegeHud'), V = this.g.siege; el.className = 'on ready';
    el.innerHTML = `<div class="stop"><div class="side a"><b>⚔️ ${attName}</b><small>⚡ <i id="shAp"></i></small><div class="bar"><i id="shA"></i></div><small id="shAn"></small></div>
      <div class="mid"><div class="clock" id="shT">0</div><div class="pg"><i id="shP"></i></div><div class="obj"><span id="sh1">${st('o1')}</span><span id="sh2">${st('o2')}</span><span id="sh3">${st('o3')}</span></div></div>
      <div class="side d"><b>🛡️ ${def}</b><small>⚡ <i id="shDp"></i></small><div class="bar"><i id="shD"></i></div><small id="shDn"></small></div></div>
      <div class="smini"><canvas id="shMap" width="216" height="108"></canvas><small id="shW"></small></div>
      <div class="shint" id="shHint">${st('hintReady')}</div>
      <div class="sbtm pre"><button id="shBack" class="g">${st('back')}</button><button id="shPrep" class="b">${st('prep')}</button><button id="shGo" class="y">${st('start')}</button></div>
      <div class="sbtm run"><button id="shCharge" class="b">${st('charge')}</button><button id="shSpeed" class="b">⏩ x2</button><button id="shRet" class="y">${st('retreat')}</button></div>`;
    $('#shBack').onclick = () => { sfx('click'); this.g.goHome(); }; $('#shPrep').onclick = () => { sfx('click'); this.prep(); }; $('#shGo').onclick = () => { sfx('click'); this.g.siegeGo(); };
    $('#shCharge').onclick = () => { if (this.g.siege && this.g.siege.charge()) { sfx('click'); $('#shCharge').disabled = true; } }; $('#shRet').onclick = () => { sfx('click'); this.g.finishSiege(true); };
    $('#shSpeed').onclick = () => { if (!V) return; V.speed = V.speed === 1 ? 2 : 1; $('#shSpeed').textContent = V.speed === 1 ? '⏩ x2' : '▶️ x1'; sfx('click'); }; this.update();
  }
  running() { const el = $('#siegeHud'); el.classList.remove('ready'); el.classList.add('running'); $('#shHint').textContent = st('hint'); const V = this.g.siege; if (!V.B.units.some((u) => u.side === 'A' && u.type === 'catapult')) $('#shCharge').disabled = true; }
  hint(k) { const h = $('#shHint'); if (h && k) { h.textContent = st(k); h.classList.add('pop'); setTimeout(() => h.classList.remove('pop'), 300); } }
  update() {
    const V = this.g.siege; if (!V || !$('#shA')) return; const T = V.totals(), B = V.B; const pw = (s) => armyPower(B.units.filter((u) => u.side === s && u.alive));
    $('#shA').style.width = (100 * T.A[0] / Math.max(1, T.A[1])) + '%'; $('#shD').style.width = (100 * T.D[0] / Math.max(1, T.D[1])) + '%'; $('#shAn').textContent = T.A[2] + '/' + T.A[3]; $('#shDn').textContent = T.D[2] + '/' + T.D[3];
    $('#shAp').textContent = pw('A'); $('#shDp').textContent = pw('D'); $('#shT').textContent = Math.floor(V.seconds) + st('sec'); const pr = V.progress(); $('#shP').style.width = pr + '%';
    $('#sh1').classList.toggle('done', B.open); $('#sh2').classList.toggle('done', !B.units.some((u) => u.side === 'D' && u.alive)); $('#sh3').classList.toggle('done', B.over === 'win'); $('#sh3').classList.toggle('now', B.hold > 0);
    const P = B.parts.filter((p) => p.kind !== 'keep'), cnt = (k) => P.filter((p) => (k === 'tower' ? PARTS[p.kind].range : p.kind === k)), live = (L) => L.filter((p) => p.alive).length, gate = P.find((p) => p.kind === 'gate');
    $('#shW').textContent = `🧱 ${live(cnt('wall'))}/${cnt('wall').length} · 🗼 ${live(cnt('tower'))}/${cnt('tower').length} · 🚪 ${gate ? Math.round(100 * gate.hp / gate.maxHp) : 0}%`;
    V.drawMini($('#shMap'));
  }
  // ---------- prepare the army ----------
  prep() {
    const G = this.g, have = G.siegeHave(), want = G.siegePrepCounts(), R = regionById(G.siegeRegion), el = this.el('siegePrep', 'modal'); el.classList.add('on');
    const draw = () => { const tot = Object.values(want).reduce((a, b) => a + b, 0), pw = UNIT_ORDER.reduce((n, k) => n + (want[k] || 0) * UNIT_POWER[k], 0);
      el.innerHTML = `<div class="card"><h2>${st('prepTitle')}</h2><div class="pu">${UNIT_ORDER.map((k) => `<div class="pr"><img src="${portrait(k)}" alt=""><button data-m="${k}" ${!want[k] ? 'disabled' : ''}>−</button><b>${want[k] || 0}<small>/${have[k] || 0}</small></b><button data-p="${k}" ${(want[k] || 0) >= (have[k] || 0) || tot >= 24 ? 'disabled' : ''}>+</button></div>`).join('')}</div>
        <p class="vs">⚔️ ${st('prepYou')}: <b>${pw}</b> &nbsp; 🛡️ ${st('prepThem')}: <b>${armyPower(R.garrison)}</b></p><p class="small">${st('prepHint')}</p><button class="ok" id="spOk">✓ ${st('ok')}</button></div>`; };
    draw(); el.onclick = (e) => { const p = e.target.closest('[data-p]'), m = e.target.closest('[data-m]'); if (p) { want[p.dataset.p] = (want[p.dataset.p] || 0) + 1; sfx('click'); draw(); } else if (m) { want[m.dataset.m] = Math.max(0, (want[m.dataset.m] || 0) - 1); sfx('click'); draw(); }
      else if (e.target.closest('#spOk')) { el.classList.remove('on'); G.siegeSetPrep(want); } };
  }
  // ---------- result ----------
  result(r, o = {}) {
    const el = this.el('siegeRes', 'modal'), win = r.result === 'win', V = this.g.siege, N = r.parts ? r.parts.length : 0, n = r.breaches ? r.breaches.length : 0;
    el.innerHTML = `<div class="card ${r.result}"><h2>${st((o.watch ? 'w_' : 'res_') + r.result)}</h2><p>${st('resArmy', { a: r.attackersLeft, A: r.attackers, d: r.defendersLeft, D: r.defenders, s: r.seconds })}</p><p>${st('resParts', { n, N })}</p>
      ${o.watch ? '' : win ? (o.reward ? `<p class="big">${st('resReward', { r: resTxt(o.reward.res), x: o.reward.xp })}</p><p class="small">${st('resRewardHome')}</p>` : o.lostRace ? `<p>${st('resLost')}</p>` : `<p>${st('resNoReward')}</p>`) : r.result !== 'retreat' ? `<p class="small">${st('resRetry')}</p>` : ''}
      <p class="small">${st('resSafe')}</p>${o.test ? `<p class="small">${st('resTest')}</p>` : ''}<button class="ok" id="srHome">${st('home')}</button></div>`;
    el.classList.add('on'); $('#siegeHud').classList.remove('on'); $('#srHome').onclick = () => this.g.goHome(); sfx(win ? 'level' : 'click'); if (V) V.speed = 1;
  }
}
