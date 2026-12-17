import test from 'node:test';
import assert from 'node:assert/strict';

import { SaveManager } from '../src/managers/SaveManager.js';
import { RunManager } from '../src/managers/RunManager.js';
import { Enemy } from '../src/entities/Enemy.js';
import { getMonsterDefinition } from '../src/data/monsters.js';
import { calculateRunSoulEssence } from '../src/systems/EssenceSystem.js';
import {
  BattleMasteryTracker,
  getMasteryBonuses
} from '../src/systems/MasterySystem.js';
import { attemptPossession, evaluatePossession } from '../src/systems/PossessionSystem.js';
import { getSoulUpgradeCost, getSoulUpgradeDef } from '../src/data/soulUpgrades.js';
import { grantMonsterExp, grantSoulExp, getSoulExpForNextLevel } from '../src/systems/LevelSystem.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

test('1 & 2. Soul Essence is calculated accurately after a run and persists across restarts', () => {
  const storage = createMemoryStorage();
  const save = new SaveManager(storage);
  const run = new RunManager(save);

  run.roomsCleared = 4;
  run.enemiesDefeated = 5;
  run.elitesDefeated = 1;
  run.bossesDefeated = 1;
  run.possessionsThisRun = 2;
  run.floor = 2;

  const expected = calculateRunSoulEssence({
    roomsCleared: 4,
    enemiesDefeated: 5,
    monstersPossessed: 2,
    elitesDefeated: 1,
    bossesDefeated: 1,
    floor: 2
  });

  const summary = run.finalizeRun('defeat');
  assert.equal(summary.soulEssenceEarned, expected.total);
  assert.ok(summary.soulEssenceEarned > 0);
  assert.equal(save.getSoulEssence(), expected.total);

  // Idempotent finalizeRun does not double-award
  const second = run.finalizeRun('defeat');
  assert.equal(second.soulEssenceEarned, expected.total);
  assert.equal(save.getSoulEssence(), expected.total);

  // Simulate game restart with a brand new SaveManager reading same storage
  const restartedSave = new SaveManager(storage);
  assert.equal(restartedSave.getSoulEssence(), expected.total);
});

test('3. Permanent Soul upgrades persist across new runs, prevent insufficient purchase, and stay separate from temp stats', () => {
  const storage = createMemoryStorage();
  const save = new SaveManager(storage);
  save.addSoulEssence(120);

  const vitDef = getSoulUpgradeDef('vitality');
  const strDef = getSoulUpgradeDef('strength');
  const engDef = getSoulUpgradeDef('energy');

  const vitCost0 = getSoulUpgradeCost(vitDef, 0);
  const res1 = save.purchaseSoulUpgrade('vitality');
  assert.equal(res1.ok, true);
  assert.equal(res1.newLevel, 1);
  assert.equal(save.getSoulEssence(), 120 - vitCost0);

  assert.equal(save.purchaseSoulUpgrade('strength').ok, true);
  assert.equal(save.purchaseSoulUpgrade('energy').ok, true);
  assert.equal(save.purchaseSoulUpgrade('energy').ok, true); // Lv.2 Energy -> -1 possess cost

  // Drain remaining essence to test insufficient funds rejection
  save.data.soulEssence = 5;
  save.save();
  const failBuy = save.purchaseSoulUpgrade('vitality');
  assert.equal(failBuy.ok, false);

  // Start a fresh run from a reloaded SaveManager
  const reloadedSave = new SaveManager(storage);
  const newRun = new RunManager(reloadedSave);
  newRun.resetRun('dungeon', true);

  // Base stats untouched, permanent bonuses applied, temp allocatedPoints are 0
  assert.equal(newRun.soul.baseStats.hp, 40);
  assert.equal(newRun.soul.permanentBonuses.hp, vitDef.perLevel);
  assert.equal(newRun.soul.allocatedPoints.hp, 0);
  assert.equal(newRun.soul.maxHp, 40 + vitDef.perLevel);
  assert.equal(newRun.soul.atk, 5 + strDef.perLevel);
  assert.equal(newRun.soul.maxEnergy, 100 + engDef.perLevel * 2);
  assert.equal(newRun.soul.possessionCostReduction, 1);
});

