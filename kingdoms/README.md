# LOLO WORLDS — عوالم لولو (formerly LOLO KINGDOMS — ممالك لولو)

Mobile-first isometric kingdom builder for the Lolo platform. Plain ES modules + Three.js (same stack as LOLO BOX), no build step.
Served as a static folder: `/home/backend/public/games/lolo-kingdoms/` → `https://lolofuture.online/games/lolo-kingdoms/`.

## Modules
| File | Role |
|---|---|
| `js/main.js` | GameManager — wires everything, main loop, input routing, save triggers |
| `js/world.js` | WorldManager — 56×56 tile map (sand, grass/oasis, water, rock, forest), rendering, walkability |
| `js/camera.js` | CameraController — isometric ortho camera, 1-finger pan, pinch zoom, wheel, bounds, taps, selection box |
| `js/buildings.js` | BuildingManager — placement rules, construction time, upgrades, scaffolds, picking, ghost |
| `js/economy.js` | EconomyManager — balances, storage cap, production, food upkeep (never negative) |
| `js/population.js` | PopulationManager — housing, growth, workers assignment, happiness |
| `js/army.js` + `js/path.js` | ArmyManager — 5 unit types (swordsman, spearman, archer, cavalry, catapult), tap/drag/type selection, group moves with formations, per-type speed and size, A* pathfinding, separation, stable unit ids in the save |
| `js/combat.js` | CombatSystem — attack / defend / retreat orders, states (idle, moving, attacking, defending, dead), cooldowns, arrows and catapult rocks, splash, charge, hit effects, kid-friendly defeat (stars puff), practice battle |
| `js/data/combat.js` | all combat numbers (health, defense, attack, range, attack speed, counters) — edit here to rebalance |
| `tools/portraits.html` | renders the unit portraits shown in the army panel (`assets/units/portraits/*.png`) |
| `js/save.js` | SaveManager — localStorage save per Lolo account (id read from the app's ?token=) |
| `js/ui.js` + `css/ui.css` | UIManager — resource bar, build menu, placement confirm, panels, toasts (Arabic, RTL) |
| `js/models.js` | glTF instancing + original low-poly building meshes |
| `js/data/*.js` | data tables: buildings, units, resources |

## Assets
- Soldiers and weapons: KayKit Adventurers 2.0 (CC0, Kay Lousberg) — `assets/units/`.
- Catapult: Kenney Castle Kit (CC0) — `assets/castle/siege-catapult.glb`. Cavalry horse and spear: built in code (placeholders).
- Trees: stylized nature kit already used in LOLO BOX (CC0) — `assets/nature/`.
- Buildings, palms, map: original, generated in code. Font: Baloo Bhaijaan 2 (OFL).

## Docs and tools
- `DEPLOY.md` — staging / production steps (staging first, production only after approval).
- `assets/manifest.json` + `assets/ASSETS.md` — replaceable assets and their specs.
- `asset-check.html` — renders every asset inside the game renderer and flags budget problems.
- `tools/gen-terrain.py` — regenerates the terrain textures.

## Not built yet
Enemies, combat, training, stone/gold/iron production, campaign, AI kingdoms, walls/gates/towers (next phase).
