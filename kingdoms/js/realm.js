// LOLO KINGDOMS — the territory map around your kingdom: who owns each region, which ones you can reach, and the rules
// for claiming free land and besieging castles. Works on the game state at home and on the raw save during a siege.
// Online, the server keeps the owners of the regions (shared by all players) and decides every siege; offline (no Lolo
// token or no server) the same rules run on this device only and the map says so ("test mode").
import { REGIONS, REALM_RULES, armyPower } from './data/sieges.js';

export const EXTRA_REGIONS = []; // war-map castles, added on the siege page (never shared with the server)
export const regionById = (id) => REGIONS.find((r) => r.id === id) || EXTRA_REGIONS.find((r) => r.id === id);
const today = () => new Date().toISOString().slice(0, 10);
// the realm part of a save: owned regions, regions already rewarded (once each), retry times, today's sieges, the
// siege log, and rewards waiting to be added to the kingdom (offline sieges)
export function realmState(save) {
  const r = save.realm || (save.realm = {}); for (const k of ['owned', 'rewarded', 'log', 'pending']) if (!Array.isArray(r[k])) r[k] = [];
  if (!r.retry || typeof r.retry !== 'object') r.retry = {}; if (!r.day || typeof r.day !== 'object') r.day = { d: '', n: 0 }; return r;
}
export class Realm {
  constructor(save, net) { this.save = save; this.net = net; this.remote = null; }
  get s() { return realmState(this.save); }
  get online() { return !!this.remote; }
  async sync() { this.remote = null; if (!this.net || !this.net.canLogin) return null; try { this.remote = await this.net.realm(); } catch (e) { this.remote = null; } return this.remote; }
  rr(id) { return (this.remote && this.remote.regions && this.remote.regions[id]) || null; }
  mine(id) { const r = regionById(id); if (!r) return false; if (r.kind === 'home') return true; if (r.kind === 'camp') return ((this.save.camp || {}).captured || []).includes(r.camp);
    const x = this.rr(id); return x ? !!x.mine : this.s.owned.includes(id); }
  // what the map shows for a region
  info(id) {
    const r = regionById(id), x = this.rr(id), now = Date.now(), lvl = this.save.level || 1, out = { r, power: r.garrison ? armyPower(r.garrison) : 0 };
    if (r.kind === 'home') return { ...out, owner: 'me', status: 'mine', reach: true };
    if (r.kind === 'camp') { const cap = this.mine(id), k = ((this.save.camp || {}).captured || []).length; return { ...out, owner: cap ? 'me' : 'bandits', status: cap ? 'mine' : 'owned', reach: true, camp: true, open: !cap && k >= 0 }; }
    const mine = this.mine(id), other = x && x.owner && !x.mine ? x.ownerName : null;
    let status = mine ? 'mine' : r.kind === 'free' ? (other ? 'owned' : 'free') : 'owned';
    if (!mine && x && x.siegeUntil > now) status = 'siege'; else if (!mine && x && x.shieldUntil > now) status = 'protected';
    const owner = mine ? 'me' : other ? 'player' : r.kind === 'castle' ? 'ai' : null;
    let why = ''; if (r.soon) why = 'soon'; else if (lvl < (r.lvl || 1)) why = 'level'; else if (!r.adj.some((a) => this.mine(a))) why = 'far';
    return { ...out, owner, ownerName: other, status, reach: !why, why, shieldUntil: x ? x.shieldUntil : 0, siegeUntil: x ? x.siegeUntil : 0 };
  }
  // '' when a siege of this castle may start now, else the reason
  canSiege(id, armyCount) {
    const r = regionById(id); if (!r || r.kind !== 'castle') return 'none'; const i = this.info(id); if (!i.reach) return i.why; if (i.status === 'mine') return 'mine';
    if (i.status === 'protected') return 'protected'; if (i.status === 'siege') return 'busy'; const s = this.s, d = today();
    if (s.day.d === d && s.day.n >= REALM_RULES.siegesPerDay) return 'daily'; if ((s.retry[id] || 0) > Date.now()) return 'retry'; if (armyCount != null && armyCount < 1) return 'noArmy'; return '';
  }
  canClaim(id) { const r = regionById(id); if (!r || r.kind !== 'free') return 'none'; const i = this.info(id); if (!i.reach) return i.why; return i.status === 'free' ? '' : i.status === 'mine' ? 'mine' : 'taken'; }
  countSiege() { const s = this.s, d = today(); if (s.day.d !== d) s.day = { d, n: 0 }; s.day.n++; }
  log(item) { const s = this.s; s.log.unshift({ at: Date.now(), ...item }); s.log = s.log.slice(0, REALM_RULES.logKeep); }
  // a siege won on this device (test mode): the region becomes yours; its reward only the first time (ever)
  winLocal(id, battleId) { const s = this.s, r = regionById(id); if (!s.owned.includes(id)) s.owned.push(id); let reward = null;
    if (!s.rewarded.includes(id)) { s.rewarded.push(id); reward = { id: battleId, region: id, res: { ...(r.res || {}) }, xp: r.xp || 0 }; s.pending.push(reward); } return reward; }
  loseLocal(id) { this.s.retry[id] = Date.now() + REALM_RULES.retryAfterLoss; }
}
