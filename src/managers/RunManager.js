import { Soul } from '../entities/Soul.js';
import { Monster } from '../entities/Monster.js';
import { getMonsterDefinition } from '../data/monsters.js';
import { generateFloor, ROOM_TYPES } from '../systems/DungeonSystem.js';
import { TRANSFORM_ENERGY_COST } from '../systems/PossessionSystem.js';
import {
  calculateDungeonProgressExp,
  calculateEnemyExpReward,
  grantMonsterExp,
  grantSoulExp
} from '../systems/LevelSystem.js';
import { calculateRunSoulEssence } from '../systems/EssenceSystem.js';
import { MASTERY_EXP_VALUES } from '../systems/MasterySystem.js';
import { getItemById } from '../data/items.js';
import { getMaterialDropForMonster } from '../data/materials.js';

export class RunManager {
  constructor(saveManager) {
    this.saveManager = saveManager;
    this.resetRun('dungeon', false);
  }

  resetRun(mode = 'dungeon', persist = true, options = {}) {
    this.mode = mode; // 'dungeon' | 'quick_battle'
    this.isPrologue =
      options.isPrologue !== undefined
        ? Boolean(options.isPrologue)
        : Boolean(this.saveManager && !this.saveManager.isPrologueCompleted());

    const permanentBonuses = this.saveManager ? this.saveManager.getPermanentSoulBonuses() : {};
    this.soul = new Soul({ permanentBonuses });

    // Temporary run state — always reset on new run
    this.forms = [];
    this.activeFormIndex = -1;

    // If re-entering dungeon from Town after completing Prologue, keep Fatehowl as available vessel
    if (options.keepTownVessel && this.saveManager?.isPrologueCompleted()) {
      const fDef = getMonsterDefinition('fatehowl');
      if (fDef) {
        const vessel = new Monster(fDef, {
          isPlayerSide: true,
          boundSoul: this.soul,
          masteryBonuses: this.saveManager.getMasteryBonuses('fatehowl')
        });
        this.forms.push(vessel);
        this.activeFormIndex = 0;
      }
    }

    this.floor = 1;
    this.rooms = generateFloor(this.floor, Math.random, { isPrologue: this.isPrologue });
    this.currentRoomIndex = 0;
    this.essence = 0;
    this.battlesWon = 0;
    this.roomsCleared = 0;
    this.enemiesDefeated = 0;
    this.elitesDefeated = 0;
    this.bossesDefeated = 0;
    this.possessionsThisRun = 0;
    this.isFinalized = false;
    this.lastRunSummary = null;

    this.inventory = {
      forest_herb: 2,
      soul_shard: 1,
      spirit_elixir: 0
    };

    if (this.saveManager && persist) {
      this.saveManager.recordRunStarted();
      if (mode === 'dungeon') {
        this.saveCurrentRun();
      }
    }
  }

  syncPermanentUpgrades() {
    if (!this.saveManager) return;
    this.soul.applyPermanentBonuses(this.saveManager.getPermanentSoulBonuses());
    for (const form of this.forms) {
      form.applyMasteryBonuses(this.saveManager.getMasteryBonuses(form.id));
    }
    this.saveCurrentRun();
  }

  saveCurrentRun() {
    if (!this.saveManager || this.mode !== 'dungeon' || !this.soul.isAlive() || this.isFinalized) return;
    this.saveManager.saveRun({
      mode: this.mode,
      floor: this.floor,
      currentRoomIndex: this.currentRoomIndex,
      essence: this.essence,
      battlesWon: this.battlesWon,
      roomsCleared: this.roomsCleared,
      enemiesDefeated: this.enemiesDefeated,
      elitesDefeated: this.elitesDefeated,
      bossesDefeated: this.bossesDefeated,
      possessionsThisRun: this.possessionsThisRun,
      activeFormIndex: this.activeFormIndex,
      inventory: { ...this.inventory },
      soul: this.soul.toJSON(),
      forms: this.forms.map((f) => f.toJSON())
    });
  }

