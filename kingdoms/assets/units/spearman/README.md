# Spearman (الرمّاح) — 3D unit

- Source (editable): `js/units3d.js` (`buildUnit('spearman', level, { lod })`), made from the owner's Unit Design Sheet.
- Files: `spearman_L1..L5.glb` (+ `_lod1`), `spearman_collision.glb`, `spearman_icon.png`, `sheets/` (all views, levels + wireframe, animation frames).
- Rig: one skeleton (Hips → Torso → Head / Helmet / Plume, Arm_R → Forearm_R → Hand_R → Spear, Arm_L → Forearm_L → Hand_L → Shield,
  Leg_L/R → Shin_L/R → Foot_L/R, Cape), two skinned meshes (matte + metal) → 2 draw calls per soldier.
- Animations: Idle, Walk, Run, Attack, Defend, Hit, Victory, Die.
- 1.6 m tall like the other soldiers, feet at y = 0, facing +Z. Unit stats (data/units.js) are not changed.
- In the game the look follows the barracks level: 1 / 2 / 3 → model level 1 / 3 / 5.
- Re-export: open `tools/units/export.html`; preview: `tools/units/view.html?type=spearman&glb=1&level=5`.
