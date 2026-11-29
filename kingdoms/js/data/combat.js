// LOLO KINGDOMS — combat values (data only; js/combat.js reads them, nothing is hard-coded in the combat logic).
// Every unit has one clear strength and one clear weakness, so the army's MIX matters more than its size.
//
// maxHp       health when full
// defense     armour: damage taken = attack × bonus × 20 / (20 + defense)   (never below 1)
// attack      damage of one hit
// range       reach in metres, measured edge-to-edge (between the two units' footprints)
// minRange    the unit can't hit anything closer than this (catapult)
// attackSpeed hits per second; cooldown = 1 / attackSpeed (time between two hits)
// windup      seconds from the start of the swing / shot until the hit lands (melee) or the shot leaves (ranged)
// projectile  'arrow' | 'rock' | null (melee)   projSpeed in m/s
// splash      rock: radius (m) and share of the damage that the units around the target also take
// bonus       damage multiplier against a unit type (the counters)
// charge      cavalry: first hit after running at least chargeRun metres is multiplied
// flank       extra multiplier when the target is already busy fighting someone else
// closePenalty archer: multiplier when an enemy is inside 2 m (weak in close combat)
// sight       metres: a unit with an attack order keeps chasing a target up to this distance, then gives up
// guard       metres: how far a defending unit walks from its post to hit an enemy, before walking back
// vsBuilding  stored for the siege phase (NOT used now: buildings can't be damaged in this phase)
export const COMBAT = {
  swordsman: { maxHp: 120, defense: 7, attack: 11, range: 0.6, attackSpeed: 0.9, windup: 0.3, projectile: null,
    bonus: { spearman: 1.4, archer: 1.2 }, sight: 18, guard: 4, vsBuilding: 1 },
  spearman: { maxHp: 110, defense: 5, attack: 11, range: 1.2, attackSpeed: 0.9, windup: 0.3, projectile: null,
    bonus: { cavalry: 2.6, catapult: 1.3 }, sight: 18, guard: 4, vsBuilding: 1 },
  archer: { maxHp: 75, defense: 2, attack: 14, range: 12, attackSpeed: 1.2, windup: 0.35, projectile: 'arrow', projSpeed: 22,
    bonus: { spearman: 1.8, catapult: 1.6, swordsman: 1.0, cavalry: 0.8 }, closePenalty: 0.5, sight: 20, guard: 2, vsBuilding: 0.3 },
  cavalry: { maxHp: 170, defense: 6, attack: 18, range: 0.7, attackSpeed: 0.85, windup: 0.25, projectile: null,
    bonus: { archer: 2.0, catapult: 2.5, swordsman: 1.5, spearman: 0.6 }, charge: 1.6, chargeRun: 6, flank: 1.3, sight: 24, guard: 6, vsBuilding: 0.5 },
  catapult: { maxHp: 160, defense: 3, attack: 40, range: 16, minRange: 4, attackSpeed: 0.25, windup: 0.6, projectile: 'rock', projSpeed: 14,
    splash: { r: 2.6, share: 0.7 }, bonus: { swordsman: 1.3, spearman: 1.5, archer: 1.5, cavalry: 0.7 }, sight: 20, guard: 0, vsBuilding: 3 },
};
// soldiers who fell in a practice battle come back with this share of their health (to the hospital if there is one)
export const REVIVE_HP = 0.2;
// how much damage one hit does (before charge / flank / close penalty)
export function hitDamage(attType, tgtType, extra = 1) { const a = COMBAT[attType], d = COMBAT[tgtType]; return Math.max(1, Math.round(a.attack * ((a.bonus || {})[tgtType] || 1) * extra * 20 / (20 + (d ? d.defense : 0)))); }
// short text for each unit's role (shown in the report and the army panel tooltip)
export const ROLES = {
  swordsman: { ar: 'قوي ضد الرمّاحة · بطيء على الرماة لما يبعدوا', en: 'Beats spearmen · slow to catch archers' },
  spearman: { ar: 'بيهزم الفرسان · ضعيف قدام السيّافين والرماة', en: 'Beats cavalry · weak against swordsmen and archers' },
  archer: { ar: 'بيضرب من بعيد · ضعيف جدًا لو العدو قرّب', en: 'Hits from far away · very weak up close' },
  cavalry: { ar: 'سريع وضربته الأولى قوية · بيخاف من الرمّاحة', en: 'Fast, strong first hit · afraid of spearmen' },
  catapult: { ar: 'بيضرب مجموعة من بعيد جدًا · مايقدرش يضرب اللي جنبه', en: 'Hits groups from very far · can’t hit anyone close' },
};
