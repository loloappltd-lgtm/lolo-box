#!/usr/bin/env bash
# LOLO BOX online in every map: the online server (/opt/lolo-mp/world.py) clamped every position to -4000..4000,
# which is only Free Roam + Park + Home. Mall (6000), Egypt (9000), Saudi (12000), Arab countries (15000, each country
# on its own z lane of 2000) and Space (18000) were pushed to the edge, so kids there never saw each other.
# Run on the server:  bash fix-world-bounds.sh      (takes a backup, restarts lolo-mp, Lolo Drive reconnects by itself)
set -euo pipefail
F=/opt/lolo-mp/world.py
OLD_X="num(m.get('x'), -4000, 4000)"; NEW_X="num(m.get('x'), -6000, 22000)"
OLD_Z="num(m.get('z'), -4000, 4000)"; NEW_Z="num(m.get('z'), -5000, 50000)"
grep -qF "$NEW_X" "$F" && grep -qF "$NEW_Z" "$F" && { echo "✅ التعديل موجود من قبل، مفيش حاجة تتعمل"; exit 0; }
grep -qF "$OLD_X" "$F" && grep -qF "$OLD_Z" "$F" || { echo "❌ مش لاقي سطر الحدود القديم في $F — مفيش أي تغيير اتعمل"; exit 1; }
B="$F.bak-bounds-$(date +%s)"; cp "$F" "$B"
sed -i "s/num(m.get('x'), -4000, 4000)/num(m.get('x'), -6000, 22000)/; s/num(m.get('z'), -4000, 4000)/num(m.get('z'), -5000, 50000)/" "$F"
python3 -m py_compile "$F" || { cp "$B" "$F"; echo "❌ الملف فيه خطأ، رجّعت النسخة القديمة"; exit 1; }
systemctl restart lolo-mp; sleep 2
if systemctl is-active --quiet lolo-mp; then echo "✅ سيرفر الأونلاين اتعدّل واشتغل. النسخة الاحتياطية: $B"; grep -n "num(m.get('x')" "$F" | grep -v "420"
else cp "$B" "$F"; systemctl restart lolo-mp; echo "❌ السيرفر ما اشتغلش، رجّعت النسخة القديمة"; fi
