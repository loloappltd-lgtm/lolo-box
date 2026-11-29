// LOLO_FLAGS_2026: fills the missing country flags (countries the admin left without a flag).
// Copies tools/admin/flags/*.png to /home/backend/public/flags/ and points each country's `flag` there,
// in the same shape the app/site already read (folder + path). Countries that already have a flag are not touched.
// Run from /home/backend:  NODE_ENV=development node /root/lolo-box-repo/tools/admin/set-flags.js
// Undo:                     NODE_ENV=development node /root/lolo-box-repo/tools/admin/set-flags.js undo
const fs = require('fs'), path = require('path');
for (const f of ['./config/config', './config']) { try { require(path.resolve(f)); } catch (e) {} }
const m = require(path.resolve('node_modules/mongoose'));
const SRC = path.join(__dirname, 'flags'), DST = '/home/backend/public/flags', UNDO = '/root/flags-undo.json';
const FOLDER = 'https://lolofuture.online/flags/';
const CODE = { 'algeria': 'dz', 'canada': 'ca', 'morocco': 'ma', 'iraq': 'iq', 'syria': 'sy', 'jordan': 'jo', 'lebanon': 'lb', 'palestine': 'ps', 'yemen': 'ye', 'libya': 'ly', 'tunisia': 'tn', 'sudan': 'sd', 'mauritania': 'mr', 'somalia': 'so', 'djibouti': 'dj', 'comoros': 'km', 'united kingdom': 'gb', 'germany': 'de', 'france': 'fr', 'sweden': 'se', 'netherlands': 'nl', 'belgium': 'be', 'italy': 'it', 'spain': 'es', 'denmark': 'dk', 'norway': 'no', 'austria': 'at', 'switzerland': 'ch', 'turkey': 'tr', 'another country': 'world' };
(async () => {
  await m.connect(process.env.MONGODB_URL, { useNewUrlParser: true, useUnifiedTopology: true, serverSelectionTimeoutMS: 20000 });
  const C = m.connection.db.collection('countries');
  if (process.argv[2] === 'undo') {
    const ids = JSON.parse(fs.readFileSync(UNDO, 'utf8'));
    const r = await C.updateMany({ _id: { $in: ids.map((x) => new m.Types.ObjectId(x)) } }, { $unset: { flag: '' } });
    console.log('UNDONE ' + r.modifiedCount); process.exit(0);
  }
  fs.mkdirSync(DST, { recursive: true });
  for (const f of fs.readdirSync(SRC)) fs.copyFileSync(path.join(SRC, f), path.join(DST, f));
  const all = await C.find({}).toArray(); const done = [], skip = [];
  for (const c of all) {
    if (c.flag && (c.flag.path || c.flag.fileUrl)) continue;
    const code = CODE[String(c.name || '').trim().toLowerCase()];
    if (!code) { skip.push(c.name); continue; }
    const file = code + '.png', size = fs.statSync(path.join(DST, file)).size;
    await C.updateOne({ _id: c._id }, { $set: { flag: { _id: new m.Types.ObjectId(), path: file, size: size, type: 'image/png', folder: FOLDER, filename: file } } });
    done.push(String(c._id));
  }
  let prev = []; try { prev = JSON.parse(fs.readFileSync(UNDO, 'utf8')); } catch (e) {}
  fs.writeFileSync(UNDO, JSON.stringify(prev.concat(done)));
  console.log('FLAGS SET ' + done.length + (skip.length ? ' · no flag file for: ' + skip.join(', ') : ''));
  process.exit(0);
})().catch((e) => { console.log('ERR', String(e.message).replace(/mongodb[^ ]*/g, 'URI').slice(0, 150)); process.exit(1); });
