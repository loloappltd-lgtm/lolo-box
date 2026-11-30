# LOLO KINGDOMS — Phase 10: alliances & group campaigns (prototype)

Not deployed. Needs the multiplayer server (local test server with `MP_DEV=1`) and a Lolo token; without them the
alliance panel says it needs internet. Data: `DATA_DIR/alliances.json` (alliances, battles, reports, mutes, log).

## No typing anywhere
* Name = one word from `ALLY_A` + one from `ALLY_B` (+ a number if taken), emblem from `EMBLEMS`, motto from `MOTTOS`,
  size 10 / 15 / 20. Chat = an id from `CHAT` (8 messages + "📣 everyone join" for leader / deputy). The server refuses
  anything else (free text, links, numbers, pictures). Members see only kingdom names, levels and power.

## Roles (checked on the server: `PERMS`)
| | accept / refuse | deputies | settings | remove | start campaign | launch a stage | 📣 call | chat / help / send soldiers |
|---|---|---|---|---|---|---|---|---|
| leader | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| deputy | ✓ (if the leader allows) | | | | | ✓ | ✓ | ✓ |
| member | | | | | | | | ✓ |
Nobody can remove the leader. If the leader leaves, the first deputy (or the oldest member) leads. Leaving or being
removed never touches a kingdom.

## Campaigns (`CAMPAIGNS`, 6 templates)
Defend the castle · Free a neutral land · Attack an enemy camp · Protect the trade road · Siege an enemy castle ·
Hold a strategic land. Each has a goal, duration (24–48 h), needed alliance power, 1–3 stages, a reward and a badge.
* Members send soldiers to the current stage (up to 12 each). The soldiers stay in the kingdom; the server only marks
  them as busy so the same soldier can't be in two battles at once.
* A stage needs the armies of at least 2 members. The leader (or a deputy) launches it; the server fights it with the
  shared simulators (`js/battle-sim.js`, `js/siege-sim.js` for the castle stage) and records each member's contribution
  (damage done + soldiers sent). The battle can be watched (replayed) in the game.
* When the last stage is won: every participant gets the reward once (inbox item `allyReward`), the member who helped
  most +50% and the 🌟 badge; the alliance gets points and the campaign badge. A campaign not finished in time fails.

## Resource help (`AID`)
Food, wood, stone, gold in small preset parcels; 3 sends and 6 receipts per kid per day; one parcel ≤ 20% of what the
sender has and never below 30 left. The game asks for confirmation, pushes the save, sends a request id; the server
checks, takes it off its copy of the sender's save once, and gives the receiver an inbox item claimed once. A repeated
request id is ignored. Every parcel is logged.

## Ranking
`score = 10 × campaigns done + 6 × lands owned by members + 3 × active members (max 10) + √power + points / 10` — so
size or spending alone can't win.

## Safety & moderation
Reports on chat messages (`POST /api/ally/report`), admin tools with `ADMIN_KEY` only: `GET /api/admin/reports`,
`POST /api/admin/mute {player, hours}`, `POST /api/admin/kick {player}`, `POST /api/admin/close {n}`. Rate limits on chat
(3 s, 40 a day), join requests (5 a day), campaigns (2 a day).

## Endpoints
`GET /api/ally` · `GET /api/ally/rank` · `GET /api/ally/battle/:id` · `POST /api/ally/{create, request, decide, deputy,
remove, leave, settings, chat, report, campaign/start, campaign/join, campaign/fight, aid}`

Tests: `node server/test-alliances.js` (4 test accounts).
