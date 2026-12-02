# LOLO KINGDOMS — deployment / النشر

## Current setup (checked)
- The game is static files (HTML + JS modules + assets). nginx on the DigitalOcean server serves `/home/backend/public` at `https://lolofuture.online/`.
- Code lives in the GitHub repo `loloappltd-lgtm/lolo-box` (folder `kingdoms/`), cloned on the server at `/root/lolo-box-repo`.
- The Lolo app opens a game from its content record (`game_url`, edited in the admin panel). LOLO KINGDOMS is **not** in the app yet.
- Saves are kept on the device (localStorage); staging uses a different save key, so testing never touches real saves.

## 1. Staging (safe — not visible in the Lolo app)
On the server console:
```
set +H; cd /root/lolo-box-repo && git fetch -q origin && git reset -q --hard origin/main && bash kingdoms/tools/deploy/deploy-staging.sh
```
Open `https://lolofuture.online/staging/lolo-kingdoms/` (shows a red **STAGING** badge, `noindex`).

## 1b. Multiplayer server on staging (online battles, raids, live war, weapon upgrades online)
On the server console (as root). The first time it asks for `LOLO_JWT_SECRET` — typed by the owner, never shown:
```
set +H; cd /root/lolo-box-repo && git fetch -q origin && git reset -q --hard origin/main && bash kingdoms/tools/deploy/server-staging.sh
```
Runs `kingdoms/server` as the systemd service `lolo-kingdoms` (127.0.0.1:8790, data `/var/lib/lolo-kingdoms`, secret in
`/etc/lolo-kingdoms/env`) and adds `location /kingdoms-api/` (buffering off) to the lolofuture.online nginx site after a
backup + `nginx -t`. Logs: `journalctl -u lolo-kingdoms -n 50`. Stop: `systemctl stop lolo-kingdoms`.

## 2. Staging test checklist
Start / new kingdom · build menu categories + locked items · drag the ghost (green/red) · confirm spends, cancel keeps resources ·
construction stages + XP · level-up card · achievements (and no double reward after reload) · missions claim · settings
(sound, music, quality, Arabic/English, save, main menu) · mini map open/close/big/tap · army select + move · pinch zoom + pan ·
reload keeps the kingdom · phones: 667×375, 740×360, 844×390, 915×412, tablet 1024×768.

## 3. Production (only after staging passes AND owner approval)
```
set +H; cd /root/lolo-box-repo && bash kingdoms/tools/deploy/promote-production.sh APPROVED
```
Copies the tested staging build to `/home/backend/public/games/lolo-kingdoms/`, keeps a dated backup in `/root/lolo-kingdoms-backups/`.
Rollback: `bash kingdoms/tools/deploy/rollback-production.sh`. Adding the game to the app (`game_url`) is a separate step in the admin panel.

## Arabic voice-over (ElevenLabs) on staging
On the server console (the key is typed, not shown or saved):
```
set +H; cd /root/lolo-box-repo && git fetch -q origin && git reset -q --hard origin/main && read -rs -p "ElevenLabs key: " K && echo && ELEVENLABS_API_KEY="$K" bash kingdoms/tools/voice/make-voices.sh; unset K; bash kingdoms/tools/deploy/deploy-staging.sh
```
Makes `kingdoms/assets/voice/ar/*.mp3` in the server's repo clone (lines already made are skipped; `FORCE=1` remakes them), then publishes staging.
