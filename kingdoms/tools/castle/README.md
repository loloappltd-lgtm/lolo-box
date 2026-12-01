# Royal Castle (القلعة الملكية)

The castle is a real 3D model made in code: `js/castle3d.js` (the editable source, used by the game directly).
`buildCastle(level 1–5, { lod: 0|1, merge })` → `Castle_Root` with named parts (Main_Tower, Main_Dome, Side_Tower_01..04,
Small_Towers, Outer_Walls, Wall_Corners, Main_Gate, Gate_Doors (Door_L / Door_R), Stairs, Windows, Banners, Torches,
Lion_Statues, Castle_Base, Decor). 11.4 × 11.4 units, pivot at the base centre, gate facing +Z, same scale on every level.

- `export.html` — builds every level and writes the GLB files (with the animations Flag_Wave, Castle_Idle, Gate_Open,
  Gate_Close, Torch_Flame, Window_Glow) using `glb.js`. The files are in `assets/royal_castle/`.
- `view.html?file=castle_L5.glb&view=front|back|left|right|top|bottom|iso` — opens a GLB with the game's light.

The game's castle keeps its 3 levels (data/buildings.js, unchanged): game level 1 / 2 / 3 shows model level 1 / 3 / 5.
On a phone that stays slow at the lowest quality the game switches the castle to LOD 1.
Colours are in the materials (no texture files), like the rest of the game's low-poly models.
