import test from 'node:test';
import assert from 'node:assert/strict';

import { Soul } from '../src/entities/Soul.js';
import { Monster } from '../src/entities/Monster.js';
import { getMonsterDefinition } from '../src/data/monsters.js';
import { FUSION_CONFIG, SOUL_BASE_STATS, getFloorDefinition } from '../src/data/balance.js';
import { buildEncounterForRoom, generateFloor, ROOM_TYPES } from '../src/systems/DungeonSystem.js';
import { executeAction, processTurnStartStatuses } from '../src/systems/CombatSystem.js';
import { TurnSystem } from '../src/systems/TurnSystem.js';
import { getSkillById } from '../src/data/skills.js';

/**
 * Deterministic-seeded PRNG (Mulberry32) so balance simulations are reproducible.
 */
function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Simulates a full turn-based battle between a player unit (+ Soul energy & optional herbs)
 * and a list of enemies, returning turns taken, survival, and average enemy damage per turn.
 */
function simulateBattle({ soul, activeUnit, enemies, herbs = 1, rng }) {
  const ts = new TurnSystem();
  let rounds = 0;
  let totalEnemyDmg = 0;
  let enemyAttacks = 0;
  let herbsLeft = herbs;

  while (activeUnit.isAlive() && enemies.some((e) => e.isAlive()) && rounds < 40) {
    rounds += 1;
    ts.buildRound(activeUnit, enemies);

    let entry;
    while ((entry = ts.nextTurn()) !== null) {
      if (!activeUnit.isAlive() || !enemies.some((e) => e.isAlive())) break;

      processTurnStartStatuses(entry.unit);
      if (!entry.unit.isAlive()) continue;

      if (entry.side === 'player') {
        const target = enemies.find((e) => e.isAlive());
        if (!target) break;

        // Realistic player AI: heal with herb or heal skill when low, otherwise use best affordable attack skill or attack
        if (activeUnit.getHpRatio() <= 0.42 && herbsLeft > 0) {
          herbsLeft -= 1;
          activeUnit.heal(22);
          continue;
        }
        const healSkill = activeUnit.skills
          .map((id) => getSkillById(id))
          .find((s) => s && s.type === 'heal' && soul.energy >= s.energyCost);
        if (activeUnit.getHpRatio() <= 0.45 && healSkill) {
          soul.spendEnergy(healSkill.energyCost);
          executeAction(activeUnit, activeUnit, { type: 'skill', skillId: healSkill.id }, rng);
          continue;
        }

        const atkSkills = activeUnit.skills
          .map((id) => getSkillById(id))
          .filter((s) => s && s.type === 'attack' && soul.energy >= s.energyCost)
          .sort((a, b) => (b.multiplier ?? 1) - (a.multiplier ?? 1));

        if (atkSkills.length > 0) {
          const chosen = atkSkills[0];
          soul.spendEnergy(chosen.energyCost);
          executeAction(activeUnit, target, { type: 'skill', skillId: chosen.id }, rng);
        } else {
          soul.restoreEnergy(8);
          executeAction(activeUnit, target, { type: 'attack' }, rng);
        }
      } else {
        const action = entry.unit.chooseAction(rng);
        const target = action.type === 'defend' ? entry.unit : activeUnit;
        const hpBefore = activeUnit.hp;
        executeAction(entry.unit, target, action, rng);
        const dealt = Math.max(0, hpBefore - activeUnit.hp);
        if (action.type === 'attack' || (action.type === 'skill' && getSkillById(action.skillId)?.type === 'attack')) {
          totalEnemyDmg += dealt;
          enemyAttacks += 1;
        }
      }
    }
  }

  return {
    won: activeUnit.isAlive() && !enemies.some((e) => e.isAlive()),
    turns: rounds,
    avgEnemyDmg: enemyAttacks > 0 ? totalEnemyDmg / enemyAttacks : 0,
    remainingHpRatio: activeUnit.getHpRatio()
  };
}