  loadSavedRun() {
    if (!this.saveManager) return false;
    const saved = this.saveManager.loadRun();
    if (!saved || !saved.soul) return false;

    const permanentBonuses = this.saveManager.getPermanentSoulBonuses();
    this.mode = saved.mode ?? 'dungeon';
    this.soul = new Soul({
      level: saved.soul.level,
      exp: saved.soul.exp,
      statusPoints: saved.soul.statusPoints,
      hp: saved.soul.hp,
      energy: saved.soul.energy,
      baseStats: saved.soul.baseStats,
      baseMaxEnergy: saved.soul.baseMaxEnergy,
      allocatedPoints: saved.soul.allocatedPoints,
      permanentBonuses
    });

    this.forms = [];
    for (const f of saved.forms ?? []) {
      const def = getMonsterDefinition(f.id);
      if (!def) continue;
      const monster = new Monster(def, {
        uid: f.uid,
        isPlayerSide: true,
        boundSoul: this.soul,
        masteryBonuses: this.saveManager.getMasteryBonuses(def.id),
        level: f.level ?? 1,
        exp: f.exp ?? 0,
        hp: f.hp,
        skills: f.skills,
        passives: f.passives
      });
      if (monster.isAlive()) {
        this.forms.push(monster);
      }
    }

    const idx = saved.activeFormIndex ?? -1;
    this.activeFormIndex = idx >= 0 && idx < this.forms.length ? idx : -1;
    this.floor = saved.floor ?? 1;
    this.rooms = generateFloor(this.floor);
    this.currentRoomIndex = Math.min(saved.currentRoomIndex ?? 0, this.rooms.length - 1);
    for (let i = 0; i < this.currentRoomIndex; i++) {
      this.rooms[i].completed = true;
    }
    this.essence = saved.essence ?? 0;
    this.battlesWon = saved.battlesWon ?? 0;
    this.roomsCleared = saved.roomsCleared ?? 0;
    this.enemiesDefeated = saved.enemiesDefeated ?? 0;
    this.elitesDefeated = saved.elitesDefeated ?? 0;
    this.bossesDefeated = saved.bossesDefeated ?? 0;
    this.possessionsThisRun = saved.possessionsThisRun ?? 0;
    this.isFinalized = false;
    this.lastRunSummary = null;
    this.inventory = {
      forest_herb: saved.inventory?.forest_herb ?? 0,
      soul_shard: saved.inventory?.soul_shard ?? 0
    };
    return true;
  }

  getActiveUnit() {
    if (this.activeFormIndex >= 0 && this.forms[this.activeFormIndex]) {
      return this.forms[this.activeFormIndex];
    }
    return this.soul;
  }

  isInSoulForm() {
    return this.activeFormIndex === -1;
  }

  allocateSoulStat(statKey) {
    const res = this.soul.allocateStatPoint(statKey);
    if (res.ok) {
      this.saveCurrentRun();
    }
    return res;
  }

  /**
   * Awards permanent Monster Mastery EXP with anti-exploit battle tracker validation.
   */
  awardMasteryExp(speciesId, source, tracker = null, enemyUid = null) {
    if (!this.saveManager || !speciesId) {
      return { awarded: false, gainedExp: 0, levelsGained: 0, newlyUnlocked: [], messages: [] };
    }
    if (tracker && !tracker.canAward(speciesId, source, enemyUid)) {
      return { awarded: false, gainedExp: 0, levelsGained: 0, newlyUnlocked: [], messages: [] };
    }

    let amount = 0;
    if (source === 'possess_success') amount = MASTERY_EXP_VALUES.possessSuccess;
    else if (source === 'combat_use') amount = MASTERY_EXP_VALUES.combatUse;
    else if (source === 'species_skill') amount = MASTERY_EXP_VALUES.speciesSkillUse;
    else if (source === 'enemy_defeat') amount = MASTERY_EXP_VALUES.enemyDefeat;
    else if (source === 'elite_defeat') amount = MASTERY_EXP_VALUES.eliteDefeat;
    else if (source === 'boss_defeat') amount = MASTERY_EXP_VALUES.bossDefeat;
    else if (source === 'special_encounter') amount = MASTERY_EXP_VALUES.specialEncounterComplete;

    if (amount <= 0) {
      return { awarded: false, gainedExp: 0, levelsGained: 0, newlyUnlocked: [], messages: [] };
    }

    const res = this.saveManager.addMasteryExp(speciesId, amount);
    // Sync newly unlocked mastery bonuses onto any possessed form of that species in the current run
    if (res.levelsGained > 0) {
      const updatedBonuses = this.saveManager.getMasteryBonuses(speciesId);
      for (const form of this.forms) {
        if (form.id === speciesId) {
          form.applyMasteryBonuses(updatedBonuses);
        }
      }
    }
    return { awarded: res.gainedExp > 0, ...res };
  }

  addPossessedForm(monster, autoTransform = true, tracker = null) {
    monster.boundSoul = this.soul;
    monster.isPlayerSide = true;
    if (this.saveManager) {
      monster.applyMasteryBonuses(this.saveManager.getMasteryBonuses(monster.id));
    }
    this.forms.push(monster);
    this.possessionsThisRun += 1;

    if (this.saveManager) {
      this.saveManager.recordPossession(monster.id);
    }

    const masteryRes = this.awardMasteryExp(monster.id, 'possess_success', tracker);

    if (autoTransform) {
      this.activeFormIndex = this.forms.length - 1;
    }
    this.saveCurrentRun();
    return { masteryRes };
  }

