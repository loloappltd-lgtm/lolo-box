// LOLO WORLDS deploy helper: finds the JWT_SECRET the Lolo backend signs its login tokens with, when it is not in the
// backend's environment: in its config JSON (e.g. /home/backend/config/config.json → { "<env>": { "JWT_SECRET": … } })
// or written in its code after `process.env.JWT_SECRET ||`. It prints the value to stdout ONLY so server-staging.sh can
// save it straight into /etc/lolo-kingdoms/env (root only) — the script keeps it in a variable and never shows it.
// If the files hold different values, it prints nothing and lists (on stderr) the places, so the owner can pick one
// with JWT_SECTION=<name> (the JSON section, e.g. production). Backup copies (*.bak*), node_modules and public are skipped.
// Usage (from server-staging.sh only): node jwt-fallback.js /home/backend
const fs = require('fs'), path = require('path');
const root = process.argv[2] || '/home/backend', want = process.env.JWT_SECTION || '', found = []; // [{ where, value }]
const RX = /process\.env\.JWT_SECRET\s*(?:\|\||\?\?)\s*(['"`])([^'"`\n]{8,})\1/g;
const fromJson = (o, trail, file) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if (k === 'JWT_SECRET' && typeof v === 'string' && v.length >= 8) found.push({ where: `${file} → ${trail.join('.') || '(top)'}`, section: trail[trail.length - 1] || '', value: v }); else fromJson(v, trail.concat(k), file); } };
(function walk(d, depth) {
  if (depth > 6) return; let list = []; try { list = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
  for (const e of list) { if (['node_modules', 'public', '.git'].includes(e.name) || /\.bak/.test(e.name)) continue; const p = path.join(d, e.name);
    if (e.isDirectory()) { walk(p, depth + 1); continue; } let s = '';
    if (/\.json$/.test(e.name)) { try { s = fs.readFileSync(p, 'utf8'); if (s.includes('JWT_SECRET')) fromJson(JSON.parse(s), [], p); } catch (x) {} }
    else if (/\.(c|m)?js$/.test(e.name)) { try { s = fs.readFileSync(p, 'utf8'); } catch (x) { continue; } for (const m of s.matchAll(RX)) found.push({ where: p + ' (code)', section: '', value: m[2] }); } }
})(root, 0);
const pick = want ? found.filter((f) => f.section === want) : found, distinct = [...new Set(pick.map((f) => f.value))];
if (distinct.length === 1) { process.stderr.write(`JWT_SECRET found in: ${pick.map((f) => f.where).join(' ; ')}\n`); process.stdout.write(distinct[0]); process.exit(0); }
process.stderr.write(distinct.length ? `different values in: ${found.map((f) => f.where).join(' ; ')} — run again with JWT_SECTION=<section name>\n` : `no JWT_SECRET found under ${root}\n`); process.exit(1);
