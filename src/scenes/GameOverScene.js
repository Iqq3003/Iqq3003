import Phaser from 'phaser';
import { gameManager } from '../managers/GameManager.js';
import { buildQuickBattleEncounter } from '../systems/DungeonSystem.js';
import { createButton, createPanel, THEME } from '../ui/RetroUI.js';
import { soundFX } from '../utils/SoundFX.js';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  create(data = {}) {
    const result = data.result ?? 'defeat';
    if (result === 'defeat') soundFX.defeat();
    else soundFX.victory();

    this.add.image(0, 0, 'bg_cursed_forest').setOrigin(0, 0);
    this.add.rectangle(0, 0, 640, 360, 0x09040e, 0.8).setOrigin(0, 0);

    const run = gameManager.runManager;
    const summary = data.summary ?? run.finalizeRun(result);
    const saveSummary = gameManager.saveManager.getSummary();

    const isDefeat = summary.result === 'defeat';
    createPanel(this, 86, 28, 468, 304, {
      borderColor: isDefeat ? THEME.danger : 0x5ef2ff,
      alpha: 0.96
    });

    this.add
      .text(320, 52, isDefeat ? 'RUN SUMMARY — SOUL EXTINGUISHED' : 'RUN SUMMARY — RETURNED TO SANCTUARY', {
        fontFamily: THEME.fontFamily,
        fontSize: '15px',
        fontStyle: 'bold',
        color: isDefeat ? THEME.textRed : THEME.textCyan
      })
      .setOrigin(0.5);

    this.add
      .text(320, 72, 'Temporary run forms & items reset. Soul Essence, Upgrades & Mastery persist!', {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        color: THEME.textMuted
      })
      .setOrigin(0.5);

    const b = summary.essenceBreakdown;
    const leftLines = [
      `Run Result:         ${isDefeat ? 'DEFEAT' : 'CONCLUDED'}`,
      `Floor Reached:      Floor ${summary.floor}`,
      `Rooms Cleared:      ${summary.roomsCleared}`,
      `Enemies Defeated:   ${summary.enemiesDefeated}`,
      `Elites / Bosses:    ${summary.elitesDefeated} / ${summary.bossesDefeated}`,
      `Monsters Possessed: ${summary.monstersPossessed}`,
      `Bestiary Preserved: ${saveSummary.discoveredMonsters.length} species`
    ];

    const rightLines = [
      'SOUL ESSENCE EARNED:',
      `Rooms:        +${b.rooms} SE`,
      `Enemies:      +${b.enemies} SE`,
      `Possessions:  +${b.possessions} SE`,
      `Elites/Boss:  +${b.elites + b.bosses} SE`,
      `Floor Bonus:  +${b.floorBonus} SE`,
      `TOTAL EARNED: +${summary.soulEssenceEarned} SE`
    ];

    this.add.text(106, 94, leftLines.join('\n'), {
      fontFamily: THEME.fontFamily,
      fontSize: '10px',
      color: THEME.textMain,
      lineSpacing: 6
    });

    this.add.text(356, 94, rightLines.join('\n'), {
      fontFamily: THEME.fontFamily,
      fontSize: '10px',
      color: THEME.textGold,
      lineSpacing: 6
    });

    // Permanent Balance Highlight Bar
    const balBox = this.add.rectangle(320, 232, 424, 24, 0x1d1333, 1);
    balBox.setStrokeStyle(1, 0xffd257, 1);
    this.add
      .text(320, 232, `PERMANENT SOUL ESSENCE BALANCE: ${gameManager.saveManager.getSoulEssence()} SE`, {
        fontFamily: THEME.fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color: THEME.textGold
      })
      .setOrigin(0.5);

    const mode = data.mode ?? summary.mode ?? 'dungeon';

    createButton(
      this,
      108,
      258,
      204,
      26,
      'SOUL UPGRADES',
      () => {
        this.scene.start('SoulUpgradeScene', { returnScene: 'MenuScene' });
      },
      { borderColor: 0xffd257, textColor: THEME.textGold }
    );

    createButton(
      this,
      328,
      258,
      204,
      26,
      'MONSTER MASTERY',
      () => {
        this.scene.start('MasteryScene', { returnScene: 'MenuScene' });
      },
      { borderColor: 0x5ef2ff, textColor: THEME.textCyan }
    );

    createButton(
      this,
      108,
      292,
      204,
      26,
      'START NEW RUN',
      () => {
        if (mode === 'quick_battle') {
          gameManager.startNewRun('quick_battle');
          this.scene.start('BattleScene', {
            mode: 'quick_battle',
            roomLabel: 'Cursed Clearing — Quick Battle',
            roomType: 'combat',
            enemies: buildQuickBattleEncounter()
          });
        } else {
          gameManager.startNewRun('dungeon');
          this.scene.start('DungeonScene');
        }
      },
      { borderColor: 0x5ef2ff, textColor: THEME.textCyan }
    );

    createButton(this, 328, 292, 204, 26, 'MAIN MENU', () => {
      this.scene.start('MenuScene');
    });
  }
}
