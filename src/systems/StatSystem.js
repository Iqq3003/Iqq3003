import { FUSION_CONFIG } from '../data/balance.js';

export const STAT_KEYS = ['hp', 'atk', 'def', 'spd', 'int', 'luk'];

export const STAT_LABELS = {
  hp: 'HP',
  atk: 'ATK',
  def: 'DEF',
  spd: 'SPD',
  int: 'INT',
  luk: 'LUK'
};

export const STAT_DESCRIPTIONS = {
  hp: 'Maximum health (+5 per pt)',
  atk: 'Physical attack power (+2 per pt)',
  def: 'Physical defense (+2 per pt)',
  spd: 'Turn order & speed (+1 per pt)',
  int: 'Skill & healing power (+2 per pt)',
  luk: 'Crit chance & possession luck (+2 per pt)'
};

export const UPGRADE_PER_POINT = {
  hp: 5,
  atk: 2,
  def: 2,
  spd: 1,
  int: 2,
  luk: 2
};

export const SOUL_PASSIVES = [
  {
    id: 'soul_resonance',
    name: 'Soul Resonance',
    description: '+6% Skill Power & +3% Crit Chance in Soul and all possessed forms.',
    skillPowerBonus: 0.06,
    critBonus: 0.03
  }
];

/**
 * Computes derived stats for the Soul:
 * Base Stats + Permanent Soul Upgrade Bonuses + Temporary Run Status Points
 */
export function getSoulDerivedStats(soul) {
  const base = soul.baseStats;
  const perm = soul.permanentBonuses ?? {};
  const pts = soul.allocatedPoints ?? {};
  return {
    maxHp: Math.max(1, Math.round(base.hp + (perm.hp ?? 0) + (pts.hp ?? 0) * UPGRADE_PER_POINT.hp)),
    atk: Math.max(1, Math.round(base.atk + (perm.atk ?? 0) + (pts.atk ?? 0) * UPGRADE_PER_POINT.atk)),
    def: Math.max(0, Math.round(base.def + (perm.def ?? 0) + (pts.def ?? 0) * UPGRADE_PER_POINT.def)),
    spd: Math.max(1, Math.round(base.spd + (perm.spd ?? 0) + (pts.spd ?? 0) * UPGRADE_PER_POINT.spd)),
    int: Math.max(1, Math.round(base.int + (perm.int ?? 0) + (pts.int ?? 0) * UPGRADE_PER_POINT.int)),
    luk: Math.max(0, Math.round(base.luk + (perm.luk ?? 0) + (pts.luk ?? 0) * UPGRADE_PER_POINT.luk))
  };
}

/**
 * Computes derived stats for a Monster from its base stats, temporary form level growth,
 * optional enemy statScale, and (for player-side possessed forms) permanent Mastery stat bonuses.
 */
export function getMonsterDerivedStats(monster) {
  const base = monster.baseStats;
  const growth = monster.growth ?? { hp: 5, atk: 2, def: 1, spd: 1, int: 1, luk: 1 };
  const lvlBonus = Math.max(0, (monster.level ?? 1) - 1);
  const scale = monster.statScale ?? 1.0;
  const masteryBonus = monster.isPlayerSide ? (monster.masteryBonuses?.statBonus ?? {}) : {};

  return {
    maxHp: Math.max(1, Math.round((base.hp + lvlBonus * (growth.hp ?? 0)) * scale) + (masteryBonus.hp ?? 0)),
    atk: Math.max(1, Math.round((base.atk + lvlBonus * (growth.atk ?? 0)) * scale) + (masteryBonus.atk ?? 0)),
    def: Math.max(0, Math.round((base.def + lvlBonus * (growth.def ?? 0)) * scale) + (masteryBonus.def ?? 0)),
    spd: Math.max(1, Math.round((base.spd + lvlBonus * (growth.spd ?? 0)) * scale) + (masteryBonus.spd ?? 0)),
    int: Math.max(1, Math.round((base.int + lvlBonus * (growth.int ?? 0)) * scale) + (masteryBonus.int ?? 0)),
    luk: Math.max(0, Math.round((base.luk + lvlBonus * (growth.luk ?? 0)) * scale) + (masteryBonus.luk ?? 0))
  };
}

/**
 * Dynamically fuses Monster derived stats + Soul derived stats * fusionCoefficient.
 * Default: Final Stat = Math.round(Monster Stat + Soul Stat * 0.5)
 * Never mutates original Soul or Monster base stats.
 */
export function getFusedStats(soul, monster, soulCoefficient = FUSION_CONFIG.soulCoefficient) {
  const s = getSoulDerivedStats(soul);
  const m = getMonsterDerivedStats(monster);
  return {
    maxHp: Math.max(1, Math.round(m.maxHp + s.maxHp * soulCoefficient)),
    atk: Math.max(1, Math.round(m.atk + s.atk * soulCoefficient)),
    def: Math.max(0, Math.round(m.def + s.def * soulCoefficient)),
    spd: Math.max(1, Math.round(m.spd + s.spd * soulCoefficient)),
    int: Math.max(1, Math.round(m.int + s.int * soulCoefficient)),
    luk: Math.max(0, Math.round(m.luk + s.luk * soulCoefficient))
  };
}

/**
 * Resolves horizontal sprite flip so player-side sprites face right (toward enemies)
 * and enemy-side sprites face left (toward the player), while UI icons are never flipped.
 */
export function resolveSpriteFlipX(defaultFacing = 'left', side = 'player') {
  if (side === 'ui') return false;
  if (side === 'player') {
    return defaultFacing === 'left';
  }
  if (side === 'enemy') {
    return defaultFacing === 'right';
  }
  return false;
}
