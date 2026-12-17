import {
  computePermanentSoulBonuses,
  createDefaultSoulUpgradeLevels,
  getSoulUpgradeCost,
  getSoulUpgradeDef
} from '../data/soulUpgrades.js';
import { getShopItemById } from '../data/shop.js';
import {
  createEmptyMasteryEntry,
  getMasteryBonuses,
  grantSpeciesMasteryExp
} from '../systems/MasterySystem.js';

const SAVE_KEY = 'monster_soul_save_v4';
const LEGACY_KEYS = ['monster_soul_save_v3', 'monster_soul_save_v2', 'monster_soul_save_v1'];
const RUN_SAVE_KEY = 'monster_soul_active_run_v2';

function createDefaultSave() {
  const soulUpgrades = createDefaultSoulUpgradeLevels();
  return {
    version: 4,
    discoveredMonsters: [],
    totalPossessions: 0,
    totalBattlesWon: 0,
    highestFloor: 1,
    highestSoulLevel: 1,
    runsPlayed: 0,
    soulEssence: 0,
    soulUpgrades,
    permanentSoulStats: computePermanentSoulBonuses(soulUpgrades),
    mastery: {},
    // Prologue Campaign & First Town Hub state
    playerName: '',
    prologueCompleted: false,
    inTown: false,
    gold: 30,
    materials: {
      wolf_fang: 0,
      slime_gel: 0,
      bone_shard: 0
    },
    completedQuests: [],
    equipment: [],
    relics: []
  };
}

export class SaveManager {
  constructor(storage = typeof window !== 'undefined' ? window.localStorage : null) {
    this.storage = storage;
    this.data = this.load();
  }

  load() {
    const defaults = createDefaultSave();
    if (!this.storage) {
      return defaults;
    }

    try {
      let raw = this.storage.getItem(SAVE_KEY);
      let migrated = false;

      if (!raw) {
        for (const oldKey of LEGACY_KEYS) {
          const legacyRaw = this.storage.getItem(oldKey);
          if (legacyRaw) {
            raw = legacyRaw;
            migrated = true;
            break;
          }
        }
      }

      if (!raw) return defaults;
      const parsed = JSON.parse(raw);

      const mergedUpgrades = {
        ...createDefaultSoulUpgradeLevels(),
        ...(parsed.soulUpgrades || {})
      };

      const mergedMastery = {};
      if (parsed.mastery && typeof parsed.mastery === 'object') {
        for (const [speciesId, entry] of Object.entries(parsed.mastery)) {
          mergedMastery[speciesId] = {
            ...createEmptyMasteryEntry(),
            ...(entry || {}),
            unlockedRewards: Array.isArray(entry?.unlockedRewards)
              ? [...new Set(entry.unlockedRewards)]
              : []
          };
        }
      }

      const hydrated = {
        ...defaults,
        ...parsed,
        version: 4,
        discoveredMonsters: Array.isArray(parsed.discoveredMonsters)
          ? [...new Set(parsed.discoveredMonsters)]
          : [],
        soulEssence: Math.max(0, Math.floor(parsed.soulEssence ?? 0)),
        soulUpgrades: mergedUpgrades,
        permanentSoulStats: computePermanentSoulBonuses(mergedUpgrades),
        mastery: mergedMastery,
        playerName: typeof parsed.playerName === 'string' ? parsed.playerName : '',
        prologueCompleted: Boolean(parsed.prologueCompleted),
        inTown: Boolean(parsed.inTown),
        gold: Math.max(0, Math.floor(parsed.gold ?? defaults.gold)),
        materials: {
          ...defaults.materials,
          ...(parsed.materials || {})
        },
        completedQuests: Array.isArray(parsed.completedQuests)
          ? [...new Set(parsed.completedQuests)]
          : [],
        equipment: Array.isArray(parsed.equipment) ? [...new Set(parsed.equipment)] : [],
        relics: Array.isArray(parsed.relics) ? [...new Set(parsed.relics)] : []
      };

      if (migrated || parsed.version !== 4) {
        this.storage.setItem(SAVE_KEY, JSON.stringify(hydrated));
      }

      return hydrated;
    } catch {
      return defaults;
    }
  }

