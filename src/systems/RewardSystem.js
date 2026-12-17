import { calculateDungeonProgressExp } from './LevelSystem.js';

export function generateBattleReward(roomType = 'combat', floor = 1) {
  const baseEssence = roomType === 'boss' ? 45 : roomType === 'elite' ? 25 : 15;
  const essence = baseEssence + (floor - 1) * 5;
  const energyRestore = roomType === 'boss' ? 40 : roomType === 'elite' ? 30 : 22;
  const soulHeal = roomType === 'boss' ? 20 : roomType === 'elite' ? 14 : 10;
  // Active possessed form recovers a modest 18% of its max HP after winning a battle
  const formHealRatio = roomType === 'boss' ? 0.3 : 0.18;
  const soulExp = calculateDungeonProgressExp(roomType, floor) + (roomType === 'boss' ? 25 : 15);
  const formExp = roomType === 'boss' ? 35 : roomType === 'elite' ? 24 : 18;

  const itemDrop =
    roomType === 'boss' || roomType === 'elite'
      ? { id: 'soul_shard', count: 1 }
      : { id: 'forest_herb', count: 1 };

  return {
    essence,
    energyRestore,
    soulHeal,
    formHealRatio,
    soulExp,
    formExp,
    itemDrop
  };
}
