# Swordsman (السيّاف) — 3D unit

- Source (editable): `js/units3d.js` (`buildUnit('swordsman', level, { lod })`), made from the owner's Unit Design Sheet, same style as the spearman.
- Files: `swordsman_L1..L5.glb` (+ `_lod1`), `swordsman_collision.glb`, `swordsman_icon.png`, `sheets/` (all views, levels + wireframe, animation frames).
- Rig: the same skeleton as the spearman, Sword in Hand_R, Shield in Hand_L; two skinned meshes (matte + metal) → 2 draw calls.
- Animations: Idle, Walk, Run, Attack (sword slash), Defend, Hit, Victory, Die.
- Unit stats (data/units.js) are not changed. In the game the look follows the barracks level: 1 / 2 / 3 → model level 1 / 3 / 5.