  save() {
    if (!this.storage) return;
    try {
      this.data.permanentSoulStats = computePermanentSoulBonuses(this.data.soulUpgrades);
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage errors gracefully
    }
  }

  // ==================== PROLOGUE, NAME & TOWN STATE ====================

  getPlayerName() {
    return this.data.playerName || '';
  }

  setPlayerName(name) {
    this.data.playerName = String(name || '').trim();
    this.save();
  }

  isPrologueCompleted() {
    return Boolean(this.data.prologueCompleted);
  }

  setPrologueCompleted(val = true) {
    this.data.prologueCompleted = Boolean(val);
    this.save();
  }

  isInTown() {
    return Boolean(this.data.inTown);
  }

  setInTown(val) {
    this.data.inTown = Boolean(val);
    this.save();
  }

  // ==================== GOLD, MATERIALS, QUESTS, EQUIPMENT ====================

  getGold() {
    return this.data.gold ?? 0;
  }

  addGold(amount) {
    this.data.gold = Math.max(0, (this.data.gold ?? 0) + Math.floor(amount));
    this.save();
    return this.data.gold;
  }

  spendGold(amount) {
    const cost = Math.max(0, Math.floor(amount));
    if ((this.data.gold ?? 0) < cost) return false;
    this.data.gold -= cost;
    this.save();
    return true;
  }

  getMaterials() {
    return { ...(this.data.materials || {}) };
  }

  addMaterial(materialId, count = 1) {
    if (!materialId || count <= 0) return;
    this.data.materials[materialId] = (this.data.materials[materialId] ?? 0) + Math.floor(count);
    this.save();
  }

  consumeMaterial(materialId, count = 1) {
    const owned = this.data.materials?.[materialId] ?? 0;
    if (count <= 0 || owned < count) return false;
    this.data.materials[materialId] = owned - count;
    this.save();
    return true;
  }

  getCompletedQuests() {
    return [...(this.data.completedQuests || [])];
  }

  markQuestCompleted(questId) {
    if (!questId) return;
    if (!this.data.completedQuests.includes(questId)) {
      this.data.completedQuests.push(questId);
      this.save();
    }
  }

  hasEquipment(itemId) {
    return (this.data.equipment || []).includes(itemId);
  }

  addEquipment(itemId) {
    if (!itemId) return;
    if (!this.data.equipment.includes(itemId)) {
      this.data.equipment.push(itemId);
      this.save();
    }
  }

  hasRelic(relicId) {
    return (this.data.relics || []).includes(relicId);
  }

  addRelic(relicId) {
    if (!relicId) return;
    if (!this.data.relics.includes(relicId)) {
      this.data.relics.push(relicId);
      this.save();
    }
  }

  getPossessionRelicBonus() {
    return this.hasRelic('soul_talisman') ? 0.1 : 0;
  }

  // ==================== SOUL ESSENCE & PERMANENT UPGRADES ====================

  getSoulEssence() {
    return this.data.soulEssence ?? 0;
  }

  addSoulEssence(amount) {
    const gain = Math.max(0, Math.floor(amount));
    this.data.soulEssence = (this.data.soulEssence ?? 0) + gain;
    this.save();
    return this.data.soulEssence;
  }

  getSoulUpgradeLevel(upgradeId) {
    return this.data.soulUpgrades?.[upgradeId] ?? 0;
  }

  getPermanentSoulBonuses() {
    const base = computePermanentSoulBonuses(this.data.soulUpgrades);
    // Include equipped Town Shop gear bonuses cleanly
    for (const eqId of this.data.equipment || []) {
      const def = getShopItemById(eqId);
      if (def?.bonuses) {
        for (const [k, v] of Object.entries(def.bonuses)) {
          base[k] = (base[k] ?? 0) + v;
        }
      }
    }
    return base;
  }

