import { Enemy } from '../entities/Enemy.js';
import { getMonsterDefinition } from '../data/monsters.js';
import { getFloorDefinition } from '../data/balance.js';

export const ROOM_TYPES = {
  COMBAT: 'combat',
  ELITE: 'elite',
  TREASURE: 'treasure',
  EVENT: 'event',
  BOSS: 'boss'
};

function spawnFromTemplate(template, floorNumber = 1) {
  const def = getMonsterDefinition(template.monsterId);
  // Beyond Floor 5 (endless loop), apply gradual scaling without excessive inflation
  const extraFloors = Math.max(0, floorNumber - 5);
  const hpMult = 1 + extraFloors * 0.12;
  const atkMult = 1 + extraFloors * 0.08;
  const defMult = 1 + extraFloors * 0.05;

  const statOverrides = {
    hp: Math.round(template.stats.hp * hpMult),
    atk: Math.round(template.stats.atk * atkMult),
    def: Math.round(template.stats.def * defMult),
    spd: template.stats.spd,
    int: Math.round((template.stats.int ?? 4) * atkMult),
    luk: template.stats.luk ?? 3
  };

  return new Enemy(def, {
    name: template.name,
    roleTag: template.roleTag,
    isElite: Boolean(template.isElite),
    isStoryBoss: Boolean(template.isStoryBoss),
    statOverrides,
    skills: template.skills ? [...template.skills] : undefined
  });
}

/**
 * Generates a 5-room Cursed Forest floor tailored to Floors 1–5 progression.
 * When options.isPrologue is true (Chapter 0 – The Awakening), Floor 5 culminates
 * in Fatehowl (Werewolf Adventurer) in the Final Boss Arena.
 */
export function generateFloor(floorNumber = 1, rng = Math.random, options = {}) {
  const isPrologue = Boolean(options.isPrologue);
  const floorDef = getFloorDefinition(floorNumber);
  let sequence;

  if (floorNumber === 1) {
    sequence = [
      ROOM_TYPES.COMBAT,
      ROOM_TYPES.EVENT,
      ROOM_TYPES.COMBAT,
      ROOM_TYPES.TREASURE,
      ROOM_TYPES.COMBAT
    ];
  } else if (floorNumber === 2 || floorNumber === 3) {
    const mid = [ROOM_TYPES.EVENT, ROOM_TYPES.TREASURE].sort(() => rng() - 0.5);
    sequence = [
      ROOM_TYPES.COMBAT,
      mid[0],
      ROOM_TYPES.COMBAT,
      mid[1],
      ROOM_TYPES.COMBAT
    ];
  } else if (floorNumber === 4) {
    sequence = [
      ROOM_TYPES.COMBAT,
      ROOM_TYPES.EVENT,
      ROOM_TYPES.COMBAT,
      ROOM_TYPES.TREASURE,
      ROOM_TYPES.ELITE
    ];
  } else if (isPrologue && floorNumber === 5) {
    // Chapter 0 Final Floor: Controlled approach -> Recovery -> Treasure -> Final Boss Arena (Fatehowl)
    sequence = [
      ROOM_TYPES.COMBAT,
      ROOM_TYPES.EVENT,
      ROOM_TYPES.TREASURE,
      ROOM_TYPES.BOSS
    ];
  } else {
    sequence = [
      ROOM_TYPES.COMBAT,
      ROOM_TYPES.EVENT,
      ROOM_TYPES.TREASURE,
      ROOM_TYPES.COMBAT,
      ROOM_TYPES.BOSS
    ];
  }

  return sequence.map((type, index) => ({
    id: `f${floorNumber}_n${index + 1}`,
    floor: floorNumber,
    floorName: floorDef.name,
    difficulty: floorDef.difficulty,
    index,
    type,
    label: getRoomLabel(type, floorNumber, index, isPrologue),
    completed: false,
    encounter: buildEncounterForRoom(type, floorNumber, rng, index, { isPrologue })
  }));
}

