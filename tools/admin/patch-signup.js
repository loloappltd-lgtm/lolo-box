// LOLO_SIGNUP_FIX_2026: website/app sign-up (POST /api/users/create) answered "invalid country _id" for errors that
// had nothing to do with the country: when saving the user or child failed with an error that has no `errmsg`
// (a validation error, for example), `e.errmsg.includes(...)` itself crashed and the outer catch replied
// "invalid country _id" — so the website told people to choose the country although they had.
// This makes those checks safe, logs the real reason (emails masked) and stops blaming the country.
// Usage: node patch-signup.js /home/backend/routes/users.js
const fs = require('fs');
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8');
if (s.includes('LOLO_SIGNUP_FIX_2026')) { console.log('ALREADY'); process.exit(0); }
const mark = "let body = _.pick(req.body, ['name','email','phoneNumber','password','country','lang','child','fcm_token']);";
const i0 = s.indexOf(mark); if (i0 < 0) { console.log('CREATE ROUTE NOT FOUND'); process.exit(1); }
let i1 = s.indexOf('router.', i0); if (i1 < 0) i1 = s.length;
let a = s.slice(i0, i1); const before = a;
const n1 = a.split('e.errmsg.includes(').length - 1;
a = a.split('e.errmsg.includes(').join("String((e && (e.errmsg || e.message)) || '').includes(");
const LOG = " console.log('LOLO_SIGNUP_FAIL', String((e && (e.errmsg || e.message)) || e).replace(/[^\\s@\"]+@[^\\s@\"]+/g, 'EMAIL').slice(0, 160));";
const n2 = a.split('.catch((e) => {').length - 1;
a = a.split('.catch((e) => {').join('.catch((e) => { /* LOLO_SIGNUP_FIX_2026 */' + LOG);
const bad = 'res.status(400).send({"message": "invalid country _id"});';
const k = a.lastIndexOf(bad), k0 = a.indexOf(bad);
if (k > -1 && k !== k0) a = a.slice(0, k) + 'res.status(400).send({"message": "لم يكتمل إنشاء الحساب، حاول مرة أخرى. (" + String((e && e.message) || "error").slice(0, 80) + ")"});' + a.slice(k + bad.length);
if (a === before) { console.log('NOTHING CHANGED'); process.exit(1); }
s = s.slice(0, i0) + a + s.slice(i1);
fs.writeFileSync(f, s);
console.log('SIGNUP FIXED errmsg=' + n1 + ' catches=' + n2 + ' lastcatch=' + (k !== k0));