  purchaseSoulUpgrade(upgradeId) {
    const def = getSoulUpgradeDef(upgradeId);
    if (!def) return { ok: false, message: 'Unknown upgrade.' };

    const currentLevel = this.getSoulUpgradeLevel(upgradeId);
    if (currentLevel >= def.maxLevel) {
      return { ok: false, message: `${def.name} is already at max level.` };
    }

    const cost = getSoulUpgradeCost(def, currentLevel);
    if (this.data.soulEssence < cost) {
      return {
        ok: false,
        message: `Need ${cost} Soul Essence (have ${this.data.soulEssence}).`,
        cost
      };
    }

    this.data.soulEssence -= cost;
    this.data.soulUpgrades[upgradeId] = currentLevel + 1;
    this.data.permanentSoulStats = computePermanentSoulBonuses(this.data.soulUpgrades);
    this.save();

    return {
      ok: true,
      upgradeDef: def,
      newLevel: currentLevel + 1,
      cost,
      remainingEssence: this.data.soulEssence,
      permanentBonuses: this.getPermanentSoulBonuses()
    };
  }

  // ==================== MONSTER MASTERY ====================

  getMastery(speciesId) {
    if (!speciesId) return createEmptyMasteryEntry();
    if (!this.data.mastery[speciesId]) {
      this.data.mastery[speciesId] = createEmptyMasteryEntry();
    }
    return this.data.mastery[speciesId];
  }

  addMasteryExp(speciesId, amount) {
    if (!speciesId || amount <= 0) {
      return { gainedExp: 0, levelsGained: 0, newLevel: 0, newlyUnlocked: [], messages: [] };
    }
    const entry = this.getMastery(speciesId);
    const result = grantSpeciesMasteryExp(entry, speciesId, amount);
    if (result.gainedExp > 0) {
      this.save();
    }
    return result;
  }

  getMasteryBonuses(speciesId) {
    return getMasteryBonuses(speciesId, this.getMastery(speciesId));
  }

  // ==================== BESTIARY & RECORDS ====================

  discoverMonster(monsterId) {
    if (!monsterId) return;
    if (!this.data.discoveredMonsters.includes(monsterId)) {
      this.data.discoveredMonsters.push(monsterId);
      this.save();
    }
  }

  recordPossession(monsterId) {
    this.discoverMonster(monsterId);
    this.data.totalPossessions += 1;
    this.save();
  }

  recordBattleWon(floor = 1, soulLevel = 1) {
    this.data.totalBattlesWon += 1;
    if (floor > this.data.highestFloor) this.data.highestFloor = floor;
    if (soulLevel > this.data.highestSoulLevel) this.data.highestSoulLevel = soulLevel;
    this.save();
  }

  recordSoulLevel(soulLevel) {
    if (soulLevel > this.data.highestSoulLevel) {
      this.data.highestSoulLevel = soulLevel;
      this.save();
    }
  }

  recordRunStarted() {
    this.data.runsPlayed += 1;
    this.save();
  }

  isDiscovered(monsterId) {
    return this.data.discoveredMonsters.includes(monsterId);
  }

  // ==================== ACTIVE RUN PERSISTENCE ====================

  saveRun(snapshot) {
    if (!this.storage || !snapshot) return;
    try {
      this.storage.setItem(RUN_SAVE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage errors
    }
  }

  loadRun() {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(RUN_SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  clearRun() {
    if (!this.storage) return;
    try {
      this.storage.removeItem(RUN_SAVE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  hasSavedRun() {
    return Boolean(this.loadRun());
  }

  getSummary() {
    return {
      ...this.data,
      discoveredMonsters: [...this.data.discoveredMonsters],
      soulUpgrades: { ...this.data.soulUpgrades },
      permanentSoulStats: { ...this.data.permanentSoulStats },
      materials: { ...this.data.materials },
      completedQuests: [...this.data.completedQuests],
      equipment: [...this.data.equipment],
      relics: [...this.data.relics]
    };
  }
}
