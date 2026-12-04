// LOLO WORLDS — the 21 worlds. Each world has its own hero and its own tool (pictures in assets/worlds/<id>/).
// A world opens at its level: the home world (kingdoms) from the start, then one new world with every level.
// Display data only: nothing here changes building, resources, XP, army or saves.
export const WORLDS = [
  { id: 'kingdoms', n: 'عالم الممالك', en: 'Kingdoms World', hero: { n: 'لولو', en: 'Lolo', d: 'بتحب المغامرات وتكوين الصداقات', dEn: 'Loves adventures and making friends' }, tool: { n: 'تاج الملك الملكي', en: 'The Royal Crown' } },
  { id: 'party', n: 'عالم الحفلات', en: 'Party World', hero: { n: 'بومبو', en: 'Bombo', d: 'بيحب اللعب وعمل المقالب', dEn: 'Loves playing and pranks' }, tool: { n: 'مستلزمات الحفلات', en: 'Party Kit' } },
  { id: 'dino', n: 'عالم الديناصورات', en: 'Dinosaur World', hero: { n: 'دودي', en: 'Dodi', d: 'ديناصور صغير بيحب اللعب والمرح جدًا', dEn: 'A little dinosaur who loves fun' }, tool: { n: 'بيضة ديناصور قديمة', en: 'Ancient Dino Egg' } },
  { id: 'treasure', n: 'جزيرة الكنز', en: 'Treasure Island', hero: { n: 'ليو', en: 'Leo', d: 'بيحب يستكشف الكنوز والعوالم الجديدة', dEn: 'Loves exploring treasures and new worlds' }, tool: { n: 'صندوق الكنز', en: 'Treasure Chest' } },
  { id: 'school', n: 'عالم المدرسة', en: 'School World', hero: { n: 'لينا', en: 'Lina', d: 'بتحب التعلم واكتشاف المعلومات', dEn: 'Loves learning and discovering facts' }, tool: { n: 'دفتر الملاحظات العبقري', en: 'Genius Notebook' } },
  { id: 'music', n: 'عالم الموسيقى', en: 'Music World', hero: { n: 'ميمي', en: 'Mimi', d: 'بتحب الرسم والموسيقى وصنع أشياء جميلة', dEn: 'Loves drawing, music and making pretty things' }, tool: { n: 'جيتار سحري كهربائي', en: 'Magic Electric Guitar' } },
  { id: 'fashion', n: 'عالم الموضة', en: 'Fashion World', hero: { n: 'إيلين', en: 'Eileen', d: 'بتحب الموضة والألوان الجميلة', dEn: 'Loves fashion and pretty colours' }, tool: { n: 'حقيبة يد ماسية', en: 'Diamond Handbag' } },
  { id: 'club', n: 'عالم النادي', en: 'Club World', hero: { n: 'لافا', en: 'Lava', d: 'بتحب الصيف والحرارة', dEn: 'Loves summer and heat' }, tool: { n: 'صفارة النادي', en: 'Club Whistle' } },
  { id: 'funpark', n: 'عالم الملاهي', en: 'Fun Park World', hero: { n: 'جوي', en: 'Joy', d: 'بينشر السعادة أينما ذهب', dEn: 'Spreads happiness wherever he goes' }, tool: { n: 'تذكرة المرح الذهبية', en: 'Golden Fun Ticket' } },
  { id: 'games', n: 'عالم الألعاب', en: 'Games World', hero: { n: 'زيزو', en: 'Zizo', d: 'مابيخسرش أبدًا في أي تحدي', dEn: 'Never loses a challenge' }, tool: { n: 'ذراع تحكم سحري', en: 'Magic Game Controller' } },
  { id: 'race', n: 'عالم السباق', en: 'Race World', hero: { n: 'رائد', en: 'Raed', d: 'أسرع متسابق في ممالك لولو', dEn: 'The fastest racer in Lolo Kingdoms' }, tool: { n: 'محرك تيربو نيترو', en: 'Turbo Nitro Engine' } },
  { id: 'skate', n: 'سباق التزلج', en: 'Skate Race', hero: { n: 'ماكس', en: 'Max', d: 'بيحب المغامرات والرياضات الخطرة', dEn: 'Loves adventures and extreme sports' }, tool: { n: 'زلاجات الجليد', en: 'Ice Skates' } },
  { id: 'ice', n: 'عالم الجليد', en: 'Ice World', hero: { n: 'آيس', en: 'Ice', d: 'بيجمّد كل حاجة حواليه', dEn: 'Freezes everything around him' }, tool: { n: 'عصا كريستال الجليد', en: 'Ice Crystal Wand' } },
  { id: 'dreams', n: 'عالم الأحلام', en: 'Dreams World', hero: { n: 'فوفو', en: 'Fofo', d: 'بيحب النوم والحلويات', dEn: 'Loves sleeping and sweets' }, tool: { n: 'مخدة أحلام القمر', en: 'Moon Dream Pillow' } },
  { id: 'ninja', n: 'عالم النينجا', en: 'Ninja World', hero: { n: 'شادو', en: 'Shadow', d: 'بيتحرك بسرعة وخفية', dEn: 'Moves fast and unseen' }, tool: { n: 'نجمة النينجا', en: 'Ninja Star' } },
  { id: 'robot', n: 'عالم الروبوت', en: 'Robot World', hero: { n: 'روبو ماكس', en: 'Robo Max', d: 'أقوى نسخة من روبو', dEn: 'The strongest Robo ever' }, tool: { n: 'شريحة الذكاء', en: 'AI Chip' } },
  { id: 'magic', n: 'عالم السحر', en: 'Magic World', hero: { n: 'مشعل', en: 'Mishal', d: 'بيحب المغامرات والحيل السحرية', dEn: 'Loves adventures and magic tricks' }, tool: { n: 'كتاب السحر', en: 'Book of Magic' } },
  { id: 'heroes', n: 'عالم الأبطال', en: 'Heroes World', hero: { n: 'كابتن فلاش', en: 'Captain Flash', d: 'أسرع بطل في ممالك لولو', dEn: 'The fastest hero in Lolo Kingdoms' }, tool: { n: 'درع طاقة الأبطال', en: 'Hero Energy Shield' } },
  { id: 'superheroes', n: 'عالم الأبطال الخارقين', en: 'Superheroes World', hero: { n: 'سوبر لولو', en: 'Super Lolo', d: 'أقوى بطلة في ممالك لولو', dEn: 'The strongest heroine in Lolo Kingdoms' }, tool: { n: 'قفاز قوة الرعد', en: 'Thunder Power Glove' } },
  { id: 'space', n: 'عالم الفضاء', en: 'Space World', hero: { n: 'كابتن نوفا', en: 'Captain Nova', d: 'بيحمي المجرات من الفوضى', dEn: 'Protects the galaxies from chaos' }, tool: { n: 'حقيبة ظهر صاروخية', en: 'Rocket Backpack' } },
  { id: 'galaxy', n: 'عالم المجرة', en: 'Galaxy World', hero: { n: 'جالاكسي لولو', en: 'Galaxy Lolo', d: 'بتملك قوة كل العوالم', dEn: 'Holds the power of all worlds' }, tool: { n: 'كرة الطاقة المجرية', en: 'Galaxy Energy Orb' } },
];
WORLDS.forEach((w, k) => { w.lvl = k + 1; });
export const worldPic = (id, kind) => `assets/worlds/${id}/${kind}.jpg`; // kind: world | hero | tool
export const worldsOpen = (level) => WORLDS.filter((w) => w.lvl <= level);
export const worldAt = (level) => WORLDS.find((w) => w.lvl === level) || null;

// the 13 action pictures — the game's special strikes in battles (next stage)
export const WEAPONS = [
  { id: 'freeze', n: 'فخ التجميد', en: 'Freeze Trap' }, { id: 'shield', n: 'الدرع الذهبي', en: 'Golden Shield' }, { id: 'chaos', n: 'تبديل الفوضى', en: 'Chaos Swap' },
  { id: 'lightning', n: 'صاعقة البرق', en: 'Lightning Strike' }, { id: 'smasher', n: 'المحطِّم', en: 'Smasher' }, { id: 'tornado', n: 'الإعصار السحري', en: 'Magic Tornado' },
  { id: 'blackhole', n: 'الثقب الأسود', en: 'Black Hole' }, { id: 'speed', n: 'السرعة الخارقة', en: 'Super Speed' }, { id: 'iceprison', n: 'سجن الجليد', en: 'Ice Prison' },
  { id: 'magnet', n: 'الجذب المغناطيسي', en: 'Magnet Pull' }, { id: 'copy', n: 'النسخة السحرية', en: 'Magic Copy' }, { id: 'rainbow', n: 'قوة قوس قزح', en: 'Rainbow Power' },
  { id: 'timefreeze', n: 'تجميد الزمن', en: 'Time Freeze' },
];
