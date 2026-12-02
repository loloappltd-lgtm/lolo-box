#!/usr/bin/env bash
# LOLO WORLDS — put the multiplayer server (kingdoms/server) on the Lolo server, for STAGING.
# Run on the server console from the repo root (as root):  bash kingdoms/tools/deploy/server-staging.sh
# What it does (and nothing else):
#   1. copies kingdoms/server + kingdoms/js to /opt/lolo-kingdoms (the previous copy is kept as .old)
#   2. the first time only: asks for LOLO_JWT_SECRET (typed, never shown or printed) and keeps it in
#      /etc/lolo-kingdoms/env (only root can read it)
#   3. runs it as the systemd service "lolo-kingdoms" on 127.0.0.1:8790, data in /var/lib/lolo-kingdoms
#   4. adds  location /kingdoms-api/  to the nginx site of lolofuture.online (buffering off for live battles);
#      the nginx file is backed up first, checked with `nginx -t`, and put back if the check fails
# It does not touch the Lolo backend, its database, the app, or the games in /home/backend/public/games.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "run as root"; exit 1; }
cd "$(dirname "$0")/../../.."   # repo root
APP=/opt/lolo-kingdoms; DATA=/var/lib/lolo-kingdoms; ENVF=/etc/lolo-kingdoms/env; PORT=8790; SVC=lolo-kingdoms
VER="$(git rev-parse --short HEAD 2>/dev/null || date +%s)"

# --- node 18+ ---
command -v node >/dev/null || { echo "Node.js is not installed on this server (it needs Node 18 or newer)."; exit 1; }
NV="$(node -p 'process.versions.node.split(".")[0]')"; [ "$NV" -ge 18 ] || { echo "Node $NV is too old (needs 18+)."; exit 1; }
NODE="$(command -v node)"

# --- 1. code ---
mkdir -p "$APP.new"; rm -rf "$APP.new"/*; cp -r kingdoms/server kingdoms/js "$APP.new/"
echo '{ "type": "module" }' > "$APP.new/js/package.json" # the shared game files are ES modules (older Node needs this to load them)
rm -rf "$APP.old"; [ -d "$APP" ] && mv "$APP" "$APP.old"; mv "$APP.new" "$APP"
mkdir -p "$DATA"; chmod 700 "$DATA"
echo "code $VER -> $APP"

# --- 2. the token secret (first time only) ---
if [ ! -s "$ENVF" ]; then
  echo "The game checks the Lolo login token with the same secret the Lolo backend signs it with."
  for f in /home/backend/.env /home/backend/*/.env; do [ -f "$f" ] && echo "  names in $f that look like it: $(grep -oE '^[A-Z_]*(JWT|TOKEN|SECRET)[A-Z_]*' "$f" | tr '\n' ' ')"; done
  S=""
  if [ -n "${JWT_FROM:-}" ]; then # copy it straight from the backend's .env (never shown): JWT_FROM=<the variable name>
    for f in $(find /home/backend -maxdepth 3 -name '.env*' -type f 2>/dev/null); do V="$(grep -m1 -E "^${JWT_FROM}=" "$f" | cut -d= -f2- | sed -E 's/^["'\'']//; s/["'\'']\s*$//; s/\r$//' || true)"; if [ -n "$V" ]; then S="$V"; echo "taken from $f ($JWT_FROM, not shown)"; break; fi; done; unset V
    if [ -z "$S" ]; then # no .env: the backend gets its settings from pm2 — read them from the running "backend" process
      for pid in $(pm2 pid backend 2>/dev/null) $(pgrep -f /home/backend 2>/dev/null); do [ -r "/proc/$pid/environ" ] || continue
        V="$(tr '\0' '\n' < "/proc/$pid/environ" | grep -m1 -E "^${JWT_FROM}=" | cut -d= -f2- || true)"; if [ -n "$V" ]; then S="$V"; echo "taken from the running backend (pid $pid, $JWT_FROM, not shown)"; break; fi; done; unset V
    fi
    if [ -z "$S" ] && [ -n "$(pm2 pid backend 2>/dev/null | head -1)" ]; then P="$(pm2 pid backend | head -1)"; echo "  names the running backend has: $(tr '\0' '\n' < /proc/$P/environ | grep -oE '^[A-Z_]*(JWT|SECRET)[A-Z_]*' | tr '\n' ' ')"; fi
    [ -n "$S" ] || echo "did not find $JWT_FROM in the backend settings"
  fi
  if [ -z "$S" ] && [ "${JWT_FROM_CODE:-}" = 1 ]; then # the backend keeps it in its config JSON or code (tools/deploy/jwt-fallback.js)
    S="$("$NODE" kingdoms/tools/deploy/jwt-fallback.js /home/backend || true)"; [ -n "$S" ] && echo "taken from the backend files (the JWT_SECRET it uses, not shown)"
  fi
  [ -n "$S" ] || read -rs -p "Paste LOLO_JWT_SECRET (it is not shown): " S; echo
  [ -n "$S" ] || { echo "no secret given, stopping"; exit 1; }
  mkdir -p "$(dirname "$ENVF")"; umask 077; printf 'LOLO_JWT_SECRET=%s\nPORT=%s\nDATA_DIR=%s\n' "$S" "$PORT" "$DATA" > "$ENVF"; unset S; chmod 600 "$ENVF"
  echo "secret saved in $ENVF (root only)"
