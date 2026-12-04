// LOLO KINGDOMS — ممالك لولو · GameManager (Phase 1 prototype).
// Wires the managers together: World, Camera, Buildings, Economy, Population, Army, Save, UI.
import * as THREE from 'three';
import { WorldManager, N, T, worldToTile, tileToWorld } from './world.js';
import { CameraController } from './camera.js';
import { BuildingManager } from './buildings.js';
import { EconomyManager } from './economy.js';
import { PopulationManager } from './population.js';
import { ArmyManager } from './army.js';
import { CombatSystem } from './combat.js';
import { EnemyDirector } from './enemy.js';
import { TrainingManager } from './training.js';
import { REVIVE_HP } from './data/combat.js';
import { SaveManager } from './save.js';
import { UIManager } from './ui.js';
import { VillagerManager } from './villagers.js';
import { MISSIONS } from './data/missions.js';
import { ProgressManager, XP } from './progress.js';
import { FarmManager, ft } from './farming.js';
import { ArmsManager } from './arms.js';
const job = (j) => (j && typeof j === 'object' && typeof j.id === 'string' && isFinite(j.at) && isFinite(j.dur) ? { id: j.id, at: +j.at, dur: +j.dur } : undefined); // a saved farming job
import { t, L } from './i18n.js';
import { settings, sfx, music, musicMode } from './audio.js';
import { BUILDINGS, levelMul } from './data/buildings.js';
import { START } from './data/resources.js';
import { START_ARMY, ARMY_V2_GIFT } from './data/units.js';
import { nearestFree, findPath } from './path.js';
import { loadManifest, loadModel, loadedModels, ASSETS } from './models.js';
import { createPost } from './post.js';
import { Net } from './net.js';
import { RaidView } from './raid-view.js';
import { WildHorses } from './animals.js';
import { SiegeView } from './siege-view.js';
import { SiegeUI, st } from './siege-ui.js';
import { AllianceUI, allyT } from './alliance-ui.js';
import { allyName } from './data/alliances.js';
import { Realm, regionById } from './realm.js';
import { summarize as siegeSummary } from './siege-sim.js';
import { UNIT_ORDER } from './data/units.js';
import { GIFT_RES, kingdomName } from './data/social.js';
import { lang } from './i18n.js';
import { GemChest } from './gem-chest.js';
import { WorldsUI } from './worlds-ui.js';
import { Strikes } from './strikes.js';
import { StrikeFX } from './strike-fx.js';
import { Offline } from './offline.js';
import { BuildingDamage, isDamaged } from './damage.js';
import { Diplomacy } from './diplomacy.js';
import { Towers } from './towers.js';
import { War, armyList } from './war.js';
import { WarUI, wr } from './war-ui.js';
import { EXTRA_REGIONS } from './realm.js';
import { rt } from './rally-text.js';
import { voice } from './voice.js';
import { LiveWar, lw } from './livewar.js';
const lootTxt = (o) => Object.entries(o || {}).map(([k, n]) => n + ' ' + ({ food: '🍞', wood: '🪵', stone: '🪨', gold: '🪙', iron: '⛓️' })[k]).join(' ') || '—';

