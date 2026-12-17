export const SOUL_UPGRADES = [
  {
    id: 'vitality',
    name: 'Soul Vitality',
    statKey: 'hp',
    statLabel: 'HP',
    description: 'Permanently increases Soul Max HP.',
    perLevel: 5,
    baseCost: 20,
    costScale: 1.45,
    maxLevel: 10
  },
  {
    id: 'strength',
    name: 'Soul Strength',
    statKey: 'atk',
    statLabel: 'ATK',
    description: 'Permanently increases Soul ATK.',
    perLevel: 2,
    baseCost: 20,
    costScale: 1.45,
    maxLevel: 10
  },
  {
    id: 'guard',
    name: 'Soul Guard',
    statKey: 'def',
    statLabel: 'DEF',
    description: 'Permanently increases Soul DEF.',
    perLevel: 2,
    baseCost: 20,
    costScale: 1.45,
    maxLevel: 10
  },
  {
    id: 'agility',
    name: 'Soul Agility',
    statKey: 'spd',
    statLabel: 'SPD',
    description: 'Permanently increases Soul SPD.',
    perLevel: 1,
    baseCost: 25,
    costScale: 1.5,
    maxLevel: 10
  },
  {
    id: 'wisdom',
    name: 'Soul Wisdom',
    statKey: 'int',
    statLabel: 'INT',
    description: 'Permanently increases Soul INT (skill power).',
    perLevel: 2,
    baseCost: 20,
    costScale: 1.45,
    maxLevel: 10
  },
  {
    id: 'fortune',
    name: 'Soul Fortune',
    statKey: 'luk',
    statLabel: 'LUK',
    description: 'Permanently increases Soul LUK (crit & luck).',
    perLevel: 2,
    baseCost: 20,
    costScale: 1.45,
    maxLevel: 10
  },
  {
    id: 'energy',
    name: 'Soul Energy',
    statKey: 'maxEnergy',
    statLabel: 'EN',
    description: '+6 Max Energy/Lv & -1 Possess cost every 2 Lvs.',
    perLevel: 6,
    baseCost: 25,
    costScale: 1.5,
    maxLevel: 10
  }
];

export function getSoulUpgradeDef(upgradeId) {
  return SOUL_UPGRADES.find((u) => u.id === upgradeId) || null;
}

export function getSoulUpgradeCost(upgradeDef, currentLevel = 0) {
  if (!upgradeDef) return Infinity;
  return Math.round(upgradeDef.baseCost * Math.pow(upgradeDef.costScale, Math.max(0, currentLevel)));
}

export function createDefaultSoulUpgradeLevels() {
  const levels = {};
  for (const u of SOUL_UPGRADES) {
    levels[u.id] = 0;
  }
  return levels;
}

/**
 * Computes permanent Soul stat bonuses from permanent Soul upgrade levels.
 */
export function computePermanentSoulBonuses(upgradeLevels = {}) {
  const bonuses = {
    hp: 0,
    atk: 0,
    def: 0,
    spd: 0,
    int: 0,
    luk: 0,
    maxEnergy: 0,
    possessionCostReduction: 0
  };

  for (const def of SOUL_UPGRADES) {
    const lvl = Math.max(0, Math.min(def.maxLevel, upgradeLevels[def.id] ?? 0));
    bonuses[def.statKey] += lvl * def.perLevel;
    if (def.id === 'energy') {
      bonuses.possessionCostReduction = Math.floor(lvl / 2);
    }
  }

  return bonuses;
}
