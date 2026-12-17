export const ESSENCE_RATES = {
  perRoomCleared: 6,
  perEnemyDefeated: 4,
  perMonsterPossessed: 10,
  perEliteDefeated: 12,
  perBossDefeated: 25,
  perFloorBonus: 15
};

/**
 * Calculates permanent Soul Essence awarded at the end of a Dungeon Run.
 */
export function calculateRunSoulEssence(stats = {}) {
  const roomsCleared = Math.max(0, stats.roomsCleared ?? 0);
  const enemiesDefeated = Math.max(0, stats.enemiesDefeated ?? 0);
  const monstersPossessed = Math.max(0, stats.monstersPossessed ?? 0);
  const elitesDefeated = Math.max(0, stats.elitesDefeated ?? 0);
  const bossesDefeated = Math.max(0, stats.bossesDefeated ?? 0);
  const floorReached = Math.max(1, stats.floor ?? 1);

  const breakdown = {
    rooms: roomsCleared * ESSENCE_RATES.perRoomCleared,
    enemies: enemiesDefeated * ESSENCE_RATES.perEnemyDefeated,
    possessions: monstersPossessed * ESSENCE_RATES.perMonsterPossessed,
    elites: elitesDefeated * ESSENCE_RATES.perEliteDefeated,
    bosses: bossesDefeated * ESSENCE_RATES.perBossDefeated,
    floorBonus: (floorReached - 1) * ESSENCE_RATES.perFloorBonus
  };

  const total =
    breakdown.rooms +
    breakdown.enemies +
    breakdown.possessions +
    breakdown.elites +
    breakdown.bosses +
    breakdown.floorBonus;

  return {
    total,
    breakdown
  };
}