else echo "using the secret already saved in $ENVF (to change it: rm $ENVF and run again)"; fi

# --- 3. service ---
cat > /etc/systemd/system/$SVC.service <<EOF
[Unit]
Description=LOLO WORLDS multiplayer server (staging)
After=network.target
[Service]
EnvironmentFile=$ENVF
WorkingDirectory=$APP/server
ExecStart=$NODE $APP/server/server.js
Restart=always
RestartSec=3
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload; systemctl enable -q $SVC; systemctl restart $SVC; sleep 2
if systemctl is-active -q $SVC; then echo "service $SVC is running on 127.0.0.1:$PORT"; else echo "service failed:"; { systemctl status $SVC --no-pager -l 2>&1 || true; } | tail -n 8; journalctl -u $SVC -n 20 --no-pager 2>/dev/null || true; echo "--- running it by hand for 5 s to see the error (the secret is not printed):"; ( set -a; . "$ENVF"; set +a; cd "$APP/server"; timeout 5 "$NODE" server.js 2>&1 | tail -n 15 ) || true; exit 1; fi
CODE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:$PORT/api/me || true)"; echo "check without a login: HTTP $CODE (401 means it works and asks for a login)"

# --- 4. nginx ---
SN=/etc/nginx/snippets/lolo-kingdoms-api.conf; mkdir -p /etc/nginx/snippets
[ -f "$SN" ] && cp -a "$SN" "$SN.prev"
cat > "$SN" <<EOF
# LOLO WORLDS multiplayer server (kingdoms/tools/deploy/server-staging.sh)
location ^~ /kingdoms-api/ { proxy_pass http://127.0.0.1:$PORT/; proxy_http_version 1.1; proxy_set_header Host \$host; proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for; proxy_buffering off; proxy_read_timeout 1h; client_max_body_size 2m; }
EOF
SITE="$(grep -lE 'server_name[^;]*lolofuture\.online' /etc/nginx/sites-enabled/* /etc/nginx/conf.d/*.conf 2>/dev/null | head -1 || true)"
[ -n "$SITE" ] || { echo "could not find the nginx site of lolofuture.online — add this line inside its server { } by hand: include $SN;"; exit 0; }
if grep -q "lolo-kingdoms-api.conf" "$SITE"; then if nginx -t 2>/dev/null; then systemctl reload nginx; echo "nginx already has /kingdoms-api/ (rule refreshed)"; else [ -f "$SN.prev" ] && cp -a "$SN.prev" "$SN"; nginx -t; echo "nginx check failed — the old rule is back"; exit 1; fi; else
  BK="/root/nginx-backup-$(date +%F-%H%M%S)-$(basename "$SITE")"; cp -a "$(readlink -f "$SITE")" "$BK"
  # after every server_name line of lolofuture.online (http and https blocks)
  sed -i -E "/server_name[^;]*lolofuture\.online[^;]*;/a\\    include $SN;" "$(readlink -f "$SITE")"
  if nginx -t 2>/dev/null; then systemctl reload nginx; echo "nginx: /kingdoms-api/ added (backup: $BK)"; else cp -a "$BK" "$(readlink -f "$SITE")"; nginx -t; echo "nginx check failed — the old file is back, nothing changed"; exit 1; fi
fi
CODE="$(curl -s -o /dev/null -w '%{http_code}' https://lolofuture.online/kingdoms-api/api/me || true)"; echo "check through the site: HTTP $CODE (401 = OK)"
[ "$CODE" = 401 ] || { echo "the site did not reach the game server — what answered:"; curl -s -D - -o /dev/null https://lolofuture.online/kingdoms-api/api/me | grep -iE "^(HTTP|server|x-powered-by|content-type)" || true; }
echo "done: server $VER"
