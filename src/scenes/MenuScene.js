import Phaser from 'phaser';
import { gameManager } from '../managers/GameManager.js';
import { getAllMonsterDefinitions } from '../data/monsters.js';
import { buildQuickBattleEncounter } from '../systems/DungeonSystem.js';
import { resolveSpriteFlipX } from '../systems/StatSystem.js';
import { createButton, createPanel, THEME } from '../ui/RetroUI.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    this.add.image(0, 0, 'bg_cursed_forest').setOrigin(0, 0);
    this.add.rectangle(0, 0, 640, 360, 0x090612, 0.35).setOrigin(0, 0);

    // Decorative animated sprites
    const soulSprite = this.add.sprite(320, 118, 'player_soul').setScale(2.2);
    soulSprite.setFlipX(resolveSpriteFlipX('right', 'player'));
    soulSprite.play('soul_idle');
    this.tweens.add({
      targets: soulSprite,
      y: 110,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const wolfSprite = this.add.sprite(96, 232, 'monster_wolf').setScale(2.2).setAlpha(0.75);
    wolfSprite.setFlipX(resolveSpriteFlipX('left', 'player'));
    wolfSprite.play('wolf_idle');

    const slimeSprite = this.add.sprite(544, 238, 'monster_slime').setScale(2.2).setAlpha(0.75);
    slimeSprite.setFlipX(resolveSpriteFlipX('left', 'enemy'));
    slimeSprite.play('slime_idle');

    // Title Banner
    this.add
      .text(320, 38, 'MONSTER SOUL', {
        fontFamily: THEME.fontFamily,
        fontSize: '30px',
        fontStyle: 'bold',
        color: THEME.textCyan,
        stroke: '#160b29',
        strokeThickness: 6
      })
      .setOrigin(0.5);

    this.add
      .text(320, 66, 'Become the monster. Experience its power. Survive through possession.', {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        color: THEME.textMain
      })
      .setOrigin(0.5);

    // Permanent Soul Essence badge
    const soulEssence = gameManager.saveManager.getSoulEssence();
    this.add
      .text(320, 154, `SOUL ESSENCE: ${soulEssence} SE`, {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        fontStyle: 'bold',
        color: THEME.textGold,
        backgroundColor: '#160f28',
        padding: { x: 8, y: 2 }
      })
      .setOrigin(0.5);

    const hasSavedRun = gameManager.saveManager.hasSavedRun();
    const prologueDone = gameManager.saveManager.isPrologueCompleted();
    const hasTopSlot = prologueDone || hasSavedRun;
    const panelY = hasTopSlot ? 166 : 176;
    const panelH = hasTopSlot ? 150 : 122;

    createPanel(this, 174, panelY, 292, panelH, { alpha: 0.92 });

    let nextY = panelY + 10;

    if (prologueDone) {
      createButton(
        this,
        186,
        nextY,
        268,
        25,
        `ENTER DAWNWATCH (${gameManager.saveManager.getPlayerName() || 'Fatehowl'})`,
        () => {
          gameManager.continueSavedRun();
          this.scene.start('TownScene');
        },
        { borderColor: 0xffd257, textColor: THEME.textGold, fontSize: '9px' }
      );
      nextY += 31;
    } else if (hasSavedRun) {
      createButton(
        this,
        186,
        nextY,
        268,
        24,
        'CONTINUE CHAPTER 0 RUN',
        () => {
          if (gameManager.continueSavedRun()) {
            this.scene.start('DungeonScene');
          }
        },
        { borderColor: 0xffd257, textColor: THEME.textGold, fontSize: '10px' }
      );
      nextY += 30;
    }

    createButton(
      this,
      186,
      nextY,
      268,
      28,
      prologueDone ? 'START NEW DUNGEON RUN' : 'CHAPTER 0: THE AWAKENING',
      () => {
        gameManager.startNewRun('dungeon', { isPrologue: !prologueDone, keepTownVessel: prologueDone });
        this.scene.start('DungeonScene');
      },
      { borderColor: 0x5ef2ff, textColor: THEME.textCyan }
    );
    nextY += 35;

    createButton(
      this,
      186,
      nextY,
      130,
      26,
      'SOUL UPGRADES',
      () => {
        this.scene.start('SoulUpgradeScene', { returnScene: 'MenuScene' });
      },
      { borderColor: 0xffd257, textColor: THEME.textGold, fontSize: '9px' }
    );

    createButton(
      this,
      324,
      nextY,
      130,
      26,
      'MONSTER MASTERY',
      () => {
        this.scene.start('MasteryScene', { returnScene: 'MenuScene' });
      },
      { borderColor: 0x5ef2ff, textColor: THEME.textCyan, fontSize: '9px' }
    );
    nextY += 32;

    createButton(
      this,
      186,
      nextY,
      130,
      25,
      'QUICK BATTLE',
      () => {
        gameManager.startNewRun('quick_battle');
        this.scene.start('BattleScene', {
          mode: 'quick_battle',
          roomLabel: 'Cursed Clearing — Quick Battle',
          roomType: 'combat',
          enemies: buildQuickBattleEncounter()
        });
      },
      { fontSize: '9px' }
    );

    createButton(
      this,
      324,
      nextY,
      130,
      25,
      'BESTIARY',
      () => {
        this.scene.start('CollectionScene', { mode: 'bestiary', returnScene: 'MenuScene' });
      },
      { fontSize: '9px' }
    );

    const summary = gameManager.saveManager.getSummary();
    const totalSpecies = getAllMonsterDefinitions().length;
    this.add
      .text(
        320,
        340,
        `Bestiary: ${summary.discoveredMonsters.length}/${totalSpecies}  |  Possessions: ${summary.totalPossessions}  |  Wins: ${summary.totalBattlesWon}  |  Best Soul Lv.${summary.highestSoulLevel}`,
        {
          fontFamily: THEME.fontFamily,
          fontSize: '10px',
          color: THEME.textMuted
        }
      )
      .setOrigin(0.5);
  }
}
