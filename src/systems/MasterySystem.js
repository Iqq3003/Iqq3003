import {
  getMasteryExpForNextLevel,
  getMasteryMilestones,
  MAX_MASTERY_LEVEL
} from '../data/mastery.js';

export const MASTERY_EXP_VALUES = {
  possessSuccess: 14,
  combatUse: 6,
  speciesSkillUse: 5,
  enemyDefeat: 10,
  eliteDefeat: 16,
  bossDefeat: 28,
  specialEncounterComplete: 18
};

export const ANTI_EXPLOIT_CAPS = {
  maxPossessAwardsPerBattlePerSpecies: 1,
  maxCombatUseAwardsPerBattlePerSpecies: 1,
  maxSkillAwardsPerBattlePerSpecies: 2
};

export function createEmptyMasteryEntry() {
  return {
    level: 0,
    exp: 0,
    unlockedRewards: []
  };
}

/**
 * Per-battle anti-exploit tracker preventing repetitive possession/skill/turn farming.
 */
export class BattleMasteryTracker {
  constructor() {
    this.possessCounts = new Map();
    this.combatUseCounts = new Map();
    this.skillUseCounts = new Map();
    this.defeatedEnemyUids = new Set();
  }

  canAward(speciesId, source, enemyUid = null) {
    if (!speciesId) return false;

    if (source === 'possess_fail') {
      return false;
    }

    if (source === 'possess_success') {
      const count = this.possessCounts.get(speciesId) ?? 0;
      if (count >= ANTI_EXPLOIT_CAPS.maxPossessAwardsPerBattlePerSpecies) return false;
      this.possessCounts.set(speciesId, count + 1);
      return true;
    }

    if (source === 'combat_use') {
      const count = this.combatUseCounts.get(speciesId) ?? 0;
      if (count >= ANTI_EXPLOIT_CAPS.maxCombatUseAwardsPerBattlePerSpecies) return false;
      this.combatUseCounts.set(speciesId, count + 1);
      return true;
    }

    if (source === 'species_skill') {
      const count = this.skillUseCounts.get(speciesId) ?? 0;
      if (count >= ANTI_EXPLOIT_CAPS.maxSkillAwardsPerBattlePerSpecies) return false;
      this.skillUseCounts.set(speciesId, count + 1);
      return true;
    }

    if (source === 'enemy_defeat') {
      if (enemyUid && this.defeatedEnemyUids.has(enemyUid)) return false;
      if (enemyUid) this.defeatedEnemyUids.add(enemyUid);
      return true;
    }

    return true;
  }
}

/**
 * Adds Mastery EXP to a species entry in-place and unlocks any reached milestones.
 */
export function grantSpeciesMasteryExp(entry, speciesId, amount) {
  const gained = Math.max(0, Math.floor(amount));
  if (!entry || gained <= 0 || entry.level >= MAX_MASTERY_LEVEL) {
    return {
      gainedExp: 0,
      levelsGained: 0,
      newLevel: entry?.level ?? 0,
      newlyUnlocked: [],
      messages: []
    };
  }

  entry.exp += gained;
  let levelsGained = 0;
  const newlyUnlocked = [];
  const messages = [];
  const milestones = getMasteryMilestones(speciesId);

  while (entry.level < MAX_MASTERY_LEVEL && entry.exp >= getMasteryExpForNextLevel(entry.level)) {
    entry.exp -= getMasteryExpForNextLevel(entry.level);
    entry.level += 1;
    levelsGained += 1;
    messages.push(`${speciesId.toUpperCase()} Mastery reached Lv.${entry.level}!`);

    for (const m of milestones) {
      if (m.level <= entry.level && !entry.unlockedRewards.includes(m.id)) {
        entry.unlockedRewards.push(m.id);
        newlyUnlocked.push(m);
        messages.push(`Mastery Unlock: ${m.name}!`);
      }
    }
  }

  if (entry.level >= MAX_MASTERY_LEVEL) {
    entry.exp = 0;
  }

  return {
    gainedExp: gained,
    levelsGained,
    newLevel: entry.level,
    newlyUnlocked,
    messages
  };
}

/**
 * Aggregates all unlocked Mastery bonuses for a given species.
 */
export function getMasteryBonuses(speciesId, masteryEntry) {
  const result = {
    level: masteryEntry?.level ?? 0,
    statBonus: { hp: 0, atk: 0, def: 0, spd: 0, int: 0, luk: 0 },
    passives: [],
    possessionCostReduction: 0,
    unlockedSkills: []
  };

  if (!masteryEntry || masteryEntry.level <= 0) return result;

  const milestones = getMasteryMilestones(speciesId);
  for (const m of milestones) {
    if (masteryEntry.level < m.level) continue;
    const eff = m.effect || {};
    if (eff.statBonus) {
      for (const [k, v] of Object.entries(eff.statBonus)) {
        result.statBonus[k] = (result.statBonus[k] ?? 0) + v;
      }
    }
    if (eff.passive) {
      result.passives.push({ ...eff.passive });
    }
    if (eff.possessionCostReduction) {
      result.possessionCostReduction += eff.possessionCostReduction;
    }
    if (eff.skillId) {
      result.unlockedSkills.push(eff.skillId);
    }
  }

  return result;
}