test('Balance Config: Starting Soul stats, Monster base stats, and 0.5 Fusion formula match spec', () => {
  const soul = new Soul();
  assert.equal(soul.maxHp, SOUL_BASE_STATS.hp);
  assert.equal(soul.maxHp, 40);
  assert.equal(soul.atk, 5);
  assert.equal(soul.def, 4);
  assert.equal(soul.spd, 6);
  assert.equal(soul.int, 5);
  assert.equal(soul.luk, 3);
  assert.equal(soul.maxEnergy, 100);
  assert.equal(FUSION_CONFIG.soulCoefficient, 0.5);

  const wolf = new Monster(getMonsterDefinition('wolf'), { isPlayerSide: true, boundSoul: soul });
  assert.equal(wolf.maxHp, Math.round(45 + 40 * 0.5)); // 65
  assert.equal(wolf.atk, Math.round(9 + 5 * 0.5)); // 12
  assert.equal(wolf.def, Math.round(4 + 4 * 0.5)); // 6
  assert.equal(wolf.spd, Math.round(10 + 6 * 0.5)); // 13
});

test('5-Floor Progression: Floor 1 has no Elites/Bosses, Floor 4 has Elites, Floor 5 has Multi-Phase Boss', () => {
  const f1 = generateFloor(1, createRng(101));
  assert.equal(f1.some((r) => r.type === ROOM_TYPES.ELITE || r.type === ROOM_TYPES.BOSS), false);
  assert.equal(getFloorDefinition(1).name, 'Forgotten Woods');

  const f4 = generateFloor(4, createRng(104));
  assert.equal(f4.some((r) => r.type === ROOM_TYPES.ELITE), true);
  assert.equal(getFloorDefinition(4).name, 'Soulbound Altar');

  const f5 = generateFloor(5, createRng(105));
  const bossRoom = f5.find((r) => r.type === ROOM_TYPES.BOSS);
  assert.ok(bossRoom);
  const boss = bossRoom.encounter[0];
  assert.equal(boss.isBoss, true);
  assert.ok(boss.maxHp >= 180 && boss.maxHp <= 220);

  // Verify Multi-Phase Boss transitions
  assert.equal(boss.getBossPhase(), 1);
  boss.hp = Math.round(boss.maxHp * 0.5);
  assert.equal(boss.getBossPhase(), 2);
  const p2Act = boss.chooseAction(createRng(1));
  assert.ok(p2Act.phaseTransition && p2Act.phaseTransition.includes('Phase 2'));

  boss.hp = Math.round(boss.maxHp * 0.25);
  assert.equal(boss.getBossPhase(), 3);
  const p3Act = boss.chooseAction(createRng(2));
  assert.ok(p3Act.phaseTransition && p3Act.phaseTransition.includes('Phase 3'));
});

