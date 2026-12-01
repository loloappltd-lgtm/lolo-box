# LOLO KINGDOMS — multiplayer server (stage 1)

Plain Node.js (v18+), **no npm packages**. One file: `server.js`. Tests: `node test.js`.

## What it does (stage 1)
- **Cloud save** — the whole kingdom is saved per Lolo account; the newer of the phone's save and the cloud save wins, so a child can continue on any phone. An older save never overwrites a newer one (HTTP 409).
- **Kingdom names** — chosen from two preset word lists in the game (`js/data/social.js`); the server stores only the two word numbers and adds a number so names stay unique. **No free text.**
- **Ranking** — by kingdom power (level, buildings, army, freed lands).
- **Visits** — anyone can look at another kingdom's public snapshot (buildings, level, army counts). Resources and the private save are never shown.
- **Gifts** — 25 food / wood / stone / gold, max 3 a day, 1 per friend a day; each gift can be taken once.
- **Preset messages** — six fixed emoji messages (👋 👍 ❤️ 😄 🏆 🤝), max 20 a day, 3 per friend a day.

## Run
```
LOLO_JWT_SECRET=<the secret the Lolo backend signs its tokens with> PORT=8790 DATA_DIR=/var/lib/lolo-kingdoms node server.js
```
- The game sends the Lolo token as `Authorization: Bearer …`; the server checks it (HS256) with `LOLO_JWT_SECRET`. The secret is set only in the server environment — never in this repo or in chat.
- **To confirm with the backend developer:** that Lolo tokens are HS256 and which environment variable/secret signs them; that the player id is in `_id` (or `id` / `userId` / `sub`).
- `MP_DEV=1` (local tests only) accepts tokens without checking the signature. Never use it on a real server.
- `ALLOW_ORIGINS` — comma-separated origins allowed for cross-site calls (only needed when the game and the API are on different origins).

## How the game finds it
Same site, path `/kingdoms-api/` (e.g. nginx `location /kingdoms-api/ { proxy_pass http://127.0.0.1:8790/; }`). On `localhost` the game uses `http://localhost:8790/api`. Without a token or without a connection the game plays offline as before.

## Data
One JSON file per player in `DATA_DIR/players/` (written atomically). Back this folder up. No real names, emails or phone numbers are stored — only the account id from the token, the chosen word numbers, the kingdom save and the inbox.

## Stage 2: kingdom raids (prototype)
Attack kingdoms of similar strength; the defender's saved army defends even when offline; the server re-runs the shared simulator (`js/battle-sim.js`) and decides the result. Rules, limits and protections: see `RAIDS.md`. Tests: `node test-raids.js` (two test accounts).

## Not done yet
Live battles (stage 3). Nothing is deployed: putting this on the Lolo server needs the owner's approval.

## Stage 5: live war (phase 3)
Players share War Maps of 10 seats (`DATA_DIR/livewar.json`). Two online players on the same map can fight a live battle: one challenges (`POST /api/war/challenge`), the other accepts (`POST /api/war/answer`). The server runs `js/battle-sim.js` in real time (10 steps a second) and streams the orders and its clock to both games (`GET /api/war/stream/<id>`, Server-Sent Events). Orders: attack / hold / retreat only. A player who disconnects for 20 s gives up automatically. The winner gets 30 gold + 40 XP through the inbox (`liveWar`); at most 10 live wars a day per player. Battles in progress live in memory: a server restart ends them without a result.
nginx: the stream needs buffering off, e.g. `location /kingdoms-api/ { proxy_pass http://127.0.0.1:8790/; proxy_buffering off; proxy_read_timeout 1h; }` (the server also sends `X-Accel-Buffering: no`). Tests: `node test-livewar.js`.
