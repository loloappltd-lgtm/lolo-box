#!/usr/bin/env bash
# LOLO KINGDOMS — restore the newest production backup made by promote-production.sh
set -euo pipefail
PRD="${KINGDOMS_PROD_DIR:-/home/backend/public/games/lolo-kingdoms}"; BK="${KINGDOMS_BACKUP_DIR:-/root/lolo-kingdoms-backups}"
F="$(ls -t "$BK"/prod-*.tgz | head -1)"; rm -rf "$PRD"; mkdir -p "$PRD"; tar xzf "$F" -C "$PRD"; echo "ROLLBACK from $F"
