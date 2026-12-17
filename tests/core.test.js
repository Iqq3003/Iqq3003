import test from 'node:test';
import assert from 'node:assert/strict';

import { Soul } from '../src/entities/Soul.js';
import { Enemy } from '../src/entities/Enemy.js';
import { getMonsterDefinition } from '../src/data/monsters.js';
import { calculateDamage, executeAction, processTurnStartStatuses } from '../src/systems/CombatSystem.js';
import { TurnSystem } from '../src/systems/TurnSystem.js';
import { evaluatePossession, attemptPossession } from '../src/systems/PossessionSystem.js';
import {
  getFusedStats,
  getMonsterDerivedStats,
  getSoulDerivedStats,
  resolveSpriteFlipX
} from '../src/systems/StatSystem.js';
import {
  getMonsterExpForNextLevel,
  getSoulExpForNextLevel,
  grantMonsterExp,
  grantSoulExp,
  STATUS_POINTS_PER_SOUL_LEVEL
} from '../src/systems/LevelSystem.js';
import { RunManager } from '../src/managers/RunManager.js';
import { SaveManager } from '../src/managers/SaveManager.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

test('1 & 2. Soul gains EXP, levels up, and awards Status Points separately from Monster forms', () => {
  const soul = new Soul();
  assert.equal(soul.level, 1);
  assert.equal(soul.statusPoints, 0);

  const reqLv1 = getSoulExpForNextLevel(1);
  const res = grantSoulExp(soul, reqLv1 + 5);
  assert.equal(res.levelsGained, 1);
  assert.equal(soul.level, 2);
  assert.equal(soul.exp, 5);
  assert.equal(soul.statusPoints, STATUS_POINTS_PER_SOUL_LEVEL);
});

test('3. Status upgrades store base vs derived separately, prevent overspending, and affect combat', () => {
  const soul = new Soul({ statusPoints: 2 });
  const enemy = new Enemy(getMonsterDefinition('wolf'));

  const baseAtk = soul.baseStats.atk;
  const baseInt = soul.baseStats.int;
  const dmgBeforeAtk = calculateDamage(soul, enemy, { scaling: 'atk', rng: () => 0.99 }).damage;
  const dmgBeforeInt = calculateDamage(soul, enemy, { scaling: 'int', isSkill: true, multiplier: 1.25, rng: () => 0.99 }).damage;

  assert.equal(soul.allocateStatPoint('atk').ok, true);
  assert.equal(soul.allocateStatPoint('int').ok, true);
  // Cannot spend more points than available
  assert.equal(soul.allocateStatPoint('spd').ok, false);
  assert.equal(soul.statusPoints, 0);

  // Base stats remain untouched
  assert.equal(soul.baseStats.atk, baseAtk);
  assert.equal(soul.baseStats.int, baseInt);
  assert.ok(soul.atk > baseAtk);
  assert.ok(soul.int > baseInt);

  const dmgAfterAtk = calculateDamage(soul, enemy, { scaling: 'atk', rng: () => 0.99 }).damage;
  const dmgAfterInt = calculateDamage(soul, enemy, { scaling: 'int', isSkill: true, multiplier: 1.25, rng: () => 0.99 }).damage;
  assert.ok(dmgAfterAtk > dmgBeforeAtk);
  assert.ok(dmgAfterInt > dmgBeforeInt);
});

test('4. Monster forms gain EXP independently, improve stats, and unlock skills/passives', () => {
  const soul = new Soul({ energy: 60 });
  const wolfEnemy = new Enemy(getMonsterDefinition('wolf'));
  wolfEnemy.hp = 12;

  const poss = attemptPossession(soul, wolfEnemy, () => 0.1);
  assert.equal(poss.success, true);
  const wolfForm = poss.possessedForm;

  const ownLv1 = getMonsterDerivedStats(wolfForm);
  const req1 = getMonsterExpForNextLevel(1);
  const req2 = getMonsterExpForNextLevel(2);

  // Level up Wolf form to Lv.3
  const lvlRes = grantMonsterExp(wolfForm, req1 + req2);
  assert.equal(lvlRes.levelsGained, 2);
  assert.equal(wolfForm.level, 3);
  // Soul level remains unaffected
  assert.equal(soul.level, 1);

  const ownLv3 = getMonsterDerivedStats(wolfForm);
  assert.ok(ownLv3.maxHp > ownLv1.maxHp);
  assert.ok(ownLv3.atk > ownLv1.atk);
  // Lv.2 passive & Lv.3 skill unlocked
  assert.equal(wolfForm.passives.some((p) => p.id === 'predator_instinct'), true);
  assert.equal(wolfForm.skills.includes('feral_rend'), true);
});

