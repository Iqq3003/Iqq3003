import Phaser from 'phaser';
import { gameManager } from '../managers/GameManager.js';
import { getSoulUpgradeCost, SOUL_UPGRADES } from '../data/soulUpgrades.js';
import { Soul } from '../entities/Soul.js';
import { createButton, createPanel, THEME } from '../ui/RetroUI.js';
import { soundFX } from '../utils/SoundFX.js';

export class SoulUpgradeScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SoulUpgradeScene' });
  }

  create(data = {}) {
    this.returnScene = data.returnScene ?? 'MenuScene';
    this.save = gameManager.saveManager;

    this.add.image(0, 0, 'bg_cursed_forest').setOrigin(0, 0);
    this.add.rectangle(0, 0, 640, 360, 0x090612, 0.8).setOrigin(0, 0);

    // Header
    createPanel(this, 10, 8, 620, 34);
    this.add
      .text(22, 25, 'PERMANENT SOUL UPGRADES', {
        fontFamily: THEME.fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: THEME.textCyan
      })
      .setOrigin(0, 0.5);

    this.essenceText = this.add
      .text(520, 25, '', {
        fontFamily: THEME.fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color: THEME.textGold
      })
      .setOrigin(1, 0.5);

    createButton(this, 536, 13, 84, 24, 'BACK', () => {
      this.scene.start(this.returnScene);
    });

    // Left panel: 7 upgrades
    createPanel(this, 10, 48, 396, 302);
    // Right panel: Resulting permanent Soul stats
    createPanel(this, 414, 48, 216, 302);

    this.listContainer = this.add.container(0, 0);
    this.summaryContainer = this.add.container(0, 0);

    this.renderAll();
  }

  renderAll() {
    const essence = this.save.getSoulEssence();
    this.essenceText.setText(`SOUL ESSENCE: ${essence} SE`);

    this.renderUpgradeList(essence);
    this.renderSummaryPanel();
  }

  renderUpgradeList(essence) {
    this.listContainer.removeAll(true);

    const header = this.add.text(22, 56, 'UPGRADE              LV       BONUS        COST', {
      fontFamily: THEME.fontFamily,
      fontSize: '8px',
      fontStyle: 'bold',
      color: THEME.textMuted
    });
    this.listContainer.add(header);

    SOUL_UPGRADES.forEach((def, idx) => {
      const y = 72 + idx * 38;
      const lvl = this.save.getSoulUpgradeLevel(def.id);
      const isMax = lvl >= def.maxLevel;
      const cost = isMax ? 0 : getSoulUpgradeCost(def, lvl);
      const canBuy = !isMax && essence >= cost;

      const totalBonus = lvl * def.perLevel;
      const bonusStr = `+${totalBonus} ${def.statLabel}`;

      const nameTxt = this.add.text(
        22,
        y + 3,
        `${def.name.padEnd(15)} Lv.${String(lvl).padStart(2)}/${def.maxLevel}  ${bonusStr.padEnd(10)}`,
        {
          fontFamily: THEME.fontFamily,
          fontSize: '9px',
          fontStyle: 'bold',
          color: THEME.textMain
        }
      );

      const descTxt = this.add.text(22, y + 17, def.description, {
        fontFamily: THEME.fontFamily,
        fontSize: '7px',
        color: THEME.textMuted
      });

      const btnLabel = isMax ? 'MAXED' : `${cost} SE`;
      const btn = createButton(
        this,
        304,
        y + 3,
        92,
        24,
        btnLabel,
        () => {
          const res = this.save.purchaseSoulUpgrade(def.id);
          if (res.ok) {
            soundFX.heal();
            gameManager.runManager.syncPermanentUpgrades();
            this.renderAll();
          }
        },
        {
          disabled: !canBuy,
          fontSize: '9px',
          borderColor: canBuy ? 0xffd257 : THEME.panelBorder,
          textColor: canBuy ? THEME.textGold : '#5d5473'
        }
      );

      this.listContainer.add([nameTxt, descTxt, btn.container]);
    });
  }

  renderSummaryPanel() {
    this.summaryContainer.removeAll(true);

    const bonuses = this.save.getPermanentSoulBonuses();
    const previewSoul = new Soul({ permanentBonuses: bonuses });

    const title = this.add.text(426, 58, 'PERMANENT SOUL STATS', {
      fontFamily: THEME.fontFamily,
      fontSize: '10px',
      fontStyle: 'bold',
      color: THEME.textCyan
    });

    const sprite = this.add.sprite(522, 102, 'player_soul').setScale(2);
    sprite.play('soul_idle');

    const lines = [
      `HP:   ${previewSoul.baseStats.hp} + ${bonuses.hp} = ${previewSoul.maxHp}`,
      `ATK:  ${previewSoul.baseStats.atk} + ${bonuses.atk} = ${previewSoul.atk}`,
      `DEF:  ${previewSoul.baseStats.def} + ${bonuses.def} = ${previewSoul.def}`,
      `SPD:  ${previewSoul.baseStats.spd} + ${bonuses.spd} = ${previewSoul.spd}`,
      `INT:  ${previewSoul.baseStats.int} + ${bonuses.int} = ${previewSoul.int}`,
      `LUK:  ${previewSoul.baseStats.luk} + ${bonuses.luk} = ${previewSoul.luk}`,
      `EN:   ${previewSoul.baseMaxEnergy} + ${bonuses.maxEnergy} = ${previewSoul.maxEnergy}`,
      `Possess Cost: -${bonuses.possessionCostReduction} EN`
    ];

    const statsText = this.add.text(426, 140, lines.join('\n'), {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      color: THEME.textMain,
      lineSpacing: 6
    });

    const note = this.add.text(
      426,
      284,
      'Permanent upgrades persist across all runs and stack with in-run Status Points and Possession Fusion.',
      {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        color: THEME.textMuted,
        wordWrap: { width: 192 },
        lineSpacing: 3
      }
    );

    this.summaryContainer.add([title, sprite, statsText, note]);
  }
}
