import { Monster } from '../entities/Monster.js';
import { getMonsterDefinition } from '../data/monsters.js';

export const TRANSFORM_ENERGY_COST = 8;

/**
 * Evaluates whether the player can attempt possession on a given enemy target.
 * Applies permanent Soul Energy possession cost reduction and Monster Mastery Lv.5 reduction.
 */
export function evaluatePossession(soul, enemy, masteryBonuses = null, extraChanceBonus = 0) {
  if (!enemy || !enemy.isAlive()) {
    return {
      canAttempt: false,
      reason: 'Target is already defeated.',
      energyCost: 0,
      chance: 0,
      hpRatio: 0,
      maxHpRatio: 0
    };
  }

  const rules = enemy.possession;
  if (!rules || !rules.eligible) {
    return {
      canAttempt: false,
      reason: `${enemy.name} cannot be possessed.`,
      energyCost: 0,
      chance: 0,
      hpRatio: enemy.getHpRatio(),
      maxHpRatio: 0
    };
  }

  const hpRatio = enemy.getHpRatio();
  const baseEnergyCost = rules.energyCost ?? 20;
  const soulReduction = soul.possessionCostReduction ?? 0;
  const masteryReduction = masteryBonuses?.possessionCostReduction ?? 0;
  const energyCost = Math.max(4, baseEnergyCost - soulReduction - masteryReduction);
  const maxHpRatio = rules.maxHpRatio ?? 0.3;

  const thresholdBonus = hpRatio <= maxHpRatio ? (maxHpRatio - hpRatio) * 0.25 : 0;
  const lukBonus = Math.max(0, ((soul.luk ?? 10) - 10) * 0.005);
  const rawChance =
    (rules.baseChance ?? 0.85) - (rules.resistBonus ?? 0) + thresholdBonus + lukBonus + extraChanceBonus;
  const chance = Math.max(0.1, Math.min(0.98, rawChance));

  if (hpRatio > maxHpRatio) {
    return {
      canAttempt: false,
      reason: `Weaken ${enemy.name} to <= ${Math.round(maxHpRatio * 100)}% HP first!`,
      energyCost,
      chance,
      hpRatio,
      maxHpRatio
    };
  }

  if (soul.energy < energyCost) {
    return {
      canAttempt: false,
      reason: `Need ${energyCost} Soul Energy (have ${soul.energy}).`,
      energyCost,
      chance,
      hpRatio,
      maxHpRatio
    };
  }

  return {
    canAttempt: true,
    reason: 'Ready to possess!',
    energyCost,
    chance,
    hpRatio,
    maxHpRatio
  };
}

/**
 * Executes a possession attempt on an enemy.
 * On success:
 *   - Dynamically fuses Soul + Monster stats via boundSoul (never mutates base stats).
 *   - Applies permanent species Mastery bonuses.
 *   - Preserves the captured monster's exact current HP without auto-healing.
 */
export function attemptPossession(soul, enemy, rng = Math.random, masteryBonuses = null, extraChanceBonus = 0) {
  const check = evaluatePossession(soul, enemy, masteryBonuses, extraChanceBonus);
  if (!check.canAttempt) {
    return {
      attempted: false,
      success: false,
      reason: check.reason,
      messages: [check.reason]
    };
  }

  soul.spendEnergy(check.energyCost);
  const roll = rng();

  if (roll <= check.chance) {
    const def = getMonsterDefinition(enemy.id);
    const preservedHp = Math.max(1, Math.floor(enemy.hp));
    const possessedForm = new Monster(def, {
      isPlayerSide: true,
      boundSoul: soul,
      masteryBonuses,
      hp: preservedHp
    });

    enemy.hp = 0;

    return {
      attempted: true,
      success: true,
      chance: check.chance,
      energySpent: check.energyCost,
      possessedForm,
      messages: [
        `Soul tether latches onto ${enemy.name}!`,
        `POSSESSION SUCCESS! Fused with ${possessedForm.name} (HP ${possessedForm.hp}/${possessedForm.maxHp})!`
      ]
    };
  }

  const penaltyDmg = enemy.possession?.failurePenalty?.soulDamage ?? 5;
  const backlash = soul.takeDamage(penaltyDmg);
  const failMsg = enemy.possession?.failurePenalty?.message ?? `${enemy.name} resisted possession!`;

  return {
    attempted: true,
    success: false,
    chance: check.chance,
    energySpent: check.energyCost,
    soulDamage: backlash,
    messages: [
      `Possession failed (${Math.round(check.chance * 100)}% chance)!`,
      `${failMsg} (-${backlash} Soul HP)`
    ]
  };
}
