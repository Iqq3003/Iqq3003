export const SKILLS = {
  // Soul Abilities
  soul_strike: {
    id: 'soul_strike',
    name: 'Soul Strike',
    description: 'Channel ghostly energy into a focused spectral bolt.',
    element: 'Soul',
    type: 'attack',
    scaling: 'int',
    target: 'enemy',
    multiplier: 1.25,
    energyCost: 8,
    critBonus: 0.08
  },
  soul_recovery: {
    id: 'soul_recovery',
    name: 'Soul Recovery',
    description: 'Mend the active vessel using Soul INT, restoring HP.',
    element: 'Soul',
    type: 'heal',
    scaling: 'int',
    target: 'self',
    healPercent: 0.28,
    energyCost: 12
  },

  // Wolf Skills
  bite: {
    id: 'bite',
    name: 'Bite',
    description: 'Ferocious fang lunge with reliable physical damage.',
    element: 'Nature',
    type: 'attack',
    scaling: 'atk',
    target: 'enemy',
    multiplier: 1.2,
    energyCost: 5,
    critBonus: 0.05
  },
  quick_dash: {
    id: 'quick_dash',
    name: 'Quick Dash',
    description: 'Fast strike that grants Haste (+3 SPD for 2 turns) and higher crit chance.',
    element: 'Nature',
    type: 'attack',
    scaling: 'atk',
    target: 'enemy',
    multiplier: 1.3,
    energyCost: 12,
    critBonus: 0.2,
    selfStatusEffect: {
      id: 'haste',
      name: 'Haste',
      turns: 2,
      spdBonus: 3,
      chance: 0.8
    }
  },
  feral_rend: {
    id: 'feral_rend',
    name: 'Feral Rend',
    description: 'Lv.3 Wolf skill: Savage claw combo that shreds defense.',
    element: 'Nature',
    type: 'attack',
    scaling: 'atk',
    target: 'enemy',
    multiplier: 1.6,
    energyCost: 16,
    critBonus: 0.2,
    statusEffect: {
      id: 'weakened',
      name: 'Weakened',
      turns: 2,
      defReduction: 0.25,
      chance: 0.85
    }
  },

  // Slime Skills
  absorb: {
    id: 'absorb',
    name: 'Absorb',
    description: 'Draw ambient moisture to restore a moderate amount of HP (scales with INT).',
    element: 'Water',
    type: 'heal',
    scaling: 'int',
    target: 'self',
    healPercent: 0.22,
    energyCost: 12
  },
  acid_splash: {
    id: 'acid_splash',
    name: 'Acid Splash',
    description: 'Corrosive INT attack with a chance to apply Poison (3 dmg/turn).',
    element: 'Water',
    type: 'attack',
    scaling: 'int',
    target: 'enemy',
    multiplier: 1.2,
    energyCost: 10,
    statusEffect: {
      id: 'poison',
      name: 'Poison',
      turns: 3,
      damagePerTurn: 3,
      chance: 0.65
    }
  },
  venom_burst: {
    id: 'venom_burst',
    name: 'Venom Burst',
    description: 'Lv.3 Slime skill: Concentrated toxic blast with potent Poison.',
    element: 'Water',
    type: 'attack',
    scaling: 'int',
    target: 'enemy',
    multiplier: 1.5,
    energyCost: 14,
    statusEffect: {
      id: 'poison',
      name: 'Poison',
      turns: 3,
      damagePerTurn: 10,
      chance: 1.0
    }
  },

  // Skeleton Skills
  bone_slash: {
    id: 'bone_slash',
    name: 'Bone Slash',
    description: 'Heavy cursed blade cleave with armor-piercing force.',
    element: 'Spirit',
    type: 'attack',
    scaling: 'atk',
    target: 'enemy',
    multiplier: 1.35,
    energyCost: 8,
    critBonus: 0.1
  },
  counter: {
    id: 'counter',
    name: 'Counter',
    description: 'Brace for impact: halve incoming damage and retaliate when struck.',
    element: 'Spirit',
    type: 'buff',
    scaling: 'def',
    target: 'self',
    energyCost: 10,
    statusEffect: {
      id: 'counter_stance',
      name: 'Counter',
      turns: 2,
      chance: 1.0
    }
  },
  soul_cleave: {
    id: 'soul_cleave',
    name: 'Soul Cleave',
    description: 'Lv.3 Skeleton skill: Spirit-charged strike scaling with INT & ATK.',
    element: 'Spirit',
    type: 'attack',
    scaling: 'int',
    target: 'enemy',
    multiplier: 1.6,
    energyCost: 14,
    critBonus: 0.15
  },

  // Boss / Elite Skill
  dread_howl: {
    id: 'dread_howl',
    name: 'Dread Howl',
    description: 'Chilling roar that weakens target defense and strikes with spirit force.',
    element: 'Spirit',
    type: 'attack',
    scaling: 'int',
    target: 'enemy',
    multiplier: 1.4,
    energyCost: 12,
    statusEffect: {
      id: 'weakened',
      name: 'Weakened',
      turns: 2,
      defReduction: 0.25,
      chance: 0.75
    }
  },

  // Lv.10 Mastery Unique Species Abilities
  phantom_fang: {
    id: 'phantom_fang',
    name: 'Phantom Fang',
    description: 'Mastery Lv.10 Wolf skill: Spectral blitz with lethal crit power.',
    element: 'Nature',
    type: 'attack',
    scaling: 'atk',
    target: 'enemy',
    multiplier: 1.9,
    energyCost: 16,
    critBonus: 0.35
  },
  abyssal_deluge: {
    id: 'abyssal_deluge',
    name: 'Abyssal Deluge',
    description: 'Mastery Lv.10 Slime skill: Overwhelming acid tide inflicting heavy Poison.',
    element: 'Water',
    type: 'attack',
    scaling: 'int',
    target: 'enemy',
    multiplier: 1.8,
    energyCost: 16,
    statusEffect: {
      id: 'poison',
      name: 'Poison',
      turns: 4,
      damagePerTurn: 12,
      chance: 1.0
    }
  },
  reapers_verdict: {
    id: 'reapers_verdict',
    name: "Reaper's Verdict",
    description: 'Mastery Lv.10 Skeleton skill: Cursed execution strike scaling with ATK.',
    element: 'Spirit',
    type: 'attack',
    scaling: 'atk',
    target: 'enemy',
    multiplier: 1.95,
    energyCost: 16,
    critBonus: 0.2
  },
  eclipse_howl: {
    id: 'eclipse_howl',
    name: 'Eclipse Howl',
    description: 'Mastery Lv.10 Direwolf skill: Cataclysmic spirit roar shattering defenses.',
    element: 'Spirit',
    type: 'attack',
    scaling: 'int',
    target: 'enemy',
    multiplier: 2.0,
    energyCost: 18,
    critBonus: 0.2,
    statusEffect: {
      id: 'weakened',
      name: 'Weakened',
      turns: 3,
      defReduction: 0.35,
      chance: 1.0
    }
  },

  // Fatehowl (Werewolf Adventurer) Skills
  howling_claw: {
    id: 'howling_claw',
    name: 'Howling Claw',
    description: 'Powerful twin-claw slash honed by a seasoned werewolf adventurer.',
    element: 'Spirit',
    type: 'attack',
    scaling: 'atk',
    target: 'enemy',
    multiplier: 1.4,
    energyCost: 10,
    critBonus: 0.15
  },
  lunar_rush: {
    id: 'lunar_rush',
    name: 'Lunar Rush',
    description: 'Ferocious dash strike that grants Haste (+3 SPD for 2 turns).',
    element: 'Spirit',
    type: 'attack',
    scaling: 'atk',
    target: 'enemy',
    multiplier: 1.35,
    energyCost: 12,
    critBonus: 0.18,
    selfStatusEffect: {
      id: 'haste',
      name: 'Haste',
      turns: 2,
      spdBonus: 3,
      chance: 0.9
    }
  },
  fatehowl_fang: {
    id: 'fatehowl_fang',
    name: 'Fatehowl Fang',
    description: 'Mastery Lv.10 Fatehowl skill: Unleash full spirit-wolf fury.',
    element: 'Spirit',
    type: 'attack',
    scaling: 'atk',
    target: 'enemy',
    multiplier: 1.95,
    energyCost: 16,
    critBonus: 0.3
  }
};

export function getSkillById(skillId) {
  return SKILLS[skillId] || null;
}
