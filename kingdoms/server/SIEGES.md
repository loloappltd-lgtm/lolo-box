# LOLO KINGDOMS — Phase 9: territory map & castle sieges (prototype)

Not deployed. Runs on the local test server only (`MP_DEV=1`). Without a server the game plays the same siege on the
device in a clearly labelled **test mode** (`🧪 وضع تجريبي`), and nothing is shared.

## Map (`js/data/sieges.js` → `REGIONS`)
| region | kind | next to | needs |
|---|---|---|---|
| home (your kingdom) | home | meadow, quarry, oasis | — |
| meadow, quarry, grove | free land | see data | level 1–2, 20–30 gold to claim |
| oasis | bandit camp (the existing campaign) | home, grove | free it in the campaign |
| wolf — Wolf Castle | enemy castle (test castle) | meadow, grove | level 2 |
| eagle — Eagle Fort | enemy castle | quarry | "soon" (not open yet) |

A region is reachable only if one next to it is yours and your level is high enough. Status shown: free, yours,
owned, protected 🛡️, under siege ⚔️. Online the owners are shared by all players (`DATA_DIR/realm.json`).

## Siege (`js/siege-sim.js`, shared by the game and the server)
* Castle parts each have their own health (`PARTS`): wall 480, gate 600, archer tower 360, guard tower 480. The keep
  can't be damaged.
* Walls and towers: only catapult rocks (60 per hit → 8 hits for a wall). Gate: rocks and, slowly, swords/spears/horses.
* Catapults reload 4 s between rocks (`attackSpeed 0.25`), range 4–16 m. The child taps a catapult then a part (or a
  part to aim all catapults); otherwise they pick a tower in range, then the gate.
* Archer towers (15 m, 12 dmg / 1.6 s) and guard towers (10 m, 20 dmg / 2.4 s) shoot attackers.
* A part at 0 health becomes rubble you can walk over; paths are recomputed (grid 1 m, Dijkstra, no corner cutting).
  Units never stand in a standing part or the keep (checked every step in the tests).
* Soldiers wait out of reach until there is a way in (or "⚔️ to the gate!"), then fight the defenders. Win: no
  defender left and one of your soldiers at the flag for 3 s. Lose: army gone, nobody left who can do anything, or 4 min.
* Damage shows in steps: cracks + fallen stones (< 2/3), lower / tilted / smoke (< 1/3), crumble to rubble (0).

## Server (`server/sieges.js`)
| endpoint | what |
|---|---|
| `GET /api/realm` | owners, protection, sieges running, your rewards / waits / log |
| `POST /api/realm/claim {region}` | claim a free land next to yours (one owner) |
| `POST /api/siege/start {region, army}` | checks reach, owner, protection, lock, daily limit (6), retry wait (10 min after a loss); army taken from your cloud save; locks the region (15 min) |
| `POST /api/siege/finish {id, orders, retreatAt}` | replays the siege with the seed and the catapult orders; captures only if the region didn't change since the start (version check); reward once per player per region, as an inbox item |
| `GET /api/siege/battle/:id` | the siege (for reopening) |

Protection for children: nobody's kingdom is touched (castle, buildings, resources, levels, achievements, soldiers);
losing a castle region only moves the region and sends a message; a region just taken is protected for 2 h. Every
claim / start / finish is logged (`realm.json` log, player log, console).

Tests: `node server/test-sieges.js` (two test accounts + a third for the lost siege).