function getRoomLabel(type, floorNumber = 1, index = 0, isPrologue = false) {
  if (type === ROOM_TYPES.COMBAT) {
    if (floorNumber === 1 && index === 0) return 'Forest Edge';
    if (floorNumber === 1 && index === 4) return 'Moonlit Glade';
    if (floorNumber === 2) return 'Crumbled Arch';
    if (floorNumber === 3) return 'Corrupted Clearing';
    if (floorNumber === 4) return 'Altar Approach';
    return 'Cursed Clearing';
  }
  switch (type) {
    case ROOM_TYPES.ELITE:
      return 'Soulbound Sanctuary';
    case ROOM_TYPES.TREASURE:
      return 'Forgotten Shrine';
    case ROOM_TYPES.EVENT:
      return 'Whispering Well';
    case ROOM_TYPES.BOSS:
      return isPrologue ? 'Final Boss Arena' : 'Heart of the Curse';
    default:
      return 'Unknown Room';
  }
}

export function buildEncounterForRoom(type, floorNumber = 1, rng = Math.random, roomIndex = 0, options = {}) {
  const isPrologue = Boolean(options.isPrologue);
  const floorDef = getFloorDefinition(floorNumber);
  const t = floorDef.enemyTemplates;

  if (type === ROOM_TYPES.COMBAT) {
    if (floorNumber === 1) {
      if (roomIndex === 0) {
        const pick = rng() < 0.5 ? t.weak_wolf : t.weak_slime;
        return [spawnFromTemplate(pick, floorNumber)];
      }
      const pools = [
        [t.weak_wolf],
        [t.weak_slime],
        [t.timid_wolf, t.weak_slime]
      ];
      const picked = pools[Math.floor(rng() * pools.length)];
      return picked.map((tpl) => spawnFromTemplate(tpl, floorNumber));
    }

    if (floorNumber === 2) {
      const pools = [
        [t.ruins_wolf, t.mire_slime],
        [t.ruins_skeleton, t.mire_slime],
        [t.ruins_wolf, t.ruins_skeleton],
        [t.ruins_skeleton]
      ];
      const picked = pools[Math.floor(rng() * pools.length)];
      return picked.map((tpl) => spawnFromTemplate(tpl, floorNumber));
    }

    if (floorNumber === 3) {
      const pools = [
        [t.hollow_wolf, t.toxic_slime],
        [t.hollow_skeleton, t.toxic_slime],
        [t.hollow_wolf, t.hollow_skeleton]
      ];
      const picked = pools[Math.floor(rng() * pools.length)];
      return picked.map((tpl) => spawnFromTemplate(tpl, floorNumber));
    }

    if (floorNumber === 4) {
      const pools = [
        [t.altar_wolf, t.altar_slime],
        [t.altar_wolf, t.altar_wolf]
      ];
      const picked = pools[Math.floor(rng() * pools.length)];
      return picked.map((tpl) => spawnFromTemplate(tpl, floorNumber));
    }

    return [spawnFromTemplate(t.vanguard_skeleton, floorNumber)];
  }

  if (type === ROOM_TYPES.ELITE) {
    const eliteTpl = t.elite_skeleton ?? getFloorDefinition(4).enemyTemplates.elite_skeleton;
    const supportTpl = t.altar_slime ?? getFloorDefinition(4).enemyTemplates.altar_slime;
    return [
      spawnFromTemplate(eliteTpl, floorNumber),
      spawnFromTemplate(supportTpl, floorNumber)
    ];
  }

  if (type === ROOM_TYPES.BOSS) {
    const f5Templates = getFloorDefinition(5).enemyTemplates;
    const bossTpl = isPrologue ? f5Templates.boss_fatehowl : f5Templates.boss_dire_wolf;
    return [spawnFromTemplate(bossTpl, floorNumber)];
  }

  return [];
}

/**
 * Approachable Quick Battle encounter: Floor 1 Young Wolf + Forest Slime.
 */
export function buildQuickBattleEncounter() {
  const t = getFloorDefinition(1).enemyTemplates;
  return [
    spawnFromTemplate(t.weak_wolf, 1),
    spawnFromTemplate(t.weak_slime, 1)
  ];
}