  switchForm(targetIndex) {
    if (targetIndex === this.activeFormIndex) {
      return { ok: false, message: 'Already in that form.' };
    }

    if (targetIndex === -1) {
      this.activeFormIndex = -1;
      this.saveCurrentRun();
      return {
        ok: true,
        energySpent: 0,
        unit: this.soul,
        message: 'You shed your vessel and return to Soul Form.'
      };
    }

    const targetForm = this.forms[targetIndex];
    if (!targetForm || !targetForm.isAlive()) {
      return { ok: false, message: 'That monster form is unavailable.' };
    }

    if (this.soul.energy < TRANSFORM_ENERGY_COST) {
      return {
        ok: false,
        message: `Need ${TRANSFORM_ENERGY_COST} Soul Energy to transform (have ${this.soul.energy}).`
      };
    }

    this.soul.spendEnergy(TRANSFORM_ENERGY_COST);
    targetForm.boundSoul = this.soul;
    this.activeFormIndex = targetIndex;
    this.saveCurrentRun();

    return {
      ok: true,
      energySpent: TRANSFORM_ENERGY_COST,
      unit: targetForm,
      message: `Soul shifts into ${targetForm.name} (HP ${targetForm.hp}/${targetForm.maxHp})! (-${TRANSFORM_ENERGY_COST} EN)`
    };
  }

  awardEnemyDefeatExp(enemy, tracker = null) {
    this.enemiesDefeated += 1;
    if (enemy.isBoss) this.bossesDefeated += 1;
    else if (enemy.isElite) this.elitesDefeated += 1;

    // Drop monster material & Gold for Town Quest Board and Item Shop
    let droppedMaterial = null;
    if (this.saveManager) {
      const goldDrop = enemy.isBoss ? 35 : enemy.isElite ? 18 : 8;
      this.saveManager.addGold(goldDrop);
      const matId = getMaterialDropForMonster(enemy.id);
      if (matId) {
        this.saveManager.addMaterial(matId, 1);
        droppedMaterial = matId;
      }
    }

    const exp = calculateEnemyExpReward(enemy);
    const soulResult = grantSoulExp(this.soul, exp);
    if (soulResult.levelsGained > 0 && this.saveManager) {
      this.saveManager.recordSoulLevel(this.soul.level);
    }

    const active = this.getActiveUnit();
    const formResult = !active.isSoul ? grantMonsterExp(active, exp) : null;

    let masteryResult = null;
    if (!active.isSoul) {
      const src = enemy.isBoss ? 'boss_defeat' : enemy.isElite ? 'elite_defeat' : 'enemy_defeat';
      masteryResult = this.awardMasteryExp(active.id, src, tracker, enemy.uid);
    }

    this.saveCurrentRun();
    return { exp, droppedMaterial, soulResult, formResult, masteryResult };
  }

  awardDungeonProgressExp(roomType = 'event') {
    const exp = calculateDungeonProgressExp(roomType, this.floor);
    const soulResult = grantSoulExp(this.soul, exp);
    if (soulResult.levelsGained > 0 && this.saveManager) {
      this.saveManager.recordSoulLevel(this.soul.level);
    }
    this.saveCurrentRun();
    return soulResult;
  }

  handleActiveUnitDefeatIfNeeded() {
    const active = this.getActiveUnit();
    if (active.isAlive()) {
      return { formDied: false, runOver: false, messages: [] };
    }

    if (!active.isSoul) {
      const deadName = active.name;
      active.boundSoul = null;
      this.forms.splice(this.activeFormIndex, 1);
      this.activeFormIndex = -1;
      this.saveCurrentRun();
      return {
        formDied: true,
        deadFormName: deadName,
        runOver: !this.soul.isAlive(),
        messages: [
          `${deadName}'s vessel shatters! Its run progress is permanently lost.`,
          `Your Soul is ejected back into Soul Form!`
        ]
      };
    }

    return {
      formDied: false,
      runOver: true,
      messages: ['Your Soul has faded into the dark...']
    };
  }

