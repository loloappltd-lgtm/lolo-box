// LOLO KINGDOMS — unit portraits (assets/units/portraits/). A unit with a new designed portrait uses it everywhere
// portraits show (army bar, barracks, queue, campaigns, siege and alliance lists); if that picture can't load, the
// old portrait is put back. Unit data is not touched.
const DIR = 'assets/units/portraits/';
export const NEW_PORTRAITS = { swordsman: 'unit_swordsman.png' };
const OLD = {}; for (const k in NEW_PORTRAITS) OLD[NEW_PORTRAITS[k]] = k;
const bad = new Set();
export const portrait = (k) => DIR + (NEW_PORTRAITS[k] && !bad.has(k) ? NEW_PORTRAITS[k] : k + '.png');
if (typeof window !== 'undefined') window.addEventListener('error', (e) => {
  const im = e.target; if (!im || im.tagName !== 'IMG') return; const f = (im.getAttribute('src') || '').split('/').pop(), k = OLD[f]; if (!k) return;
  bad.add(k); e.stopPropagation(); im.src = DIR + k + '.png';
}, true);
