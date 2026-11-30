// LOLO KINGDOMS — alliances (data only; server/alliances.js and js/alliance-ui.js read it). Children never type anything:
// names, emblems, mottos and chat messages are all picked from these lists.
export const ALLY_A = [
  { n: 'فرسان', en: 'Knights' }, { n: 'أبطال', en: 'Heroes' }, { n: 'حراس', en: 'Guardians' }, { n: 'نجوم', en: 'Stars' },
  { n: 'صقور', en: 'Falcons' }, { n: 'أسود', en: 'Lions' }, { n: 'رواد', en: 'Pioneers' }, { n: 'بناة', en: 'Builders' },
  { n: 'أصدقاء', en: 'Friends' }, { n: 'حماة', en: 'Protectors' }, { n: 'مستكشفي', en: 'Explorers' }, { n: 'قادة', en: 'Leaders' },
];
export const ALLY_B = [
  { n: 'النيل', en: 'of the Nile' }, { n: 'الصحراء', en: 'of the Desert' }, { n: 'الواحة', en: 'of the Oasis' }, { n: 'القمر', en: 'of the Moon' },
  { n: 'الشمس', en: 'of the Sun' }, { n: 'الجبل', en: 'of the Mountain' }, { n: 'النخيل', en: 'of the Palms' }, { n: 'البحر', en: 'of the Sea' },
  { n: 'الفجر', en: 'of the Dawn' }, { n: 'القلعة', en: 'of the Castle' }, { n: 'الأهرامات', en: 'of the Pyramids' }, { n: 'النجمة', en: 'of the Star' },
];
export const EMBLEMS = ['🦁', '🦅', '🐺', '🐉', '⭐', '🌙', '🛡️', '⚔️', '🏰', '🌴', '🔥', '💎', '🐪', '🦄', '🌟', '👑'];
export const MOTTOS = [
  { id: 'friends', n: 'بنلعب سوا وبنساعد بعض', en: 'We play together and help each other' },
  { id: 'builders', n: 'بنبني أقوى ممالك', en: 'We build the strongest kingdoms' },
  { id: 'defend', n: 'بندافع عن أراضينا', en: 'We defend our lands' },
  { id: 'explore', n: 'بنستكشف الأراضي الجديدة', en: 'We explore new lands' },
  { id: 'campaigns', n: 'بنحب الحملات الكبيرة', en: 'We love big campaigns' },
  { id: 'calm', n: 'تحالف هادي ولطيف', en: 'A calm and kind alliance' },
];
export const SIZES = [10, 15, 20];
export const allyName = (a, lang) => { if (!a) return ''; const A = ALLY_A[a.a] || ALLY_A[0], B = ALLY_B[a.b] || ALLY_B[0]; return lang === 'en' ? `${A.en} ${B.en}` : `${A.n} ${B.n}`; };
// alliance chat: preset messages only
export const CHAT = [
  { id: 'hi', i: '👋', n: 'أهلًا يا أبطال!', en: 'Hello heroes!' },
  { id: 'ready', i: '⚔️', n: 'مستعد للحملة!', en: 'Ready for the campaign!' },
  { id: 'help', i: '🆘', n: 'محتاج مساعدة!', en: 'I need help!' },
  { id: 'great', i: '👏', n: 'أحسنت!', en: 'Well done!' },
  { id: 'thanks', i: '🙏', n: 'شكرًا على المساعدة!', en: 'Thanks for the help!' },
  { id: 'defend', i: '🛡️', n: 'يلا ندافع عن المملكة!', en: 'Let’s defend the kingdom!' },
  { id: 'win', i: '🏆', n: 'فوز رائع!', en: 'Great win!' },
  { id: 'stronger', i: '💪', n: 'محتاجين جيش أقوى!', en: 'We need a stronger army!' },
  { id: 'call', i: '📣', n: 'يلا كلنا نبعت جنود للحملة!', en: 'Everyone, send soldiers to the campaign!', perm: 'helpCall' }, // leader / deputy only
];
// who may do what (checked on the server)
export const PERMS = {
  leader: ['accept', 'deputy', 'campaign', 'settings', 'remove', 'chat', 'aid', 'join', 'helpCall'],
  deputy: ['accept', 'chat', 'aid', 'join', 'helpCall', 'fight'],
  member: ['chat', 'aid', 'join'],
};
// resource help between members: a few small parcels a day; the sender always keeps most of what they have
export const AID = {
  res: ['food', 'wood', 'stone', 'gold'],
  amounts: { food: [10, 25, 50], wood: [10, 25, 50], stone: [10, 25, 40], gold: [10, 20, 30] },
  sendsPerDay: 3,           // parcels a kid can send in a day
  receivePerDay: 6,         // parcels a kid can receive in a day
  maxShare: 0.2,            // one parcel is at most 20% of what the sender has of that resource
  keepAtLeast: 30,          // and never leaves the sender with less than 30 of it
};
// campaign templates: stages are battles fought by the armies members send (the server runs them)
const F = (type, n) => Array.from({ length: n }, () => type);
export const CAMPAIGNS = [
  { id: 'defend', at: 'home', i: '🛡️', n: 'الدفاع عن القلعة', en: 'Defend the castle', goal: 'صدّ هجوم قطاع الطرق على قلعة صاحبكم', goalEn: 'Stop the bandits attacking a friend’s castle', hours: 24, needPower: 120,
    stages: [{ kind: 'field', foe: [...F('swordsman', 3), ...F('archer', 2)] }, { kind: 'field', foe: [...F('swordsman', 3), ...F('spearman', 2), ...F('archer', 2), 'cavalry'] }], reward: { res: { food: 60, wood: 60 }, xp: 50 }, badge: 'shield' },
  { id: 'free', at: 'meadow', i: '🕊️', n: 'تحرير منطقة محايدة', en: 'Free a neutral land', goal: 'طرد قطاع الطرق من أرض محايدة', goalEn: 'Drive the bandits out of a neutral land', hours: 24, needPower: 140,
    stages: [{ kind: 'field', foe: [...F('spearman', 3), ...F('archer', 2)] }, { kind: 'field', foe: [...F('cavalry', 2), ...F('swordsman', 3), ...F('archer', 2)] }], reward: { res: { stone: 50, gold: 30 }, xp: 60 }, badge: 'dove' },
  { id: 'camp', at: 'oasis', i: '⛺', n: 'مهاجمة معسكر عدو', en: 'Attack an enemy camp', goal: 'هزيمة معسكر كبير لقطاع الطرق', goalEn: 'Beat a big bandit camp', hours: 24, needPower: 160,
    stages: [{ kind: 'field', foe: [...F('swordsman', 4), ...F('archer', 3), 'catapult'] }], reward: { res: { gold: 40, iron: 10 }, xp: 60 }, badge: 'camp' },
  { id: 'road', at: 'quarry', i: '🐪', n: 'حماية طريق التجارة', en: 'Protect the trade road', goal: 'حماية القافلة من غارات الفرسان', goalEn: 'Protect the caravan from rider raids', hours: 24, needPower: 150,
    stages: [{ kind: 'field', foe: [...F('cavalry', 3), 'archer'] }, { kind: 'field', foe: [...F('cavalry', 4), ...F('archer', 2)] }], reward: { res: { food: 40, gold: 40 }, xp: 60 }, badge: 'camel' },
  { id: 'siege', at: 'wolf', i: '🏰', n: 'حصار قلعة عدو', en: 'Siege an enemy castle', goal: 'هدم أسوار قلعة وطرد حراسها مع بعض', goalEn: 'Break a castle’s walls and beat its guards together', hours: 48, needPower: 220,
    stages: [{ kind: 'field', foe: [...F('archer', 3), ...F('swordsman', 2)] }, { kind: 'siege', castle: 'test', foe: ['swordsman', 'swordsman', 'spearman', 'spearman', 'archer', 'archer', 'archer', 'catapult'] }], reward: { res: { stone: 80, gold: 50, iron: 20 }, xp: 90 }, badge: 'castle' },
  { id: 'hold', at: 'eagle', i: '🚩', n: 'السيطرة على منطقة استراتيجية', en: 'Hold a strategic land', goal: 'كسب 3 معارك على تل مهم', goalEn: 'Win 3 battles on an important hill', hours: 48, needPower: 200,
    stages: [{ kind: 'field', foe: [...F('spearman', 3), ...F('archer', 2)] }, { kind: 'field', foe: [...F('swordsman', 3), ...F('cavalry', 2)] }, { kind: 'field', foe: [...F('swordsman', 3), ...F('spearman', 2), ...F('archer', 3), 'catapult'] }], reward: { res: { stone: 60, gold: 60, iron: 15 }, xp: 100 }, badge: 'flag' },
];
// castle stage: what the leader can tell all the catapults to aim at first (a part of the test castle)
export const SIEGE_TARGETS = [{ id: 'gate', i: '🚪', n: 'البوابة', en: 'The gate' }, { id: 'wF1', i: '🧱', n: 'السور', en: 'The wall' }, { id: 'gL', i: '🗼', n: 'برج الحراسة', en: 'Guard tower' }, { id: 'tL', i: '🏹', n: 'برج الرماة', en: 'Archer tower' }];
export const BADGES = { shield: '🛡️', dove: '🕊️', camp: '⛺', camel: '🐪', castle: '🏰', flag: '🚩', founder: '👑', helper: '🤝', hero: '🌟' };
export const ALLY_RULES = {
  unitsPerMemberStage: 12,      // soldiers one member can send to a stage
  minMembersStage: 2,           // a stage needs the armies of at least 2 members
  topBonus: 0.5,                // the member who helped most gets +50% of the reward
  campaignsPerDay: 2, joinRequestsPerDay: 5, chatPerDay: 40, chatEvery: 3000,
  logKeep: 60,
};