  /**
   * Finalizes the current run (on Defeat or Retreat), calculates and permanently awards Soul Essence,
   * clears temporary run save, and returns the Run Summary payload.
   */
  finalizeRun(result = 'defeat') {
    if (this.isFinalized && this.lastRunSummary) {
      return this.lastRunSummary;
    }

    const essenceCalc = calculateRunSoulEssence({
      roomsCleared: this.roomsCleared,
      enemiesDefeated: this.enemiesDefeated,
      monstersPossessed: this.possessionsThisRun,
      elitesDefeated: this.elitesDefeated,
      bossesDefeated: this.bossesDefeated,
      floor: this.floor
    });

    let newSoulEssenceBalance = essenceCalc.total;
    if (this.saveManager) {
      newSoulEssenceBalance = this.saveManager.addSoulEssence(essenceCalc.total);
      this.saveManager.clearRun();
    }

    this.isFinalized = true;
    this.lastRunSummary = {
      result,
      mode: this.mode,
      floor: this.floor,
      roomsCleared: this.roomsCleared,
      enemiesDefeated: this.enemiesDefeated,
      elitesDefeated: this.elitesDefeated,
      bossesDefeated: this.bossesDefeated,
      monstersPossessed: this.possessionsThisRun,
      soulEssenceEarned: essenceCalc.total,
      essenceBreakdown: essenceCalc.breakdown,
      totalSoulEssence: newSoulEssenceBalance
    };

    return this.lastRunSummary;
  }

  useItem(itemId) {
    const count = this.inventory[itemId] ?? 0;
    const item = getItemById(itemId);
    if (!item || count <= 0) {
      return { ok: false, message: 'No items remaining.' };
    }

    const active = this.getActiveUnit();
    if (item.type === 'heal_hp') {
      const healed = active.heal(item.amount);
      this.inventory[itemId] = count - 1;
      this.saveCurrentRun();
      return {
        ok: true,
        item,
        amount: healed,
        message: `Used ${item.name}: ${active.name} recovers ${healed} HP!`
      };
    }

    if (item.type === 'restore_energy') {
      const restored = this.soul.restoreEnergy(item.amount);
      this.inventory[itemId] = count - 1;
      this.saveCurrentRun();
      return {
        ok: true,
        item,
        amount: restored,
        message: `Used ${item.name}: Restored ${restored} Soul Energy!`
      };
    }

    if (item.type === 'heal_both') {
      const healed = active.heal(item.hpAmount ?? 35);
      const restored = this.soul.restoreEnergy(item.energyAmount ?? 30);
      this.inventory[itemId] = count - 1;
      this.saveCurrentRun();
      return {
        ok: true,
        item,
        amount: healed,
        message: `Used ${item.name}: +${healed} HP & +${restored} EN!`
      };
    }

    return { ok: false, message: 'Item has no effect.' };
  }

  addItem(itemId, count = 1) {
    this.inventory[itemId] = (this.inventory[itemId] ?? 0) + count;
    this.saveCurrentRun();
  }

  applyBattleReward(reward, roomType = 'combat') {
    this.essence += reward.essence ?? 0;
    this.soul.restoreEnergy(reward.energyRestore ?? 0);
    this.soul.heal(reward.soulHeal ?? 0);
    if (reward.itemDrop) {
      this.addItem(reward.itemDrop.id, reward.itemDrop.count ?? 1);
    }

    const soulLevelResult = grantSoulExp(this.soul, reward.soulExp ?? 0);
    const active = this.getActiveUnit();
    let formHeal = 0;
    if (!active.isSoul && reward.formHealRatio > 0) {
      formHeal = active.heal(Math.max(4, Math.round(active.maxHp * reward.formHealRatio)));
    }
    const formLevelResult = !active.isSoul ? grantMonsterExp(active, reward.formExp ?? 0) : null;

    let specialMasteryResult = null;
    if (!active.isSoul && (roomType === ROOM_TYPES.ELITE || roomType === ROOM_TYPES.BOSS)) {
      specialMasteryResult = this.awardMasteryExp(active.id, 'special_encounter');
    }

    this.battlesWon += 1;
    if (this.saveManager) {
      this.saveManager.recordBattleWon(this.floor, this.soul.level);
    }
    this.saveCurrentRun();

    return { soulLevelResult, formLevelResult, formHeal, specialMasteryResult };
  }

  getCurrentRoom() {
    return this.rooms[this.currentRoomIndex] ?? null;
  }

  completeCurrentRoom() {
    const room = this.getCurrentRoom();
    if (room && !room.completed) {
      room.completed = true;
      this.roomsCleared += 1;
    }
    if (this.currentRoomIndex < this.rooms.length - 1) {
      this.currentRoomIndex += 1;
      this.saveCurrentRun();
      return { advancedFloor: false };
    }

    this.floor += 1;
    this.rooms = generateFloor(this.floor, Math.random, { isPrologue: this.isPrologue });
    this.currentRoomIndex = 0;
    this.saveCurrentRun();
    return { advancedFloor: true, newFloor: this.floor };
  }

  clearAllBattleStates() {
    this.soul.clearBattleState();
    for (const form of this.forms) {
      form.clearBattleState();
    }
  }
}
