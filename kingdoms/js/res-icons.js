// LOLO KINGDOMS — resource pictures (assets/resources/res_*.png).
// Everywhere the screen shows a resource sign (top bar, costs, rewards, loot, production, messages, toasts…) the sign
// is drawn as its picture instead. Only what is shown changes: the texts, the numbers and the resource logic stay
// exactly the same. If a picture can't load, every place goes back to that resource's old sign. Signs drawn inside
// the 3D scene (the small "+5" that pops over a building) stay as they are.
export const RES_ICONS = {
  '🪙': { id: 'gold', src: 'assets/resources/res_gold.png' },
  '⛓️': { id: 'iron', src: 'assets/resources/res_iron.png' },
  '🪨': { id: 'stone', src: 'assets/resources/res_stone.png' },
  '🧱': { id: 'brick', src: 'assets/resources/res_brick.png' }, // Dec 2026 (drawn by tools/farm/brick-icon.html)
  '🪵': { id: 'wood', src: 'assets/resources/res_wood.png' },
  '🍞': { id: 'food', src: 'assets/resources/res_food.png' },
};
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'OPTION', 'SELECT', 'TITLE', 'CANVAS', 'svg', 'text']);
const bad = new Set(); let RX = null;
const live = () => Object.keys(RES_ICONS).filter((s) => !bad.has(s));
const remake = () => { const L = live(); RX = L.length ? new RegExp('(' + L.join('|') + ')', 'u') : null; };
const mk = (s) => { const d = RES_ICONS[s], im = document.createElement('img'); im.className = 'rico rico-' + d.id; im.src = d.src; im.alt = s; im.draggable = false; im.addEventListener('error', () => fail(s)); return im; };
function swapText(n) {
  if (!RX || !n.nodeValue || !RX.test(n.nodeValue)) return; const p = n.parentNode; if (!p || SKIP.has(p.nodeName) || (p.closest && p.closest('svg,[contenteditable]'))) return;
  const f = document.createDocumentFragment(); for (const part of n.nodeValue.split(RX)) { if (!part) continue; f.appendChild(RES_ICONS[part] && !bad.has(part) ? mk(part) : document.createTextNode(part)); } p.replaceChild(f, n);
}
function scan(root) {
  if (!RX || !root) return; if (root.nodeType === 3) return swapText(root); if (root.nodeType !== 1 || SKIP.has(root.nodeName)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (RX.test(n.nodeValue) ? 1 : 3) }), L = []; while (w.nextNode()) L.push(w.currentNode); L.forEach(swapText);
}
function fail(s) { if (bad.has(s)) return; bad.add(s); remake(); for (const im of document.querySelectorAll('img.rico-' + RES_ICONS[s].id)) im.replaceWith(document.createTextNode(s)); }
export function startResIcons() {
  if (typeof document === 'undefined' || startResIcons.on) return; startResIcons.on = true; remake();
  for (const s in RES_ICONS) { const probe = new Image(); probe.onerror = () => fail(s); probe.src = RES_ICONS[s].src; }
  scan(document.body);
  new MutationObserver((recs) => { if (!RX) return; for (const r of recs) { if (r.type === 'characterData') { if (r.target.parentNode) swapText(r.target); } else for (const n of r.addedNodes) if (n.isConnected) scan(n); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
}
