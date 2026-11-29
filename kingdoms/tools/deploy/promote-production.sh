#!/usr/bin/env bash
# LOLO KINGDOMS — copy the TESTED staging build to production. Only after staging tests pass AND the owner approves.
# Usage (on the server, from the repo root):  bash kingdoms/tools/deploy/promote-production.sh APPROVED
# Keeps a dated backup of the current production folder; rollback = rollback-production.sh
set -euo pipefail
if [ "${1:-}" != "APPROVED" ]; then echo "Refusing: pass APPROVED after the owner has approved the staging build."; exit 1; fi
STG="${KINGDOMS_STAGING_DIR:-/home/backend/public/staging/lolo-kingdoms}"
PRD="${KINGDOMS_PROD_DIR:-/home/backend/public/games/lolo-kingdoms}"
BK="${KINGDOMS_BACKUP_DIR:-/root/lolo-kingdoms-backups}"; mkdir -p "$BK"
[ -f "$STG/version.json" ] || { echo "No staging build found"; exit 1; }
if [ -d "$PRD" ]; then tar czf "$BK/prod-$(date +%Y%m%d%H%M).tgz" -C "$PRD" .; fi
rm -rf "$PRD.new"; mkdir -p "$PRD.new"; cp -r "$STG/." "$PRD.new/"
# remove the staging badge and noindex, mark the build as production
sed -i 's#<meta name="robots" content="noindex,nofollow"><title>STAGING · #<title>#' "$PRD.new/index.html"
sed -i 's#<div style="position:fixed;left:50%;bottom:2px[^<]*STAGING [^<]*</div>##' "$PRD.new/index.html"
sed -i 's#"env":"staging"#"env":"production"#' "$PRD.new/version.json"
rm -rf "$PRD.old"; if [ -d "$PRD" ]; then mv "$PRD" "$PRD.old"; fi; mv "$PRD.new" "$PRD"
echo "PRODUCTION updated from staging: $(cat "$PRD/version.json")"
