// LOLO KINGDOMS — alliance screens (Phase 10). One panel with six tabs: my alliance, members, campaigns, alliance map,
// messages, ranking. Without an alliance: create one (preset words, emblem, motto, size) or ask to join one.
// Nothing here is typed by the child; everything is chosen from lists. Every action is checked again by the server.
import { portrait } from './portraits.js';
import { ALLY_A, ALLY_B, EMBLEMS, MOTTOS, SIZES, CHAT, AID, CAMPAIGNS, BADGES, SIEGE_TARGETS, allyName, ALLY_RULES } from './data/alliances.js';
import { REGIONS } from './data/sieges.js';
import { UNIT_ORDER } from './data/units.js';
import { RESOURCES } from './data/resources.js';
import { kingdomName } from './data/social.js';
import { L, lang } from './i18n.js';
import { sfx } from './audio.js';

const $ = (q) => document.querySelector(q);
const AR = {
  title: 'التحالف', btn: 'التحالف', t_mine: '🏰 تحالفي', t_members: '👥 الأعضاء', t_camp: '⚔️ الحملات', t_map: '🗺️ الخريطة', t_chat: '💬 الرسائل', t_rank: '🏆 الترتيب',
  offline: 'التحالفات محتاجة إنترنت وحساب لولو', needName: 'اختار اسم لمملكتك الأول (من 🌍 أونلاين)', none: 'إنت لسه مش في تحالف', create: '✨ اعمل تحالف', join: '🤝 اطلب الانضمام', asked: '⏳ مستني الرد',
  pickName: 'اسم التحالف', pickEmblem: 'الشعار', pickMotto: 'الوصف', pickSize: 'أقصى عدد أعضاء', make: '✓ اعمل التحالف', open: 'تحالفات مفتوحة', members: 'عضو', level: 'مستوى', power: 'القوة', done: 'حملات خلصت', regions: 'أراضي', points: 'نقاط',
  r_leader: '👑 القائد', r_deputy: '⭐ النائب', r_member: 'عضو', requests: 'طلبات الانضمام', accept: '✓ قبول', refuse: '✕ رفض', deputyOn: '⭐ نائب', deputyOff: 'شيل النائب', remove: 'إخراج', watching: '▶️ إعادة معركة التحالف (السيرفر هو اللي حسبها)', aimAt: '🎯 المنجنيقات تضرب الأول', aimAuto: '🤖 هما يختاروا', depYes: 'النائب يقدر يقبل أعضاء', depNo: 'القائد بس اللي يقبل', leave: '🚪 اخرج من التحالف', leaveQ: 'متأكد إنك عايز تخرج من التحالف؟',
  aid: '🎁 مساعدة', aidQ: 'هتبعت {a} لـ {n}؟ هيتخصم من مملكتك مرة واحدة.', aidOk: '🎁 بعت {a} لـ {n}', aidLeft: 'باقي {n} مساعدات النهارده', badges: 'الشارات', active: 'نشط', away: 'مش نشط',
  campNone: 'مفيش حملة دلوقتي', campStart: '⚔️ ابدأ الحملة', campNeed: 'محتاج قوة {p}', hours: '{h} ساعة', stages: '{n} مراحل', stage: 'المرحلة {k} من {n}', left: 'فاضل {t}', joined: 'شاركوا', reward: 'المكافأة',
  send: '🛡️ ابعت جنود', fight: '⚔️ ابدأ المعركة', needTwo: 'محتاجين جيوش عضوين على الأقل', contrib: 'المساهمات', you: 'إنت', watch: '▶️ شوف المعركة', won: '🏆 كسبتوا المرحلة!', lost: '😅 المرحلة صعبة — جرّبوا تاني بجيش أقوى', campDone: '🎉 الحملة خلصت! المكافآت في الرسائل',
  sendTitle: '🛡️ جنودك للمرحلة دي', sendHint: 'جنودك بيفضلوا في مملكتك وإنت بتلعب عادي — بيتحسبوا للمعركة دي بس', sendOk: '✓ ابعت',
  mapHint: '🟦 أراضي أعضاء التحالف · ⚔️ مكان الحملة', report: '🚩', reported: 'شكرًا — الرسالة اتبعتت للمراجعة', chatHint: 'الرسائل جاهزة بس — مفيش كتابة', rankHint: 'الترتيب = حملات + أراضي + أعضاء نشطين + القوة (مش بس العدد)',
  e_perm: 'ده مش من صلاحياتك', e_full: 'التحالف مليان', e_daily: 'خلّصت المسموح النهارده', e_slow: 'استنى ثواني قبل الرسالة الجاية', e_muted: 'الرسائل مقفولة عندك شوية', e_busy: 'في حملة شغالة بالفعل', e_power: 'قوة التحالف أقل من المطلوب',
  e_needMembers: 'محتاجين جيوش عضوين على الأقل', e_noArmy: 'مفيش جنود', e_busyUnits: 'جنودك كلهم مشاركين بالفعل', e_tooMuch: 'المبلغ ده كبير على مملكتك', e_inAlly: 'إنت في تحالف بالفعل', e_x: 'مش قادر دلوقتي — جرّب تاني',
};
const EN = {
  title: 'Alliance', btn: 'Alliance', t_mine: '🏰 My alliance', t_members: '👥 Members', t_camp: '⚔️ Campaigns', t_map: '🗺️ Map', t_chat: '💬 Messages', t_rank: '🏆 Ranking',
  offline: 'Alliances need internet and a Lolo account', needName: 'Choose your kingdom name first (🌍 Online)', none: 'You are not in an alliance yet', create: '✨ Create an alliance', join: '🤝 Ask to join', asked: '⏳ Waiting',
  pickName: 'Alliance name', pickEmblem: 'Emblem', pickMotto: 'Motto', pickSize: 'Max members', make: '✓ Create', open: 'Open alliances', members: 'members', level: 'level', power: 'Power', done: 'campaigns done', regions: 'lands', points: 'points',
  r_leader: '👑 Leader', r_deputy: '⭐ Deputy', r_member: 'Member', requests: 'Join requests', accept: '✓ Accept', refuse: '✕ Refuse', deputyOn: '⭐ Deputy', deputyOff: 'Remove deputy', remove: 'Remove', watching: '▶️ Replay of the alliance battle (decided by the server)', aimAt: '🎯 Catapults aim first at', aimAuto: '🤖 They choose', depYes: 'Deputies may accept members', depNo: 'Only the leader accepts', leave: '🚪 Leave the alliance', leaveQ: 'Leave the alliance?',
  aid: '🎁 Help', aidQ: 'Send {a} to {n}? It is taken from your kingdom once.', aidOk: '🎁 Sent {a} to {n}', aidLeft: '{n} parcels left today', badges: 'Badges', active: 'active', away: 'away',
  campNone: 'No campaign now', campStart: '⚔️ Start the campaign', campNeed: 'Needs power {p}', hours: '{h} h', stages: '{n} stages', stage: 'Stage {k} of {n}', left: '{t} left', joined: 'joined', reward: 'Reward',
  send: '🛡️ Send soldiers', fight: '⚔️ Start the battle', needTwo: 'Needs the armies of 2 members', contrib: 'Contributions', you: 'You', watch: '▶️ Watch', won: '🏆 Stage won!', lost: '😅 Too strong — try again with a bigger army', campDone: '🎉 Campaign complete! Rewards are in your messages',
  sendTitle: '🛡️ Your soldiers for this stage', sendHint: 'Your soldiers stay in your kingdom and you keep playing — they only count for this battle', sendOk: '✓ Send',
  mapHint: '🟦 lands of alliance members · ⚔️ the campaign', report: '🚩', reported: 'Thanks — the message was sent for review', chatHint: 'Ready-made messages only — no typing', rankHint: 'Ranking = campaigns + lands + active members + power (not just size)',
  e_perm: 'Not allowed for your role', e_full: 'The alliance is full', e_daily: 'Daily limit reached', e_slow: 'Wait a few seconds', e_muted: 'Your messages are paused for a while', e_busy: 'A campaign is already running', e_power: 'Alliance power too low',
  e_needMembers: 'Needs the armies of 2 members', e_noArmy: 'No soldiers', e_busyUnits: 'All your soldiers are already in', e_tooMuch: 'Too much for your kingdom', e_inAlly: 'Already in an alliance', e_x: 'Not possible now — try again',
};
const at = (k, v) => { let s = (lang() === 'en' ? EN : AR)[k] ?? AR[k] ?? k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
const ri = (k) => (RESOURCES.find((r) => r.id === k) || { i: k }).i;
const resTxt = (o) => Object.entries(o || {}).map(([k, n]) => n + ' ' + ri(k)).join(' ');
const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + "'" : Math.round(m / 60) + 'h'; };
const kn = (n) => (n ? kingdomName(n, lang()) : '—');

