// LOLO KINGDOMS — building definitions (data only; logic lives in buildings.js / economy.js / population.js).
// size = footprint in tiles (square). cost/upkeep use resource ids from resources.js.
// ground: which terrain the whole footprint must be on. near: a terrain that must be within `nearR` tiles.
// nearCastle: must be within this many tiles of the castle. max: how many the kingdom may have. heal: hospital healing (hp/s at level 1, radius m, seconds without being hit).
export const BUILDINGS = {
  castle: {
    id: 'castle', descEn: 'The heart of the kingdom: a small store and homes for the first 8 people.', n: 'القلعة الرئيسية', en: 'Main Castle', i: '🏰', size: 6, hp: 2000, buildable: false,
    housing: 8, storage: 300, maxLevel: 3,
    desc: 'قلب المملكة: فيها مخزن صغير وبيوت لأول 8 سكان.',
  },
  house: {
    id: 'house', descEn: 'Each house homes 6 more people, who work on farms and woodcutters.', lvl: 1, n: 'بيت', en: 'House', i: '🏠', size: 2, hp: 300, cost: { wood: 20 }, time: 8,
    housing: 6, maxLevel: 3, ground: ['sand', 'grass', 'gravel'],
    desc: 'كل بيت بيسكّن 6 أفراد زيادة. السكان بيشتغلوا في المزارع والحطابين.',
  },
  farm: {
    id: 'farm', descEn: 'A field: plant wheat, tomatoes or vegetables, wait until they are ripe, then tap to harvest. Must be built on green land by the oasis.', lvl: 1, n: 'مزرعة', en: 'Farm', i: '🌾', size: 3, hp: 250, cost: { wood: 25 }, time: 10,
    workers: 2, field: true, maxLevel: 3, ground: ['grass'], /* farming (Dec 2026): no food by itself any more — plant and harvest (js/farming.js) */
    desc: 'حقل: ازرع قمح أو طماطم أو خضار، استنى لما يستوي، ودوس عليه تحصده. لازم يتبني على أرض خضرا جنب الواحة.',
  },
  warehouse: {
    id: 'warehouse', descEn: 'Adds 200 storage for every resource.', lvl: 2, n: 'مخزن', en: 'Warehouse', i: '📦', size: 3, hp: 500, cost: { wood: 30, stone: 10 }, time: 12,
    storage: 200, maxLevel: 3, ground: ['sand', 'grass', 'gravel'],
    desc: 'بيكبّر سعة التخزين لكل الموارد بـ 200.',
  },
  woodcutter: {
    id: 'woodcutter', descEn: 'Cuts wood in the forest. Must be built near trees.', lvl: 1, n: 'كوخ الحطاب', en: 'Woodcutter', i: '🪓', size: 2, hp: 200, cost: { wood: 15, gold: 5 }, time: 8,
    workers: 2, produces: { wood: 0.4 }, maxLevel: 3, ground: ['sand', 'grass', 'gravel'], near: 'tree', nearR: 6,
    desc: 'بيقطع خشب من الغابة. لازم يتبني قريب من الشجر.',
  },
  iron_mine: {
    id: 'iron_mine', descEn: 'Digs iron out of the mountain for swordsmen and horsemen. Must be built next to the rocky mountains.', lvl: 1, n: 'منجم حديد', en: 'Iron mine', i: '⛏️', size: 2, hp: 300, cost: { wood: 30, stone: 15 }, time: 12,
    workers: 2, produces: { iron: 0.15 }, maxLevel: 3, ground: ['sand', 'grass', 'gravel'], near: 'rock', nearR: 3, nearWhy: 'why_rock', role: 'mine',
    desc: 'بيطلّع حديد من الجبل عشان السيّافين والفرسان. لازم يتبني جنب الجبال الصخرية.',
  },
  // army: wounded soldiers who stand next to the hospital (and aren't fighting) get their health back, faster at higher levels
  hospital: {
    id: 'hospital', descEn: 'Wounded soldiers near the hospital heal back to full health. Must be built next to the castle. Retreat sends the army here.', lvl: 1, n: 'مستشفى', en: 'Hospital', i: '🏥', size: 3, hp: 400, cost: { wood: 30, stone: 15, gold: 10 }, time: 12,
    maxLevel: 3, ground: ['sand', 'grass', 'gravel'], nearCastle: 6, max: 1, heal: { rate: 6, radius: 9, calm: 3 },
    desc: 'الجنود الجرحى اللي جنب المستشفى بيتعالجوا لحد ما صحتهم ترجع كاملة. لازم يتبني جنب القلعة، وزرار التراجع بيودّي الجيش عليه.',
  },
  // barracks: trains the five unit types (cost and time in data/units.js); a bigger army limit at higher levels
  barracks: {
    id: 'barracks', descEn: 'Trains new soldiers. Tap it, pick a unit, and it walks out when ready. Higher levels allow a bigger army.', lvl: 2, n: 'ثكنة', en: 'Barracks', i: '🛡️', size: 3, hp: 600, cost: { wood: 40, stone: 20, gold: 10 }, time: 15,
    maxLevel: 3, ground: ['sand', 'grass', 'gravel'], trains: true, queueMax: 5, armyCap: { base: 14, perLevel: 6 },
    desc: 'بتدرّب جنود جداد. اضغط عليها واختار الجندي، ولما يخلص بيطلع من الباب وينضم لجيشك. كل ما تطورها جيشك يكبر أكتر.',
  },
  // ---- farming (Dec 2026): cows, Roumy cheese and the farm store (js/farming.js) ----
  cowbarn: { id: 'cowbarn', descEn: 'A cow barn: feed the cows wheat, then milk them.', lvl: 2, n: 'حظيرة أبقار', en: 'Cow barn', i: '🐄', size: 3, hp: 350, cost: { wood: 40, stone: 10, gold: 10 }, time: 14,
    workers: 2, cows: true, maxLevel: 3, ground: ['sand', 'grass', 'gravel'], desc: 'حظيرة أبقار: أكّل البقر قمح، وبعدها احلبهم وخد اللبن.' },
  dairy: { id: 'dairy', descEn: 'A cheese dairy: turns milk into Roumy cheese.', lvl: 2, n: 'مصنع الجبن الرومي', en: 'Cheese dairy', i: '🧀', size: 2, hp: 300, cost: { wood: 35, stone: 15 }, time: 14,
    workers: 2, dairy: true, maxLevel: 3, ground: ['sand', 'grass', 'gravel'], desc: 'مصنع الجبن الرومي: بيحوّل اللبن لجبن رومي.' },
  barn: { id: 'barn', descEn: 'The farm store: keeps the harvest. Sell it for gold or turn it into food.', lvl: 1, n: 'مخزن المزرعة', en: 'Farm store', i: '🏚️', size: 3, hp: 400, cost: { wood: 30 }, time: 10,
    farmStore: 100, maxLevel: 3, ground: ['sand', 'grass', 'gravel'], desc: 'مخزن المزرعة: بيشيل المحصول. تقدر تبيعه بدهب أو تحوّله أكل للمملكة.' },
  // ---- factories (Dec 2026): stronger weapons, the catapult workshop, bricks for the walls (js/arms.js) ----
  forge: { id: 'forge', descEn: 'The weapons factory: uses iron to make stronger weapons for swordsmen, spearmen, archers and horsemen.', lvl: 2, n: 'مصنع الأسلحة', en: 'Weapons factory', i: '⚒️', size: 3, hp: 500, cost: { wood: 40, stone: 25, iron: 15 }, time: 16,
    arms: ['swordsman', 'spearman', 'archer', 'cavalry'], maxLevel: 3, ground: ['sand', 'grass', 'gravel'], desc: 'مصنع الأسلحة: بيستخدم الحديد عشان يعمل أسلحة أقوى للسيّافين والرمّاحين والرماة والفرسان.' },
  workshop: { id: 'workshop', descEn: 'The vehicle factory: builds catapults (they need iron) and makes them stronger.', lvl: 2, n: 'مصنع المركبات', en: 'Vehicle factory', i: '🛞', size: 3, hp: 500, cost: { wood: 50, stone: 20, iron: 10 }, time: 16,
    arms: ['catapult'], trains: true, queueMax: 3, maxLevel: 3, ground: ['sand', 'grass', 'gravel'], desc: 'مصنع المركبات: بيصنع المنجنيق (محتاج حديد) وبيقوّيه.' },
  brickworks: { id: 'brickworks', descEn: 'The brick & wood factory: its workers make bricks for the walls, and some wood.', lvl: 1, n: 'مصنع الطوب والخشب', en: 'Brick & wood factory', i: '🧱', size: 3, hp: 400, cost: { wood: 25, stone: 15 }, time: 12,
    workers: 2, produces: { brick: 0.3, wood: 0.15 }, maxLevel: 3, ground: ['sand', 'grass', 'gravel'], desc: 'مصنع الطوب والخشب: العمال بيعملوا طوب للسور وشوية خشب.' },
  // ---- city: food, fun and faith (raise happiness and feed the people) ----
  granary: { id: 'granary', descEn: 'A food store: holds 400 more food (food only).', lvl: 2, n: 'مخزن أكل', en: 'Granary', i: '🧺', size: 3, hp: 450, cost: { wood: 35, stone: 10 }, time: 12,
    foodStore: 400, maxLevel: 3, ground: ['sand', 'grass', 'gravel'], desc: 'مخزن للأكل بس: بيشيل 400 أكل زيادة.' },
  bakery: { id: 'bakery', descEn: 'Bakes bread for the people: makes food and makes them a bit happier.', lvl: 2, n: 'فرن عيش', en: 'Bakery', i: '🍞', size: 2, hp: 300, cost: { wood: 30, stone: 15 }, time: 12,
    workers: 2, produces: { food: 0.45 }, happy: 4, maxLevel: 3, ground: ['sand', 'grass', 'gravel'], desc: 'بيخبز عيش للناس: بيطلّع أكل وبيفرّح السكان شوية.' },
  butcher: { id: 'butcher', descEn: 'Sells meat to the people: makes food and makes them a bit happier.', lvl: 3, n: 'جزار', en: 'Butcher', i: '🍖', size: 2, hp: 300, cost: { wood: 30, gold: 10 }, time: 12,
    workers: 2, produces: { food: 0.5 }, happy: 4, maxLevel: 3, ground: ['sand', 'grass', 'gravel'], desc: 'بيبيع لحمة للناس: بيطلّع أكل وبيفرّح السكان شوية.' },
  funpark: { id: 'funpark', descEn: 'A fun park with a big wheel and a carousel: the people get much happier.', lvl: 3, n: 'ملاهي', en: 'Fun park', i: '🎡', size: 3, hp: 400, cost: { wood: 50, stone: 20, gold: 25 }, time: 18,
    happy: 12, maxLevel: 3, max: 2, ground: ['sand', 'grass', 'gravel'], desc: 'ملاهي فيها عجلة كبيرة وخيول دوّارة: السكان بيبقوا مبسوطين أكتر بكتير.' },
  mosque: { id: 'mosque', descEn: 'The city mosque: brings the people together and makes them happier.', lvl: 3, n: 'مسجد', en: 'Mosque', i: '🕌', size: 3, hp: 600, cost: { wood: 30, stone: 50, gold: 20 }, time: 20,
    happy: 15, maxLevel: 3, max: 1, ground: ['sand', 'grass', 'gravel'], desc: 'مسجد المدينة: بيجمّع الناس وبيخليهم مبسوطين أكتر.' },
  // ---- defense ----
  tower: { id: 'tower', descEn: 'An archer tower: shoots arrows at enemies that come near.', lvl: 2, n: 'برج رماة', en: 'Archer tower', i: '🏹', size: 2, hp: 700, cost: { wood: 30, stone: 30 }, time: 15,
    shoot: { range: 20, dmg: 14, every: 1.4 }, maxLevel: 3, ground: ['sand', 'grass', 'gravel'], desc: 'برج فيه رماة: بيضرب سهام على الأعداء اللي يقربوا منه.' },
  wall: { id: 'wall', descEn: 'A brick wall piece: enemies have to walk around it.', lvl: 2, n: 'سور', en: 'Wall', i: '🧱', size: 1, hp: 500, cost: { brick: 4 }, time: 2, /* Dec 2026: bricks instead of stone */
    maxLevel: 1, ground: ['sand', 'grass', 'gravel'], desc: 'حتة سور طوب: الأعداء لازم يلفّوا حواليه.' },
  // decorations (zينة): purely visual, small and cheap
  palm: { id: 'palm', descEn: 'A palm tree to decorate the kingdom.', lvl: 1, n: 'نخلة', en: 'Palm', i: '🌴', size: 1, hp: 50, cost: { wood: 5 }, time: 3, maxLevel: 1, ground: ['sand', 'grass', 'gravel'], desc: 'نخلة تزيّن المملكة.' },
  well: { id: 'well', descEn: 'A pretty water well between the houses.', lvl: 3, n: 'بير مية', en: 'Well', i: '⛲', size: 2, hp: 150, cost: { wood: 10, stone: 10 }, time: 6, maxLevel: 1, ground: ['sand', 'grass', 'gravel'], desc: 'بير مية جميل في وسط البيوت.' },
  banner: { id: 'banner', descEn: 'A blue banner waving in the wind.', lvl: 2, n: 'راية المملكة', en: 'Banner', i: '🚩', size: 1, hp: 50, cost: { wood: 5, gold: 2 }, time: 3, maxLevel: 1, ground: ['sand', 'grass', 'gravel'], desc: 'راية زرقا بترفرف.' },
};
// build menu: categories in order; `soon` entries are shown locked until their phase is built
export const BUILD_CATS = [
  { id: 'homes', n: 'منازل', en: 'Homes', i: '🏠', items: ['house'] },
  { id: 'farms', n: 'مزارع', en: 'Farms', i: '🌾', items: ['farm', 'barn', 'cowbarn', 'dairy', 'bakery', 'butcher'] },
  { id: 'city', n: 'المدينة', en: 'City', i: '🕌', items: ['mosque', 'funpark'] },
  { id: 'industry', n: 'مصانع', en: 'Industry', i: '🏭', items: ['woodcutter', 'iron_mine', 'brickworks', 'forge', 'workshop'], soon: [['🪨', 'محجر', 'Quarry'], ['🪙', 'منجم دهب', 'Gold mine']] },
  { id: 'storage', n: 'مخازن', en: 'Storage', i: '📦', items: ['warehouse', 'granary'] },
  { id: 'defense', n: 'دفاعات', en: 'Defense', i: '🏯', items: ['tower', 'wall'] },
  { id: 'military', n: 'عسكرية', en: 'Military', i: '⚔️', items: ['hospital', 'barracks'], soon: [['🎯', 'ميدان رماية', 'Archery range']] },
  { id: 'decor', n: 'زينة', en: 'Decor', i: '🌴', items: ['palm', 'well', 'banner'] },
];
export const BUILD_MENU = BUILD_CATS.flatMap((c) => c.items);
// upgrade: cost grows x1.6 per level, production/storage/housing grow x1.5 per level
export const upgradeCost = (def, level) => { const out = {}; const base = def.cost || { wood: 80, stone: 40 }; for (const k in base) out[k] = Math.ceil(base[k] * 1.6 * level); return out; };
export const levelMul = (level) => Math.pow(1.5, level - 1);