test('5. Possession Status Fusion combines Soul + Monster stats dynamically without mutating base stats', () => {
  const soul = new Soul({ energy: 60, statusPoints: 2 });
  soul.allocateStatPoint('atk');
  soul.allocateStatPoint('luk');

  const soulBefore = { ...soul.baseStats };
  const slimeEnemy = new Enemy(getMonsterDefinition('slime'));
  slimeEnemy.hp = 20;

  const poss = attemptPossession(soul, slimeEnemy, () => 0.1);
  assert.equal(poss.success, true);
  const slimeForm = poss.possessedForm;

  const sStats = getSoulDerivedStats(soul);
  const mStats = getMonsterDerivedStats(slimeForm);
  const expected = getFusedStats(soul, slimeForm);

  assert.equal(slimeForm.maxHp, Math.round(mStats.maxHp + sStats.maxHp * 0.5));
  assert.equal(slimeForm.atk, Math.round(mStats.atk + sStats.atk * 0.5));
  assert.equal(slimeForm.def, Math.round(mStats.def + sStats.def * 0.5));
  assert.equal(slimeForm.spd, Math.round(mStats.spd + sStats.spd * 0.5));
  assert.equal(slimeForm.int, Math.round(mStats.int + sStats.int * 0.5));
  assert.equal(slimeForm.luk, Math.round(mStats.luk + sStats.luk * 0.5));
  assert.equal(slimeForm.maxHp, expected.maxHp);

  // Base stats were not overwritten
  assert.deepEqual(soul.baseStats, soulBefore);
  assert.equal(slimeForm.baseStats.hp, getMonsterDefinition('slime').stats.hp);

  // Soul passives apply to possessed form
  assert.equal(slimeForm.getAllPassives().some((p) => p.id === 'soul_resonance'), true);
  assert.equal(slimeForm.getAllPassives().some((p) => p.id === 'ooze_membrane'), true);
});

test('6 & 7. Switching forms does not duplicate stats and preserves exact current HP (no auto-heal)', () => {
  const save = new SaveManager(createMemoryStorage());
  const run = new RunManager(save);
  run.soul.energy = 60;
  run.soul.takeDamage(15); // Soul HP is now 25/40

  const wolfEnemy = new Enemy(getMonsterDefinition('wolf'));
  wolfEnemy.hp = 14; // Weakened below 45%

  const poss = attemptPossession(run.soul, wolfEnemy, () => 0.1);
  assert.equal(poss.success, true);
  // Current HP on possession must equal preserved enemy HP (14), NOT auto-restored!
  assert.equal(poss.possessedForm.hp, 14);

  run.addPossessedForm(poss.possessedForm, true);
  const initialFusedAtk = run.getActiveUnit().atk;
  const initialFusedMaxHp = run.getActiveUnit().maxHp;

  // Take 4 damage in Wolf form -> HP becomes 10
  run.getActiveUnit().takeDamage(4);
  assert.equal(run.getActiveUnit().hp, 10);

  // Switch to Soul Form and back to Wolf Form twice
  assert.equal(run.switchForm(-1).ok, true);
  assert.equal(run.soul.hp, 25); // Soul HP preserved
  assert.equal(run.switchForm(0).ok, true);
  assert.equal(run.getActiveUnit().hp, 10); // Wolf HP preserved, never reset or healed
  assert.equal(run.getActiveUnit().atk, initialFusedAtk); // No stat duplication!
  assert.equal(run.getActiveUnit().maxHp, initialFusedMaxHp);

  assert.equal(run.switchForm(-1).ok, true);
  assert.equal(run.switchForm(0).ok, true);
  assert.equal(run.getActiveUnit().atk, initialFusedAtk);
  assert.equal(run.getActiveUnit().hp, 10);
});

