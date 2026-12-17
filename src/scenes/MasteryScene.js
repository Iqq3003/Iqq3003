import Phaser from 'phaser';
import { gameManager } from '../managers/GameManager.js';
import { getAllMonsterDefinitions } from '../data/monsters.js';
import {
  getMasteryExpForNextLevel,
  getMasteryMilestones,
  MAX_MASTERY_LEVEL
} from '../data/mastery.js';
import { ELEMENT_COLORS } from '../data/elements.js';
import { resolveSpriteFlipX } from '../systems/StatSystem.js';
import { createBar, createButton, createPanel, THEME } from '../ui/RetroUI.js';

export class MasteryScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MasteryScene' });
  }

  create(data = {}) {
    this.returnScene = data.returnScene ?? 'MenuScene';
    this.save = gameManager.saveManager;
    this.speciesList = getAllMonsterDefinitions();
    this.selectedIndex = 0;

    this.add.image(0, 0, 'bg_cursed_forest').setOrigin(0, 0);
    this.add.rectangle(0, 0, 640, 360, 0x090612, 0.8).setOrigin(0, 0);

    // Header
    createPanel(this, 10, 8, 620, 34);
    this.add
      .text(22, 25, 'MONSTER MASTERY (PERMANENT SPECIES PROGRESSION)', {
        fontFamily: THEME.fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color: THEME.textCyan
      })
      .setOrigin(0, 0.5);

    createButton(this, 536, 13, 84, 24, 'BACK', () => {
      this.scene.start(this.returnScene);
    });

    // Left list panel
    createPanel(this, 10, 48, 210, 302);
    // Right detail panel
    createPanel(this, 228, 48, 402, 302);

    this.listContainer = this.add.container(0, 0);
    this.detailContainer = this.add.container(0, 0);

    this.renderList();
    this.renderDetail();
  }

  renderList() {
    this.listContainer.removeAll(true);

    this.speciesList.forEach((def, idx) => {
      const y = 58 + idx * 54;
      const entry = this.save.getMastery(def.id);
      const isSelected = idx === this.selectedIndex;
      const isMax = entry.level >= MAX_MASTERY_LEVEL;
      const nextExp = getMasteryExpForNextLevel(entry.level);

      const label = `${def.name}  [Lv.${entry.level}/${MAX_MASTERY_LEVEL}]\n${isMax ? 'MAX MASTERY' : `EXP ${entry.exp}/${nextExp}`}`;
      const btn = createButton(
        this,
        20,
        y,
        190,
        40,
        label,
        () => {
          this.selectedIndex = idx;
          this.renderList();
          this.renderDetail();
        },
        {
          fontSize: '9px',
          borderColor: isSelected ? 0x5ef2ff : THEME.panelBorder,
          fill: isSelected ? 0x311e52 : THEME.btnBg,
          textColor: entry.level > 0 ? THEME.textMain : THEME.textMuted
        }
      );

      const bar = createBar(this, 20, y + 42, 190, 5, isMax ? 0xffd257 : 0x5ef2ff);
      bar.setRatio(isMax ? 1 : nextExp > 0 ? entry.exp / nextExp : 0);

      this.listContainer.add([btn.container, bar.container]);
    });
  }

  renderDetail() {
    this.detailContainer.removeAll(true);
    const def = this.speciesList[this.selectedIndex];
    if (!def) return;

    const entry = this.save.getMastery(def.id);
    const milestones = getMasteryMilestones(def.id);
    const isMax = entry.level >= MAX_MASTERY_LEVEL;
    const nextExp = getMasteryExpForNextLevel(entry.level);

    const sprite = this.add.sprite(276, 98, def.sprite.key).setScale(2.1);
    sprite.setFlipX(resolveSpriteFlipX(def.sprite.defaultFacing ?? 'left', 'player'));
    sprite.play(def.sprite.idleAnim);

    const nameText = this.add.text(328, 58, `${def.name.toUpperCase()} MASTERY`, {
      fontFamily: THEME.fontFamily,
      fontSize: '14px',
      fontStyle: 'bold',
      color: ELEMENT_COLORS[def.element] ?? THEME.textCyan
    });

    const lvlText = this.add.text(
      328,
      78,
      `Mastery Level: ${entry.level} / ${MAX_MASTERY_LEVEL}   |   ${isMax ? 'MAXED' : `EXP: ${entry.exp} / ${nextExp}`}`,
      {
        fontFamily: THEME.fontFamily,
        fontSize: '9px',
        color: THEME.textGold
      }
    );

    const expBar = createBar(this, 328, 94, 286, 8, isMax ? 0xffd257 : 0x5ef2ff);
    expBar.setRatio(isMax ? 1 : nextExp > 0 ? entry.exp / nextExp : 0);

    const hintText = this.add.text(
      328,
      108,
      'Earn Mastery EXP by possessing, fighting, using species skills, and clearing encounters in this form.',
      {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        color: THEME.textMuted,
        wordWrap: { width: 286 }
      }
    );

    const rewardsHeader = this.add.text(240, 144, 'MASTERY MILESTONE REWARDS:', {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      fontStyle: 'bold',
      color: THEME.textCyan
    });

    this.detailContainer.add([sprite, nameText, lvlText, expBar.container, hintText, rewardsHeader]);

    milestones.forEach((m, idx) => {
      const y = 162 + idx * 36;
      const unlocked = entry.level >= m.level;

      const box = this.add.rectangle(240, y, 376, 31, unlocked ? 0x1c2b3a : 0x130d21, 0.95).setOrigin(0, 0);
      box.setStrokeStyle(1, unlocked ? 0x5ef2ff : 0x332452, 1);

      const badge = this.add.text(
        248,
        y + 4,
        `LV.${String(m.level).padStart(2)}  ${m.name}`,
        {
          fontFamily: THEME.fontFamily,
          fontSize: '9px',
          fontStyle: 'bold',
          color: unlocked ? THEME.textCyan : THEME.textMuted
        }
      );

      const status = this.add
        .text(608, y + 4, unlocked ? '[UNLOCKED]' : '[LOCKED]', {
          fontFamily: THEME.fontFamily,
          fontSize: '8px',
          fontStyle: 'bold',
          color: unlocked ? '#6be38e' : '#73678c'
        })
        .setOrigin(1, 0);

      const desc = this.add.text(248, y + 17, m.description, {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        color: unlocked ? THEME.textMain : '#6a5e82'
      });

      this.detailContainer.add([box, badge, status, desc]);
    });
  }
}
