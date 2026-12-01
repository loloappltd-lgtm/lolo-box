# Cavalry (الفارس) — 3D unit

- Source (editable): `js/units3d.js` (`buildUnit('cavalry', level, { lod })`), same style as the spearman (no separate sheet was given).
- Files: `cavalry_L1..L5.glb` (+ `_lod1`), `cavalry_collision.glb`, `cavalry_icon.png`, `sheets/` (views, levels + wireframe, animation frames).
- Rig: one skeleton — horse (Horse_Body → Horse_Neck → Horse_Head, Horse_Tail, Horse_Leg_* → Horse_Shin_*) and a Saddle bone
  that carries the rider (Hips → Torso → Head / Helmet, arms with sword and shield, sitting legs). Two skinned meshes → 2 draw calls.
- Animations: Horse_Idle, Horse_Walk, Horse_Run, Idle, Walk, Run, Mounted_Attack, Attack, Defend, Hit, Victory, Die.
- Triangles: L1 2636 → L5 3476 (LOD1 1859 → 2555). Horse + rider, so above a single soldier; the old model was 10352 in 15 draw calls.
- Feet at y = 0, facing +Z. Unit stats (data/units.js) are not changed. In the game: barracks 1 / 2 / 3 → model level 1 / 3 / 5.
- Re-export: `tools/units/export.html?type=cavalry`; preview: `tools/units/view.html?type=cavalry&glb=1&level=5&v=1.6&cy=1`.
