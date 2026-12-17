export const MAX_MASTERY_LEVEL = 10;

export function getMasteryExpForNextLevel(currentLevel = 0) {
  // Level 0 -> 1 requires 20 EXP, then scales smoothly up to Lv.10
  return Math.round(20 * Math.pow(1.38, Math.max(0, currentLevel)));
}

export const MASTERY_REWARDS = {
  wolf: [
    {
      level: 1,
      id: 'wolf_m1',
      name: 'Wolf Mastery Unlocked',
      description: 'Awaken permanent bond with the Wolf bloodline.',
      effect: { unlockMastery: true }
    },
    {
      level: 2,
      id: 'wolf_m2',
      name: 'Keen Fangs',
      description: 'Permanent +3 ATK bonus when in Wolf form.',
      effect: { statBonus: { atk: 3 } }
    },
    {
      level: 3,
      id: 'wolf_m3',
      name: 'Shadow Stride',
      description: 'Unlock passive: +6% Crit Chance in Wolf form.',
      effect: {
        passive: {
          id: 'shadow_stride',
          name: 'Shadow Stride',
          description: '+6% Crit Chance in Wolf form.',
          critBonus: 0.06
        }
      }
    },
    {
      level: 5,
      id: 'wolf_m5',
      name: 'Primal Affinity',
      description: 'Reduce Wolf possession Soul Energy cost by 4.',
      effect: { possessionCostReduction: 4 }
    },
    {
      level: 10,
      id: 'wolf_m10',
      name: 'Phantom Fang',
      description: 'Unlock unique Wolf ability: Phantom Fang.',
      effect: { skillId: 'phantom_fang' }
    }
  ],

  slime: [
    {
      level: 1,
      id: 'slime_m1',
      name: 'Slime Mastery Unlocked',
      description: 'Awaken permanent bond with the Slime bloodline.',
      effect: { unlockMastery: true }
    },
    {
      level: 2,
      id: 'slime_m2',
      name: 'Dense Gel',
      description: 'Permanent +10 Max HP & +2 DEF in Slime form.',
      effect: { statBonus: { hp: 10, def: 2 } }
    },
    {
      level: 3,
      id: 'slime_m3',
      name: 'Caustic Veil',
      description: 'Unlock passive: +10% Healing & +8% Skill Power.',
      effect: {
        passive: {
          id: 'caustic_veil',
          name: 'Caustic Veil',
          description: '+10% Healing & +8% Skill Power in Slime form.',
          healBonus: 0.1,
          skillPowerBonus: 0.08
        }
      }
    },
    {
      level: 5,
      id: 'slime_m5',
      name: 'Gelatinous Bond',
      description: 'Reduce Slime possession Soul Energy cost by 4.',
      effect: { possessionCostReduction: 4 }
    },
    {
      level: 10,
      id: 'slime_m10',
      name: 'Abyssal Deluge',
      description: 'Unlock unique Slime ability: Abyssal Deluge.',
      effect: { skillId: 'abyssal_deluge' }
    }
  ],

  skeleton: [
    {
      level: 1,
      id: 'skeleton_m1',
      name: 'Skeleton Mastery Unlocked',
      description: 'Awaken permanent bond with the Skeleton sentinels.',
      effect: { unlockMastery: true }
    },
    {
      level: 2,
      id: 'skeleton_m2',
      name: 'Reinforced Bone',
      description: 'Permanent +3 ATK & +2 DEF in Skeleton form.',
      effect: { statBonus: { atk: 3, def: 2 } }
    },
    {
      level: 3,
      id: 'skeleton_m3',
      name: 'Bone Bastion',
      description: 'Unlock passive: +8% Skill Power & +4% Crit.',
      effect: {
        passive: {
          id: 'bone_bastion',
          name: 'Bone Bastion',
          description: '+8% Skill Power & +4% Crit in Skeleton form.',
          skillPowerBonus: 0.08,
          critBonus: 0.04
        }
      }
    },
    {
      level: 5,
      id: 'skeleton_m5',
      name: 'Runic Binding',
      description: 'Reduce Skeleton possession Soul Energy cost by 5.',
      effect: { possessionCostReduction: 5 }
    },
    {
      level: 10,
      id: 'skeleton_m10',
      name: "Reaper's Verdict",
      description: "Unlock unique Skeleton ability: Reaper's Verdict.",
      effect: { skillId: 'reapers_verdict' }
    }
  ],

  dire_wolf: [
    {
      level: 1,
      id: 'dire_wolf_m1',
      name: 'Direwolf Mastery Unlocked',
      description: 'Awaken permanent bond with the Alpha Direwolf.',
      effect: { unlockMastery: true }
    },
    {
      level: 2,
      id: 'dire_wolf_m2',
      name: 'Alpha Might',
      description: 'Permanent +4 ATK & +2 SPD in Alpha Direwolf form.',
      effect: { statBonus: { atk: 4, spd: 2 } }
    },
    {
      level: 3,
      id: 'dire_wolf_m3',
      name: 'Blood Moon Aura',
      description: 'Unlock passive: +8% Crit & +8% Skill Power.',
      effect: {
        passive: {
          id: 'blood_moon_aura',
          name: 'Blood Moon Aura',
          description: '+8% Crit & +8% Skill Power in Direwolf form.',
          critBonus: 0.08,
          skillPowerBonus: 0.08
        }
      }
    },
    {
      level: 5,
      id: 'dire_wolf_m5',
      name: 'Apex Taming',
      description: 'Reduce Alpha Direwolf possession cost by 6.',
      effect: { possessionCostReduction: 6 }
    },
    {
      level: 10,
      id: 'dire_wolf_m10',
      name: 'Eclipse Howl',
      description: 'Unlock unique Direwolf ability: Eclipse Howl.',
      effect: { skillId: 'eclipse_howl' }
    }
  ],

  fatehowl: [
    {
      level: 1,
      id: 'fatehowl_m1',
      name: 'Fatehowl Resonance',
      description: 'Awaken permanent bond with the Werewolf Adventurer vessel.',
      effect: { unlockMastery: true }
    },
    {
      level: 2,
      id: 'fatehowl_m2',
      name: 'Seasoned Might',
      description: 'Permanent +3 ATK & +2 DEF in Fatehowl form.',
      effect: { statBonus: { atk: 3, def: 2 } }
    },
    {
      level: 3,
      id: 'fatehowl_m3',
      name: 'Teal Moon Focus',
      description: 'Unlock passive: +6% Crit & +6% Skill Power.',
      effect: {
        passive: {
          id: 'teal_moon_focus',
          name: 'Teal Moon Focus',
          description: '+6% Crit & +6% Skill Power in Fatehowl form.',
          critBonus: 0.06,
          skillPowerBonus: 0.06
        }
      }
    },
    {
      level: 5,
      id: 'fatehowl_m5',
      name: 'Harmonic Vessel',
      description: 'Reduce Fatehowl possession cost by 5.',
      effect: { possessionCostReduction: 5 }
    },
    {
      level: 10,
      id: 'fatehowl_m10',
      name: 'Fatehowl Fang',
      description: 'Unlock unique Fatehowl ability: Fatehowl Fang.',
      effect: { skillId: 'fatehowl_fang' }
    }
  ]
};

export function getMasteryMilestones(speciesId) {
  return MASTERY_REWARDS[speciesId] || [];
}
