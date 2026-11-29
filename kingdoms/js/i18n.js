// LOLO KINGDOMS — tiny i18n: Arabic (default) and English. t('key', {n: 3}) fills {n}. L(obj) picks obj.n / obj.en.
const AR = {
  title: 'ممالك لولو', tagline: 'ابني مملكتك في الصحرا: بيوت ومزارع ومخازن، وجيش يحمي القلعة.', play: '▶ العب', newKingdom: '🆕 مملكة جديدة', campaignSoon: '📜 الحملة — قريبًا',
  army: 'الجيش', map: 'الخريطة', missions: 'المهام', castle: 'القلعة', build: 'بناء', achievements: 'الإنجازات', settings: 'الإعدادات',
  pop: 'السكان', happy: 'السعادة', level: 'المستوى', perMin: '/د', capLine: '📦 السعة {cap} · 👷 عمال فاضيين {free}',
  confirm: 'تأكيد', cancel: 'إلغاء', yes: 'أيوه', no: 'لأ', soon: '🔒 قريبًا', needLevel: '🔒 مستوى {n}', sec: 'ث',
  dragHint: '✋ اسحب المبنى أو اضغط على الأرض عشان تحركه', armyHint: 'اضغط على جندي، أو اسحب بصباعك حوالين مجموعة', armySel: '{n} محدد — اضغط على الأرض عشان يتحركوا', all: '👥 الكل',
  missionsTitle: '📜 المهام', achTitle: '🏆 الإنجازات', setTitle: '⚙️ الإعدادات', take: 'خد', done: '✅',
  sound: '🔊 الأصوات', music: '🎵 الموسيقى', quality: '✨ جودة الرسومات', qHigh: 'عالية', qLow: 'خفيفة (أسرع)', lang: '🌐 اللغة', on: 'شغالة', off: 'مقفولة',
  saveGame: '💾 احفظ اللعبة', saved: '💾 اتحفظت!', toMenu: '🏠 القائمة الرئيسية', toMenuQ: 'ترجع للقائمة الرئيسية؟ اللعبة هتتحفظ الأول.',
  newQ: 'تمسح المملكة اللي عندك وتبدأ من الأول؟', rotate: 'لف الموبايل بالعرض عشان تلعب', loading: '🏰 جاري تحميل ممالك لولو…',
  welcomeBack: '👑 أهلاً بيك تاني في مملكتك!', welcome: '👑 دي مملكتك! ابني بيوت ومزارع وكوخ حطاب', built: '✅ {n} خلص!', upgraded: '⭐ {n} بقى مستوى {l}',
  started: '🔨 بدأ بنا {n}', pickSpot: '{i} اضغط على الأرض عشان تختار مكان {n}', cantGo: '🚫 مينفعش يروحوا هناك', noUnits: 'مفيش جنود في المربع ده',
  left: '😢 واحد من السكان مشي — المملكة محتاجة أكل وبيوت', hungry: '🍞 الأكل خلص! ابني مزرعة على الأرض الخضرا', upStart: '⬆️ التطوير بدأ', claimed: '🎁 {n} — خدت المكافأة!',
  levelUp: 'مستوى جديد!', levelUpMsg: 'وصلت للمستوى {l} 🎉', unlocked: 'اتفتح:', reward: 'المكافأة:', ok: 'تمام', lockedPhase: '🔒 المبنى ده هيتفتح في مرحلة جاية', lockedLevel: '🔒 المبنى ده بيتفتح في المستوى {l}',
  achDone: '🏆 إنجاز جديد: {n}', mapHint: 'اضغط على أي مكان في الخريطة عشان تروحله',
  info_build: '🔨 بيتبني… {p}%', info_up: '⬆️ بيتطوّر… {p}%', info_house: '🏠 بيسكّن {n} فرد', info_store: '📦 سعة تخزين +{n}', info_prod: '{i} الإنتاج: {n} {r} في الدقيقة', info_workers: '👷 العمال: {a}/{b}', info_moreHouses: ' — ابني بيوت عشان سكان أكتر', info_hp: '❤️ الصحة: {a}/{b}', upTo: '⬆️ طوّر لمستوى {l} · {c}', maxLv: '⭐ أعلى مستوى', lvShort: 'مستوى',
  armyTitle: 'الجيش', selAll: 'الكل', stop: 'إيقاف', toCastle: 'للقلعة', deselect: 'إلغاء التحديد', selTotal: 'المحدد / كل الجيش',
  attack: 'هجوم', defend: 'دفاع', retreat: 'تراجع', practice: 'تدريب', practiceEnd: 'إنهاء', pickFoe: '🎯 اضغط على عدو (أحمر) عشان تهجم عليه', selFirst: 'اختار جنودك الأول', attacking: '⚔️ {n} بيهجموا على {e}', defending: '🛡️ {n} جندي بيدافعوا مكانهم', retreating: '🏃 {n} جندي راجعين للقلعة',
  practiceOn: '🎯 جيش التدريب الأحمر ظهر! اختار جنودك واضغط على عدو', practiceWin: '🏆 كسبت معركة التدريب!', practiceLose: '😅 جيش التدريب كسب المرة دي — جرّب تشكيلة تانية', practiceOff: 'التدريب خلص', revived: '🏰 جنودك اللي وقعوا رجعوا القلعة', revivedHospital: '🏥 جنودك اللي وقعوا رجعوا المستشفى بصحة قليلة — هيتعالجوا هناك', revivedNoHospital: '🤕 جنودك اللي وقعوا رجعوا القلعة بصحة قليلة — ابني مستشفى عشان يتعالجوا', noPracticeRoom: 'مفيش مكان فاضي لجيش التدريب',
  st_idle: 'واقف', st_moving: 'ماشي', st_attacking: 'بيهاجم', st_defending: 'بيدافع', st_dead: 'وقع', foeInfo: '🔴 عدو: {n} ❤️ {a}/{b}', nSel: '{n} محدد', stopped: '✋ {n} جندي وقفوا', goingHome: '🏰 {n} جندي راجعين للقلعة',
  why_out: 'برّه الخريطة', why_busy: 'المكان مشغول', why_farm: 'المزرعة لازم على أرض خضرا 🌱', why_water: 'مينفعش تبني على المية', why_ground: 'الأرض دي مينفعش يتبني عليها', why_tree: 'لازم يكون قريب من الشجر 🌳', why_plaza: 'خلّي مساحة حوالين القلعة 🏰', why_road: 'ده طريق بوابة القلعة 🛣️', why_need: 'محتاج: {m}', why_max: 'ده أعلى مستوى', why_wait: 'استنى لما البنا يخلص', why_level: 'محتاج المستوى {l}', why_near_castle: 'المستشفى لازم يكون جنب القلعة 🏰', why_max_count: 'عندك {n} واحد بالفعل', info_heal: '❤️ بيعالج {n} صحة في الثانية لأي جندي جريح جنبه', st_healing: 'بيتعالج ❤️', toHospital: '🏥 {n} جندي رايحين المستشفى يتعالجوا', healed: '❤️ {n} صحته رجعت كاملة',
};
const EN = {
  title: 'LOLO Kingdoms', tagline: 'Build your desert kingdom: houses, farms, storage and an army to guard the castle.', play: '▶ Play', newKingdom: '🆕 New kingdom', campaignSoon: '📜 Campaign — soon',
  army: 'Army', map: 'Map', missions: 'Missions', castle: 'Castle', build: 'Build', achievements: 'Awards', settings: 'Settings',
  pop: 'People', happy: 'Happiness', level: 'Level', perMin: '/m', capLine: '📦 Storage {cap} · 👷 Free workers {free}',
  confirm: 'Confirm', cancel: 'Cancel', yes: 'Yes', no: 'No', soon: '🔒 Soon', needLevel: '🔒 Level {n}', sec: 's',
  dragHint: '✋ Drag the building or tap the ground to move it', armyHint: 'Tap a soldier, or drag around a group', armySel: '{n} selected — tap the ground to move', all: '👥 All',
  missionsTitle: '📜 Missions', achTitle: '🏆 Achievements', setTitle: '⚙️ Settings', take: 'Take', done: '✅',
  sound: '🔊 Sounds', music: '🎵 Music', quality: '✨ Graphics', qHigh: 'High', qLow: 'Light (faster)', lang: '🌐 Language', on: 'On', off: 'Off',
  saveGame: '💾 Save game', saved: '💾 Saved!', toMenu: '🏠 Main menu', toMenuQ: 'Back to the main menu? The game will be saved first.',
  newQ: 'Erase your kingdom and start over?', rotate: 'Turn your phone sideways to play', loading: '🏰 Loading LOLO Kingdoms…',
  welcomeBack: '👑 Welcome back to your kingdom!', welcome: '👑 This is your kingdom! Build houses, farms and a woodcutter', built: '✅ {n} is ready!', upgraded: '⭐ {n} is now level {l}',
  started: '🔨 Building {n}', pickSpot: '{i} Tap the ground to choose where to build the {n}', cantGo: '🚫 They can’t go there', noUnits: 'No soldiers in that box',
  left: '😢 Someone left — the kingdom needs food and homes', hungry: '🍞 Out of food! Build a farm on green land', upStart: '⬆️ Upgrade started', claimed: '🎁 {n} — reward taken!',
  levelUp: 'Level up!', levelUpMsg: 'You reached level {l} 🎉', unlocked: 'Unlocked:', reward: 'Reward:', ok: 'OK', lockedPhase: '🔒 This building comes in a later phase', lockedLevel: '🔒 This building unlocks at level {l}',
  achDone: '🏆 New achievement: {n}', mapHint: 'Tap anywhere on the map to go there',
  info_build: '🔨 Building… {p}%', info_up: '⬆️ Upgrading… {p}%', info_house: '🏠 Homes {n} people', info_store: '📦 Storage +{n}', info_prod: '{i} Makes {n} {r} per minute', info_workers: '👷 Workers: {a}/{b}', info_moreHouses: ' — build houses for more people', info_hp: '❤️ Health: {a}/{b}', upTo: '⬆️ Upgrade to level {l} · {c}', maxLv: '⭐ Max level', lvShort: 'Level',
  armyTitle: 'Army', selAll: 'All', stop: 'Stop', toCastle: 'Castle', deselect: 'Deselect', selTotal: 'Selected / whole army',
  attack: 'Attack', defend: 'Defend', retreat: 'Retreat', practice: 'Practice', practiceEnd: 'End', pickFoe: '🎯 Tap an enemy (red) to attack it', selFirst: 'Select your soldiers first', attacking: '⚔️ {n} attacking the {e}', defending: '🛡️ {n} soldiers defend their spot', retreating: '🏃 {n} soldiers retreat to the castle',
  practiceOn: '🎯 The red practice army is here! Select soldiers and tap an enemy', practiceWin: '🏆 You won the practice battle!', practiceLose: '😅 The practice army won this time — try another mix', practiceOff: 'Practice ended', revived: '🏰 Your fallen soldiers are back at the castle', revivedHospital: '🏥 Your fallen soldiers are back at the hospital, weak — they will heal there', revivedNoHospital: '🤕 Your fallen soldiers are back at the castle, weak — build a hospital to heal them', noPracticeRoom: 'No free space for the practice army',
  st_idle: 'standing', st_moving: 'moving', st_attacking: 'attacking', st_defending: 'defending', st_dead: 'fallen', foeInfo: '🔴 Enemy: {n} ❤️ {a}/{b}', nSel: '{n} selected', stopped: '✋ {n} soldiers stopped', goingHome: '🏰 {n} soldiers heading to the castle',
  why_out: 'Outside the map', why_busy: 'This spot is taken', why_farm: 'Farms need green land 🌱', why_water: 'You can’t build on water', why_ground: 'You can’t build on this ground', why_tree: 'Must be near trees 🌳', why_plaza: 'Keep space around the castle 🏰', why_road: 'That’s the castle road 🛣️', why_need: 'Need: {m}', why_max: 'Already max level', why_wait: 'Wait for construction to finish', why_level: 'Needs level {l}', why_near_castle: 'The hospital must be next to the castle 🏰', why_max_count: 'You already have a {n}', info_heal: '❤️ Heals {n} health per second for wounded soldiers nearby', st_healing: 'healing ❤️', toHospital: '🏥 {n} soldiers going to the hospital to heal', healed: '❤️ {n} is fully healed',
};
let LANG = 'ar'; try { LANG = localStorage.getItem('lolo_kingdoms_lang') || 'ar'; } catch (e) {}
export const lang = () => LANG;
export function setLang(l) { LANG = l === 'en' ? 'en' : 'ar'; try { localStorage.setItem('lolo_kingdoms_lang', LANG); } catch (e) {} applyDir(); }
export function applyDir() { document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr'; }
export function t(k, v) { let s = (LANG === 'en' ? EN : AR)[k] ?? AR[k] ?? k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; }
export const L = (o, f = 'n') => (LANG === 'en' && o[f === 'n' ? 'en' : f + 'En'] ? o[f === 'n' ? 'en' : f + 'En'] : o[f]);
applyDir();
