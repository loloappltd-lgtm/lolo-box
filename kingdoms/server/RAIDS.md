# LOLO KINGDOMS — Kingdom raids & offline defense (design, prototype)

## How a raid works
1. **Choose** — the game lists kingdoms close to your strength (`GET /api/raid/targets`): name, level, power, army, and why one can't be attacked (shield until hh:mm, attacked today, beginner, in a battle).
2. **Start** — `POST /api/raid/start {target}`. The server checks everything again, picks a random **seed**, and freezes both armies **from the saves stored on the server** (the defender doesn't need to be online). It returns the seed, both armies and the defender's public buildings — never resources or account data.
3. **Watch** — the game runs `js/battle-sim.js` with that seed and shows the battle (same code as the server). The child can **retreat** at any moment.
4. **Finish** — `POST /api/raid/finish {id, retreatAt}`. The game sends only *when* it retreated (or nothing). The server **re-runs the simulator itself** and writes the official result. Any result, loot or XP sent by the game is ignored.
5. **Rewards** — written once as inbox items; each game applies its own items once when it opens (`raidWin`, `raided`, `defended`, `raidLost`).

## Why the result can be trusted
- The simulator is deterministic: fixed 0.1 s steps, a seeded random generator, and only + − × ÷ and `Math.sqrt` (identical in every browser and in Node).
- The seed and both armies are chosen and stored by the server when the battle starts. A changed game can show a different battle, but the server's result doesn't change (tested: a game that "killed" every defender still got *defeat* from the server).
- A battle can be finished once; asking again returns the same result with no new reward. A second phone of the same child gets the same live battle, not a new one.
- Only the attacker can finish a battle; only the two players can see it. Unfinished battles become a retreat after 15 minutes. Every finished battle is logged on the server (`[raid] …`) and kept in `DATA_DIR/battles/`.

## Protecting children's kingdoms
| Rule | Value |
|---|---|
| Nothing destroyed | castle, buildings, levels, achievements and soldiers are never removed |
| Loot | at most 10% of each resource, capped: food/wood/stone 40, gold 30, iron 10 |
| Loot only on a win | defeat or retreat take nothing |
| Shield after losing | 6 hours |
| Shield after defending | 1 hour |
| Attacks on one kingdom | max 3 in 24 hours |
| Same attacker → same kingdom | once every 24 hours |
| Beginners | kingdoms below level 2 can't be attacked |
| Fair matches | target power within 60%–160% of yours (±120 for small kingdoms) |
| Attacking removes your own shield | yes |

## Rewards (limited, no farming)
| Who | Reward | Limit |
|---|---|---|
| Attacker wins | loot (above) + 40 XP | XP for 4 wins a day |
| Defender holds | 15 XP + 10 gold | 3 rewarded defenses a day |
| Attacker retreats | defender gets 10 XP | same 3 a day |
Swapping attacks with a friend is bounded by the once-a-day pair rule and the daily XP limits.

## The battle
Open field in front of the defender's castle gate. Defenders guard until an attacker comes within 12 m, then fight. Every unit picks the enemy it does best against (distance ÷ damage bonus). Melee, arrows, catapult splash, horse charge, flank and the archer's close-range weakness come from `js/data/combat.js` — the same numbers as the practice battles. 90 seconds without a winner = the defenders held. No blood: stars, puffs and a soft fall.

## Not in this prototype (proposals, need approval)
- Choosing which soldiers to send (today: the whole army, up to 24).
- Soldiers who fall in a raid coming home wounded (today: they come back safe).
- Towers / walls taking part in the defense (none exist yet).
- Revenge button, replays for the defender.
