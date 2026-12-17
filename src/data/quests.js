export const QUESTS = [
  {
    id: 'quest_wolf_fangs',
    title: 'Timberline Bounty',
    giver: 'Captain Vael',
    description: 'Bring Wolf Fangs from the Forgotten Woods to keep the road safe.',
    requirements: [{ materialId: 'wolf_fang', count: 2 }],
    rewards: {
      gold: 45,
      soulExp: 20,
      soulEssence: 15
    }
  },
  {
    id: 'quest_slime_gel',
    title: 'Bog Alchemist',
    giver: 'Herbalist Mira',
    description: 'Collect Slime Gel from forest slimes to brew lantern oil.',
    requirements: [{ materialId: 'slime_gel', count: 2 }],
    rewards: {
      gold: 45,
      soulExp: 20,
      soulEssence: 15
    }
  },
  {
    id: 'quest_bone_shards',
    title: 'Ruins Clearance',
    giver: 'Warden Kael',
    description: 'Deliver Bone Shards from the Withered Ruins sentinels.',
    requirements: [{ materialId: 'bone_shard', count: 2 }],
    rewards: {
      gold: 65,
      soulExp: 30,
      soulEssence: 22
    }
  },
  {
    id: 'quest_mixed_tribute',
    title: 'Dawnwatch Provisions',
    giver: 'Town Council',
    description: 'Supply both Wolf Fang and Slime Gel to fortify Dawnwatch.',
    requirements: [
      { materialId: 'wolf_fang', count: 1 },
      { materialId: 'slime_gel', count: 1 }
    ],
    rewards: {
      gold: 60,
      soulExp: 25,
      soulEssence: 20
    }
  }
];

export function getQuestById(id) {
  return QUESTS.find((q) => q.id === id) || null;
}
