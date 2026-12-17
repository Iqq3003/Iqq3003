export const STATUS_POINTS_PER_SOUL_LEVEL = 3;

export function getSoulExpForNextLevel(level = 1) {
  return Math.round(30 * Math.pow(1.45, Math.max(0, level - 1)));
}

export function getMonsterExpForNextLevel(level = 1) {
  return Math.round(25 * Math.pow(1.4, Math.max(0, level - 1)));
}

export function calculateEnemyExpReward(enemy) {
  if (!enemy) return 12;
  if (enemy.isBoss) return 45;
  if (enemy.isElite) return 26;
  return 16;
}

export function calculateDungeonProgressExp(roomType = 'combat', floor = 1) {
  const base = roomType === 'boss' ? 30 : roomType === 'elite' ? 18 : 10;
  return base + (floor - 1) * 4;
}

/**
 * Awards EXP to Soul and handles multi-level ups and Status Point rewards.
 */
export function grantSoulExp(soul, amount) {
  const gained = Math.max(0, Math.floor(amount));
  if (gained <= 0) {
    return { gainedExp: 0, levelsGained: 0, newLevel: soul.level, pointsAwarded: 0, messages: [] };
  }

  soul.exp += gained;
  let levelsGained = 0;
  let pointsAwarded = 0;
  const messages = [];

  while (soul.exp >= getSoulExpForNextLevel(soul.level)) {
    soul.exp -= getSoulExpForNextLevel(soul.level);
    soul.level += 1;
    soul.statusPoints += STATUS_POINTS_PER_SOUL_LEVEL;
    levelsGained += 1;
    pointsAwarded += STATUS_POINTS_PER_SOUL_LEVEL;
    messages.push(`Soul reached Lv.${soul.level}! (+${STATUS_POINTS_PER_SOUL_LEVEL} Status Points)`);
  }

  return {
    gainedExp: gained,
    levelsGained,
    newLevel: soul.level,
    pointsAwarded,
    messages
  };
}

/**
 * Awards EXP to a possessed Monster form, handling level-ups and level-gated skill/passive unlocks.
 * Does NOT auto-restore current HP.
 */
export function grantMonsterExp(monster, amount) {
  const gained = Math.max(0, Math.floor(amount));
  if (!monster || monster.isSoul || gained <= 0) {
    return {
      gainedExp: 0,
      levelsGained: 0,
      newLevel: monster?.level ?? 1,
      unlockedSkills: [],
      unlockedPassives: [],
      messages: []
    };
  }

  monster.exp += gained;
  let levelsGained = 0;
  const unlockedSkills = [];
  const unlockedPassives = [];
  const messages = [];

  while (monster.exp >= getMonsterExpForNextLevel(monster.level)) {
    monster.exp -= getMonsterExpForNextLevel(monster.level);
    monster.level += 1;
    levelsGained += 1;
    messages.push(`${monster.name} Form reached Lv.${monster.level}! Stats increased!`);

    const unlocks = monster.definition?.levelUnlocks ?? [];
    for (const unlock of unlocks) {
      if (unlock.level === monster.level) {
        if (unlock.skillId && !monster.skills.includes(unlock.skillId)) {
          monster.skills.push(unlock.skillId);
          unlockedSkills.push(unlock.skillId);
          messages.push(`${monster.name} unlocked skill: ${unlock.label ?? unlock.skillId}!`);
        }
        if (unlock.passive && !monster.passives.some((p) => p.id === unlock.passive.id)) {
          monster.passives.push({ ...unlock.passive });
          unlockedPassives.push(unlock.passive);
          messages.push(`${monster.name} unlocked passive: ${unlock.passive.name}!`);
        }
      }
    }
  }

  return {
    gainedExp: gained,
    levelsGained,
    newLevel: monster.level,
    unlockedSkills,
    unlockedPassives,
    messages
  };
}
