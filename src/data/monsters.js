export const MONSTERS = {
  wolf: {
    id: 'wolf',
    name: 'Wolf',
    description: 'A swift shadow-furred predator prowling the Cursed Forest. Fragile, yet lethal.',
    element: 'Nature',
    role: 'Beginner DPS',
    rarity: 'Common',
    stats: {
      hp: 45,
      atk: 9,
      def: 4,
      spd: 10,
      int: 3,
      luk: 5
    },
    growth: {
      hp: 5,
      atk: 2,
      def: 1,
      spd: 1,
      int: 1,
      luk: 1
    },
    skills: ['bite', 'quick_dash'],
    passives: [
      {
        id: 'pack_hunter',
        name: 'Pack Hunter',
        description: '+5% Crit Chance on physical strikes.',
        critBonus: 0.05
      }
    ],
    levelUnlocks: [
      {
        level: 2,
        passive: {
          id: 'predator_instinct',
          name: 'Predator Instinct',
          description: '+8% Skill Power on Nature attacks.',
          skillPowerBonus: 0.08
        }
      },
      {
        level: 3,
        skillId: 'feral_rend',
        label: 'Feral Rend'
      }
    ],
    possession: {
      eligible: true,
      maxHpRatio: 0.45,
      energyCost: 20,
      baseChance: 0.92,
      resistBonus: 0,
      failurePenalty: {
        soulDamage: 3,
        message: 'The Wolf snarls and tears free from your tether!'
      },
      conditionText: 'Target HP <= 45%'
    },
    sprite: {
      key: 'monster_wolf',
      idleAnim: 'wolf_idle',
      defaultFacing: 'left',
      scale: 2
    },
    evolution: {
      canEvolve: true,
      nextFormId: 'dire_wolf',
      requirement: 'Reach Lv.5 in Wolf form'
    }
  },

  slime: {
    id: 'slime',
    name: 'Slime',
    description: 'An ancient bog ooze saturated with toxic mana. Endures punishment and corrodes foes.',
    element: 'Water',
    role: 'Beginner Survival',
    rarity: 'Common',
    stats: {
      hp: 65,
      atk: 5,
      def: 8,
      spd: 4,
      int: 8,
      luk: 3
    },
    growth: {
      hp: 6,
      atk: 1,
      def: 2,
      spd: 1,
      int: 2,
      luk: 1
    },
    skills: ['absorb', 'acid_splash'],
    passives: [
      {
        id: 'ooze_membrane',
        name: 'Ooze Membrane',
        description: '+8% healing effectiveness.',
        healBonus: 0.08
      }
    ],
    levelUnlocks: [
      {
        level: 2,
        passive: {
          id: 'toxic_shell',
          name: 'Toxic Shell',
          description: '+10% Skill Power on corrosive attacks.',
          skillPowerBonus: 0.1
        }
      },
      {
        level: 3,
        skillId: 'venom_burst',
        label: 'Venom Burst'
      }
    ],
    possession: {
      eligible: true,
      maxHpRatio: 0.5,
      energyCost: 18,
      baseChance: 0.94,
      resistBonus: 0,
      failurePenalty: {
        soulDamage: 2,
        message: 'The Slime dissolves your spectral grip with caustic gel!'
      },
      conditionText: 'Target HP <= 50%'
    },
    sprite: {
      key: 'monster_slime',
      idleAnim: 'slime_idle',
      defaultFacing: 'left',
      scale: 2
    },
    evolution: {
      canEvolve: false,
      nextFormId: null,
      requirement: null
    }
  },

  skeleton: {
    id: 'skeleton',
    name: 'Skeleton',
    description: 'A bound sentinel of forgotten ruins. Disciplined in blade and shield.',
    element: 'Spirit',
    role: 'Intermediate Balanced',
    rarity: 'Uncommon',
    stats: {
      hp: 55,
      atk: 7,
      def: 7,
      spd: 6,
      int: 5,
      luk: 4
    },
    growth: {
      hp: 5,
      atk: 2,
      def: 1,
      spd: 1,
      int: 1,
      luk: 1
    },
    skills: ['bone_slash', 'counter'],
    passives: [
      {
        id: 'iron_guard',
        name: 'Iron Guard',
        description: 'Sturdy martial form with balanced Spirit resonance.',
        skillPowerBonus: 0.04
      }
    ],
    levelUnlocks: [
      {
        level: 2,
        passive: {
          id: 'undying_guard',
          name: 'Undying Guard',
          description: '+5% Crit Chance and +5% Skill Power.',
          critBonus: 0.05,
          skillPowerBonus: 0.05
        }
      },
      {
        level: 3,
        skillId: 'soul_cleave',
        label: 'Soul Cleave'
      }
    ],
    possession: {
      eligible: true,
      maxHpRatio: 0.35,
      energyCost: 24,
      baseChance: 0.85,
      resistBonus: 0.05,
      failurePenalty: {
        soulDamage: 5,
        message: 'Ancient runes on the Skeleton reject your Soul!'
      },
      conditionText: 'Target HP <= 35%'
    },
    sprite: {
      key: 'monster_skeleton',
      idleAnim: 'skeleton_idle',
      defaultFacing: 'left',
      scale: 2
    },
    evolution: {
      canEvolve: false,
      nextFormId: null,
      requirement: null
    }
  },

  dire_wolf: {
    id: 'dire_wolf',
    name: 'Alpha Direwolf',
    description: 'Cursed apex beast of the ruins. Shifts through lethal phases as its fury builds.',
    element: 'Spirit',
    role: 'Boss / Apex',
    rarity: 'Boss',
    isBoss: true,
    stats: {
      hp: 200,
      atk: 14,
      def: 7,
      spd: 9,
      int: 12,
      luk: 6
    },
    growth: {
      hp: 8,
      atk: 2,
      def: 1,
      spd: 1,
      int: 2,
      luk: 1
    },
    skills: ['bite', 'quick_dash', 'dread_howl'],
    passives: [
      {
        id: 'apex_aura',
        name: 'Apex Aura',
        description: '+8% Crit Chance & +8% Skill Power.',
        critBonus: 0.08,
        skillPowerBonus: 0.08
      }
    ],
    levelUnlocks: [
      {
        level: 2,
        passive: {
          id: 'apex_fury',
          name: 'Apex Fury',
          description: '+10% Skill Power on all attacks.',
          skillPowerBonus: 0.1
        }
      }
    ],
    possession: {
      eligible: true,
      maxHpRatio: 0.2,
      energyCost: 35,
      baseChance: 0.72,
      resistBonus: 0.1,
      failurePenalty: {
        soulDamage: 8,
        message: 'The Alpha Direwolf lets out a soul-shattering howl!'
      },
      conditionText: 'Boss: Target HP <= 20%'
    },
    sprite: {
      key: 'monster_dire_wolf',
      idleAnim: 'dire_wolf_idle',
      defaultFacing: 'left',
      scale: 2.3
    },
    evolution: {
      canEvolve: false,
      nextFormId: null,
      requirement: null
    }
  },

  fatehowl: {
    id: 'fatehowl',
    name: 'Fatehowl',
    originalIdentity: 'Fatehowl',
    title: 'Werewolf Adventurer',
    description:
      'A seasoned grey-and-cream werewolf adventurer with bright teal eyes. Disciplined in claw, guard, and counter.',
    element: 'Spirit',
    role: 'Physical DPS / Balanced',
    rarity: 'Story Boss',
    isBoss: true,
    isStoryBoss: true,
    stats: {
      hp: 72,
      atk: 11,
      def: 8,
      spd: 9,
      int: 6,
      luk: 6
    },
    growth: {
      hp: 7,
      atk: 2,
      def: 2,
      spd: 1,
      int: 1,
      luk: 1
    },
    skills: ['howling_claw', 'lunar_rush', 'counter'],
    passives: [
      {
        id: 'adventurer_resolve',
        name: "Adventurer's Resolve",
        description: '+6% Crit Chance & +6% Skill Power in Fatehowl form.',
        critBonus: 0.06,
        skillPowerBonus: 0.06
      }
    ],
    levelUnlocks: [
      {
        level: 2,
        passive: {
          id: 'moonlit_instinct',
          name: 'Moonlit Instinct',
          description: '+8% Skill Power on all attacks.',
          skillPowerBonus: 0.08
        }
      }
    ],
    possession: {
      eligible: true,
      maxHpRatio: 0.25,
      energyCost: 25,
      baseChance: 0.9,
      resistBonus: 0,
      failurePenalty: {
        soulDamage: 5,
        message: 'Fatehowl braces his stance and shakes off your Soul!'
      },
      conditionText: 'Story Boss: Target HP <= 25%'
    },
    sprite: {
      key: 'monster_fatehowl',
      idleAnim: 'fatehowl_idle',
      defaultFacing: 'left',
      scale: 2
    },
    evolution: {
      canEvolve: false,
      nextFormId: null,
      requirement: null
    }
  }
};

export function getMonsterDefinition(monsterId) {
  return MONSTERS[monsterId] || null;
}

export function getAllMonsterDefinitions() {
  return Object.values(MONSTERS);
}
