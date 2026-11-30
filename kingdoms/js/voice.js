// LOLO KINGDOMS — Arabic voice-over (soldiers and narrator). Short recorded lines, always in Arabic (both languages).
// Files: assets/voice/ar/<event>_<n>.mp3 (see assets/voice/README.md). A missing file is simply skipped, so the game
// works the same before the recordings arrive. Follows the sound setting; one line at a time, not too often.
import { settings } from './audio.js';
export const VOICE = {
  select: 3,  // اختيار الجنود: أمرك يا سيدي / جاهزين / تحت أمرك
  move: 3,    // أمر التحرك: حاضر / ماشيين / على طول يا قائد
  attack: 3,  // أمر الهجوم: هجوووم / للأمام / يلا يا رجالة
  defend: 2,  // أمر الدفاع: استعداد / مكاننا مش هنتحرك
  ready: 2,   // جندي جديد خرج من الثكنة: جاهز للخدمة / تحت أمرك يا ملك
  built: 2,   // مبنى خلص: المبنى جاهز / برافو، خلصنا البنا
  levelup: 1, // مستوى جديد
  gems: 1,    // صندوق الجواهر
  win: 1,     // كسبنا المعركة
};
const DIR = 'assets/voice/ar/', missing = new Set(), last = {}; let cur = null, lastAt = 0;
export function voice(ev, { gap = 1200, force = false } = {}) {
  if (!settings.sound || !VOICE[ev]) return; const now = performance.now();
  if (!force && (now - lastAt < gap || (cur && !cur.ended && !cur.paused))) return;
  const opts = []; for (let k = 1; k <= VOICE[ev]; k++) { const f = DIR + ev + '_' + k + '.mp3'; if (!missing.has(f)) opts.push(f); } if (!opts.length) return;
  let f = opts[Math.floor(Math.random() * opts.length)]; if (opts.length > 1 && f === last[ev]) f = opts[(opts.indexOf(f) + 1) % opts.length]; last[ev] = f;
  try { if (cur) cur.pause(); const a = new Audio(f); a.volume = 0.9; a.onerror = () => missing.add(f); cur = a; lastAt = now; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}
