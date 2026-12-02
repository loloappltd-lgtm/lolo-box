// LOLO WORLDS deploy helper: the Lolo backend has no JWT_SECRET in its settings and uses the value written in its code
// after `process.env.JWT_SECRET ||`. This prints that value to stdout ONLY so server-staging.sh can save it straight
// into /etc/lolo-kingdoms/env (root only) — the script captures it in a variable and never shows it.
// Exits with an error (and prints nothing) unless exactly one such value is found.
// Usage (from server-staging.sh only): node jwt-fallback.js /home/backend
const fs = require('fs'), path = require('path');
const root = process.argv[2] || '/home/backend', found = new Set();
const RX = /process\.env\.JWT_SECRET\s*(?:\|\||\?\?)\s*(['"`])([^'"`\n]{8,})\1/g;
(function walk(d, depth) {
  if (depth > 8) return; let list = []; try { list = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
  for (const e of list) { if (e.name === 'node_modules' || e.name.startsWith('.git')) continue; const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, depth + 1); else if (/\.(c|m)?js$/.test(e.name)) { let s = ''; try { s = fs.readFileSync(p, 'utf8'); } catch (x) { continue; } for (const m of s.matchAll(RX)) found.add(m[2]); } }
})(root, 0);
if (found.size !== 1) { process.stderr.write(`found ${found.size} values in the code (need exactly 1)\n`); process.exit(1); }
process.stdout.write([...found][0]);