test('Combat Balance Simulation: Floors 1–5 turn counts and survival rates meet early-game targets', () => {
  const TRIALS = 25;

  function runBatch(label, setupFn) {
    let wins = 0;
    let totalTurns = 0;
    let totalAvgDmg = 0;
    for (let i = 0; i < TRIALS; i++) {
      const rng = createRng(1000 + i * 37);
      const { soul, activeUnit, enemies, herbs } = setupFn(rng);
      const res = simulateBattle({ soul, activeUnit, enemies, herbs, rng });
      if (res.won) wins += 1;
      totalTurns += res.turns;
      totalAvgDmg += res.avgEnemyDmg;
    }
    const stats = {
      label,
      winRate: Math.round((wins / TRIALS) * 100),
      avgTurns: Number((totalTurns / TRIALS).toFixed(2)),
      avgEnemyDmg: Number((totalAvgDmg / TRIALS).toFixed(2))
    };
    return stats;
  }

  // Floor 1: Starting Soul Form vs Floor 1 Room 0 Basic Enemy (target: ~2-4 turns, approachable)
  const f1Stats = runBatch('Floor 1 (Soul vs Basic)', (rng) => {
    const soul = new Soul();
    const enemies = buildEncounterForRoom(ROOM_TYPES.COMBAT, 1, rng, 0);
    return { soul, activeUnit: soul, enemies, herbs: 1 };
  });

  // Floor 2: Fused Wolf Lv.1 vs Floor 2 Combat (target: ~3-5 turns)
  const f2Stats = runBatch('Floor 2 (Fused Wolf Lv.1)', (rng) => {
    const soul = new Soul({ level: 2, allocatedPoints: { atk: 1, hp: 1 } });
    const wolf = new Monster(getMonsterDefinition('wolf'), { isPlayerSide: true, boundSoul: soul });
    const enemies = buildEncounterForRoom(ROOM_TYPES.COMBAT, 2, rng, 0);
    return { soul, activeUnit: wolf, enemies, herbs: 1 };
  });

  // Floor 3: Fused Wolf Lv.2 vs Floor 3 Mixed Pair (target: ~3-6 turns)
  const f3Stats = runBatch('Floor 3 (Fused Wolf Lv.2)', (rng) => {
    const soul = new Soul({ level: 3, allocatedPoints: { atk: 2, hp: 2, def: 1 } });
    const wolf = new Monster(getMonsterDefinition('wolf'), { isPlayerSide: true, boundSoul: soul, level: 2 });
    const enemies = buildEncounterForRoom(ROOM_TYPES.COMBAT, 3, rng, 0);
    return { soul, activeUnit: wolf, enemies, herbs: 2 };
  });

  // Floor 4 Elite: Fused Skeleton Lv.3 vs Floor 4 Elite Duo (target: ~5-8 turns)
  const f4Stats = runBatch('Floor 4 Elite (Fused Skeleton Lv.3)', (rng) => {
    const soul = new Soul({ level: 4, allocatedPoints: { atk: 2, hp: 3, def: 2, int: 1 } });
    const skel = new Monster(getMonsterDefinition('skeleton'), { isPlayerSide: true, boundSoul: soul, level: 3 });
    const enemies = buildEncounterForRoom(ROOM_TYPES.ELITE, 4, rng, 4);
    return { soul, activeUnit: skel, enemies, herbs: 2 };
  });

  // Floor 5 Boss: Fused Wolf Lv.4 vs 200 HP Multi-Phase Alpha Direwolf (target: ~8-15 turns)
  const f5Stats = runBatch('Floor 5 Boss (Fused Wolf Lv.4)', (rng) => {
    const soul = new Soul({ level: 5, allocatedPoints: { atk: 3, hp: 4, def: 2, int: 1 } });
    const wolf = new Monster(getMonsterDefinition('wolf'), { isPlayerSide: true, boundSoul: soul, level: 4 });
    const enemies = buildEncounterForRoom(ROOM_TYPES.BOSS, 5, rng, 4);
    return { soul, activeUnit: wolf, enemies, herbs: 3 };
  });

  // Log telemetry table for inspection
  console.log('\n=== MONSTER SOUL COMBAT BALANCE SIMULATION (25 trials/floor) ===');
  for (const s of [f1Stats, f2Stats, f3Stats, f4Stats, f5Stats]) {
    console.log(
      `${s.label.padEnd(36)} | Win: ${String(s.winRate).padStart(3)}% | Avg Turns: ${String(s.avgTurns).padStart(5)} | Avg Enemy Dmg: ${s.avgEnemyDmg}`
    );
  }

  // Assert balance goals
  assert.ok(f1Stats.winRate >= 95, `Floor 1 should be very approachable (got ${f1Stats.winRate}%)`);
  assert.ok(f1Stats.avgTurns >= 2 && f1Stats.avgTurns <= 4.5, `Floor 1 turns out of range: ${f1Stats.avgTurns}`);

  assert.ok(f2Stats.winRate >= 90, `Floor 2 winRate too low: ${f2Stats.winRate}%`);
  assert.ok(f2Stats.avgTurns >= 2 && f2Stats.avgTurns <= 5.5, `Floor 2 turns out of range: ${f2Stats.avgTurns}`);

  assert.ok(f3Stats.winRate >= 85, `Floor 3 winRate too low: ${f3Stats.winRate}%`);
  assert.ok(f3Stats.avgTurns >= 3 && f3Stats.avgTurns <= 6.5, `Floor 3 turns out of range: ${f3Stats.avgTurns}`);

  assert.ok(f4Stats.winRate >= 75, `Floor 4 Elite winRate too low: ${f4Stats.winRate}%`);
  assert.ok(f4Stats.avgTurns >= 4.5 && f4Stats.avgTurns <= 9.5, `Floor 4 Elite turns out of range: ${f4Stats.avgTurns}`);

  assert.ok(f5Stats.winRate >= 70, `Floor 5 Boss winRate too low: ${f5Stats.winRate}%`);
  assert.ok(f5Stats.avgTurns >= 7 && f5Stats.avgTurns <= 16, `Floor 5 Boss turns out of range: ${f5Stats.avgTurns}`);
});
