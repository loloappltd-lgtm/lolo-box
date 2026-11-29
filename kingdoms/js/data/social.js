// LOLO KINGDOMS — online words (data only). No free text anywhere: kingdom names are two preset words + a number from
// the server, messages are this fixed list. The server only stores the word numbers and message ids.
export const NAME_A = [
  ['صقر', 'Falcon'], ['أسد', 'Lion'], ['نجمة', 'Star'], ['قمر', 'Moon'], ['فارس', 'Knight'], ['نخلة', 'Palm'], ['جمل', 'Camel'], ['غزال', 'Gazelle'],
  ['نسر', 'Eagle'], ['حصان', 'Horse'], ['لؤلؤة', 'Pearl'], ['شمس', 'Sun'], ['برق', 'Lightning'], ['سيف', 'Sword'], ['درع', 'Shield'], ['تاج', 'Crown'],
];
export const NAME_B = [
  ['الواحة', 'Oasis'], ['الجبل', 'Mountain'], ['الصحرا', 'Desert'], ['النيل', 'Nile'], ['البحر', 'Sea'], ['الذهب', 'Gold'], ['الرمال', 'Sands'], ['الوادي', 'Valley'],
  ['النجوم', 'Stars'], ['الشروق', 'Sunrise'], ['الغابة', 'Forest'], ['النهر', 'River'], ['الجزيرة', 'Island'], ['الأهرامات', 'Pyramids'], ['القلعة', 'Castle'], ['السحاب', 'Clouds'],
];
export const EMOTES = [
  { id: 'hi', i: '👋', n: 'أهلًا!', en: 'Hi!' },
  { id: 'bravo', i: '👍', n: 'برافو عليك', en: 'Well done' },
  { id: 'nice', i: '❤️', n: 'مملكتك حلوة', en: 'Nice kingdom' },
  { id: 'haha', i: '😄', n: 'هههه', en: 'Haha' },
  { id: 'champ', i: '🏆', n: 'إنت بطل', en: 'You’re a champ' },
  { id: 'friends', i: '🤝', n: 'نبقى صحاب', en: 'Let’s be friends' },
];
export const GIFT_RES = ['food', 'wood', 'stone', 'gold'];
// "صقر الواحة #3" / "Falcon of the Oasis #3"
export function kingdomName(nm, lang) { if (!nm || NAME_A[nm.a] == null || NAME_B[nm.b] == null) return '—'; return lang === 'en' ? `${NAME_A[nm.a][1]} of the ${NAME_B[nm.b][1]} #${nm.n}` : `${NAME_A[nm.a][0]} ${NAME_B[nm.b][0]} #${nm.n}`; }
