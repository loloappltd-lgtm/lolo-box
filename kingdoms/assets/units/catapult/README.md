# Catapult (المنجنيق) — 3D unit

- Source (editable): `js/units3d.js` (`buildUnit('catapult', level, { lod })`), made from the owner's Unit Design Sheet, same style as the spearman.
- Files: `catapult_L1..L5.glb` (+ `_lod1`), `catapult_collision.glb`, `catapult_icon.png`, `sheets/` (all views, levels + wireframe, animation frames).
- Rig: Frame → Wheel_FL/FR/BL/BR, Arm → Bucket → Stone, Shield, Banner (rigid bones); two skinned meshes (matte + metal) → 2 draw calls.
- Animations: Idle, Move, Load, Aim, Fire, Reload, Hit, Die.
- Unit stats (data/units.js) are not changed. In the game the look follows the barracks level: 1 / 2 / 3 → model level 1 / 3 / 5.
