/**
 * Centralized Game Balance Configuration for MONSTER SOUL.
 * All Soul, Fusion, Combat, Floor, and Recovery tuning lives here.
 */

export const SOUL_BASE_STATS = {
  hp: 40,
  atk: 5,
  def: 4,
  spd: 6,
  int: 5,
  luk: 3,
  maxEnergy: 100,
  startingEnergy: 100
};

export const FUSION_CONFIG = {
  // Final Stat = Math.round(Monster Stat + Soul Stat * soulCoefficient)
  soulCoefficient: 0.5
};

export const COMBAT_BALANCE = {
  offenseMultiplier: 1.5,
  defenseMitigation: 0.75,
  baseCritChance: 0.06,
  critMultiplier: 1.5,
  basicAttackEnergyGain: 8,
  defendEnergyGain: 16
};

export const FLOOR_DEFINITIONS = {
  1: {
    floor: 1,
    name: 'Forgotten Woods',
    difficulty: 'Very Easy',
    description: 'Learn combat, possess your first Wolf or Slime, and explore safely.',
    hpScale: 1.0,
    atkScale: 1.0,
    defScale: 1.0,
    allowElites: false,
    allowBoss: false,
    enemyTemplates: {
      weak_wolf: {
        monsterId: 'wolf',
        name: 'Young Wolf',
        roleTag: 'Fast',
        stats: { hp: 22, atk: 5, def: 2, spd: 7, int: 2, luk: 3 },
        skills: ['bite']
      },
      weak_slime: {
        monsterId: 'slime',
        name: 'Forest Slime',
        roleTag: 'Defensive',
        stats: { hp: 26, atk: 4, def: 3, spd: 3, int: 4, luk: 2 },
        skills: ['acid_splash']
      },
      timid_wolf: {
        monsterId: 'wolf',
        name: 'Stray Pup',
        roleTag: 'Weak',
        stats: { hp: 20, atk: 4, def: 2, spd: 5, int: 2, luk: 2 },
        skills: ['bite']
      }
    }
  },
  2: {
    floor: 2,
    name: 'Withered Ruins',
    difficulty: 'Easy',
    description: 'Enemies begin using special skills and status effects.',
    hpScale: 1.12,
    atkScale: 1.08,
    defScale: 1.05,
    allowElites: false,
    allowBoss: false,
    enemyTemplates: {
      ruins_wolf: {
        monsterId: 'wolf',
        name: 'Ruins Wolf',
        roleTag: 'Fast',
        stats: { hp: 34, atk: 7, def: 3, spd: 9, int: 3, luk: 4 },
        skills: ['bite', 'quick_dash']
      },
      mire_slime: {
        monsterId: 'slime',
        name: 'Mire Slime',
        roleTag: 'Defensive',
        stats: { hp: 38, atk: 6, def: 4, spd: 4, int: 6, luk: 3 },
        skills: ['absorb', 'acid_splash']
      },
      ruins_skeleton: {
        monsterId: 'skeleton',
        name: 'Risen Skeleton',
        roleTag: 'Special',
        stats: { hp: 36, atk: 7, def: 4, spd: 6, int: 4, luk: 3 },
        skills: ['bone_slash', 'counter']
      }
    }
  },
  3: {
    floor: 3,
    name: 'Corrupted Hollow',
    difficulty: 'Normal',
    description: 'Mixed-role pairs test buffs, debuffs, and form switching.',
    hpScale: 1.25,
    atkScale: 1.16,
    defScale: 1.1,
    allowElites: false,
    allowBoss: false,
    enemyTemplates: {
      hollow_wolf: {
        monsterId: 'wolf',
        name: 'Shadow Wolf',
        roleTag: 'Fast',
        stats: { hp: 40, atk: 9, def: 4, spd: 11, int: 4, luk: 5 },
        skills: ['bite', 'quick_dash']
      },
      toxic_slime: {
        monsterId: 'slime',
        name: 'Venom Slime',
        roleTag: 'Defensive',
        stats: { hp: 48, atk: 8, def: 5, spd: 5, int: 8, luk: 3 },
        skills: ['absorb', 'acid_splash']
      },
      hollow_skeleton: {
        monsterId: 'skeleton',
        name: 'Hollow Guard',
        roleTag: 'Special',
        stats: { hp: 45, atk: 9, def: 5, spd: 7, int: 6, luk: 4 },
        skills: ['bone_slash', 'counter']
      }
    }
  },
  4: {
    floor: 4,
    name: 'Soulbound Altar',
    difficulty: 'Hard',
    description: 'Cursed Elites and tactical duos demand strong form synergy.',
    hpScale: 1.38,
    atkScale: 1.24,
    defScale: 1.15,
    allowElites: true,
    allowBoss: false,
    enemyTemplates: {
      altar_wolf: {
        monsterId: 'wolf',
        name: 'Dread Wolf',
        roleTag: 'Fast',
        stats: { hp: 52, atk: 11, def: 5, spd: 12, int: 5, luk: 6 },
        skills: ['bite', 'quick_dash']
      },
      altar_slime: {
        monsterId: 'slime',
        name: 'Blight Slime',
        roleTag: 'Defensive',
        stats: { hp: 60, atk: 10, def: 7, spd: 6, int: 10, luk: 4 },
        skills: ['absorb', 'acid_splash']
      },
      elite_skeleton: {
        monsterId: 'skeleton',
        name: 'Cursed Sentinel',
        roleTag: 'Elite',
        isElite: true,
        stats: { hp: 64, atk: 12, def: 6, spd: 8, int: 8, luk: 5 },
        skills: ['bone_slash', 'counter', 'dread_howl']
      },
      elite_wolf: {
        monsterId: 'wolf',
        name: 'Cursed Stalker',
        roleTag: 'Elite',
        isElite: true,
        stats: { hp: 58, atk: 13, def: 5, spd: 13, int: 6, luk: 7 },
        skills: ['bite', 'quick_dash', 'dread_howl']
      }
    }
  },
  5: {
    floor: 5,
    name: 'The Final Encounter',
    difficulty: 'Boss Floor',
    description: 'Face Fatehowl, the Werewolf Adventurer, and possess his body to leave the dungeon.',
    tutorialHint: 'Ch.0 F5: Weaken Fatehowl to <= 25% HP, then use POSSESS to claim a physical body!',
    hpScale: 1.5,
    atkScale: 1.32,
    defScale: 1.2,
    allowElites: true,
    allowBoss: true,
    enemyTemplates: {
      vanguard_skeleton: {
        monsterId: 'skeleton',
        name: 'Altar Warden',
        roleTag: 'Special',
        stats: { hp: 56, atk: 11, def: 6, spd: 8, int: 7, luk: 5 },
        skills: ['bone_slash', 'counter']
      },
      boss_dire_wolf: {
        monsterId: 'dire_wolf',
        name: 'Alpha Direwolf',
        roleTag: 'Boss',
        isBoss: true,
        stats: { hp: 200, atk: 14, def: 7, spd: 9, int: 12, luk: 6 },
        skills: ['bite', 'quick_dash', 'dread_howl']
      },
      boss_fatehowl: {
        monsterId: 'fatehowl',
        name: 'Fatehowl',
        roleTag: 'Story Boss',
        isBoss: true,
        isStoryBoss: true,
        stats: { hp: 185, atk: 13, def: 7, spd: 9, int: 8, luk: 6 },
        skills: ['howling_claw', 'lunar_rush', 'counter']
      }
    }
  }
};

export const CHAPTER_0_HINTS = {
  1: 'Ch.0 F1 — Combat Basics: Learn Attack, Defend, HP & turn order against basic enemies.',
  2: 'Ch.0 F2 — Skills & Items: Spend Soul Energy on skills, use items & watch enemy roles.',
  3: 'Ch.0 F3 — Soul Possession: Weaken enemies, POSSESS them, fuse stats & switch forms!',
  4: 'Ch.0 F4 — Mastery & Elites: Manage Soul Energy, use recovery shrines & defeat Elites.',
  5: 'Ch.0 F5 — Final Encounter: Weaken Fatehowl (<=25% HP) and POSSESS him to escape!'
};

export function getFloorDefinition(floorNumber = 1) {
  const clamped = Math.max(1, Math.min(5, floorNumber));
  return FLOOR_DEFINITIONS[clamped];
}
