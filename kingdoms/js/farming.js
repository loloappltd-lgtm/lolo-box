// LOLO WORLDS — FarmManager (Dec 2026, "like Happy Farm"): fields are planted, grow while you wait (real time, also
// while the game is closed) and are harvested by tapping them; cows eat wheat and give milk; the dairy turns milk into
// Roumy cheese. Everything goes into the farm store (state.farm.items), from where it is sold for gold or turned into
// food. If the kingdom runs out of food, the people eat from the farm store by themselves. Data: js/data/farming.js.
// Saved per building: b.crop / b.feed / b.make = { id, at (ms), dur (s) }.
import { PRODUCTS, PRODUCT_ORDER, CROPS, CROP_ORDER, COWS, DAIRY, STORE, FARM_START, HALF_STAFF_SLOW } from './data/farming.js';
import { BUILDINGS, levelMul } from './data/buildings.js';
import { cropBed, cowsAnim, dairyAnim, bubble, workBar } from './farm3d.js';
import { lang } from './i18n.js';
import { T } from './world.js';

const TX = {
  ar: { plant: 'ازرع', harvest: 'احصد', feed: 'أكّل البقر', milk: 'احلب', make: 'اعمل جبنة', take: 'خد الجبنة', store: 'المخزن',
    plTitle: '🌱 تزرع إيه؟', plTime: '⏱️ {t}', plGets: '🧺 بيطلّع {n}', plGo: 'ازرع', planted: '🌱 زرعت {n}! استنى لما يستوي', growing: '{i} {n} بيكبر… {p}% · باقي {t}', ripe: '{i} {n} استوى! دوس احصد',
    got: '🧺 +{n} {i} {p}', full: '🏚️ مخزن المزرعة مليان! بيع شوية أو حوّلهم أكل', noWork: '👥 محتاج سكان يشتغلوا هنا: ابني بيوت', busy: '⏳ لسه بيشتغل', building: '🏗️ استنى لما البنا يخلص',
    feedNeed: '🌾 البقر محتاج {n} قمح: ازرع قمح الأول', fed: '🐄 البقر بياكل! بعد شوية احلبهم', eating: '🐄 البقر بياكل… {p}% · باقي {t}', milkReady: '🥛 اللبن جاهز! دوس احلب', cowsHungry: '🐄 البقر جعان: أكّله {n} قمح',
    makeNeed: '🥛 محتاج {n} لبن: احلب البقر الأول', made: '🧀 الجبنة بتتعمل!', making: '🧀 الجبنة بتتعمل… {p}% · باقي {t}', cheeseReady: '🧀 الجبنة الرومي جاهزة! دوس خد الجبنة', dairyIdle: '🥛 حط {n} لبن واعمل جبنة رومي',
    fieldIdle: '🌱 الأرض فاضية: ازرع حاجة', stTitle: '🏚️ مخزن المزرعة', stCap: 'السعة: {a}/{b}', stEmpty: 'المخزن فاضي: ازرع واحصد عشان يتملي', sell1: 'بيع 1', sellAll: 'بيع الكل', eat: 'حوّل أكل',
    stSold: '🪙 بعت {n} {p} بـ {g} دهب', stAte: '🍞 {n} {p} بقوا {f} أكل للمملكة', foodFull: '🍞 مخزن الأكل مليان دلوقتي', stHint: 'بيع بدهب 🪙 أو حوّل لأكل 🍞 للمملكة', each: '{g} 🪙 · {f} 🍞 للواحدة',
    autoEat: '🍞 الأكل خلص، فالناس بياكلوا من مخزن المزرعة', intro: '🌱 المزارع بقت بتتزرع! دوس على المزرعة وازرع، ولما يستوي احصد', rows: { field: '🧺 المحصول ×{m}', cows: '🥛 كل حلبة: {n} لبن', dairy: '🧀 كل مرة: {n} جبن رومي من {u} لبن', barn: '🏚️ بيشيل {n} منتج زيادة' },
    mm: '{m}:{s}', sec: '{s} ث' },
  en: { plant: 'Plant', harvest: 'Harvest', feed: 'Feed cows', milk: 'Milk', make: 'Make cheese', take: 'Take cheese', store: 'Store',
    plTitle: '🌱 What to plant?', plTime: '⏱️ {t}', plGets: '🧺 gives {n}', plGo: 'Plant', planted: '🌱 {n} planted! Wait until it is ripe', growing: '{i} {n} growing… {p}% · {t} left', ripe: '{i} {n} is ripe! Tap Harvest',
    got: '🧺 +{n} {i} {p}', full: '🏚️ The farm store is full! Sell some or turn them into food', noWork: '👥 People are needed to work here: build houses', busy: '⏳ Still working', building: '🏗️ Wait until building is done',
    feedNeed: '🌾 The cows need {n} wheat: plant wheat first', fed: '🐄 The cows are eating! Milk them soon', eating: '🐄 The cows are eating… {p}% · {t} left', milkReady: '🥛 The milk is ready! Tap Milk', cowsHungry: '🐄 The cows are hungry: feed them {n} wheat',
    makeNeed: '🥛 {n} milk needed: milk the cows first', made: '🧀 Making cheese!', making: '🧀 Making cheese… {p}% · {t} left', cheeseReady: '🧀 The Roumy cheese is ready! Tap Take cheese', dairyIdle: '🥛 Put in {n} milk and make Roumy cheese',
    fieldIdle: '🌱 The field is empty: plant something', stTitle: '🏚️ Farm store', stCap: 'Space: {a}/{b}', stEmpty: 'The store is empty: plant and harvest to fill it', sell1: 'Sell 1', sellAll: 'Sell all', eat: 'To food',
    stSold: '🪙 Sold {n} {p} for {g} gold', stAte: '🍞 {n} {p} became {f} food for the kingdom', foodFull: '🍞 The food store is full right now', stHint: 'Sell for gold 🪙 or turn into food 🍞 for the kingdom', each: '{g} 🪙 · {f} 🍞 each',
    autoEat: '🍞 The food ran out, so the people eat from the farm store', intro: '🌱 Farms are planted now! Tap a farm and plant, then harvest when it is ripe', rows: { field: '🧺 Harvest ×{m}', cows: '🥛 Each milking: {n} milk', dairy: '🧀 Each time: {n} Roumy cheese from {u} milk', barn: '🏚️ Holds {n} more products' },
    mm: '{m}:{s}', sec: '{s} s' },
};
export const ft = (k, p = {}) => { const tx = TX[lang()] || TX.ar, v = k.includes('.') ? k.split('.').reduce((o, x) => o && o[x], tx) : tx[k]; return (v || k).replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? p[x] : '')); };
const pn = (id) => { const p = PRODUCTS[id]; return lang() === 'en' ? p.en : p.n; };
const clock = (s) => { s = Math.max(0, Math.ceil(s)); return s >= 60 ? ft('mm', { m: Math.floor(s / 60), s: String(s % 60).padStart(2, '0') }) : ft('sec', { s }); };
const KIND = { farm: 'field', cowbarn: 'cows', dairy: 'dairy', barn: 'barn' };
export const farmKind = (type) => KIND[type] || null;

