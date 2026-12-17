import { SaveManager } from './SaveManager.js';
import { RunManager } from './RunManager.js';

class GameManager {
  constructor() {
    this.saveManager = new SaveManager();
    this.runManager = new RunManager(this.saveManager);
  }

  startNewRun(mode = 'dungeon', options = {}) {
    this.runManager.resetRun(mode, true, options);
    return this.runManager;
  }

  continueSavedRun() {
    return this.runManager.loadSavedRun();
  }

  /**
   * Called after player confirms their custom name following the Cave Exit sequence.
   * Preserves Fatehowl's original identity, awards prologue arrival materials/Gold,
   * and marks Dawnwatch Town unlocked.
   */
  completePrologueAndEnterTown(customName) {
    this.saveManager.setPlayerName(customName);
    this.saveManager.setPrologueCompleted(true);
    this.saveManager.setInTown(true);
    this.saveManager.discoverMonster('fatehowl');

    // Ensure player arrives in Dawnwatch with enough prologue trophies to try the Quest Board & Shop
    const mats = this.saveManager.getMaterials();
    if ((mats.wolf_fang ?? 0) < 2) {
      this.saveManager.addMaterial('wolf_fang', 2 - (mats.wolf_fang ?? 0));
    }
    if ((mats.slime_gel ?? 0) < 1) {
      this.saveManager.addMaterial('slime_gel', 1);
    }
    if (this.saveManager.getGold() < 30) {
      this.saveManager.addGold(30 - this.saveManager.getGold());
    }

    this.runManager.isPrologue = false;
    this.runManager.saveCurrentRun();
    this.saveManager.save();
  }
}

export const gameManager = new GameManager();