test('4 & 5. Independent Monster Mastery levels unlock milestones (Lv.1, Lv.2, Lv.3, Lv.5, Lv.10) and affect gameplay', () => {
  const storage = createMemoryStorage();
  const save = new SaveManager(storage);

  // Grant enough Mastery EXP to Wolf to reach Lv.10, while Slime remains Lv.0
  save.addMasteryExp('wolf', 2000);
  const wolfMastery = save.getMastery('wolf');
  const slimeMastery = save.getMastery('slime');

  assert.equal(wolfMastery.level, 10);
  assert.equal(slimeMastery.level, 0);

  const wolfBonuses = getMasteryBonuses('wolf', wolfMastery);
  assert.equal(wolfBonuses.statBonus.atk, 3); // Lv.2 Keen Fangs
  assert.equal(wolfBonuses.passives.some((p) => p.id === 'shadow_stride'), true); // Lv.3 Shadow Stride
  assert.equal(wolfBonuses.possessionCostReduction, 4); // Lv.5 Primal Affinity
  assert.equal(wolfBonuses.unlockedSkills.includes('phantom_fang'), true); // Lv.10 Phantom Fang

  // Verify possession cost reduction & Lv.10 skill apply in actual possession
  const run = new RunManager(save);
  run.soul.energy = 50;
  const wolfEnemy = new Enemy(getMonsterDefinition('wolf'));
  wolfEnemy.hp = 12;

  const evalCheck = evaluatePossession(run.soul, wolfEnemy, wolfBonuses);
  assert.equal(evalCheck.energyCost, 20 - 4);

  const poss = attemptPossession(run.soul, wolfEnemy, () => 0.1, wolfBonuses);
  assert.equal(poss.success, true);
  assert.equal(poss.possessedForm.skills.includes('phantom_fang'), true);
  assert.equal(poss.possessedForm.getAllPassives().some((p) => p.id === 'shadow_stride'), true);
  assert.equal(
    poss.possessedForm.getOwnDerivedStats().atk,
    getMonsterDefinition('wolf').stats.atk + 3
  );
});

test('6. Anti-exploit tracker prevents farming Mastery EXP via failed or repeated possessions/skills', () => {
  const storage = createMemoryStorage();
  const save = new SaveManager(storage);
  const run = new RunManager(save);
  const tracker = new BattleMasteryTracker();

  // Failed possession grants 0 Mastery EXP
  const failRes = run.awardMasteryExp('wolf', 'possess_fail', tracker);
  assert.equal(failRes.awarded, false);
  assert.equal(save.getMastery('wolf').exp, 0);

  // Successful possession awards Mastery EXP only ONCE per species per battle
  const p1 = run.awardMasteryExp('wolf', 'possess_success', tracker);
  const p2 = run.awardMasteryExp('wolf', 'possess_success', tracker);
  assert.equal(p1.awarded, true);
  assert.equal(p2.awarded, false);

  // Species skill use capped at 2 awards per battle
  assert.equal(run.awardMasteryExp('wolf', 'species_skill', tracker).awarded, true);
  assert.equal(run.awardMasteryExp('wolf', 'species_skill', tracker).awarded, true);
  assert.equal(run.awardMasteryExp('wolf', 'species_skill', tracker).awarded, false);

  // Duplicate enemy UID defeat cannot be farmed
  assert.equal(run.awardMasteryExp('wolf', 'enemy_defeat', tracker, 'slime_99').awarded, true);
  assert.equal(run.awardMasteryExp('wolf', 'enemy_defeat', tracker, 'slime_99').awarded, false);
});

test('7 & 8. Temporary run progression resets cleanly while permanent progression & legacy v1/v2 saves persist', () => {
  const storage = createMemoryStorage();
  // Seed a legacy v2 save to verify migration
  storage.setItem(
    'monster_soul_save_v2',
    JSON.stringify({
      discoveredMonsters: ['wolf'],
      totalPossessions: 3,
      totalBattlesWon: 2,
      highestFloor: 2,
      highestSoulLevel: 3,
      runsPlayed: 1
    })
  );

  const save = new SaveManager(storage);
  assert.equal(save.data.version, 4);
  assert.equal(save.isDiscovered('wolf'), true);
  assert.equal(save.getSoulEssence(), 0);

  const run = new RunManager(save);
  // Build temporary run state
  grantSoulExp(run.soul, getSoulExpForNextLevel(1));
  run.allocateSoulStat('atk');
  run.soul.energy = 50;
  const wolf = new Enemy(getMonsterDefinition('wolf'));
  wolf.hp = 10;
  const poss = attemptPossession(run.soul, wolf, () => 0.1);
  run.addPossessedForm(poss.possessedForm, true);
  grantMonsterExp(run.getActiveUnit(), 35);
  run.roomsCleared = 3;
  run.enemiesDefeated = 3;
  run.addItem('forest_herb', 5);

  // End run -> Soul Essence awarded, temporary state cleared on next run
  const summary = run.finalizeRun('defeat');
  assert.ok(summary.soulEssenceEarned > 0);
  assert.equal(save.purchaseSoulUpgrade('vitality').ok, true);

  // Start new run
  run.resetRun('dungeon', true);
  // Temporary run state reset
  assert.equal(run.soul.level, 1);
  assert.equal(run.soul.exp, 0);
  assert.equal(run.soul.allocatedPoints.atk, 0);
  assert.equal(run.forms.length, 0);
  assert.equal(run.isInSoulForm(), true);
  assert.equal(run.inventory.forest_herb, 2);
  assert.equal(run.roomsCleared, 0);

  // Permanent state retained
  assert.equal(save.getSoulUpgradeLevel('vitality'), 1);
  assert.ok(save.getMastery('wolf').exp > 0 || save.getMastery('wolf').level > 0);
  assert.equal(save.isDiscovered('wolf'), true);
});
