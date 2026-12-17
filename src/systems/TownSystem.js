import { getQuestById } from '../data/quests.js';
import { getShopItemById } from '../data/shop.js';
import { getMaterialById } from '../data/materials.js';
import { grantSoulExp } from './LevelSystem.js';

export const MAX_PLAYER_NAME_LENGTH = 16;

/**
 * Validates player custom display name on the Naming Screen.
 * Prevents empty names, enforces max length, and preserves Fatehowl as original vessel identity.
 */
export function validatePlayerName(rawName) {
  if (typeof rawName !== 'string') {
    return { ok: false, reason: 'Please enter a name.' };
  }
  const trimmed = rawName.trim();
  if (trimmed.length === 0) {
    return { ok: false, reason: 'Name cannot be empty.' };
  }
  if (trimmed.length > MAX_PLAYER_NAME_LENGTH) {
    return {
      ok: false,
      reason: `Name must be ${MAX_PLAYER_NAME_LENGTH} characters or fewer.`
    };
  }
  if (!/^[A-Za-z0-9 _-]+$/.test(trimmed)) {
    return { ok: false, reason: 'Use only letters, numbers, spaces, - or _.' };
  }
  return { ok: true, name: trimmed };
}

/**
 * Checks whether the player has all required materials for a quest.
 */
export function canCompleteQuest(questId, materials = {}, completedQuests = []) {
  const quest = getQuestById(questId);
  if (!quest) return { ok: false, reason: 'Quest not found.' };
  if (completedQuests.includes(questId)) {
    return { ok: false, reason: 'Already completed.' };
  }
  for (const req of quest.requirements) {
    const owned = materials[req.materialId] ?? 0;
    if (owned < req.count) {
      const mat = getMaterialById(req.materialId);
      return {
        ok: false,
        reason: `Need ${req.count} ${mat?.name ?? req.materialId} (have ${owned}).`
      };
    }
  }
  return { ok: true, quest };
}

/**
 * Submits required materials and awards quest rewards (Gold, Soul EXP, Soul Essence).
 * Never allows submitting more materials than owned.
 */
export function submitQuest(questId, runManager, saveManager) {
  const check = canCompleteQuest(
    questId,
    saveManager.getMaterials(),
    saveManager.getCompletedQuests()
  );
  if (!check.ok) {
    return { ok: false, message: check.reason };
  }

  const quest = check.quest;
  for (const req of quest.requirements) {
    const ok = saveManager.consumeMaterial(req.materialId, req.count);
    if (!ok) {
      return { ok: false, message: 'Insufficient materials.' };
    }
  }

  saveManager.markQuestCompleted(quest.id);
  const goldGain = quest.rewards.gold ?? 0;
  const essenceGain = quest.rewards.soulEssence ?? 0;
  const expGain = quest.rewards.soulExp ?? 0;

  if (goldGain > 0) saveManager.addGold(goldGain);
  if (essenceGain > 0) saveManager.addSoulEssence(essenceGain);
  const expRes = expGain > 0 && runManager?.soul ? grantSoulExp(runManager.soul, expGain) : null;

  return {
    ok: true,
    quest,
    rewards: { gold: goldGain, soulEssence: essenceGain, soulExp: expGain },
    expRes,
    message: `Completed "${quest.title}"! +${goldGain}G, +${essenceGain} SE, +${expGain} EXP`
  };
}

/**
 * Purchases an item, possession relic, or equipment from the Item Shop.
 * Prevents purchases when Gold is insufficient.
 */
export function buyShopItem(itemId, runManager, saveManager) {
  const item = getShopItemById(itemId);
  if (!item) return { ok: false, message: 'Item not found.' };

  if (item.category === 'equipment' && saveManager.hasEquipment(item.id)) {
    return { ok: false, message: `Already own ${item.name}.` };
  }
  if (item.category === 'possession' && saveManager.hasRelic(item.id)) {
    return { ok: false, message: `Already own ${item.name}.` };
  }

  const gold = saveManager.getGold();
  if (gold < item.price) {
    return { ok: false, message: `Need ${item.price}G (have ${gold}G).` };
  }

  saveManager.spendGold(item.price);

  if (item.category === 'consumable') {
    runManager.addItem(item.id, 1);
  } else if (item.category === 'equipment') {
    saveManager.addEquipment(item.id);
    runManager.syncPermanentUpgrades();
  } else if (item.category === 'possession') {
    saveManager.addRelic(item.id);
  }

  return {
    ok: true,
    item,
    remainingGold: saveManager.getGold(),
    message: `Purchased ${item.name} for ${item.price}G!`
  };
}

/**
 * Sells 1 unit of a monster material for Gold.
 */
export function sellMaterial(materialId, saveManager) {
  const mat = getMaterialById(materialId);
  if (!mat) return { ok: false, message: 'Unknown material.' };
  const ok = saveManager.consumeMaterial(materialId, 1);
  if (!ok) return { ok: false, message: `No ${mat.name} to sell.` };
  saveManager.addGold(mat.sellPrice);
  return {
    ok: true,
    material: mat,
    earned: mat.sellPrice,
    message: `Sold 1 ${mat.name} for ${mat.sellPrice}G.`
  };
}

/**
 * Tavern rest: restores full Soul HP, active Monster Form HP, and Soul Energy.
 * Only permitted in safe Town locations (not during combat).
 */
export function restAtTavern(runManager, inCombat = false) {
  if (inCombat) {
    return { ok: false, message: 'Cannot rest during combat!' };
  }
  const soul = runManager.soul;
  const soulHealed = soul.heal(soul.maxHp);
  const energyRestored = soul.restoreEnergy(soul.maxEnergy);
  const active = runManager.getActiveUnit();
  const formHealed = !active.isSoul ? active.heal(active.maxHp) : 0;
  runManager.saveCurrentRun();

  return {
    ok: true,
    soulHealed,
    formHealed,
    energyRestored,
    message: `Rested at The Amber Hearth! HP & Soul Energy fully restored.`
  };
}
