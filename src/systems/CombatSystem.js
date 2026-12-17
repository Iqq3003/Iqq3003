import { getElementMultiplier } from '../data/elements.js';
import { getSkillById } from '../data/skills.js';
import { COMBAT_BALANCE } from '../data/balance.js';

export const BASE_CRIT_CHANCE = COMBAT_BALANCE.baseCritChance;
export const CRIT_MULTIPLIER = COMBAT_BALANCE.critMultiplier;

function sumPassiveBonus(combatant, field) {
  const passives = typeof combatant.getAllPassives === 'function' ? combatant.getAllPassives() : [];
  return passives.reduce((acc, p) => acc + (p[field] ?? 0), 0);
}

/**
 * Core damage calculation driven by centralized COMBAT_BALANCE config:
 *   Base = max(1, Offense * offenseMultiplier - DEF * defenseMitigation) * SkillMultiplier
 * Adjusted by INT skill power, LUK critical chance, passive abilities,
 * elemental affinity, defending stance, and counter stance.
 */
export function calculateDamage(attacker, defender, options = {}) {
  const {
    multiplier = 1.0,
    element = attacker.element,
    critBonus = 0,
    scaling = 'atk',
    isSkill = false,
    rng = Math.random
  } = options;

  const atk = attacker.getEffectiveAtk();
  const intStat = typeof attacker.getEffectiveInt === 'function' ? attacker.getEffectiveInt() : atk;
  const lukStat = typeof attacker.getEffectiveLuk === 'function' ? attacker.getEffectiveLuk() : 3;
  const spdAttacker = typeof attacker.getEffectiveSpd === 'function' ? attacker.getEffectiveSpd() : attacker.spd;
  const spdDefender = typeof defender.getEffectiveSpd === 'function' ? defender.getEffectiveSpd() : defender.spd;
  const def = defender.getEffectiveDef();

  const offense = scaling === 'int' ? intStat : atk;
  const passiveSkillBonus = isSkill ? sumPassiveBonus(attacker, 'skillPowerBonus') : 0;
  const intSkillBoost = isSkill && scaling === 'atk' ? intStat * 0.01 : 0;
  const skillPowerMod = 1 + passiveSkillBonus + intSkillBoost;

  const rawCore = Math.max(
    1,
    offense * COMBAT_BALANCE.offenseMultiplier - def * COMBAT_BALANCE.defenseMitigation
  );
  const baseDamage = rawCore * multiplier * skillPowerMod;

  const elementMultiplier = getElementMultiplier(element, defender.element);
  const speedCritBonus = Math.max(0, (spdAttacker - spdDefender) * 0.008);
  const lukCritBonus = Math.max(0, lukStat * 0.008);
  const passiveCritBonus = sumPassiveBonus(attacker, 'critBonus');

  const critChance = Math.min(
    0.75,
    BASE_CRIT_CHANCE + critBonus + speedCritBonus + lukCritBonus + passiveCritBonus
  );
  const isCrit = rng() < critChance;
  const critMultiplier = isCrit ? CRIT_MULTIPLIER : 1.0;

  let defenseMultiplier = 1.0;
  if (defender.defending) {
    defenseMultiplier *= 0.5;
  }
  if (defender.hasStatus('counter_stance')) {
    defenseMultiplier *= 0.5;
  }

  const finalDamage = Math.max(
    1,
    Math.round(baseDamage * elementMultiplier * critMultiplier * defenseMultiplier)
  );

  return {
    damage: finalDamage,
    isCrit,
    critChance,
    elementMultiplier,
    wasMitigated: defenseMultiplier < 1.0
  };
}

/**
 * Executes a basic attack or skill from attacker to target.
 */
