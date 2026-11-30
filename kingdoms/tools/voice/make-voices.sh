#!/usr/bin/env bash
# LOLO KINGDOMS — make the Arabic voice-over lines with ElevenLabs (run on the server, from the repo).
# The API key is typed by the owner (never written to a file or shown):  ELEVENLABS_API_KEY=... bash kingdoms/tools/voice/make-voices.sh
# Writes kingdoms/assets/voice/ar/<name>.mp3 in the repo clone (kept across git resets); deploy-staging.sh then publishes them.
# Lines already made are skipped; FORCE=1 makes them all again. VOICE_ID / MODEL_ID can be changed.
set -euo pipefail
cd "$(dirname "$0")/../../.."
: "${ELEVENLABS_API_KEY:?type the ElevenLabs key first}"
VOICE="${VOICE_ID:-DWMVT5WflKt0P8OPpIrY}"      # Egyptian voice
MODEL="${MODEL_ID:-eleven_multilingual_v2}"
OUT=kingdoms/assets/voice/ar; mkdir -p "$OUT"
ok=0; bad=0
while IFS='|' read -r name text; do
  [ -z "$name" ] && continue
  if [ -s "$OUT/$name.mp3" ] && [ "${FORCE:-0}" != 1 ]; then echo "موجود: $name"; continue; fi
  body=$(printf '{"text":"%s","model_id":"%s","voice_settings":{"stability":0.45,"similarity_boost":0.8,"style":0.35,"use_speaker_boost":true}}' "$text" "$MODEL")
  code=$(curl -sS -o "$OUT/$name.tmp" -w '%{http_code}' -X POST "https://api.elevenlabs.io/v1/text-to-speech/$VOICE?output_format=mp3_44100_128" \
    -H "xi-api-key: $ELEVENLABS_API_KEY" -H 'Content-Type: application/json' -H 'Accept: audio/mpeg' --data-binary "$body" || echo 000)
  if [ "$code" = 200 ] && [ -s "$OUT/$name.tmp" ]; then mv "$OUT/$name.tmp" "$OUT/$name.mp3"; echo "تم: $name — $text"; ok=$((ok+1))
  else echo "فشل: $name (HTTP $code) $(head -c 160 "$OUT/$name.tmp" 2>/dev/null | tr -d '\n')"; rm -f "$OUT/$name.tmp"; bad=$((bad+1)); fi
done <<'LIST'
select_1|أمرك يا سيدي!
select_2|جاهزين!
select_3|تحت أمرك!
move_1|حاضر!
move_2|ماشيين!
move_3|على طول يا قائد!
attack_1|هجوووم!
attack_2|للأمام!
attack_3|يلا يا رجالة!
defend_1|استعداد!
defend_2|مكاننا… مش هنتحرك!
ready_1|جاهز للخدمة!
ready_2|تحت أمرك يا ملك!
built_1|المبنى جاهز!
built_2|برافو، خلصنا البنا!
levelup_1|مستوى جديد! برافو يا ملك!
gems_1|واو! جواهر!
LIST
echo "الأصوات: $ok اتعملت، $bad فشلت — الملفات في $OUT"
[ "$bad" = 0 ]
