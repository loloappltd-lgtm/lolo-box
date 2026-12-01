# Archer (الرامي) — 3D unit

- Source (editable): `js/units3d.js` (`buildUnit('archer', level, { lod })`), made from the owner's Unit Design Sheet, same style as the spearman.
- Files: `archer_L1..L5.glb` (+ `_lod1`), `archer_collision.glb`, `archer_icon.png`, `sheets/` (all views, levels + wireframe, animation frames).
- Rig: the same skeleton, hood instead of the helmet, Bow in Hand_L, Quiver on the back; two skinned meshes (matte + metal) → 2 draw calls.
- Animations: Idle, Walk, Run, Aim, Shoot, Attack (bow swing), Defend, Hit, Victory, Die.
- Unit stats (data/units.js) are not changed. In the game the look follows the barracks level: 1 / 2 / 3 → model level 1 / 3 / 5.