export function executeAction(attacker, target, action, rng = Math.random) {
  if (action.type === 'defend') {
    attacker.defending = true;
    return {
      actionType: 'defend',
      actor: attacker,
      messages: [`${attacker.name} braces for incoming attacks!`]
    };
  }

  if (action.type === 'attack') {
    const result = calculateDamage(attacker, target, {
      multiplier: 1.0,
      element: attacker.element,
      scaling: 'atk',
      isSkill: false,
      rng
    });
    const dealt = target.takeDamage(result.damage);
    const messages = [];
    let msg = `${attacker.name} attacks ${target.name} for ${dealt} dmg`;
    if (result.isCrit) msg += ' (CRIT!)';
    if (result.elementMultiplier > 1.05) msg += ' [Effective]';
    else if (result.elementMultiplier < 0.95) msg += ' [Resisted]';
    messages.push(`${msg}!`);

    const counterResult = handleCounterIfActive(attacker, target, rng);
    if (counterResult) {
      messages.push(...counterResult.messages);
    }

    return {
      actionType: 'attack',
      actor: attacker,
      target,
      damage: dealt,
      isCrit: result.isCrit,
      elementMultiplier: result.elementMultiplier,
      counterResult,
      messages
    };
  }

  if (action.type === 'skill') {
    const skill = getSkillById(action.skillId);
    if (!skill) {
      return {
        actionType: 'error',
        actor: attacker,
        messages: ['Unknown skill.']
      };
    }

    if (skill.type === 'heal') {
      const intStat = typeof attacker.getEffectiveInt === 'function' ? attacker.getEffectiveInt() : 5;
      const healBonus = 1 + sumPassiveBonus(attacker, 'healBonus');
      const rawHeal = (attacker.maxHp * (skill.healPercent ?? 0.25) + intStat * 0.75) * healBonus;
      const healAmount = Math.max(1, Math.round(rawHeal));
      const healed = attacker.heal(healAmount);
      return {
        actionType: 'heal',
        actor: attacker,
        target: attacker,
        skill,
        healed,
        messages: [`${attacker.name} uses ${skill.name} and restores ${healed} HP!`]
      };
    }

    if (skill.type === 'buff') {
      if (skill.statusEffect) {
        attacker.addStatus(skill.statusEffect);
      }
      return {
        actionType: 'buff',
        actor: attacker,
        target: attacker,
        skill,
        messages: [`${attacker.name} activates ${skill.name}!`]
      };
    }

    // Attack skill
    const result = calculateDamage(attacker, target, {
      multiplier: skill.multiplier ?? 1.0,
      element: skill.element ?? attacker.element,
      critBonus: skill.critBonus ?? 0,
      scaling: skill.scaling ?? 'atk',
      isSkill: true,
      rng
    });
    const dealt = target.takeDamage(result.damage);
    const messages = [];
    let msg = `${attacker.name} uses ${skill.name} on ${target.name} for ${dealt} dmg`;
    if (result.isCrit) msg += ' (CRIT!)';
    if (result.elementMultiplier > 1.05) msg += ' [Effective]';
    else if (result.elementMultiplier < 0.95) msg += ' [Resisted]';
    messages.push(`${msg}!`);

    // Optional self-buff (e.g., Quick Dash -> Haste)
    if (skill.selfStatusEffect && attacker.isAlive()) {
      const selfChance = skill.selfStatusEffect.chance ?? 1.0;
      if (rng() <= selfChance) {
        attacker.addStatus(skill.selfStatusEffect);
        messages.push(`${attacker.name} gains ${skill.selfStatusEffect.name}!`);
      }
    }

    let appliedStatus = null;
    if (skill.statusEffect && target.isAlive()) {
      const lukStat = typeof attacker.getEffectiveLuk === 'function' ? attacker.getEffectiveLuk() : 3;
      const chance = Math.min(1.0, (skill.statusEffect.chance ?? 1.0) + Math.max(0, (lukStat - 3) * 0.01));
      if (rng() <= chance) {
        target.addStatus(skill.statusEffect);
        appliedStatus = skill.statusEffect.name;
        messages.push(`${target.name} is afflicted with ${appliedStatus}!`);
      }
    }

    const counterResult = handleCounterIfActive(attacker, target, rng);
    if (counterResult) {
      messages.push(...counterResult.messages);
    }

    return {
      actionType: 'skill_attack',
      actor: attacker,
      target,
      skill,
      damage: dealt,
      isCrit: result.isCrit,
      elementMultiplier: result.elementMultiplier,
      appliedStatus,
      counterResult,
      messages
    };
  }

  return {
    actionType: 'noop',
    actor: attacker,
    messages: []
  };
}

function handleCounterIfActive(attacker, defender, rng) {
  if (!defender.isAlive() || !defender.hasStatus('counter_stance')) {
    return null;
  }
  const counterCalc = calculateDamage(defender, attacker, {
    multiplier: 0.8,
    element: defender.element,
    scaling: 'atk',
    isSkill: false,
    rng
  });
  const counterDmg = attacker.takeDamage(counterCalc.damage);
  return {
    damage: counterDmg,
    messages: [`${defender.name} counters ${attacker.name} for ${counterDmg} dmg!`]
  };
}

/**
 * Processes start-of-turn status effects (e.g., Poison) and decrements durations.
 */
export function processTurnStartStatuses(combatant) {
  combatant.defending = false;
  const messages = [];
  let poisonDamage = 0;

  const remaining = [];
  for (const status of combatant.statuses) {
    if (status.id === 'poison' && combatant.isAlive()) {
      const dmg = combatant.takeDamage(status.damagePerTurn ?? 3);
      poisonDamage += dmg;
      messages.push(`${combatant.name} suffers ${dmg} Poison damage!`);
    }

    const nextTurns = status.turns - 1;
    if (nextTurns > 0) {
      remaining.push({ ...status, turns: nextTurns });
    } else if (status.id === 'counter_stance') {
      messages.push(`${combatant.name}'s Counter stance fades.`);
    }
  }

  combatant.statuses = remaining;
  return { poisonDamage, messages };
}
