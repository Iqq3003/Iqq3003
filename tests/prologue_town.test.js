import test from 'node:test';
import assert from 'node:assert/strict';

import { SaveManager } from '../src/managers/SaveManager.js';
import { RunManager } from '../src/managers/RunManager.js';
import { generateFloor, ROOM_TYPES } from '../src/systems/DungeonSystem.js';
import { attemptPossession, evaluatePossession } from '../src/systems/PossessionSystem.js';
import {
  buyShopItem,
  restAtTavern,
  sellMaterial,
  submitQuest,
  validatePlayerName
} from '../src/systems/TownSystem.js';
import { getMonsterDefinition } from '../src/data/monsters.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

test('Chapter 0 Prologue: Floor 5 Final Boss Arena spawns Fatehowl with multi-phase AI and 1 HP stagger', () => {
  const f5 = generateFloor(5, () => 0.5, { isPrologue: true });
  const bossRoom = f5.find((r) => r.type === ROOM_TYPES.BOSS);
  assert.ok(bossRoom);
  assert.equal(bossRoom.label, 'Final Boss Arena');

  const boss = bossRoom.encounter[0];
  assert.equal(boss.id, 'fatehowl');
  assert.equal(boss.isBoss, true);
  assert.equal(boss.isStoryBoss, true);

  // Phase 1 uses howling_claw / counter / attack
  const a1 = boss.chooseAction();
  const a2 = boss.chooseAction();
  assert.equal(a1.skillId, 'howling_claw');
  assert.equal(a2.skillId, 'counter');

  // Story Boss clamps at 1 HP on lethal damage so player must use POSSESS
  boss.takeDamage(9999);
  assert.equal(boss.hp, 1);
  assert.equal(boss.isAlive(), true);
});

test('Fatehowl Possession: requires weakening, failed attempt does not grant boss, success unlocks form & identity', () => {
  const storage = createMemoryStorage();
  const save = new SaveManager(storage);
  const run = new RunManager(save);
  run.soul.energy = 100;

  const f5 = generateFloor(5, () => 0.5, { isPrologue: true });
  const boss = f5.find((r) => r.type === ROOM_TYPES.BOSS).encounter[0];

  // Full HP -> cannot possess
  assert.equal(evaluatePossession(run.soul, boss).canAttempt, false);

  // Weaken to <= 25% HP -> possessable
  boss.hp = 20;
  assert.equal(evaluatePossession(run.soul, boss).canAttempt, true);

  // Failed possession -> Fatehowl stays alive as enemy, active form remains Soul
  const failRes = attemptPossession(run.soul, boss, () => 0.99);
  assert.equal(failRes.success, false);
  assert.equal(boss.isAlive(), true);
  assert.equal(run.isInSoulForm(), true);

  // Successful possession -> Fatehowl absorbed, added to run forms & permanent Bestiary, preserves originalIdentity
  const okRes = attemptPossession(run.soul, boss, () => 0.1);
  assert.equal(okRes.success, true);
  assert.equal(boss.isAlive(), false);
  run.addPossessedForm(okRes.possessedForm, true);
  assert.equal(run.getActiveUnit().id, 'fatehowl');
  assert.equal(getMonsterDefinition('fatehowl').originalIdentity, 'Fatehowl');
  assert.equal(save.isDiscovered('fatehowl'), true);
});

test('Player Naming System: validates input and stores custom name without overwriting Fatehowl identity', () => {
  assert.equal(validatePlayerName('').ok, false);
  assert.equal(validatePlayerName('   ').ok, false);
  assert.equal(validatePlayerName('ThisNameIsWayTooLongForTheInput').ok, false);
  assert.equal(validatePlayerName('Bad@Name!').ok, false);

  const valid = validatePlayerName('  Kael Wolf  ');
  assert.equal(valid.ok, true);
  assert.equal(valid.name, 'Kael Wolf');

  const storage = createMemoryStorage();
  const save = new SaveManager(storage);
  save.setPlayerName(valid.name);
  save.setPrologueCompleted(true);

  const reloaded = new SaveManager(storage);
  assert.equal(reloaded.getPlayerName(), 'Kael Wolf');
  assert.equal(reloaded.isPrologueCompleted(), true);
  assert.equal(getMonsterDefinition('fatehowl').name, 'Fatehowl');
});

test('First Town Hub: Quest Board, Item Shop, Tavern Rest, and Save/Reload work end-to-end', () => {
  const storage = createMemoryStorage();
  const save = new SaveManager(storage);
  const run = new RunManager(save);

  // 1. Quest Board prevents over-submission when materials are missing
  const failQuest = submitQuest('quest_wolf_fangs', run, save);
  assert.equal(failQuest.ok, false);

  // Add 2 Wolf Fangs and submit quest -> deducts materials, awards Gold, EXP, Soul Essence
  save.addMaterial('wolf_fang', 2);
  const goldBefore = save.getGold();
  const seBefore = save.getSoulEssence();
  const okQuest = submitQuest('quest_wolf_fangs', run, save);
  assert.equal(okQuest.ok, true);
  assert.equal(save.getMaterials().wolf_fang, 0);
  assert.ok(save.getGold() > goldBefore);
  assert.ok(save.getSoulEssence() > seBefore);
  // Cannot re-submit already completed quest
  assert.equal(submitQuest('quest_wolf_fangs', run, save).ok, false);

  // 2. Item Shop: buy Hunter Fang Charm (+2 ATK, +1 LUK) & Soul Talisman (+10% possess)
  save.addGold(120);
  const atkBefore = run.soul.atk;
  const buyCharm = buyShopItem('fang_charm', run, save);
  assert.equal(buyCharm.ok, true);
  assert.equal(run.soul.atk, atkBefore + 2);

  const buyTalisman = buyShopItem('soul_talisman', run, save);
  assert.equal(buyTalisman.ok, true);
  assert.equal(save.getPossessionRelicBonus(), 0.1);

  // Insufficient Gold prevents purchase
  save.data.gold = 5;
  save.save();
  assert.equal(buyShopItem('ironbark_cloak', run, save).ok, false);

  // Sell material
  save.addMaterial('slime_gel', 1);
  const sellRes = sellMaterial('slime_gel', save);
  assert.equal(sellRes.ok, true);
  assert.equal(save.getGold(), 5 + 8);

  // 3. Tavern Rest: blocked in combat, full heal in Town
  run.soul.takeDamage(20);
  run.soul.spendEnergy(40);
  assert.equal(restAtTavern(run, true).ok, false);

  const restRes = restAtTavern(run, false);
  assert.equal(restRes.ok, true);
  assert.equal(run.soul.hp, run.soul.maxHp);
  assert.equal(run.soul.energy, run.soul.maxEnergy);

  // 4. Reload from storage preserves town progress, gold, equipment, and completed quests
  const reloadedSave = new SaveManager(storage);
  assert.equal(reloadedSave.hasEquipment('fang_charm'), true);
  assert.equal(reloadedSave.hasRelic('soul_talisman'), true);
  assert.equal(reloadedSave.getCompletedQuests().includes('quest_wolf_fangs'), true);
});