class GameManager {
  constructor() {
    const r = new THREE.WebGLRenderer({ antialias: settings.quality === 'high' }); r.setPixelRatio(Math.min(devicePixelRatio, settings.quality === 'high' ? 2 : 1.25)); r.setSize(innerWidth, innerHeight); r.debug.checkShaderErrors = /[?&]debug=1/.test(location.search); /* reading each shader's log makes the phone wait for it to finish; only with ?debug=1 */ r.shadowMap.enabled = true; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
    document.body.appendChild(r.domElement); this.renderer = r;
    const sc = new THREE.Scene(); sc.background = new THREE.Color('#e9c88a'); sc.fog = new THREE.Fog('#e9c88a', 170, 360); this.scene = sc;
    // light: a blue sky fill + warm ground bounce, and a strong warm sun for deep, coloured shadows
    sc.add(new THREE.HemisphereLight('#bfe3ff', '#c98a4a', 1.25)); sc.add(new THREE.AmbientLight('#fff1d8', 0.25));
    const sun = new THREE.DirectionalLight('#ffe7bf', 3.1); sun.position.set(-40, 70, 30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, far: 220 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sc.add(sun, sun.target); this.sun = sun;
    this.saver = new SaveManager(); this.net = new Net(); try { const q0 = new URLSearchParams(location.search); this.visitId = q0.get('visit') || null; this.raidId = q0.get('raid') || null; this.siegeRegion = q0.get('siege') || null; this.allyBattleId = q0.get('allyBattle') || null; this.liveId = q0.get('live') || null; } catch (e) {} this.armyMode = false; this.placing = null; this.t = 0; this.uiT = 0; this.saveT = 0;
    this.world = new WorldManager(sc);
    this.cam = new CameraController(r, N * T / 2 - 6);
    this.cam.onTap = (x, y) => this.tap(x, y); this.cam.onBox = (a, b, c, d) => this.box(a, b, c, d); this.cam.boxMode = () => this.armyMode;
    // while placing: a finger that starts on the ghost drags the building, anywhere else pans the map
    this.cam.dragStart = (x, y) => { const gh = this.bm && this.bm.ghost; if (!this.placing || !gh) return false; const p = this.cam.ground(x, y); if (!p) return false; const half = BUILDINGS[this.placing].size * T / 2 + T; if (Math.abs(p.x - gh.g.position.x) > half || Math.abs(p.z - gh.g.position.z) > half) return false; this.dragOff = [gh.g.position.x - p.x, gh.g.position.z - p.z]; return true; };
    this.cam.onDrag = (x, y) => { const p = this.cam.ground(x, y); if (!p || !this.placing) return; const d = BUILDINGS[this.placing], [i, j] = worldToTile(p.x + this.dragOff[0], p.z + this.dragOff[1]); this.ui.placeState(true, this.bm.showGhost(this.placing, i - (d.size >> 1), j - (d.size >> 1))); };
    addEventListener('resize', () => { r.setSize(innerWidth, innerHeight); this.cam.resize(); if (this.post) this.post.resize(innerWidth, innerHeight); });
    this.applyQuality(true); this.ui = new UIManager(this); this.offline = new Offline(this); const bt = document.getElementById('boot'); if (bt) bt.remove();
    this.loop = this.loop.bind(this); this.last = performance.now(); requestAnimationFrame(this.loop);
    // a visit, or coming back home from one, starts straight away (no start screen)
    let auto = false; try { const q = new URLSearchParams(location.search); auto = !!this.liveId || !!this.visitId || !!this.raidId || !!this.siegeRegion || !!this.allyBattleId || q.get('play') === '1'; if (q.get('play')) { q.delete('play'); history.replaceState(null, '', location.pathname + '?' + q.toString()); } } catch (e) {}
    if (auto) { const st = document.getElementById('start'); if (st) st.classList.add('off'); this.begin(false); }
    else this.warm = this.warmup(); // during the intro video: load the 3D models and prepare the graphics, so Play opens with no lag
    addEventListener('pagehide', () => { this.leaving = true; this.save(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
  }
  // start (continue the saved kingdom, or a fresh one)
  // start-up warm-up (runs behind the intro video and the start screen): downloads and reads every 3D model the kingdom
  // needs (soldiers, weapons, villagers, buildings, castle, pack models) into the shared model cache, then lets three.js
  // prepare their shaders once, so begin() finds everything ready. It never changes the game state.
  async warmup() {
    const t0 = performance.now(), jobs = [];
    try { jobs.push(ArmyManager.prototype.load.call({})); } catch (e) {}
    try { jobs.push(VillagerManager.prototype.load.call({ army: { ready: Promise.resolve(), clips: {} }, bm: { center: () => [0, 0] }, castle: () => null })); } catch (e) {}
    for (const A of Object.values(ASSETS || {})) if (A && typeof A.file === 'string' && /\.(glb|gltf)$/i.test(A.file)) jobs.push(loadModel(A.file));
    await Promise.allSettled(jobs);
    const grp = new THREE.Group(); grp.position.set(0, -400, 0);
    for (const p of loadedModels()) { const gl = await Promise.resolve(p).catch(() => null); if (gl && gl.scene) { try { grp.add(gl.scene.clone(true)); } catch (e) {} } }
    this.scene.add(grp);
    try { const R = this.renderer, c = this.cam.cam; if (R.compileAsync) await R.compileAsync(this.scene, c); else R.compile(this.scene, c); } catch (e) {}
    this.scene.remove(grp);
    this.warmMs = Math.round(performance.now() - t0); this.warmModels = loadedModels().length;
  }
  async begin(fresh) {
    if (this.liveId) return this.beginLive();
    if (this.allyBattleId) return this.beginAllyBattle();
    if (this.siegeRegion) return this.beginSiege();
    if (this.raidId) return this.beginRaid();
    if (this.visitId) return this.beginVisit();
    if (fresh) this.saver.clear(); let saved = fresh ? null : this.saver.load();
    // online: the newer of this device's save and the cloud save wins (play on any phone)
    if (this.net.canLogin) { await this.net.hello(); if (!fresh && this.net.me) { const cloud = await this.net.pull(); if (cloud && cloud.v === 1 && Array.isArray(cloud.buildings) && (!saved || (+cloud.savedAt || 0) > (+saved.savedAt || 0))) { saved = cloud; this.fromCloud = true; } } }
    this.state = saved ? { res: saved.res, pop: saved.pop, happy: saved.happy, buildings: [], nextId: saved.nextId || 1, missions: saved.missions, stats: saved.stats, xp: saved.xp || 0, level: saved.level || 1, ach: saved.ach || [], nextUnitId: saved.nextUnitId || 1, armyV: saved.armyV || 1, camp: saved.camp, realm: saved.realm, war: saved.war, gems: +saved.gems || 0, gemDay: saved.gemDay || '', farm: saved.farm && typeof saved.farm === 'object' ? { items: Object.assign({}, saved.farm.items) } : undefined, arms: saved.arms && typeof saved.arms === 'object' ? Object.assign({}, saved.arms) : {} } : { res: Object.assign({}, START.res), pop: START.pop, happy: START.happy, buildings: [], nextId: 1, nextUnitId: 1, armyV: 2, gems: 0, gemDay: '' };
    if (!this.state.missions) this.state.missions = { claimed: [] }; if (!this.state.stats) this.state.stats = { moves: 0 }; for (const k of ['built', 'foodMade', 'woodMade', 'missionsDone', 'wins', 'maxPop']) if (this.state.stats[k] == null) this.state.stats[k] = 0;
    this.progress = new ProgressManager(this.state);
    this.eco = new EconomyManager(this.state); this.pop = new PopulationManager(this.state, this.eco);
    this.bm = new BuildingManager(this.scene, this.world, this.state, this.eco); this.eco.onProduce = (b, k, v) => { this.bm.produced(b, k, v); const st = this.state.stats; if (k === 'food') st.foodMade += v; if (k === 'wood') st.woodMade += v; };
    this.bm.onPop = () => this.progress.add(XP.produce5, 'produce');
    if (saved) for (const b of saved.buildings) this.bm.add(b.type, b.i, b.j, { uid: b.uid, level: b.level, progress: b.progress, hp: b.hp, up: b.up || 0, rally: Array.isArray(b.rally) && b.rally.length === 2 ? b.rally.map(Number) : undefined, q: Array.isArray(b.q) ? b.q.filter((x) => x && x.type).map((x) => ({ type: x.type, t: +x.t || 0 })) : undefined, crop: job(b.crop), feed: job(b.feed), make: job(b.make), res: job(b.res), ...(b.fix != null && isFinite(+b.fix) ? { fix: Math.max(0, Math.min(1, +b.fix)), fixT: +b.fixT || 8 } : {}) });
    else { const [ci, cj] = this.world.CASTLE; this.bm.add('castle', ci, cj, { progress: 1 }); }
    this.farm = new FarmManager(this); if (saved && this.farm.isNew && saved.buildings.some((b) => b.type === 'farm')) setTimeout(() => this.ui && this.ui.toast(ft('intro')), 2500); // farming: older kingdoms learn that farms are planted now
    this.castle = this.state.buildings.find((b) => b.type === 'castle');
    setTimeout(() => this.rallyFlags && this.rallyFlags(), 0);
    this.army = new ArmyManager(this.scene, this.world, this.state);
    try { await this.army.ready; } catch (e) { console.warn('units failed', e); }
    this.arms = new ArmsManager(this); // weapon upgrades + the wall tool (needs the army)
    this.combat = new CombatSystem(this.scene, this.army); this.army.home = this.gate(); this.army.homeFn = () => this.reviveSpot(); this.army.reviveHp = REVIVE_HP;
    this.vill = new VillagerManager(this.scene, this.world, this.state, this.bm, this.army); this.vill.ready.catch((e) => console.warn('villagers failed', e));
    if (saved && saved.units) { this.army.restore(saved.units); for (const s of saved.units) { const u = this.army.units.find((o) => o.uid === s.uid); if (!u) continue; if (s.st === 'move' && s.g) this.army.moveGroup([u], s.g[0], s.g[1]); else if (s.st === 'defend') { this.combat.order([u], 'defend'); if (s.post) u.order.post = s.post; } } }
    else this.spawnNear(START_ARMY);
    if (this.state.armyV < 2) { this.spawnNear(ARMY_V2_GIFT, 3); this.state.armyV = 2; } // kingdoms saved before cavalry/catapult get one of each, once
    this.enemy = new EnemyDirector(this); this.train = new TrainingManager(this); this.horses = new WildHorses(this.scene, this.world, this.bm.center(this.castle));
    if (saved && saved.cam) { this.cam.focus(saved.cam.x, saved.cam.z, true); this.cam.wantZoom = this.cam.zoom = saved.cam.zoom || 1; this.cam.resize(); } else this.focusCastle(true);
    this.pop.assign(); this.playing = true; this.ui.update(); this.ui.toast(this.fromCloud ? t('cloudLoaded') : saved ? t('welcomeBack') : t('welcome')); music(true);
    this.chest = new GemChest(this); this.chest.onAppear = () => this.ui.toast(t('gemChest')); if (this.chest.obj) setTimeout(() => this.ui.toast(t('gemChest')), 3200); // daily gem chest
    this.realm = new Realm(this.state, this.net); this.sui = new SiegeUI(this); this.aui = new AllianceUI(this); this.wui = new WorldsUI(this); this.strikes = new Strikes(this); this.strikeFx = new StrikeFX(this.scene, this.cam.cam); this.damage = new BuildingDamage(this); this.dip = new Diplomacy(this); this.towers = new Towers(this); this.war = new War(this); this.warui = new WarUI(this); this.live = new LiveWar(this); this.siegeRewards();
    this.save(); this.ui.netState(); this.claimRaids();
  }
  // ---------- visiting another kingdom (read-only: nothing here is saved, nothing can be built or moved) ----------
  // ---------- raid: the defender's kingdom, both armies, the battle (the server decides it) ----------
  async beginRaid() {
    let b = null; if (this.net.canLogin) { await this.net.hello(); try { b = await this.net.raidBattle(this.raidId); } catch (e) {} }
    if (!b) { this.ui.toast(t('visitFail')); setTimeout(() => this.goHome(), 1800); return; }
    await this.beginVisit({ id: b.def.id, name: b.def.name, level: b.def.level, power: b.def.power, freed: 0, buildings: b.def.buildings, units: {} }, true);
    if (b.status === 'done') { this.ui.raidResult(b.result, true); return; } // already finished (e.g. on the other phone)
    const [gx, gz] = this.gate(); this.raid = new RaidView(this, b, [gx, gz + 14], [0, -1]); this.raidData = b;
    this.cam.wantZoom = this.cam.zoom = 1.25; this.cam.resize(); this.cam.focus(gx, gz + 12, true); this.ui.raidHud(b); musicMode('raid'); music(true);
  }
  // the battle ended on screen, or the child pressed retreat: ask the server for the official result (only once)
  async finishRaid(retreat) {
    const R = this.raid; if (!R || this.raidSent) return; this.raidSent = true; if (retreat) { R.done = true; R.B.over = 'retreat'; }
    let res = null; for (let k = 0; k < 3 && !res; k++) { try { res = (await this.net.raidFinish(this.raidData.id, retreat ? R.B.t : null)).result; } catch (e) { await new Promise((r) => setTimeout(r, 1500)); } }
    if (!res) { this.raidSent = false; this.ui.toast(t('netFail')); return; } this.ui.raidResult(res);
  }
  async startRaid(id) {
    if (!this.net.me || !this.net.me.name) { this.ui.toast(t('needName')); return; }
    try { this.save(); const s = this.saver.load(); if (s) await this.net.pushNow(s).catch(() => {}); const r = await this.net.raidStart(id); const q = new URLSearchParams(location.search); q.delete('visit'); q.set('raid', r.battle.id); location.search = q.toString(); }
    catch (e) { this.ui.toast(t('raidWhy_' + (e.message || 'x')) !== 'raidWhy_' + (e.message || 'x') ? t('raidWhy_' + e.message) : t('netFail')); sfx('error'); }
  }
  // results of raids (yours and on you) arrive in the inbox; your game applies them once, when it opens
  // (retried: right after the game opens a slow phone may be too busy and a request can time out)
  async claimRaids(tries = 3) {
    if (!this.net.me || this.claiming || this.foreign) return; this.claiming = true; let got = null;
    try { for (let k = 0; k < tries && !got; k++) { try { const items = (await this.net.inbox()).filter((x) => !x.done && ['raidWin', 'raided', 'defended', 'raidLost', 'siegeWin', 'regionLost', 'aid', 'allyReward', 'allyJoined', 'allyRefused', 'allyRemoved', 'liveWar'].includes(x.kind)); got = items.length ? await this.net.claim(items.map((x) => x.n)) : []; } catch (e) { await new Promise((r) => setTimeout(r, 3000)); } } } finally { this.claiming = false; }
    if (!got || !got.length) return;
    const msgs = []; for (const x of got) {
      if (x.kind === 'raidWin') { for (const k in x.loot || {}) this.eco.add(k, x.loot[k]); if (x.xp) this.progress.add(x.xp, 'raid'); msgs.push(t('inRaidWin', { n: kingdomName(x.vs, lang()), l: lootTxt(x.loot), x: x.xp })); }
      else if (x.kind === 'raided') { for (const k in x.lost || {}) this.state.res[k] = Math.max(0, (this.state.res[k] || 0) - x.lost[k]); msgs.push(t('inRaided', { n: kingdomName(x.vs, lang()), l: lootTxt(x.lost) })); }
      else if (x.kind === 'defended') { if (x.xp) this.progress.add(x.xp, 'defend'); if (x.gold) this.eco.add('gold', x.gold); msgs.push(t('inDefended', { n: kingdomName(x.vs, lang()), x: x.xp, g: x.gold })); }
      else if (x.kind === 'raidLost') msgs.push(t('inRaidLost', { n: kingdomName(x.vs, lang()) }));
      else if (x.kind === 'siegeWin') { for (const k in x.res || {}) this.eco.add(k, x.res[k]); if (x.xp) this.progress.add(x.xp, 'siege'); const r = regionById(x.region); msgs.push(t('inSiegeWin', { n: r ? L(r) : x.region, l: lootTxt(x.res), x: x.xp || 0 })); }
      else if (x.kind === 'aid' && ['food', 'wood', 'stone', 'gold'].includes(x.res)) { this.eco.add(x.res, x.amount); msgs.push(t('inAid', { n: kingdomName(x.fromName, lang()), a: lootTxt({ [x.res]: x.amount }) })); }
      else if (x.kind === 'allyReward') { for (const k in x.res || {}) this.eco.add(k, x.res[k]); if (x.xp) this.progress.add(x.xp, 'alliance'); msgs.push(t(x.top ? 'inAllyTop' : 'inAllyReward', { l: lootTxt(x.res), x: x.xp || 0 })); }
      else if (x.kind === 'allyJoined') msgs.push(t('inAllyJoined', { n: allyName(x.name, lang()) })); else if (x.kind === 'allyRefused') msgs.push(t('inAllyRefused', { n: allyName(x.name, lang()) })); else if (x.kind === 'allyRemoved') msgs.push(t('inAllyRemoved', { n: allyName(x.name, lang()) }));
      else if (x.kind === 'liveWar') { if (this.war) this.war.log({ k: x.won ? 'liveWin' : x.draw ? 'liveDraw' : 'liveLose', v: kingdomName(x.vs, lang()) }); if (x.reward) for (const k in x.reward) this.eco.add(k, x.reward[k]); if (x.xp) this.progress.add(x.xp, 'war'); msgs.push(lw(x.won ? 'inWin' : x.draw ? 'inDraw' : 'inLose', { n: kingdomName(x.vs, lang()), g: (x.reward && x.reward.gold) || 0, x: x.xp || 0 })); }
      else if (x.kind === 'regionLost') { const r = regionById(x.region); msgs.push(t('inRegionLost', { n: r ? L(r) : x.region, k: kingdomName(x.vs, lang()) })); } }
    msgs.forEach((m, k) => setTimeout(() => this.ui.toast(m), 1200 + k * 3200)); this.save(); this.ui.netState();
  }
  async beginVisit(pre, raid) {
    let k = pre || null; if (!k && this.net.canLogin) { await this.net.hello(); try { k = await this.net.kingdom(this.visitId); } catch (e) {} }
    if (!k) { this.ui.toast(t('visitFail')); setTimeout(() => this.goHome(), 1800); return; }
    this.foreign = k; const st = { moves: 0, built: 0, foodMade: 0, woodMade: 0, missionsDone: 0, wins: 0, maxPop: 0 };
    this.state = { res: { food: 0, wood: 0, stone: 0, gold: 0, iron: 0 }, pop: k.pop || 0, happy: 70, buildings: [], nextId: 1, nextUnitId: 1, armyV: 2, level: k.level, xp: 0, ach: [], missions: { claimed: [] }, stats: st, camp: { captured: [] } };
    this.progress = new ProgressManager(this.state); this.eco = new EconomyManager(this.state); this.pop = new PopulationManager(this.state, this.eco);
    this.bm = new BuildingManager(this.scene, this.world, this.state, this.eco);
    for (const b of k.buildings || []) if (BUILDINGS[b.type]) this.bm.add(b.type, b.i, b.j, { level: Math.min(BUILDINGS[b.type].maxLevel || 3, b.level || 1), progress: b.progress });
    this.castle = this.state.buildings.find((b) => b.type === 'castle'); if (!this.castle) { const [ci, cj] = this.world.CASTLE; this.bm.add('castle', ci, cj, { progress: 1 }); this.castle = this.state.buildings.find((b) => b.type === 'castle'); } if (this.rallyFlags) this.rallyFlags();
    this.army = new ArmyManager(this.scene, this.world, this.state); try { await this.army.ready; } catch (e) {}
    this.combat = new CombatSystem(this.scene, this.army); this.vill = new VillagerManager(this.scene, this.world, this.state, this.bm, this.army); this.vill.ready.catch(() => {});
    const list = []; for (const ty of ['swordsman', 'spearman', 'archer', 'cavalry', 'catapult']) for (let n = 0; n < Math.min(30, (k.units || {})[ty] || 0); n++) list.push(ty); if (!raid) this.spawnNear(list);
    this.focusCastle(true); this.pop.assign(); this.playing = true; document.body.classList.add('visiting'); if (raid) document.body.classList.add('raiding'); else { this.ui.visitBar(k); music(true); }
  }
  // ---------- castle siege (?siege=<region>): the siege field only — your kingdom is not loaded or changed here ----------
  async beginSiege() {
    const raw0 = this.saver.load(); if (raw0 && /^war_/.test(this.siegeRegion || '')) { const r0 = new War({ state: raw0 }).siegeRegion(this.siegeRegion.slice(4)); if (r0) { EXTRA_REGIONS.length = 0; EXTRA_REGIONS.push(r0); } } // war-map castle
    const raw = raw0, R = regionById(this.siegeRegion); this.sui = new SiegeUI(this); this.ui.siegeToast = (k) => this.sui.toast(k);
    if (!raw || !R || R.kind !== 'castle') { this.ui.toast(st('why_x')); setTimeout(() => this.goHome(), 1800); return; }
    this.home = raw; this.realm = new Realm(raw, this.net); if (this.net.canLogin) { await this.net.hello(); await this.realm.sync(); }
    const st0 = { moves: 0, built: 0, foodMade: 0, woodMade: 0, missionsDone: 0, wins: 0, maxPop: 0 };
    this.state = { res: { ...raw.res }, pop: 0, happy: 70, buildings: [], nextId: 1, nextUnitId: 1, armyV: 2, level: raw.level || 1, xp: 0, ach: [], missions: { claimed: [] }, stats: st0, camp: { captured: [] } };
    this.foreign = { siege: true }; this.world.root.visible = false; this.scene.background = new THREE.Color('#bfe3ff'); this.scene.fog.color.set('#e8d6ac');
    this.progress = new ProgressManager(this.state); this.eco = new EconomyManager(this.state);
    this.army = new ArmyManager(this.scene, this.world, this.state); try { await this.army.ready; } catch (e) {} this.combat = new CombatSystem(this.scene, this.army);
    this.siege = new SiegeView(this, { region: R.id, castle: R.castle, seed: 1 + Math.floor(Math.random() * 2e9), A: this.siegeArmy(), D: R.garrison.map((type) => ({ type })) });
    const [fx, fz] = this.siege.w(12, -5); this.cam.wantZoom = this.cam.zoom = 0.82; this.cam.resize(); this.cam.focus(fx, fz, true);
    this.playing = true; document.body.classList.add('visiting', 'raiding', 'sieging'); this.sui.hud(this.net.me && this.net.me.name ? kingdomName(this.net.me.name, lang()) : st('you2'), L(R.owner));
    musicMode('raid'); music(true);
  }
  siegeHave() { const c = {}; for (const u of this.home.units || []) if (UNIT_ORDER.includes(u.type)) c[u.type] = (c[u.type] || 0) + 1; return c; }
  siegePrepCounts() { const have = this.siegeHave(), p = (this.home.realm && this.home.realm.prep) || null, out = {}; let n = 0; for (const k of UNIT_ORDER) { out[k] = Math.min(have[k] || 0, p ? p[k] || 0 : have[k] || 0, 24 - n); n += out[k]; } return out; }
  // the soldiers that go: the healthiest of each kind first
  siegeArmy(counts) { const want = counts || this.siegePrepCounts(), out = []; for (const k of UNIT_ORDER) { const L2 = (this.home.units || []).filter((u) => u.type === k).sort((a, b) => (b.hp == null ? 1e9 : b.hp) - (a.hp == null ? 1e9 : a.hp)); for (let n = 0; n < (want[k] || 0) && n < L2.length; n++) out.push({ type: k, hp: L2[n].hp == null ? undefined : L2[n].hp }); } return out; }
  siegeSetPrep(want) { if (this.siege.started) return; const r = this.home.realm || (this.home.realm = {}); r.prep = { ...want }; this.saver.save(this.home); this.siege.reset(this.siegeArmy(want)); this.sui.update(); }
  async siegeGo() {
    const V = this.siege, id = this.siegeRegion; if (!V || V.started || this.siegeBusy) return; const A = V.data.A, why = this.realm.canSiege(id, A.length); if (why) { this.ui.toast(this.sui.why(why, this.realm.info(id))); sfx('error'); return; }
    this.siegeBusy = true; this.ui.toast(st('siegeWait'));
    if (this.realm.online && !(regionById(id) || {}).war) { let b = null; try { b = (await this.net.siegeStart(id, this.siegePrepCounts())).battle; } catch (e) { this.siegeBusy = false; this.ui.toast(this.sui.why(['protected', 'busy', 'daily', 'retry', 'noArmy', 'mine', 'far', 'level'].includes(e.message) ? e.message : 'net', this.realm.info(id))); sfx('error'); return; }
      V.data.seed = b.seed; V.data.D = b.D; V.reset(b.A); this.siegeData = b; }
    else { this.realm.countSiege(); this.siegeData = { id: 'L' + Date.now().toString(36), local: true }; this.realm.s.active = { id: this.siegeData.id, region: id, at: Date.now() }; this.saver.save(this.home); }
    this.siegeBusy = false; V.start(); this.sui.running();
  }
  // the siege ended on screen, or the child retreated. Online: the server replays it with the same orders and decides.
  async finishSiege(retreat) {
    const V = this.siege; if (!V || this.siegeSent) return; if (!V.started) { if (retreat) this.goHome(); return; } this.siegeSent = true; if (retreat) { V.done = true; V.B.over = 'retreat'; }
    if (this.siegeData.watch) { const S2 = V.summary(); this.sui.result({ ...S2, result: S2.result === 'time' ? 'lose' : S2.result }, { watch: true }); return; }
    const id = this.siegeRegion, S = siegeSummary(V.B); let res = null, o = {};
    if (!this.siegeData.local) { for (let k = 0; k < 3 && !res; k++) { try { const j = await this.net.siegeFinish(this.siegeData.id, V.orders, retreat ? V.B.t : null); res = j.result; o = { reward: j.result.reward, lostRace: j.result.lostRace }; } catch (e) { await new Promise((r) => setTimeout(r, 1500)); } }
      if (!res) { this.siegeSent = false; this.ui.toast(t('netFail')); return; } }
    else { res = { ...S, result: S.result === 'time' ? 'lose' : S.result }; o.test = true; const R = this.realm;
      if (res.result === 'win') o.reward = R.winLocal(id, this.siegeData.id); else R.loseLocal(id); const RG = regionById(id); if (RG && RG.war) { const W = new War({ state: this.home }); if (res.result === 'win') { W.winCastle(RG.war); R.s.rewarded = R.s.rewarded.filter((x) => x !== id); R.s.owned = R.s.owned.filter((x) => x !== id); } else W.loseCastle(RG.war); } /* war map: the castle becomes yours (its reward again next time you win it back) */ R.log({ region: id, result: res.result, local: true }); R.s.active = null; this.saver.save(this.home); }
    this.sui.result(res, o);
  }
  async goSiege(id) { const w = this.realm.canSiege(id); if (w) { this.ui.toast(this.sui ? this.sui.why(w, this.realm.info(id)) : w); sfx('error'); return; } this.save(); if (this.realm.online) { const sv = this.saver.load(); if (sv) await this.net.pushNow(sv).catch(() => {}); } const q = new URLSearchParams(location.search); q.set('siege', id); location.search = q.toString(); } // online: the server reads your army from the cloud save
  // claim a free land next to yours (pays its cost once, gives its resources once)
  async claimRegion(id) {
    const r = regionById(id), w = this.realm.canClaim(id); if (w) { this.ui.toast(this.sui.why(w, this.realm.info(id))); sfx('error'); return; }
    if (!this.eco.can(r.cost)) { this.ui.toast(st('why_cost', { c: Object.entries(r.cost).map(([k, n]) => n + ' ' + k).join(' ') })); sfx('error'); return; }
    const s = this.realm.s; let got = '';
    if (this.realm.online) { // online: the server checks the cost on your saved kingdom and says if the land's resources are given (first time only)
      let j = null; await this.pushSave(); try { j = await this.net.realmClaim(id); await this.realm.sync(); } catch (e) { this.ui.toast(this.sui.why(['taken', 'cost', 'far', 'level'].includes(e.message) ? (e.message === 'cost' ? 'x' : e.message) : 'net')); sfx('error'); return; }
      this.eco.spend(j.cost || r.cost); if (j.reward) { for (const k in j.reward) this.eco.add(k, j.reward[k]); got = lootTxt(j.reward); } if (!s.rewarded.includes(id)) s.rewarded.push(id); if (!s.owned.includes(id)) s.owned.push(id); }
    else { this.eco.spend(r.cost); if (!s.owned.includes(id)) s.owned.push(id); if (!s.rewarded.includes(id)) { s.rewarded.push(id); for (const k in r.res || {}) this.eco.add(k, r.res[k]); got = lootTxt(r.res); } }
    this.ui.toast(st('claimed', { n: L(r), r: got })); sfx('coin'); this.save();
  }
  // offline siege wins: their rewards wait in the save until the kingdom opens (added once, then removed)
  siegeRewards() { const s = this.realm.s; if (s.active) { this.realm.log({ region: s.active.region, result: 'retreat', local: true }); s.active = null; }
    const list = s.pending.splice(0); for (const p of list) { for (const k in p.res || {}) this.eco.add(k, p.res[k]); if (p.xp) this.progress.add(p.xp, 'siege'); const r = regionById(p.region); setTimeout(() => this.ui.toast(t('inSiegeWin', { n: r ? L(r) : p.region, l: lootTxt(p.res), x: p.xp || 0 })), 1500); } }
  // ---------- alliances ----------
  siegeHaveHome() { const c = {}; for (const u of this.army.units) if (UNIT_ORDER.includes(u.type)) c[u.type] = (c[u.type] || 0) + 1; return c; }
  async pushSave() { this.save(); const sv = this.saver.load(); if (sv && this.net.canLogin) await this.net.pushNow(sv).catch(() => {}); }
  watchAllyBattle(id) { this.save(); const q = new URLSearchParams(location.search); q.set('allyBattle', id); location.search = q.toString(); }
  // watch an alliance battle the server already fought (field: RaidView; castle: SiegeView) — nothing is saved here
  async beginAllyBattle() {
    let b = null; if (this.net.canLogin) { await this.net.hello(); try { b = await this.net.allyBattle(this.allyBattleId); } catch (e) {} } if (!b) { this.ui.toast(t('visitFail')); setTimeout(() => this.goHome(), 1800); return; }
    const st0 = { moves: 0, built: 0, foodMade: 0, woodMade: 0, missionsDone: 0, wins: 0, maxPop: 0 }; this.state = { res: { food: 0, wood: 0, stone: 0, gold: 0, iron: 0 }, pop: 0, happy: 70, buildings: [], nextId: 1, nextUnitId: 1, armyV: 2, level: 1, xp: 0, ach: [], missions: { claimed: [] }, stats: st0, camp: { captured: [] } };
    this.foreign = { watch: true }; this.world.root.visible = false; this.scene.background = new THREE.Color('#bfe3ff'); this.progress = new ProgressManager(this.state); this.eco = new EconomyManager(this.state);
    this.army = new ArmyManager(this.scene, this.world, this.state); try { await this.army.ready; } catch (e) {} this.combat = new CombatSystem(this.scene, this.army); this.sui = new SiegeUI(this); this.ui.siegeToast = () => {};
    this.siege = new SiegeView(this, { region: 'ally', castle: b.castle || 'test', seed: b.seed, A: b.A, D: b.D, orders: b.orders || [], field: b.kind !== 'siege' }); this.siege.watch = true;
    const [fx, fz] = this.siege.w(b.kind === 'siege' ? 12 : 4, b.kind === 'siege' ? -5 : 0); this.cam.wantZoom = this.cam.zoom = b.kind === 'siege' ? 0.82 : 1.2; this.cam.resize(); this.cam.focus(fx, fz, true);
    this.playing = true; document.body.classList.add('visiting', 'raiding', 'sieging'); this.sui.hud(allyT('title'), b.kind === 'siege' ? '🏰' : '🏴'); this.sui.running(); for (const q of ['#shCharge', '#shRet']) { const e = document.querySelector(q); if (e) e.style.display = 'none'; } { const h = document.querySelector('#shHint'); if (h) h.textContent = allyT('watching'); } this.siegeData = { local: true, watch: true }; this.siege.start(); musicMode('battle'); music(true);
  }
  // a live war battle (?live=<id>): the server runs it and streams it; this page shows it and sends Attack / Hold / Give up
  async beginLive() {
    if (!this.net.canLogin) { this.ui.toast(lw('noServer')); setTimeout(() => this.goHome(), 1800); return; } await this.net.hello(); if (!this.net.me) { this.ui.toast(lw('noServer')); setTimeout(() => this.goHome(), 1800); return; }
    const st0 = { moves: 0, built: 0, foodMade: 0, woodMade: 0, missionsDone: 0, wins: 0, maxPop: 0 }; this.state = { res: { food: 0, wood: 0, stone: 0, gold: 0, iron: 0 }, pop: 0, happy: 70, buildings: [], nextId: 1, nextUnitId: 1, armyV: 2, level: 1, xp: 0, ach: [], missions: { claimed: [] }, stats: st0, camp: { captured: [] } };
    this.foreign = { watch: true }; this.world.root.visible = false; this.scene.background = new THREE.Color('#bfe3ff'); this.progress = new ProgressManager(this.state); this.eco = new EconomyManager(this.state);
    this.army = new ArmyManager(this.scene, this.world, this.state); try { await this.army.ready; } catch (e) {} this.combat = new CombatSystem(this.scene, this.army); this.sui = new SiegeUI(this); this.ui.siegeToast = () => {};
    this.live = new LiveWar(this); this.strikeFx = new StrikeFX(this.scene, this.cam.cam); this.siegeSent = true; // the server decides: the siege "finish" is never sent from here
    this.live.run(this.liveId, (m) => {
      const V = this.siege = new SiegeView(this, { region: 'live', castle: 'test', seed: m.seed, A: m.A, D: m.D, field: true, stance: { A: 'hold', D: 'hold' }, mine: m.side }); V.watch = true; V.maxT = 0;
      const [fx, fz] = V.w(4, 0); this.cam.wantZoom = this.cam.zoom = 1.2; this.cam.resize(); this.cam.focus(fx, fz, true);
      const you = lw('you'), nA = m.side === 'A' ? you : kingdomName(m.names.A, lang()), nD = m.side === 'D' ? you : kingdomName(m.names.D, lang()); this.playing = true; document.body.classList.add('visiting', 'raiding', 'sieging', 'livewar'); if (m.side === 'D') document.body.classList.add('lwD'); // my bar is blue on both phones
      this.sui.hud((m.side === 'A' ? '🔵 ' : '🔴 ') + nA, (m.side === 'D' ? '🔵 ' : '🔴 ') + nD); this.sui.running(); { const h = document.querySelector('#shHint'); if (h) h.textContent = lw('h_hold'); } this.siegeData = { local: true, watch: true }; V.start(); musicMode('battle'); music(true); return V; });
  }
  goHome() { const q = new URLSearchParams(location.search); q.delete('visit'); q.delete('raid'); q.delete('siege'); q.delete('allyBattle'); q.delete('live'); q.set('play', '1'); location.search = q.toString(); }
  visit(id) { this.save(); const q = new URLSearchParams(location.search); q.set('visit', id); location.search = q.toString(); }
  // a gift is paid from YOUR kingdom (read from this device's save while visiting)
  async sendGift(to, res) {
    if (!GIFT_RES.includes(res)) return; const own = this.foreign ? this.saver.load() : null, pay = own ? own.res : this.state.res, amount = (this.net.me && this.net.me.limits && this.net.me.limits.gift.amount) || 25;
    if ((pay[res] || 0) < amount) { this.ui.toast(t('giftNeed', { n: amount })); sfx('error'); return; }
    try { const r = await this.net.gift(to, res); pay[res] -= r.amount; if (own) { this.saver.save(own); this.net.push(own, true); } else this.save(); this.ui.toast(t('giftSent', { n: r.amount, left: r.left })); sfx('coin'); }
    catch (e) { this.ui.toast(t(e.message === 'giftsDay' ? 'giftDayLimit' : e.message === 'giftsFriend' ? 'giftFriendLimit' : e.message === 'who' ? 'needName' : 'netFail')); sfx('error'); }
  }
  async sendEmote(to, e) { try { await this.net.emote(to, e); this.ui.toast(t('emoteSent')); sfx('click'); } catch (x) { this.ui.toast(t(x.message === 'emotes' ? 'emoteLimit' : x.message === 'who' ? 'needName' : 'netFail')); sfx('error'); } }
  // inbox: gifts are added once (the server hands each gift out a single time)
  async claimInbox(ns) { let got = []; try { got = await this.net.claim(ns); } catch (e) { this.ui.toast(t('netFail')); return; } for (const x of got) if (x.kind === 'gift' && GIFT_RES.includes(x.res)) { this.eco.add(x.res, x.amount); this.ui.toast(t('giftGot', { n: x.amount })); sfx('coin'); } if (got.length) { this.save(); if (this.net.me) this.net.me.unread = Math.max(0, (this.net.me.unread || 0) - got.length); } return got; }
  // place new units in rows in front of the castle gate (skips tiles that are not walkable)
  spawnNear(types, row0 = 0) { const [cx, cz] = this.bm.center(this.castle), [i0, j0] = worldToTile(cx, cz + 9); types.forEach((t, k) => { const f = nearestFree(this.world, i0 - 2 + (k % 3) * 2, j0 + (row0 + ((k / 3) | 0)) * 2) || [i0, j0], [x, z] = tileToWorld(...f); this.army.spawn(t, x, z); }); }
  hospitals() { return this.state.buildings.filter((b) => b.type === 'hospital' && b.progress >= 1 && b.hp > 0).map((b) => Object.assign(b, { def: BUILDINGS.hospital })); }
  gate() { const [cx, cz] = this.bm.center(this.castle); return [cx, cz + BUILDINGS.castle.size * T / 2 + 5]; }
  focusCastle(snap) { if (!this.castle) return; const [x, z] = this.bm.center(this.castle); this.cam.focus(x, z + 2, snap); }
  // ---------- input ----------
  tap(sx, sy) {
    if (!this.playing) return; const p = this.cam.ground(sx, sy); if (!p) return;
    if (this.siege) { const r = this.siege.tap(p.x, p.z, sx, sy); if (r) this.sui.hint(r); return; }
    if (this.foreign) { const b = this.bm.at(p.x, p.z); if (b) this.ui.openInfo(b); else this.ui.closeInfo(); return; } // visiting: look only
    if (this.pickRally) { const b = this.pickRally, [i, j] = worldToTile(p.x, p.z); if (!this.world.walkable(i, j)) { this.ui.toast(rt('rallyBad')); sfx('error'); return; } this.pickRally = null; b.rally = [+p.x.toFixed(1), +p.z.toFixed(1)]; this.rallyFlags(); this.marker(p.x, p.z); this.ui.toast(rt('rallySet')); sfx('done'); this.save(); return; } // barracks rally point
    if (this.placing) { const [i, j] = worldToTile(p.x, p.z), d = BUILDINGS[this.placing]; this.ui.placeState(true, this.bm.showGhost(this.placing, i - (d.size >> 1), j - (d.size >> 1))); return; }
    if (!this.armyMode && this.chest && this.chest.hit(p.x, p.z)) { const n = this.chest.collect(); if (n) { this.ui.toast(t('gemGot', { n })); sfx('coin'); voice('gems', { force: true }); this.ui.update(); this.save(); } return; } // daily gem chest
    const u = this.army.pick(this.cam, sx, sy), foe = this.army.foes.length ? this.army.pick(this.cam, sx, sy, this.army.foes) : null;
    if (this.armyMode && foe && (this.army.sel.size || this.attackArmed)) { if (!this.army.sel.size) { this.ui.toast(t('selFirst')); return; } this.attackArmed = false; const n = this.combat.attack([...this.army.sel], foe); if (n) { this.ui.toast(t('attacking', { n, e: L(foe.d) })); voice('attack', { force: true }); } this.ui.armyState(true); return; }
    if (foe && !u) { this.ui.toast(t('foeInfo', { n: L(foe.d), a: Math.round(foe.hp), b: foe.maxHp })); if (!this.armyMode) return; }
    if (this.armyMode && this.attackArmed && !u) { this.ui.toast(t('pickFoe')); return; }
    if (this.armyMode) { if (u) { this.army.select([u], false); this.ui.armyState(true); sfx('click'); voice('select'); return; } if (this.army.sel.size) { if (this.army.moveTo(p.x, p.z)) { this.marker(p.x, p.z); this.state.stats.moves++; sfx('click'); voice('move'); } else { this.ui.toast(t('cantGo')); sfx('error'); } } return; }
    if (u) { this.ui.closeAll(); this.setArmyMode(true); this.army.select([u], false); this.ui.armyState(true); sfx('click'); voice('select'); return; }
    const b = this.bm.at(p.x, p.z); if (b && this.farm && this.farmTap(b)) return; if (b) this.ui.openInfo(b); else this.ui.closeInfo();
  }
  // farming: tap a ripe field / milked cows / ready cheese to collect it straight away (like Happy Farm)
  farmTap(b) { const st = this.farm.status(b); if (st.state !== 'ready' || b.progress < 1) return false; const r = this.farm.collect(b); if (r.why) { this.ui.toast(r.why); sfx('error'); if (r.full) { this.ui.openInfo(b); this.ui.bp.act('fstore', b); } return true; } sfx('coin'); this.progress.add(XP.produce5 * 2, 'produce'); this.ui.update(); if (this.ui.infoB === b) this.ui.renderInfo(b); this.save(); return true; }
  box(x0, y0, x1, y1) { const list = this.army.inBox(this.cam, x0, y0, x1, y1); this.army.select(list, false); if (list.length) voice('select'); this.ui.armyState(true); if (!list.length) this.ui.toast(t('noUnits')); }
  marker(x, z) { const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.6, 20), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.08, z); this.scene.add(m); this.marks = (this.marks || []).concat({ m, t: 0 }); }
  setArmyMode(on) { const was = this.armyMode; this.armyMode = on; this.attackArmed = false; if (!on) this.army && this.army.clear(); if (on && !was && this.army && !this.army.sel.size && this.army.units.length) this.army.select(this.army.units, false); /* easier: the whole army is ready to move */ this.ui.armyState(on); if (on && !was && this.army && this.army.units.length) { let x = 0, z = 0; for (const u of this.army.units) { x += u.g.position.x; z += u.g.position.z; } const n = this.army.units.length; this.cam.focus(x / n, z / n + 3); } } // bring the army into view, above the army panel
  // barracks rally point: a flag where new soldiers walk to when they leave the barracks
  rallyFlags() { for (const f of this.rflags || []) this.scene.remove(f); this.rflags = []; if (this.foreign) return; for (const b of this.state.buildings) { if (!b.rally) continue; const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), new THREE.MeshLambertMaterial({ color: '#5a3a1a' })); pole.position.y = 1.2; g.add(pole); const fl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 1), new THREE.MeshLambertMaterial({ color: '#ffd23f' })); fl.position.set(0, 2.05, 0.5); g.add(fl); const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 24), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.7, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring); g.position.set(b.rally[0], 0, b.rally[1]); g.userData.flag = fl; this.scene.add(g); this.rflags.push(g); } }
  toRally() { const b = this.state.buildings.find((x) => x.rally); if (!b) { this.ui.toast(rt('rallyNone')); sfx('error'); return; } const list = this.army.sel.size ? [...this.army.sel] : this.army.units; if (!list.length) return; this.army.moveGroup(list, b.rally[0], b.rally[1]); this.marker(b.rally[0], b.rally[1]); sfx('click'); voice('move'); }
  // war map: bots live, march and attack (once a second at home)
  warTick() {
    for (const e of this.war.tick()) {
      if (e.k === 'march' && e.m.to === 'me') { this.ui.toast(wr('coming', { a: this.war.name(e.m.from, lang() === 'en'), s: Math.ceil((e.m.arrive - Date.now()) / 1000) })); sfx('horn'); }
      else if (e.k === 'raid') { if (this.enemy && !this.enemy.raid && !this.practice) this.enemy.startRaid(armyList(e.m.army).slice(0, 10), e.m); else this.war.raidDone(e.m, true); }
      else if (e.k === 'lostCastle') { this.ui.toast(wr('n_lostCastle', { by: this.war.name(e.m.from, lang() === 'en'), c: this.war.name(e.m.to, lang() === 'en') })); sfx('error'); }
    }
    if (this.warui && this.warui.isOpen()) this.warui.moveMarches();
  }
  goWar(id) { this.save(); const q = new URLSearchParams(location.search); q.set('siege', 'war_' + id); location.search = q.toString(); } // a war-map castle siege (always played on this device)
  selectAll() { this.army.select(this.army.units, false); this.ui.armyState(true); }
  armyStop() { const n = this.army.sel.size; if (!n) return; this.army.stop(); this.combat.order([...this.army.sel], 'stop'); this.attackArmed = false; this.ui.toast(t('stopped', { n })); sfx('click'); }
  // battle buttons: attack waits for a tap on an enemy, defend holds the spot, retreat runs to the castle
  armyAttack() { if (!this.army.sel.size) { this.ui.toast(t('selFirst')); sfx('error'); return; } if (!this.army.foes.length) { this.ui.toast(t('pickFoe')); } this.attackArmed = !this.attackArmed; this.ui.armyState(true); sfx('click'); }
  armyDefend() { const l = [...this.army.sel]; if (!l.length) { this.ui.toast(t('selFirst')); sfx('error'); return; } this.attackArmed = false; this.combat.order(l, 'defend'); this.ui.toast(t('defending', { n: l.length })); this.ui.armyState(true); sfx('click'); voice('defend', { force: true }); }
  // practice battle: a red squad that only defends (no enemy AI yet). Fallen soldiers come back when it ends.
  togglePractice() { if (this.practice) { this.endPractice(t('practiceOff')); return; }
    const [gx, gz] = this.gate(), W = this.world; let spot = null;
    // try a ring of spots around the gate, the ones on the camera side first (so the fight isn't hidden behind the castle)
    const cand = []; for (const r of [18, 22, 26, 30]) for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, dx = Math.cos(a) * r, dz = Math.sin(a) * r; cand.push([dx, dz, (dx + dz) / r - r / 60]); } cand.sort((p, q) => q[2] - p[2]);
    const [si, sj] = worldToTile(gx, gz);
    for (const [dx, dz] of cand) { const [i, j] = worldToTile(gx + dx, gz + dz); let ok = true; for (let a = -3; a <= 3 && ok; a++) for (let b = -2; b <= 4 && ok; b++) if (!W.walkable(i + a, j + b)) ok = false; if (ok && this.enemy && this.enemy.camps.some((c) => Math.hypot(c.x - gx - dx, c.z - gz - dz) < 20)) ok = false; if (ok && findPath(W, si, sj, i, j, 4000)) { spot = [gx + dx, gz + dz]; break; } } // not next to an enemy camp
    if (!spot) { this.ui.toast(t('noPracticeRoom')); sfx('error'); return; }
    this.combat.spawnPractice(START_ARMY, spot[0], spot[1]); this.practice = { at: spot }; this.setArmyMode(true); this.cam.focus((gx + spot[0]) / 2, (gz + spot[1]) / 2 + 2); this.ui.toast(t('practiceOn')); sfx('level'); this.ui.armyState(true); }
  endPractice(msg) { this.combat.clearPractice(); this.practice = null; this.attackArmed = false; if (msg) this.ui.toast(msg); setTimeout(() => this.revive(), msg === t('practiceOff') ? 0 : 2500); this.ui.armyState(this.armyMode); }
  // fallen soldiers come back weak (REVIVE_HP of their health): next to the hospital so they heal there, or at the castle gate if there is none
  reviveSpot() { const h = this.hospitals()[0]; if (!h) return this.gate(); const [x, z] = this.bm.center(h); return [x, z + BUILDINGS.hospital.size * T / 2 + 1.5]; }
  revive() { const f = this.army.fallen.splice(0); if (!f.length) return; const [gx, gz] = this.reviveSpot(), hosp = this.hospitals().length > 0; f.forEach((u, k) => { const n = nearestFree(this.world, ...worldToTile(gx - 3 + (k % 4) * 2, gz + ((k / 4) | 0) * 2)) || worldToTile(gx, gz), [x, z] = tileToWorld(...n); this.army.spawn(u.type, x, z, Math.max(1, Math.round(u.cs.maxHp * REVIVE_HP)), u.uid); }); this.ui.toast(hosp ? t('revivedHospital') : t('revivedNoHospital')); this.save(); }
  // send the selected soldiers (or the whole army if none is selected) to the plaza in front of the castle gate
  armyHome() { if (!this.castle) return; const list = this.army.sel.size ? [...this.army.sel] : this.army.units, h = this.hospitals()[0]; let [cx, z] = this.gate(); if (h) { [cx, z] = this.bm.center(h); } this.attackArmed = false; if (this.army.moveGroup(list, cx, z)) { this.combat.order(list, 'retreat', [cx, z]); this.marker(cx, z); this.state.stats.moves++; this.ui.toast(h ? t('toHospital', { n: list.length }) : t('retreating', { n: list.length })); sfx('click'); } } // retreat: around the hospital if there is one, else the castle gate; no fighting on the way
  startPlace(type) { if (!this.progress.canBuild(type)) { this.ui.toast(t('lockedLevel', { l: BUILDINGS[type].lvl })); sfx('error'); return; } this.placing = type; const c = this.cam.target, [i, j] = worldToTile(c.x, c.z), d = BUILDINGS[type]; this.ui.placeState(true, this.bm.showGhost(type, i - (d.size >> 1), j - (d.size >> 1))); this.ui.toast(t('pickSpot', { i: d.i, n: L(d) })); sfx('click'); }
  confirmPlace() { const g = this.bm.ghost; if (!g) return; const res = this.bm.place(this.placing, g.i, g.j); if (!res.ok) { this.ui.toast('🚫 ' + res.why); sfx('error'); return; } this.ui.toast(t('started', { n: L(BUILDINGS[this.placing]) })); sfx('build'); this.cancelPlace(); this.save(); }
  cancelPlace() { this.placing = null; this.bm && this.bm.hideGhost(); this.ui.placeState(false); }
  missionsReady() { const c = this.state.missions.claimed; return MISSIONS.filter((m) => !c.includes(m.id) && (([a, t]) => a >= t)(m.check(this))).length; }
  claim(id) { const m = MISSIONS.find((x) => x.id === id), c = this.state.missions.claimed; if (!m || c.includes(id)) return; const [a, tt] = m.check(this); if (a < tt) return; c.push(id); for (const k in m.reward) this.state.res[k] = (this.state.res[k] || 0) + m.reward[k]; this.state.stats.missionsDone++; this.progress.add(XP.mission, 'mission'); this.ui.toast(t('claimed', { n: L(m) })); sfx('coin'); this.ui.update(); this.save(); }
  upgrade(b) { if (isDamaged(b)) { this.ui.toast(lang() === 'en' ? '🚫 Repair the building first, then upgrade it' : '🚫 صلّح المبنى الأول، وبعدين رقّيه'); sfx('error'); return; } if (b.type === 'castle' && b.level + 1 > Math.max(2, this.state.level - 1)) { this.ui.toast('🚫 ' + t('why_level', { l: b.level + 2 })); sfx('error'); return; } const r = this.bm.upgrade(b); this.ui.toast(r.ok ? t('upStart') : '🚫 ' + r.why); sfx(r.ok ? 'build' : 'error'); if (r.ok) this.save(); }
  // victories will come from the battle phase; this is the hook that gives XP and the achievement
  victory() { this.state.stats.wins++; this.progress.add(XP.victory, 'victory'); }
  applyQuality(first) { const hi = settings.quality === 'high'; this.post = null; this.prMax = hi ? 2 : 1; this.perf = { n: 0, sum: 0, t: 0 }; this.renderer.shadowMap.autoUpdate = hi; this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.prMax)); this.sun.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } this.renderer.shadowMap.needsUpdate = true; }
  // battle music while your soldiers fight (and 6 s after), raid drums in a kingdom raid, else the kingdom tune
  musicCheck() { const A = this.army; if (!A) return; const on = (u) => u.state !== 'dead' && u.target && u.target.state !== 'dead' && u.target.hp > 0, fight = A.units.some(on) || A.foes.some((f) => on(f) && f.target.team === 'player'); if (fight) this.fightT = 6; else this.fightT = Math.max(0, (this.fightT || 0) - 1); musicMode(this.raid ? 'raid' : this.fightT > 0 ? 'battle' : 'home'); }
  toMenu() { this.save(); music(false); location.reload(); }
  save() { if (!this.playing || this.foreign) return; const s = this.state, data = ({ res: s.res, pop: s.pop, happy: s.happy, nextId: s.nextId, nextUnitId: s.nextUnitId, armyV: s.armyV, camp: s.camp, realm: s.realm, war: s.war, gems: s.gems || 0, gemDay: s.gemDay || '', buildings: s.buildings.map((b) => ({ uid: b.uid, type: b.type, i: b.i, j: b.j, level: b.level, progress: b.progress, hp: b.hp, up: b.up || 0, rally: b.rally || undefined, q: b.q && b.q.length ? b.q.map((x) => ({ type: x.type, t: +x.t.toFixed(1) })) : undefined, crop: b.crop || undefined, feed: b.feed || undefined, make: b.make || undefined, res: b.res || undefined, fix: b.fix != null ? +b.fix.toFixed(3) : undefined, fixT: b.fix != null ? b.fixT : undefined })), farm: s.farm, arms: s.arms, units: this.army.serialize(), missions: s.missions, stats: s.stats, xp: s.xp, level: s.level, ach: s.ach, cam: { x: this.cam.want.x, z: this.cam.want.z, zoom: this.cam.wantZoom } }); this.saver.save(data); this.net.push(data, this.leaving); }
  // ---------- loop ----------
  // phones that still struggle: step the picture down automatically (high → light, then a lower resolution). Display only.
  perfCheck(now) {
    const P = this.perf || (this.perf = { n: 0, sum: 0, t: 0 }); if (!this.playing || document.hidden) { P.prev = now; return; } if (P.prev) { const d = now - P.prev; if (d < 500) { P.sum += d; P.n++; } } P.prev = now;
    if (P.n < 90) return; const avg = P.sum / P.n; P.n = 0; P.sum = 0; if (avg < 40) return; // under 40 ms a frame (25 fps+) is fine
    if (settings.quality === 'high') { settings.quality = 'low'; this.applyQuality(); this.autoLow = true; return; }
    const pr = this.renderer.getPixelRatio(); if (pr > 0.75) { this.renderer.setPixelRatio(Math.max(0.75, pr - 0.25)); this.post = null; }
    else if (!globalThis.__liteCastle && this.bm) { globalThis.__liteCastle = true; const c = this.state.buildings.find((x) => x.type === 'castle'); if (c) this.bm.mesh(c); } // still slow: the castle's light version
  }
  loop(now) {
    requestAnimationFrame(this.loop); const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.t += dt;
    this.cam.update(dt); this.world.tick(this.t);
    if (this.playing && this.siege) { this.siege.update(dt); if (this.strikeFx) this.strikeFx.tick(dt); if ((this.uiT += dt) > 0.2) { this.uiT = 0; this.sui.update(); } if (this.siege.done && !this.siegeSent) this.finishSiege(false); } // castle siege
    else if (this.playing && this.raid) { this.raid.update(dt); if (this.vill) this.vill.tick(dt, this.t); this.bm.tick(dt, this.t, this.cam.cam); if ((this.uiT += dt) > 0.2) { this.uiT = 0; this.ui.raidHudUpdate(); } if (this.raid.done && !this.raidSent) this.finishRaid(false); } // raid: the battle view
    else if (this.playing && this.foreign) { this.army.tick(dt, this.cam.cam); if (this.vill) this.vill.tick(dt, this.t); this.bm.tick(dt, this.t, this.cam.cam); if ((this.uiT += dt) > 0.5) { this.uiT = 0; if (document.querySelector('#mini.on')) this.ui.drawMap(); } } // visiting: only animation (+ the mini map)
    else if (this.playing) {
      this.eco.tick(dt); this.pop.tick(dt); if (this.farm) this.farm.tick(dt); if (this.arms) this.arms.tick(dt);
      for (const b of this.bm.tick(dt, this.t, this.cam.cam)) { this.ui.toast(b.upgraded ? t('upgraded', { n: L(BUILDINGS[b.type]), l: b.level + 1 }) : t('built', { n: L(BUILDINGS[b.type]) })); sfx('done'); voice('built'); if (b.upgraded) this.progress.add(XP.upgrade, 'upgrade'); else { this.state.stats.built++; this.progress.add(XP.build + XP.perSize * BUILDINGS[b.type].size, 'build'); } }
      this.state.stats.maxPop = Math.max(this.state.stats.maxPop, this.state.pop);
      if ((this.achT = (this.achT || 0) + dt) > 1) { this.achT = 0; this.progress.checkAchievements(this); }
      for (const e of this.progress.events.splice(0)) { if (e.type === 'level') { this.ui.levelUp(e); this.save(); } else if (e.type === 'ach') { this.ui.toast(t('achDone', { n: L(e.a) })); sfx('coin'); } }
      for (const e of this.pop.events.splice(0)) if (e === 'leave') this.ui.toast(t('left'));
      if (this.eco.hungry && !this.warnHungry) { this.warnHungry = true; this.ui.toast(t('hungry')); } if (!this.eco.hungry) this.warnHungry = false;
      if (this.horses) this.horses.tick(dt); if (this.chest) this.chest.tick(dt); if (this.strikes) this.strikes.tick(dt); if (this.strikeFx) this.strikeFx.tick(dt); if (this.damage) for (const b of this.damage.tick(dt, this.t)) { this.ui.toast((lang() === 'en' ? '✅ {n} is repaired and working again' : '✅ {n} اتصلّح ورجع شغال').replace('{n}', L(BUILDINGS[b.type]))); sfx('done'); if (this.ui.infoB === b) { this.ui.bp.lastHtml = ''; this.ui.renderInfo(b); } this.save(); } if (this.dip && !this.foreign) this.dip.tick(dt); if (this.towers) this.towers.tick(dt); if (this.live && !this.foreign) this.live.tick(dt); if (this.war && !this.foreign && (this.warT = (this.warT || 0) + dt) > 1) { this.warT = 0; this.warTick(); }
      if ((this.musT = (this.musT || 0) + dt) > 1) { this.musT = 0; this.musicCheck(); }
      if (this.combat) { this.combat.tick(dt); this.combat.heal(dt, this.hospitals(), (b) => this.bm.center(b), levelMul); } this.army.tick(dt, this.cam.cam);
      if (this.enemy) { this.enemy.tick(dt); this.enemy.income(dt); } if (this.train) this.train.tick(dt);
      if (!this.practice && this.army.fallen.length && this.combat.t - (this.combat.lastFightT || 0) > 6) this.revive(); // after a real fight calms down, the fallen come back weak (hospital)
      if (this.practice && !this.practice.over) { if (!this.army.foes.some((u) => u.group === 'practice')) { this.practice.over = true; sfx('level'); setTimeout(() => this.endPractice(t('practiceWin')), 1600); } else if (!this.army.units.length) { this.practice.over = true; setTimeout(() => this.endPractice(t('practiceLose')), 1600); } } if (this.vill) this.vill.tick(dt, this.t);
      if (this.marks) this.marks = this.marks.filter((k) => { k.t += dt; k.m.scale.setScalar(1 + k.t * 2); k.m.material.opacity = 1 - k.t / 0.8; if (k.t > 0.8) { this.scene.remove(k.m); return false; } return true; });
      if ((this.uiT += dt) > 0.4) { this.uiT = 0; this.ui.update(); }
      if ((this.netT = (this.netT || 0) + dt) > 60) { this.netT = 0; if (this.net.canLogin) this.net.hello().then(() => { this.ui.netState(); if (this.net.me && this.net.me.unread) this.claimRaids(1); }); } // new gifts / messages, and raid results
      if ((this.saveT += dt) > 10) { this.saveT = 0; this.save(); }
    }
    const c = this.cam.target; this.sun.position.set(c.x - 30, 60, c.z + 22); this.sun.target.position.copy(c);
    if (!this.post || this.post.cam !== this.cam.cam) { const R = this.renderer, cam = this.cam.cam; if (settings.quality === 'high') this.post = createPost(R, this.scene, cam, true); else { R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.0; this.post = { render: () => R.render(this.scene, cam), resize: () => {} }; } this.post.cam = cam; }
    if (settings.quality !== 'high' && (this.shT = (this.shT || 0) + dt) > 0.07) { this.shT = 0; this.renderer.shadowMap.needsUpdate = true; } // light quality: shadows redrawn ~14 times a second, not every frame
    this.post.render(); this.perfCheck(now);
  }
}
await loadManifest();
window.__KG = new GameManager();
