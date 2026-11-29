// Adds flags to the website's country pickers. Usage: node patch-site-flags.js /home/backend/public
// Undo: node patch-site-flags.js /home/backend/public off
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || '/home/backend/public', off = process.argv[3] === 'off';
const idx = path.join(dir, 'index.html');
let s = fs.readFileSync(idx, 'utf8');
s = s.replace(/<script src="\/site\/flags\.js\?v=\d+" defer><\/script>/, '');
if (!off) {
  fs.copyFileSync(path.join(__dirname, 'flags.js'), path.join(dir, 'site', 'flags.js'));
  const i = s.lastIndexOf('</body>'); if (i < 0) { console.log('NO BODY'); process.exit(1); }
  s = s.slice(0, i) + '<script src="/site/flags.js?v=' + Date.now() + '" defer></script>' + s.slice(i);
}
fs.writeFileSync(idx, s);
console.log(off ? 'SITE FLAGS OFF' : 'SITE FLAGS OK');
