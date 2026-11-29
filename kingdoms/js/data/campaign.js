// LOLO KINGDOMS — campaign data (data only; js/enemy.js runs it). Edit here to change the campaign.
// Territories: enemy camps on the kingdom map. They open one after another; free one and it becomes yours:
// a one-time reward, a small income every minute, and the next territory opens.
// Each camp's army is built so that ONE kind of answer works best (the hint tells the child which).
export const TERRITORIES = [
  { id: 'oasis', i: '🌴', n: 'واحة النخيل', en: 'Palm Oasis', army: ['swordsman', 'archer', 'archer'],
    hint: 'رماة ورا سيّاف — ابعت الفارس على الرماة', hintEn: 'Archers behind a swordsman — send the cavalry at the archers',
    reward: { food: 80, gold: 20 }, income: { food: 6 } },
  { id: 'rocks', i: '🪨', n: 'تلال الصخر', en: 'Rocky Hills', army: ['spearman', 'spearman', 'spearman', 'archer'],
    hint: 'رمّاحة كتير — السيّافين والرماة بيغلبوهم، والفارس لأ', hintEn: 'Lots of spearmen — swordsmen and archers beat them, cavalry doesn’t',
    reward: { stone: 60, gold: 25 }, income: { stone: 5 } },
  { id: 'dunes', i: '🐎', n: 'كثبان الفرسان', en: 'Rider Dunes', army: ['cavalry', 'cavalry', 'cavalry', 'archer'],
    hint: 'فرسان — خلّي الرمّاح قدام جيشك', hintEn: 'Riders — put your spearman in front',
    reward: { gold: 50, iron: 15 }, income: { gold: 4 } },
  { id: 'forest', i: '🌲', n: 'الغابة الكبيرة', en: 'Great Forest', army: ['swordsman', 'swordsman', 'spearman', 'archer', 'archer', 'cavalry'],
    hint: 'جيش متنوع — خلّي المنجنيق والرماة يضربوا من بعيد الأول وبعدين اهجم', hintEn: 'A mixed army — let your catapult and archers hit from far first, then charge',
    reward: { wood: 100, gold: 30 }, income: { wood: 6 } },
  { id: 'fort', i: '🏴', n: 'معسكر قطاع الطرق', en: 'Bandit Camp', army: ['swordsman', 'swordsman', 'spearman', 'archer', 'archer', 'cavalry', 'catapult'],
    hint: 'أقوى معسكر — عالج جيشك في المستشفى الأول، واهجم على المنجنيق بالفارس', hintEn: 'The strongest camp — heal at the hospital first and send the cavalry at their catapult',
    reward: { gold: 120, iron: 30 }, income: { gold: 6, iron: 2 } },
];
// how a camp behaves
export const CAMP = {
  aggro: 12,      // m from the camp centre: your soldiers inside this circle wake the camp up (shown as a red circle)
  leash: 22,      // m: camp soldiers chase you up to here, then walk back to their spot
  heal: 4,        // hp per second for camp soldiers back at their spot
  calm: 5,        // seconds without being hit before they heal
  minFromCastle: 36, minApart: 22, // where camps can be placed (m)
};
// raids: bandits that sometimes come to hunt your soldiers outside the safe zone (only after you freed your first territory)
export const RAID = {
  afterCaptured: 1,          // raids start after this many territories are free
  interval: 300, jitter: 60, // seconds of play between raids
  warn: 15,                  // seconds of warning before they arrive on the map
  safeCastle: 16, safeHospital: 10, // m: the safe zone around the castle and the hospital (raiders never go after soldiers there)
  hunt: 140,                 // m: raiders look for your soldiers outside the safe zone anywhere on the map
  wait: 40,                  // seconds waiting at the edge of the safe zone with nobody outside, then they leave (taking nothing)
  reward: { gold: 20 },      // reward for beating every raider
  army: [['swordsman', 'archer'], ['swordsman', 'spearman', 'archer'], ['swordsman', 'spearman', 'archer', 'cavalry'], ['swordsman', 'swordsman', 'spearman', 'archer', 'cavalry']], // by number of free territories (1, 2, 3, 4+)
};