test('8. Possessed sprites face enemies, enemy sprites face player, Soul restores facing, UI never flips', () => {
  const wolfDef = getMonsterDefinition('wolf');
  const soul = new Soul();

  // Enemy wolf (defaultFacing = 'left') on enemy side -> faces left (flipX = false)
  assert.equal(resolveSpriteFlipX(wolfDef.sprite.defaultFacing, 'enemy'), false);
  // Possessed wolf on player side -> faces right toward enemies (flipX = true)
  assert.equal(resolveSpriteFlipX(wolfDef.sprite.defaultFacing, 'player'), true);
  // Soul Form (defaultFacing = 'right') on player side -> faces right (flipX = false)
  assert.equal(resolveSpriteFlipX(soul.defaultFacing, 'player'), false);
  // UI icons are never flipped
  assert.equal(resolveSpriteFlipX(wolfDef.sprite.defaultFacing, 'ui'), false);
  assert.equal(resolveSpriteFlipX(soul.defaultFacing, 'ui'), false);
});

test('9. Monster form death discards temporary form level/EXP, ejects Soul, and keeps Bestiary', () => {
  const save = new SaveManager(createMemoryStorage());
  const run = new RunManager(save);
  run.soul.energy = 60;

  const wolfEnemy = new Enemy(getMonsterDefinition('wolf'));
  wolfEnemy.hp = 10;
  const poss = attemptPossession(run.soul, wolfEnemy, () => 0.1);
  run.addPossessedForm(poss.possessedForm, true);

  // Level up Wolf form during the run
  grantMonsterExp(run.getActiveUnit(), 30);
  assert.equal(run.getActiveUnit().level, 2);

  // Monster dies
  run.getActiveUnit().takeDamage(999);
  const check = run.handleActiveUnitDefeatIfNeeded();
  assert.equal(check.formDied, true);
  assert.equal(check.runOver, false);
  assert.equal(run.isInSoulForm(), true);
  assert.equal(run.forms.length, 0);
  assert.equal(save.isDiscovered('wolf'), true);
});

test('10. Existing combat, turn order, and save/load progression continue working', () => {
  const storage = createMemoryStorage();
  const save = new SaveManager(storage);
  const run = new RunManager(save);

  // Combat Poison + Counter
  const slime = new Enemy(getMonsterDefinition('slime'));
  const skeleton = new Enemy(getMonsterDefinition('skeleton'));
  executeAction(skeleton, skeleton, { type: 'skill', skillId: 'counter' });
  const res = executeAction(slime, skeleton, { type: 'skill', skillId: 'acid_splash' }, () => 0.5);
  assert.ok(res.damage >= 1);
  assert.ok(res.counterResult && res.counterResult.damage >= 1);
  assert.equal(skeleton.hasStatus('poison'), true);
  const tick = processTurnStartStatuses(skeleton);
  assert.ok(tick.poisonDamage > 0);

  // Turn order by Speed
  const ts = new TurnSystem();
  ts.buildRound(run.soul, [slime, new Enemy(getMonsterDefinition('wolf'))]);
  assert.equal(ts.nextTurn().unit.id, 'wolf');

  // Save & Load RunManager state (Soul level, allocated points, possessed forms)
  grantSoulExp(run.soul, getSoulExpForNextLevel(1));
  run.allocateSoulStat('int');
  run.soul.energy = 50;
  const w = new Enemy(getMonsterDefinition('wolf'));
  w.hp = 15;
  const p = attemptPossession(run.soul, w, () => 0.1);
  run.addPossessedForm(p.possessedForm, true);
  run.saveCurrentRun();

  const reloadedRun = new RunManager(new SaveManager(storage));
  assert.equal(reloadedRun.loadSavedRun(), true);
  assert.equal(reloadedRun.soul.level, 2);
  assert.equal(reloadedRun.soul.allocatedPoints.int, 1);
  assert.equal(reloadedRun.forms.length, 1);
  assert.equal(reloadedRun.getActiveUnit().id, 'wolf');
  assert.equal(reloadedRun.getActiveUnit().hp, 15);
  assert.equal(
    reloadedRun.getActiveUnit().int,
    Math.round(reloadedRun.getActiveUnit().getOwnDerivedStats().int + reloadedRun.soul.int * 0.5)
  );
});
