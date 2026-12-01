// LOLO WORLDS — live war (phase 3), the game's side. Players who share a War Map (10 seats on the server) take the
// places of computer castles on each other's map. A player who is online can be challenged to a LIVE battle; the other
// one gets a popup (accept / no thanks). The battle runs on the server (js/battle-sim.js); this file plays the same
// simulator with the orders and the clock the server streams, never ahead of the server, so both phones show the same
// battle. Children only choose Attack / Hold / Give up. Nothing is lost; the winner gets a small reward in the inbox.
import { WAR_CASTLES } from './war.js';
import { lang } from './i18n.js';
import { kingdomName } from './data/social.js';
import { sfx } from './audio.js';

const T = {
  ar: { live: '⚔️ حرب لايف', players: '👥 لاعبين على خريطتك: {n}', player: '👤 لاعب', online: '🟢 أونلاين', offline: '⚪ مش موجود دلوقتي', busy: '⚔️ في معركة', lv: 'مستوى {l}', power: '⚔️ القوة {p}',
    ask: '⚔️ اتحداه في حرب لايف', sent: '📨 التحدي اتبعت لـ {n} — مستنيين رده…', invite: '⚔️ {n} (مستوى {l}) بيتحداك في حرب لايف!', yes: '⚔️ أقبل', no: 'لا شكرًا', said: 'قولتله لا شكرًا',
    e_offline: 'اللاعب مش أونلاين دلوقتي', e_busy: 'اللاعب في معركة تانية', e_noArmy: 'محتاجين جيش عند الاتنين — درّب عساكر الأول', e_daily: 'خلصت حروب النهارده (10) — تعالى بكرة', e_name: 'اختار اسم لعالمك الأول', e_who: 'اللاعب ده مش موجود', e_far: 'اللاعب ده مش على خريطتك', e_gone: 'التحدي خلص وقته', e_x: 'السيرفر مش بيرد — جرّب تاني',
    title: 'حرب لايف', you: 'إنت', attack: '⚔️ هجوم', hold: '🛡️ اثبت', retreat: '🏳️ انسحب', startIn: '⏳ المعركة هتبدأ بعد {s} ثانية — جيشك ثابت مستني أوامرك', h_hold: '🛡️ جيشك ثابت مكانه — دوس «هجوم» لما تكون جاهز', h_attack: '⚔️ جيشك بيهاجم!', h_wait: '⏳ مستنيين السيرفر…', h_lost: '📶 الاتصال اتقطع… بنحاول تاني', h_foe: '📣 {n}: {o}',
    o_attack: 'هجوم!', o_hold: 'ثبات', o_retreat: 'انسحب',
    r_win: '🏆 كسبت الحرب اللايف!', r_lose: '😅 المرة الجاية هتكسب!', r_draw: '🤝 تعادل!', r_reward: '🪙 30 دهب + ⭐ 40 خبرة هيوصلوا عالمك', r_xp: '⭐ {x} خبرة هتوصل عالمك', r_armies: 'جيشك: {a}/{A} · جيش {n}: {d}/{D}', r_note: 'محدش بيخسر مباني ولا موارد — دي حرب ودية', home: '🏠 عالمي', noBattle: 'المعركة دي خلصت أو مش موجودة', noServer: 'الحرب اللايف محتاجة سيرفر الأونلاين',
    inWin: '🏆 كسبت حرب لايف قدام {n}: 🪙{g} ⭐{x}', inLose: '⚔️ حرب لايف قدام {n}: ⭐{x} خبرة', inDraw: '🤝 تعادل في حرب لايف قدام {n}: ⭐{x} خبرة' },
  en: { live: '⚔️ Live war', players: '👥 Players on your map: {n}', player: '👤 Player', online: '🟢 Online', offline: '⚪ Not here now', busy: '⚔️ In a battle', lv: 'Level {l}', power: '⚔️ Power {p}',
    ask: '⚔️ Challenge to a live war', sent: '📨 Challenge sent to {n} — waiting for an answer…', invite: '⚔️ {n} (level {l}) challenges you to a live war!', yes: '⚔️ Accept', no: 'No thanks', said: 'You said no thanks',
    e_offline: 'That player is not online now', e_busy: 'That player is in another battle', e_noArmy: 'Both sides need an army — train soldiers first', e_daily: 'No more wars today (10) — come back tomorrow', e_name: 'Choose a name for your world first', e_who: 'That player does not exist', e_far: 'That player is not on your map', e_gone: 'The challenge timed out', e_x: 'The server is not answering — try again',
    title: 'Live war', you: 'You', attack: '⚔️ Attack', hold: '🛡️ Hold', retreat: '🏳️ Give up', startIn: '⏳ The battle starts in {s} s — your army holds and waits for orders', h_hold: '🛡️ Your army is holding — press “Attack” when ready', h_attack: '⚔️ Your army is attacking!', h_wait: '⏳ Waiting for the server…', h_lost: '📶 Connection lost… trying again', h_foe: '📣 {n}: {o}',
    o_attack: 'Attack!', o_hold: 'Hold', o_retreat: 'Gave up',
    r_win: '🏆 You won the live war!', r_lose: '😅 You’ll win next time!', r_draw: '🤝 A draw!', r_reward: '🪙 30 gold + ⭐ 40 XP are on their way to your world', r_xp: '⭐ {x} XP are on their way to your world', r_armies: 'Your army: {a}/{A} · {n}’s army: {d}/{D}', r_note: 'Nobody loses buildings or resources — it’s a friendly war', home: '🏠 My world', noBattle: 'This battle is over or does not exist', noServer: 'Live war needs the online server',
    inWin: '🏆 You won a live war against {n}: 🪙{g} ⭐{x}', inLose: '⚔️ Live war against {n}: ⭐{x} XP', inDraw: '🤝 Live war draw against {n}: ⭐{x} XP' },
};
export const lw = (k, p = {}) => ((T[lang()] || T.ar)[k] || k).replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? p[x] : ''));
const BOT_IDS = WAR_CASTLES.filter((c) => c.id !== 'me').map((c) => c.id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const RULES = { pollEvery: 5, perDay: 10, reward: { gold: 30 }, xp: 40 }; // the same numbers as server/livewar.js

export class LiveWar {
  constructor(game) { this.g = game; this.st = null; this.t = 0; this.busy = false; this.seenInv = new Set(); }
  get on() { const n = this.g.net; return !!(n && n.me && n.me.name && !this.g.foreign); }
  // ---------- at home: seats, invites, a battle that started ----------
  tick() { const now = Date.now(); if (!this.on || now - this.t < RULES.pollEvery * 1e3 || this.busy) return; this.t = now; this.poll(); } // wall clock: a slow phone still asks every 5 s
  async poll() {
    this.busy = true; try { this.st = await this.g.net.warState(); } catch (e) { this.st = null; } finally { this.busy = false; }
    const S = this.st; if (!S) return; if (S.battle) { this.go(S.battle.id); return; }
    const inv = S.invites.find((v) => !this.seenInv.has(v.id)); if (inv) this.invite(inv);
    if (this.g.warui && this.g.warui.isOpen()) this.g.warui.render();
  }
  // other players on my map, placed on the castles: seat s → a castle, turning the map so that my seat is "me"
  byCastle() { const S = this.st, out = {}; if (!S) return out; for (const o of S.others) out[BOT_IDS[(o.seat - S.seat - 1 + 20) % 10]] = o; return out; }
  taken() { return new Set(Object.keys(this.byCastle())); }
  async challenge(id, name) {
    try { await this.g.net.warChallenge(id); this.g.ui.toast(lw('sent', { n: esc(kingdomName(name, lang())) })); sfx('horn'); this.t = Date.now() - (RULES.pollEvery - 2) * 1e3; }
    catch (e) { this.g.ui.toast(lw('e_' + (T.ar['e_' + e.message] ? e.message : 'x'))); sfx('error'); }
  }
  invite(v) {
    this.seenInv.add(v.id); let el = document.getElementById('lwInv'); if (!el) { el = document.createElement('div'); el.id = 'lwInv'; document.getElementById('ui').appendChild(el); }
    el.innerHTML = `<div class="card"><p>${lw('invite', { n: esc(kingdomName(v.from.name, lang())), l: v.from.level || 1 })}</p><div class="row"><button class="ok" data-y="1">${lw('yes')}</button><button class="ghost" data-n="1">${lw('no')}</button></div></div>`; el.classList.add('on'); sfx('horn');
    const close = () => { el.classList.remove('on'); clearTimeout(this.invT); };
    el.querySelector('[data-y]').onclick = async () => { close(); sfx('click'); try { const r = await this.g.net.warAnswer(v.id, true); if (r.battle) this.go(r.battle.id); } catch (e) { this.g.ui.toast(lw('e_' + (T.ar['e_' + e.message] ? e.message : 'x'))); sfx('error'); } };
    el.querySelector('[data-n]').onclick = () => { close(); sfx('click'); this.g.net.warAnswer(v.id, false).catch(() => {}); this.g.ui.toast(lw('said')); };
    clearTimeout(this.invT); this.invT = setTimeout(close, Math.max(1e3, v.left || 30e3)); // the popup goes when the challenge times out
  }
  go(id) { this.g.save(); const q = new URLSearchParams(location.search); q.set('live', id); location.search = q.toString(); }

  // ---------- the live battle page (?live=<id>) ----------
  // makeView(start) builds the field (main.js); the stream feeds orders and the server clock
  run(id, makeView) {
    this.id = id; this.keys = new Set(); this.tries = 0; this.makeView = makeView;
    const open = () => { const s = this.g.net.warStream(id, (m) => this.msg(m)); this.stream = s; s.done.then(() => this.lost(open), (e) => { if (e && e.status === 404 && !this.V) { this.g.ui.toast(lw('noBattle')); setTimeout(() => this.g.goHome(), 1800); return; } this.lost(open); }); };
    open(); this.fresh = setInterval(() => this.hud(), 250);
  }
  lost(open) { if (this.end || this.left) return; this.hint('h_lost'); if (++this.tries > 20) { this.g.ui.toast(lw('e_x')); return; } setTimeout(open, 1500); }
  msg(m) {
    if (m.k === 'start') { this.tries = 0; this.side = m.side; this.skew = m.now - Date.now(); this.startAt = m.startAt; this.names = m.names;
      if (!this.V) { this.V = this.makeView(m); this.buttons(); } for (const o of m.orders || []) this.addOrder(o); this.clock(m.t); if (m.over) this.ended(m.over); return; }
    if (!this.V) return;
    if (m.k === 'o') { this.addOrder(m); if (m.side !== this.side) { this.hint(null, lw('h_foe', { n: esc(this.foeName()), o: lw('o_' + m.s) })); sfx('horn'); } else this.hint(m.s === 'attack' ? 'h_attack' : m.s === 'hold' ? 'h_hold' : null); }
    else if (m.k === 't') this.clock(m.t);
    else if (m.k === 'end') this.ended(m);
  }
  addOrder(o) { const k = o.t + o.side + o.s; if (this.keys.has(k)) return; this.keys.add(k); this.V.B.orders.push({ t: o.t, side: o.side, s: o.s }); }
  clock(t) { if (this.V && (this.V.maxT == null || t > this.V.maxT)) this.V.maxT = t; }
  ended(r) { if (this.end) return; this.end = r; this.clock(r.ticks); }
  foeName() { return this.names ? kingdomName(this.names[this.side === 'A' ? 'D' : 'A'], lang()) : ''; }
  async order(s) { if (this.end || this.sent === 'retreat') return; sfx('click'); try { await this.g.net.warOrder(this.id, s); this.sent = s; this.buttons(); } catch (e) { this.g.ui.toast(lw('e_x')); sfx('error'); } }
  buttons() {
    const bar = document.querySelector('#siegeHud .sbtm.run'); if (!bar) return; const s = this.sent || 'hold';
    bar.innerHTML = `<button id="lwAtt" class="b ${s === 'attack' ? 'on' : ''}">${lw('attack')}</button><button id="lwHold" class="b ${s === 'hold' ? 'on' : ''}">${lw('hold')}</button><button id="lwRet" class="y">${lw('retreat')}</button>`;
    bar.querySelector('#lwAtt').onclick = () => this.order('attack'); bar.querySelector('#lwHold').onclick = () => this.order('hold'); bar.querySelector('#lwRet').onclick = () => this.order('retreat');
    const dis = !!this.end || this.sent === 'retreat'; for (const b of bar.querySelectorAll('button')) b.disabled = dis;
  }
  hint(k, txt) { const h = document.getElementById('shHint'); if (!h) return; const v = txt || (k ? lw(k) : ''); if (!v) return; h.textContent = v; this.hintAt = Date.now(); }
  hud() {
    const V = this.V; if (!V) return; const now = Date.now() + (this.skew || 0);
    if (now < this.startAt) this.hint(null, lw('startIn', { s: Math.ceil((this.startAt - now) / 1000) }));
    else if (!this.end && V.maxT != null && V.B.t >= V.maxT && Date.now() - (this.hintAt || 0) > 2500) this.hint('h_wait');
    if (this.end && !this.shown && (V.B.over || V.B.t >= this.end.ticks)) { this.shown = true; setTimeout(() => this.result(), 900); }
  }
  result() {
    const r = this.end, me = this.side, won = r.winner === me, draw = !r.winner, el = document.getElementById('raidRes'); if (!el) return; clearInterval(this.fresh); this.left = true; if (this.stream) this.stream.stop();
    const mine = me === 'A' ? [r.attackersLeft, r.attackers] : [r.defendersLeft, r.defenders], foe = me === 'A' ? [r.defendersLeft, r.defenders] : [r.attackersLeft, r.attackers];
    el.innerHTML = `<div class="card ${won ? 'win' : 'lose'}"><h2>${lw(won ? 'r_win' : draw ? 'r_draw' : 'r_lose')}</h2><p>${lw('r_armies', { a: mine[0], A: mine[1], d: foe[0], D: foe[1], n: esc(this.foeName()) })}</p><p class="big">${won ? lw('r_reward') : lw('r_xp', { x: draw ? 20 : 10 })}</p><p class="small">${lw('r_note')}</p><button class="ok" id="rrHome">${lw('home')}</button></div>`;
    el.classList.add('on'); document.getElementById('rrHome').onclick = () => this.g.goHome(); sfx(won ? 'level' : 'click'); const b = document.querySelector('#siegeHud .sbtm.run'); if (b) for (const x of b.querySelectorAll('button')) x.disabled = true;
  }
}