export class AllianceUI {
  constructor(game) { this.g = game; this.tab = 'mine'; this.data = null; this.form = { a: 0, b: 0, emblem: EMBLEMS[0], motto: MOTTOS[0].id, size: SIZES[0] }; }
  el() { let e = $('#ally'); if (!e) { e = document.createElement('div'); e.id = 'ally'; e.className = 'panel'; $('#ui').appendChild(e); e.addEventListener('click', (ev) => this.click(ev)); } return e; }
  async open() { const p = this.el(); p.classList.add('on'); await this.load(); }
  async load() { const N = this.g.net; if (!N.canLogin) { this.data = { off: 'offline' }; return this.render(); } try { await N.hello(); this.data = await N.ally(); if (this.tab === 'rank') this.rank = await N.allyRank(); } catch (e) { this.data = { off: 'offline' }; } this.render(); }
  err(e) { const k = 'e_' + ((e && e.message) || 'x'); this.g.ui.toast(at(k) !== k ? at(k) : at('e_x')); sfx('error'); }
  async act(what, body, after) { try { const j = await this.g.net.allyDo(what, body); sfx('click'); if (after) await after(j); await this.load(); return j; } catch (e) { this.err(e); return null; } }
  render() {
    const p = this.el(), D = this.data || {}, A = D.ally, me = this.g.net.me, tabs = ['mine', 'members', 'camp', 'map', 'chat', 'rank'];
    let body = ''; if (D.off) body = `<p class="empty">${at(D.off)}</p>`; else if (me && !me.name) body = `<p class="empty">${at('needName')}</p>`; else if (!A) body = this.noAlly(D); else body = this['tab_' + this.tab](A);
    p.innerHTML = `<div class="hd"><img class="ahd" src="assets/ui/btn_alliance.png" alt="🤝" draggable="false" onerror="this.replaceWith('🤝')"> ${A ? `${A.emblem} ${allyName(A.name, lang())}${A.name.n > 1 ? ' #' + A.name.n : ''}` : at('title')}<button class="x" data-ax="1">✕</button></div>
      ${A ? `<div class="atabs">${tabs.map((k) => `<button data-at="${k}" class="${this.tab === k ? 'on' : ''}">${at('t_' + k)}${k === 'members' && A.requests.length ? ` <em>${A.requests.length}</em>` : ''}</button>`).join('')}</div>` : ''}<div class="abody">${body}</div>`;
  }
  // ---------- no alliance: create / join ----------
  noAlly(D) {
    const F = this.form, name = `${L(ALLY_A[F.a])} ${L(ALLY_B[F.b])}`;
    return `<p class="none">${at('none')}</p><div class="acreate"><b>${at('create')}</b>
      <div class="row"><span>${at('pickName')}</span><div class="chips">${ALLY_A.map((w, k) => `<button data-fa="${k}" class="${F.a === k ? 'on' : ''}">${L(w)}</button>`).join('')}</div></div>
      <div class="row"><span></span><div class="chips">${ALLY_B.map((w, k) => `<button data-fb="${k}" class="${F.b === k ? 'on' : ''}">${L(w)}</button>`).join('')}</div></div>
      <div class="row"><span>${at('pickEmblem')}</span><div class="chips em">${EMBLEMS.map((e) => `<button data-fe="${e}" class="${F.emblem === e ? 'on' : ''}">${e}</button>`).join('')}</div></div>
      <div class="row"><span>${at('pickMotto')}</span><div class="chips">${MOTTOS.map((m) => `<button data-fm="${m.id}" class="${F.motto === m.id ? 'on' : ''}">${L(m)}</button>`).join('')}</div></div>
      <div class="row"><span>${at('pickSize')}</span><div class="chips">${SIZES.map((n) => `<button data-fs="${n}" class="${F.size === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <button class="ok" data-make="1">${F.emblem} ${name} — ${at('make')}</button></div>
      <b class="sub">${at('open')}</b><div class="alist">${(D.open || []).map((x) => `<div class="arow"><span class="emb">${x.emblem}</span><div class="tx"><b>${allyName(x.name, lang())}${x.name.n > 1 ? ' #' + x.name.n : ''}</b><small>${L(MOTTOS.find((m) => m.id === x.motto) || MOTTOS[0])} · ${x.count}/${x.size} ${at('members')} · ${at('level')} ${x.level} · ⚡ ${x.power}</small></div>
        ${(D.pending || []).includes(x.id) ? `<small>${at('asked')}</small>` : `<button class="ok sm" data-req="${x.id}">${at('join')}</button>`}</div>`).join('') || '<p class="empty">—</p>'}</div>`;
  }
  // ---------- tabs ----------
  tab_mine(A) {
    const role = at('r_' + A.you), M = MOTTOS.find((m) => m.id === A.motto) || MOTTOS[0];
    return `<div class="acard"><div class="big">${A.emblem}</div><div class="tx"><b>${allyName(A.name, lang())}${A.name.n > 1 ? ' #' + A.name.n : ''}</b><small>“${L(M)}”</small><small>${at('you')}: ${role}</small></div></div>
      <div class="stats"><div><b>${A.level}</b><small>${at('level')}</small></div><div><b>⚡ ${A.power}</b><small>${at('power')}</small></div><div><b>${A.members.length}/${A.size}</b><small>${at('members')}</small></div><div><b>${A.done}</b><small>${at('done')}</small></div><div><b>${A.regions.length}</b><small>${at('regions')}</small></div><div><b>${A.points}</b><small>${at('points')}</small></div></div>
      ${A.badges.length ? `<p class="bdg">${at('badges')}: ${A.badges.map((b) => BADGES[b] || '').join(' ')}</p>` : ''}
      ${A.you === 'leader' ? `<div class="row"><span>${at('pickEmblem')}</span><div class="chips em">${EMBLEMS.map((e) => `<button data-se="${e}" class="${A.emblem === e ? 'on' : ''}">${e}</button>`).join('')}</div></div>` : ''}
      ${A.you === 'leader' ? `<div class="row"><span>⭐</span><div class="chips"><button data-dacc="1" class="${A.deputyAccept ? 'on' : ''}">${at('depYes')}</button><button data-dacc="0" class="${A.deputyAccept ? '' : 'on'}">${at('depNo')}</button></div></div>` : ''}
      <button class="ghost sm" data-leave="1">${at('leave')}</button>`;
  }
  tab_members(A) {
    const myId = this.g.net.me && this.g.net.me.id, mgr = A.perms.includes('accept'), lead = A.you === 'leader';
    const req = mgr && A.requests.length ? `<b class="sub">${at('requests')}</b>${A.requests.map((q) => `<div class="arow"><span class="emb">🏰</span><div class="tx"><b>${kn(q.name)}</b><small>${at('level')} ${q.level} · ⚡ ${q.power}</small></div><button class="ok sm" data-dec="${q.id}" data-ok="1">${at('accept')}</button><button class="ghost sm" data-dec="${q.id}" data-ok="0">${at('refuse')}</button></div>`).join('')}` : '';
    const rows = A.members.map((m) => { const mine = m.id === myId;
      const tools = mine ? '' : `<button class="ok sm" data-aidto="${m.id}">${at('aid')}</button>${lead && m.role !== 'leader' ? `<button class="ghost sm" data-dep="${m.id}" data-on="${m.role === 'deputy' ? 0 : 1}">${m.role === 'deputy' ? at('deputyOff') : at('deputyOn')}</button><button class="ghost sm" data-rm="${m.id}">${at('remove')}</button>` : ''}`;
      return `<div class="arow ${mine ? 'me' : ''}"><span class="emb">${m.role === 'leader' ? '👑' : m.role === 'deputy' ? '⭐' : '🛡️'}</span><div class="tx"><b>${kn(m.name)}${mine ? ` (${at('you')})` : ''}</b><small>${at('r_' + m.role)} · ${at('level')} ${m.level} · ⚡ ${m.power} · 🤝 ${m.contrib} · ${m.active ? '🟢 ' + at('active') : '⚪ ' + at('away')} ${(m.badges || []).map((b) => BADGES[b] || '').join('')}</small></div>${tools}</div>`; }).join('');
    const aid = this.aidFor ? this.aidSheet(A) : '';
    return req + `<b class="sub">${A.members.length} ${at('members')}</b>` + rows + aid;
  }
  aidSheet(A) { const m = A.members.find((x) => x.id === this.aidFor); if (!m) return ''; return `<div class="aid"><b>${at('aid')} → ${kn(m.name)}</b>${AID.res.map((r) => `<div class="row"><span>${ri(r)}</span><div class="chips">${AID.amounts[r].map((n) => `<button data-give="${r}" data-n="${n}">${n} ${ri(r)}</button>`).join('')}</div></div>`).join('')}</div>`; }
  tab_camp(A) {
    const C = A.campaign, act = C && C.status === 'active', T = C && CAMPAIGNS.find((x) => x.id === C.t), myId = this.g.net.me && this.g.net.me.id;
    if (!act) { const last = C && C.status !== 'active' ? `<p class="${C.status === 'done' ? 'good' : ''}">${C.status === 'done' ? at('campDone') : ''}</p>` : '';
      return last + (this.last ? this.battleCard(this.last) : '') + `<p class="none">${at('campNone')}</p><div class="camps">${CAMPAIGNS.map((c) => `<div class="cc"><div class="ci">${c.i}</div><b>${L(c)}</b><small>${lang() === 'en' ? c.goalEn : c.goal}</small>
        <small>⏳ ${at('hours', { h: c.hours })} · 🗡️ ${at('stages', { n: c.stages.length })} · ⚡ ${c.needPower}</small><small>🎁 ${resTxt(c.reward.res)} · ⭐ ${c.reward.xp} · ${BADGES[c.badge]}</small>
        ${A.perms.includes('campaign') ? (A.power >= c.needPower ? `<button class="ok sm" data-cstart="${c.id}">${at('campStart')}</button>` : `<small class="why">${at('campNeed', { p: c.needPower })}</small>`) : ''}</div>`).join('')}</div>`; }
    const n = T.stages.length, left = Math.max(0, C.endsAt - Date.now()), j = C.joined || {}, who = Object.keys(j), pct = Math.round(100 * C.stage / n);
    const joinedRows = A.members.map((m) => `<span class="jm ${j[m.id] ? 'in' : ''}">${j[m.id] ? '✅' : '⏳'} ${kn(m.name)}${j[m.id] ? ` ×${j[m.id].n}` : ''}</span>`).join('');
    return (this.last ? this.battleCard(this.last) : '') + `<div class="cc big"><div class="ci">${T.i}</div><div><b>${L(T)}</b><small>${lang() === 'en' ? T.goalEn : T.goal}</small></div></div>
      <div class="cprog"><i style="width:${pct}%"></i><span>${at('stage', { k: C.stage + 1, n })} · ${at('left', { t: Math.floor(left / 3600e3) + 'h ' + Math.floor(left % 3600e3 / 60000) + "'" })}</span></div>
      <p>${at('joined')}: ${who.length}/${A.members.length}</p><div class="jms">${joinedRows}</div><p>🎁 ${at('reward')}: ${resTxt(T.reward.res)} · ⭐ ${T.reward.xp} · ${BADGES[T.badge]}</p>
      ${T.stages[C.stage].kind === 'siege' && (A.perms.includes('campaign') || A.perms.includes('fight')) ? `<div class="row"><span>${at('aimAt')}</span><div class="chips">${SIEGE_TARGETS.map((x) => `<button data-aim="${x.id}" class="${this.aim === x.id ? 'on' : ''}">${x.i} ${L(x)}</button>`).join('')}<button data-aim="" class="${!this.aim ? 'on' : ''}">${at('aimAuto')}</button></div></div>` : ''}
      <div class="cbtn"><button class="ok" data-send="1">${at('send')}</button>${A.perms.includes('campaign') || A.perms.includes('fight') ? `<button class="ok y" data-fight="1" ${who.length < ALLY_RULES.minMembersStage ? 'disabled' : ''}>${at('fight')}</button>` : ''}</div>
      ${who.length < ALLY_RULES.minMembersStage ? `<p class="small">${at('needTwo')}</p>` : ''}${this.sending ? this.sendSheet(j[myId]) : ''}
      ${Object.keys(C.contrib || {}).length ? `<b class="sub">${at('contrib')}</b><div class="jms">${Object.entries(C.contrib).sort((a, b) => b[1] - a[1]).map(([id, v]) => `<span class="jm in">🤝 ${kn((A.members.find((m) => m.id === id) || {}).name)} ${v}</span>`).join('')}</div>` : ''}`;
  }
  sendSheet(mine) { const have = this.g.siegeHaveHome ? this.g.siegeHaveHome() : {}, w = this.want || (this.want = {}), tot = Object.values(w).reduce((a, b) => a + b, 0), room = ALLY_RULES.unitsPerMemberStage - ((mine && mine.n) || 0);
    return `<div class="aid"><b>${at('sendTitle')}</b><div class="pu">${UNIT_ORDER.map((k) => `<div class="pr"><img src="${portrait(k)}" alt=""><b>${w[k] || 0}<small>/${have[k] || 0}</small></b><span><button data-wm="${k}">−</button><button data-wp="${k}" ${(w[k] || 0) >= (have[k] || 0) || tot >= room ? 'disabled' : ''}>+</button></span></div>`).join('')}</div>
      <p class="small">${at('sendHint')}</p><button class="ok" data-sendok="1" ${tot ? '' : 'disabled'}>${at('sendOk')} (${tot})</button></div>`; }
  battleCard(b) { const A = this.data.ally, names = (id) => kn(((A && A.members.find((m) => m.id === id)) || {}).name);
    return `<div class="bcard ${b.result}"><b>${b.result === 'win' ? at('won') : at('lost')}</b><div class="jms">${Object.entries(b.share || {}).sort((x, y) => y[1] - x[1]).map(([id, v]) => `<span class="jm in">🤝 ${names(id)} ${v}</span>`).join('')}</div><button class="ghost sm" data-watch="${b.id}">${at('watch')}</button></div>`; }
  tab_map(A) {
    const own = new Map(A.regions.map((x) => [x.region, x.ownerName])), C = A.campaign && A.campaign.status === 'active' ? CAMPAIGNS.find((c) => c.id === A.campaign.t) : null, n = C ? Object.values(A.campaign.joined || {}).reduce((s, v) => s + v.n, 0) : 0;
    const lines = []; for (const r of REGIONS) for (const a of r.adj) if (r.id < a) { const b = REGIONS.find((x) => x.id === a); lines.push(`<line x1="${r.at[0]}" y1="${r.at[1]}" x2="${b.at[0]}" y2="${b.at[1]}"/>`); }
    // the soldiers each member sent march from home to the campaign (one marker per member, a little apart)
    let march = ''; if (C) { const home = REGIONS.find((r) => r.id === 'home').at, to = (REGIONS.find((r) => r.id === C.at) || { at: home }).at; let k = 0;
      for (const m of A.members) { const j = (A.campaign.joined || {})[m.id]; if (!j) continue; const oy = (k % 2 ? 1 : -1) * (4 + 7 * Math.floor(k / 2)) + 9, side = to[0] < 50 ? 13 : -13, done = Date.now() - (j.at || 0) > 4000; k++;
        march += `<div class="march ${done ? 'there' : ''}" style="--x0:${home[0]}%;--y0:${home[1] + oy}%;--x1:${to[0] + side}%;--y1:${to[1] + oy}%;animation-delay:${k * 0.25}s"><span>${A.emblem}</span><b>🛡️×${j.n}</b><small>${kn(m.name)}</small></div>`; }
      lines.push(`<line class="war" x1="${home[0]}" y1="${home[1]}" x2="${to[0]}" y2="${to[1]}"/>`); }
    return `<p class="small">${at('mapHint')}</p><div class="rmap amap"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join('')}</svg>${march}${REGIONS.map((r) => `<div class="rg ${own.has(r.id) ? 'mine' : ''}" style="left:${r.at[0]}%;top:${r.at[1]}%"><span class="ic">${r.i}</span><b>${L(r)}</b>${own.has(r.id) ? `<em>${A.emblem} ${kn(own.get(r.id))}</em>` : ''}${C && C.at === r.id ? `<em class="war">⚔️ ${L(C)} · 🛡️×${n}</em>` : ''}</div>`).join('')}</div>`;
  }
  tab_chat(A) {
    const myId = this.g.net.me && this.g.net.me.id, msg = (m) => CHAT.find((c) => c.id === m.m) || { i: '❔', n: '…', en: '…' };
    return `<div class="chat">${A.chat.slice(-30).map((m) => { const c = msg(m); return `<div class="cm ${m.from === myId ? 'me' : ''}"><b>${kn(m.fromName)}</b><span>${c.i} ${L(c)}</span><small>${ago(m.at)}</small>${m.from !== myId ? `<button class="rep" data-rep="${m.n}" title="report">${at('report')}</button>` : ''}</div>`; }).join('')}</div>
      <p class="small">${at('chatHint')}</p><div class="chips presets">${CHAT.filter((c) => !c.perm || A.perms.includes(c.perm)).map((c) => `<button data-say="${c.id}">${c.i} ${L(c)}</button>`).join('')}</div>`;
  }
  tab_rank() { const R = this.rank || [], my = this.data.ally && this.data.ally.id;
    return `<p class="small">${at('rankHint')}</p><table class="rank"><tr><th>#</th><th></th><th>${at('level')}</th><th>👥</th><th>⚡</th><th>⚔️</th><th>🗺️</th><th>⭐</th></tr>${R.map((x) => `<tr class="${x.id === my ? 'me' : ''}"><td>${x.rank}</td><td>${x.emblem} ${allyName(x.name, lang())}${x.name.n > 1 ? ' #' + x.name.n : ''}</td><td>${x.level}</td><td>${x.active}/${x.members}</td><td>${x.power}</td><td>${x.done}</td><td>${x.regions}</td><td><b>${x.score}</b></td></tr>`).join('')}</table>`; }
  // ---------- clicks ----------
  async click(e) {
    const d = (k) => { const b = e.target.closest('[data-' + k + ']'); return b ? b.dataset : null; }; let x;
    if (d('ax')) { this.el().classList.remove('on'); sfx('click'); return; }
    if ((x = d('at'))) { this.tab = x.at; this.aidFor = null; this.sending = false; sfx('click'); if (x.at === 'rank') { try { this.rank = await this.g.net.allyRank(); } catch (er) {} } else await this.load(); return this.render(); }
    const F = this.form; if ((x = d('fa'))) { F.a = +x.fa; return this.render(); } if ((x = d('fb'))) { F.b = +x.fb; return this.render(); } if ((x = d('fe'))) { F.emblem = x.fe; return this.render(); } if ((x = d('fm'))) { F.motto = x.fm; return this.render(); } if ((x = d('fs'))) { F.size = +x.fs; return this.render(); }
    if (d('make')) return this.act('create', F, () => { this.tab = 'mine'; });
    if ((x = d('req'))) return this.act('request', { id: x.req });
    if ((x = d('dec'))) return this.act('decide', { player: x.dec, ok: x.ok === '1' });
    if ((x = d('dep'))) return this.act('deputy', { player: x.dep, on: x.on === '1' });
    if ((x = d('rm'))) return this.act('remove', { player: x.rm });
    if ((x = d('se'))) return this.act('settings', { emblem: x.se });
    if ((x = d('dacc'))) return this.act('settings', { deputyAccept: x.dacc === '1' });
    if (d('leave')) return this.g.ui.ask(at('leaveQ'), (y) => { if (y) this.act('leave', {}); });
    if ((x = d('say'))) return this.act('chat', { m: x.say }, () => { this.tab = 'chat'; });
    if ((x = d('rep'))) return this.act('report', { n: +x.rep }, () => this.g.ui.toast(at('reported')));
    if ((x = d('aidto'))) { this.aidFor = this.aidFor === x.aidto ? null : x.aidto; sfx('click'); return this.render(); }
    if ((x = d('give'))) return this.give(this.aidFor, x.give, +x.n);
    if ((x = d('cstart'))) return this.act('campaign/start', { t: x.cstart }, () => { this.last = null; });
    if (d('send')) { this.sending = !this.sending; this.want = {}; sfx('click'); return this.render(); }
    if ((x = d('wp'))) { this.want[x.wp] = (this.want[x.wp] || 0) + 1; return this.render(); } if ((x = d('wm'))) { this.want[x.wm] = Math.max(0, (this.want[x.wm] || 0) - 1); return this.render(); }
    if (d('sendok')) { await this.g.pushSave(); return this.act('campaign/join', { army: this.want }, () => { this.sending = false; this.want = {}; }); }
    if ((x = d('aim')) && x.aim != null) { this.aim = x.aim || null; sfx('click'); return this.render(); }
    if (d('fight')) return this.act('campaign/fight', this.aim ? { target: this.aim } : {}, (j) => { this.last = j.battle; sfx(j.battle.result === 'win' ? 'level' : 'click'); });
    if ((x = d('watch'))) return this.g.watchAllyBattle(x.watch);
  }
  // resource help: confirm first, then the server checks the limits; taken from your kingdom once it says yes
  give(to, res, n) { const A = this.data.ally, m = A && A.members.find((x) => x.id === to); if (!m) return; const txt = n + ' ' + ri(res);
    this.g.ui.ask(at('aidQ', { a: txt, n: kn(m.name) }), async (y) => { if (!y) return; if ((this.g.state.res[res] || 0) < n) return this.err({ message: 'tooMuch' }); await this.g.pushSave(); const req = 'aid-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      this.aidFor = null; await this.act('aid', { to, res, amount: n, req }, (j) => { if (j && j.ok && !j.again) { this.g.state.res[res] = Math.max(0, this.g.state.res[res] - n); this.g.save(); this.g.ui.toast(at('aidOk', { a: txt, n: kn(m.name) }) + ' · ' + at('aidLeft', { n: j.left })); sfx('coin'); } }); }); } // taken off at once, when the server says yes
}
export const allyT = at;
