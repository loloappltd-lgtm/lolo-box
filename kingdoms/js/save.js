// LOLO KINGDOMS — SaveManager: the kingdom is saved on this device (localStorage), one save per Lolo account.
// The Lolo app opens games with ?token=<JWT>; only the account id inside it is used to name the save slot.
const VERSION = 1;
function accountId() {
  try { const t = new URLSearchParams(location.search).get('token'); if (!t) return 'guest'; const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return String(p._id || p.id || p.userId || p.sub || 'guest').replace(/[^\w-]/g, '').slice(0, 40) || 'guest'; } catch (e) { return 'guest'; }
}
export class SaveManager {
  constructor() { this.key = (/\/staging\//.test(location.pathname) ? 'lolo_kingdoms_stg_v1_' : 'lolo_kingdoms_v1_') + accountId(); } // staging never touches the real save
  load() { try { const s = JSON.parse(localStorage.getItem(this.key)); if (s && s.v === VERSION && Array.isArray(s.buildings)) return s; } catch (e) {} return null; }
  save(data) { try { data.v = VERSION; data.savedAt = Date.now(); localStorage.setItem(this.key, JSON.stringify(data)); return true; } catch (e) { return false; } }
  clear() { try { localStorage.removeItem(this.key); } catch (e) {} }
}