export class FarmManager {
  constructor(game) {
    this.g = game; const s = game.state; this.isNew = !s.farm; if (!s.farm) s.farm = { items: Object.assign({}, FARM_START) }; if (!s.farm.items) s.farm.items = {};
    const bm = game.bm; bm.onMesh = (b, v) => this.dress(b, v); bm.onFrame = (b, v, t, cam) => this.frame(b, v, t, cam); for (const b of s.buildings) { const v = bm.view.get(b.uid); if (v) this.dress(b, v); }
  }
  get s() { return this.g.state; }
  get items() { return this.s.farm.items; }
  // ---------- the farm store ----------
  cap() { let c = STORE.base; for (const b of this.s.buildings) { if (b.progress < 1) continue; const d = BUILDINGS[b.type]; if (d.farmStore) c += d.farmStore * levelMul(b.level); } return Math.round(c); }
  total() { let n = 0; for (const k in this.items) n += this.items[k] || 0; return n; }
  room() { return Math.max(0, this.cap() - this.total()); }
  put(id, n) { this.items[id] = (this.items[id] || 0) + n; }
  sell(id, n) { n = Math.min(n, this.items[id] || 0); if (n <= 0) return 0; this.items[id] -= n; const gold = n * PRODUCTS[id].gold; this.g.eco.add('gold', gold); return gold; }
  foodRoom() { const e = this.g.eco; return Math.max(0, e.capacity() + e.foodCap() - (this.s.res.food || 0)); }
  eat(id, n) { const f = PRODUCTS[id].food; n = Math.min(n, this.items[id] || 0, Math.floor(this.foodRoom() / f)); if (n <= 0) return 0; this.items[id] -= n; this.g.eco.add('food', n * f); this.s.stats.foodMade = (this.s.stats.foodMade || 0) + n * f; return n; }
  // ---------- what a building is doing ----------
  job(b) { const k = farmKind(b.type); return k === 'field' ? b.crop : k === 'cows' ? b.feed : k === 'dairy' ? b.make : null; }
  status(b) {
    const k = farmKind(b.type); if (!k || k === 'barn') return { kind: k }; const j = this.job(b);
    if (!j) return { kind: k, state: 'empty' }; const p = Math.min(1, (Date.now() - j.at) / 1000 / j.dur), left = Math.max(0, j.dur - (Date.now() - j.at) / 1000);
    return { kind: k, state: p >= 1 ? 'ready' : 'work', k: p, left, id: j.id };
  }
  gives(b) { const k = farmKind(b.type), m = levelMul(b.level); if (k === 'field') return b.crop ? Math.round(CROPS[b.crop.id].yield * m) : 0; if (k === 'cows') return Math.round(COWS.yield * m); if (k === 'dairy') return Math.round(DAIRY.yield * m); return 0; }
  product(b) { const k = farmKind(b.type); return k === 'field' ? b.crop && b.crop.id : k === 'cows' ? COWS.product : k === 'dairy' ? DAIRY.product : null; }
  // the line under the building's name in its panel
  line(b) {
    const st = this.status(b); if (!st.state) return ''; const P = PRODUCTS[this.product(b) || 'wheat'], p = Math.round((st.k || 0) * 100), t = clock(st.left || 0);
    if (st.kind === 'field') return st.state === 'empty' ? ft('fieldIdle') : st.state === 'work' ? ft('growing', { i: P.i, n: pn(P.id), p, t }) : ft('ripe', { i: P.i, n: pn(P.id) });
    if (st.kind === 'cows') return st.state === 'empty' ? ft('cowsHungry', { n: COWS.feed.wheat }) : st.state === 'work' ? ft('eating', { p, t }) : ft('milkReady');
    return st.state === 'empty' ? ft('dairyIdle', { n: DAIRY.use.milk }) : st.state === 'work' ? ft('making', { p, t }) : ft('cheeseReady');
  }
  rows(b, level) { const d = BUILDINGS[b.type], m = levelMul(level); if (d.field) return [ft('rows.field', { m: +m.toFixed(2) })]; if (d.cows) return [ft('rows.cows', { n: Math.round(COWS.yield * m) })]; if (d.dairy) return [ft('rows.dairy', { n: Math.round(DAIRY.yield * m), u: DAIRY.use.milk })]; if (d.farmStore) return [ft('rows.barn', { n: Math.round(d.farmStore * m) })]; return []; }
  // the main action for the panel: [action, icon, label]
  action(b) {
    const st = this.status(b); if (!st.state || b.progress < 1) return null;
    if (st.kind === 'field') return st.state === 'ready' ? ['fharvest', '🧺', ft('harvest')] : st.state === 'empty' ? ['plant', '🌱', ft('plant')] : null;
    if (st.kind === 'cows') return st.state === 'ready' ? ['fharvest', '🥛', ft('milk')] : st.state === 'empty' ? ['ffeed', '🌾', ft('feed')] : null;
    if (st.kind === 'dairy') return st.state === 'ready' ? ['fharvest', '🧀', ft('take')] : st.state === 'empty' ? ['fmake', '🧀', ft('make')] : null;
    return null;
  }
  ok(b) { if (b.progress < 1) return ft('building'); if (BUILDINGS[b.type].workers && !(b.workers > 0)) return ft('noWork'); return ''; }
  slow(b) { const d = BUILDINGS[b.type]; return d.workers && (b.workers || 0) < d.workers ? HALF_STAFF_SLOW : 1; }
  // ---------- actions (each returns '' when done, or why not) ----------
  plant(b, id) { const c = CROPS[id], why = this.ok(b); if (why) return why; if (!c) return '?'; if (b.crop) return ft('busy'); b.crop = { id, at: Date.now(), dur: Math.round(c.time * this.slow(b)) }; this.refresh(b); return ''; }
  feed(b) { const why = this.ok(b); if (why) return why; if (b.feed) return ft('busy'); const n = COWS.feed.wheat; if ((this.items.wheat || 0) < n) return ft('feedNeed', { n }); this.items.wheat -= n; b.feed = { id: 'milk', at: Date.now(), dur: Math.round(COWS.time * this.slow(b)) }; this.refresh(b); return ''; }
  make(b) { const why = this.ok(b); if (why) return why; if (b.make) return ft('busy'); const n = DAIRY.use.milk; if ((this.items.milk || 0) < n) return ft('makeNeed', { n }); this.items.milk -= n; b.make = { id: 'cheese', at: Date.now(), dur: Math.round(DAIRY.time * this.slow(b)) }; this.refresh(b); return ''; }
  // collect a ready job: returns { n, id } or { why }
  collect(b) {
    const st = this.status(b); if (st.state !== 'ready') return { why: ft('busy') }; const id = this.product(b), n = this.gives(b); if (this.room() < n) return { why: ft('full'), full: 1 };
    this.put(id, n); const k = farmKind(b.type); if (k === 'field') b.crop = undefined; if (k === 'cows') b.feed = undefined; if (k === 'dairy') b.make = undefined;
    const bm = this.g.bm, [x, z] = bm.center(b); bm.pop(`+${n} ${PRODUCTS[id].i}`, x, BUILDINGS[b.type].size * T * 0.75 + 1.2, z); this.refresh(b); return { n, id };
  }
  // ---------- every frame / every step ----------
  tick(dt) {
    const s = this.s; if (s.res.food < 1 && s.pop > 0) { const id = PRODUCT_ORDER.find((k) => (this.items[k] || 0) > 0); if (id && this.eat(id, 1)) { this.ate = true; if (!this.toldEat) { this.toldEat = true; this.g.ui && this.g.ui.toast(ft('autoEat')); } } }
  }
  // add the crops bed / ready bubble / work bar to a building's 3D view (called whenever the mesh is rebuilt)
  dress(b, v) {
    const k = farmKind(b.type); if (!k || k === 'barn' || b.progress < 1) { v.farm = null; return; }
    const inner = v.g.userData.inner, h = BUILDINGS[b.type].size * T * 0.75; const f = { bed: k === 'field' ? cropBed(inner) : null, bar: workBar(), bub: null, icon: '', h };
    f.bar.position.y = h + 0.8; f.bar.visible = false; v.g.add(f.bar); v.farm = f; f.key = ''; this.frame(b, v, 0, null);
  }
  refresh(b) { const v = this.g.bm.view.get(b.uid); if (v && v.farm) v.farm.key = ''; }
  frame(b, v, t, cam) {
    const f = v.farm; if (!f) return; const st = this.status(b), id = this.product(b);
    if (f.bed) f.bed.set(st.state === 'empty' ? null : b.crop && b.crop.id, st.k || 0);
    const fu = v.g.userData.inner.userData.farm; if (st.kind === 'cows') cowsAnim(fu, t, st.state === 'work' ? 'eating' : st.state === 'ready' ? 'ready' : 'idle'); if (st.kind === 'dairy') dairyAnim(fu, t, st.state === 'work' ? 'busy' : st.state);
    const ready = st.state === 'ready', want = ready ? PRODUCTS[id].i : '';
    if (want !== f.icon) { if (f.bub) { v.g.remove(f.bub); f.bub.material.map.dispose(); f.bub.material.dispose(); f.bub = null; } f.icon = want; if (want) { f.bub = bubble(want); v.g.add(f.bub); } }
    if (f.bub) f.bub.position.y = f.h + 1.0 + Math.abs(Math.sin(t * 3)) * 0.35;
    f.bar.visible = st.state === 'work' && b.progress >= 1 && !b.up; if (f.bar.visible) { f.bar.userData.set(st.k); if (cam) f.bar.quaternion.copy(cam.quaternion); }
  }
}
export { PRODUCTS, PRODUCT_ORDER, CROPS, CROP_ORDER, COWS, DAIRY, clock, pn };
