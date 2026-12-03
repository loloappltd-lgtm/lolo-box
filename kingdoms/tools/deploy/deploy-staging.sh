#!/usr/bin/env bash
# LOLO KINGDOMS — publish the current repo version to the STAGING folder only.
# Staging URL: https://lolofuture.online/staging/lolo-kingdoms/   (not linked from the Lolo app, marked noindex)
# Run on the server from the repo root:  bash kingdoms/tools/deploy/deploy-staging.sh
# It never touches production (/home/backend/public/games/...), and the previous staging copy is kept as .old.
set -euo pipefail
cd "$(dirname "$0")/../../.."   # repo root (kingdoms/tools/deploy -> repo)
SRC=kingdoms
DST="${KINGDOMS_STAGING_DIR:-/home/backend/public/staging/lolo-kingdoms}"
VER="$(git rev-parse --short HEAD 2>/dev/null || date +%s)"
mkdir -p "$(dirname "$DST")"
rm -rf "$DST.new"; mkdir -p "$DST.new"
cp -r "$SRC/." "$DST.new/"
rm -rf "$DST.new/tools" "$DST.new/server"            # dev tools and the multiplayer server code are not published (the server runs from /opt, see server-staging.sh)
# cache-busting + noindex + a visible STAGING badge
sed -i "s#main.js?v=[0-9a-z]*#main.js?v=$VER#; s#ui.css?v=[0-9a-z]*#ui.css?v=$VER#" "$DST.new/index.html"
sed -i "s#<title>#<meta name=\"robots\" content=\"noindex,nofollow\"><title>STAGING · #" "$DST.new/index.html"
sed -i "s#</body>#<div style=\"position:fixed;left:50%;bottom:2px;transform:translateX(-50%);z-index:99;background:\#ff3b3b;color:\#fff;font:700 11px sans-serif;padding:1px 8px;border-radius:6px;pointer-events:none\">STAGING $VER</div></body>#" "$DST.new/index.html"
python3 kingdoms/tools/deploy/make-files.py "$DST.new"   # files.json: the big files the home-screen button can keep on the phone (sw.js)
printf '{"env":"staging","commit":"%s","built":"%s"}\n' "$VER" "$(date -u +%FT%TZ)" > "$DST.new/version.json"
rm -rf "$DST.old"; if [ -d "$DST" ]; then mv "$DST" "$DST.old"; fi; mv "$DST.new" "$DST"
echo "STAGING $VER -> https://lolofuture.online/staging/lolo-kingdoms/"
