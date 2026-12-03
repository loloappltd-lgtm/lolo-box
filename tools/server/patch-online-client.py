#!/usr/bin/env python3
"""LOLO BOX: each Arab country gets its own online lane (same change as js/main.js on GitHub, commit 'Online in every map').
Patches the server's own copy of the game in place (it can be newer than GitHub). Backup first; changes nothing if an anchor is missing.
Run:  python3 patch-online-client.py /home/backend/public/games/lolo-world"""
import os, re, sys, time, shutil
D = sys.argv[1] if len(sys.argv) > 1 else '/home/backend/public/games/lolo-world'
M, H = os.path.join(D, 'js', 'main.js'), os.path.join(D, 'index.html')
s, h = open(M, encoding='utf-8').read(), open(H, encoding='utf-8').read()
if 'NET_BAND' in s:
    print('✅ التعديل موجود من قبل، مفيش حاجة تتعمل'); sys.exit(0)
A1 = ', L = this.last;\n'
A2 = '      o.x = x; o.z = z; o.vis = true;\n'
A3 = 'const NET = {\n'
need = {'A1': s.count(A1) == 1, 'A2': s.count(A2) == 1, 'A3': s.count(A3) == 1, 'COUNTRIES': 'COUNTRIES' in s, 'ARAB_OFF': 'ARAB_OFF' in s,
        'ver': len(re.findall(r'main\.js\?v=(\d+)', h)) == 1}
if not all(need.values()):
    print('❌ الملف مختلف، مفيش أي تغيير اتعمل:', [k for k, v in need.items() if not v]); sys.exit(1)
s = s.replace(A1, A1 + "    const band = netBand(); if (band) st[2] = +(st[2] + band * NET_BAND).toFixed(2); // each Arab country has its own lane on the network\n")
s = s.replace(A2, "      if (inArabNet(x)) { const b = Math.round(z / NET_BAND); if (b !== netBand()) { o.vis = false; o.k.visible = false; o.tag.visible = false; if (o.car) o.car.visible = false; continue; } z -= b * NET_BAND; }\n" + A2)
s = s.replace(A3, """// All Arab countries are built at the same spot (ARAB_OFF), one at a time. On the network every country gets its own
// z lane (country n -> z + n*2000) so kids only meet kids who are in the same country, never a ghost from another one.
const NET_BAND = 2000;
function netBand() { try { return WORLD === 'arab' && ARAB && ARAB.cur ? COUNTRIES.findIndex((c) => c.id === ARAB.cur.id) + 1 : 0; } catch (e) { return 0; } }
function inArabNet(x) { return x > ARAB_OFF - 1500 && x < ARAB_OFF + 1500; }
""" + A3)
v = int(re.search(r'main\.js\?v=(\d+)', h).group(1))
h = re.sub(r'main\.js\?v=\d+', 'main.js?v=%d' % (v + 1), h)
T = int(time.time())
shutil.copy(M, M + '.bak-online-%d' % T); shutil.copy(H, H + '.bak-online-%d' % T)
open(M, 'w', encoding='utf-8').write(s); open(H, 'w', encoding='utf-8').write(h)
print('✅ اللعبة اتعدّلت (main.js?v=%d). النسخ الاحتياطية: *.bak-online-%d' % (v + 1, T))
