export const MATERIALS = {
  wolf_fang: {
    id: 'wolf_fang',
    name: 'Wolf Fang',
    description: 'Sharp fang shed by Cursed Forest wolves.',
    sellPrice: 8
  },
  slime_gel: {
    id: 'slime_gel',
    name: 'Slime Gel',
    description: 'Glowing corrosive ooze prized by alchemists.',
    sellPrice: 8
  },
  bone_shard: {
    id: 'bone_shard',
    name: 'Bone Shard',
    description: 'Rune-etched bone fragment from ruin sentinels.',
    sellPrice: 12
  }
};

export const MONSTER_MATERIAL_DROPS = {
  wolf: 'wolf_fang',
  slime: 'slime_gel',
  skeleton: 'bone_shard',
  dire_wolf: 'wolf_fang',
  fatehowl: 'wolf_fang'
};

export function getMaterialById(id) {
  return MATERIALS[id] || null;
}

export function getMaterialDropForMonster(monsterId) {
  return MONSTER_MATERIAL_DROPS[monsterId] || null;
}
