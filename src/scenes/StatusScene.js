import Phaser from 'phaser';
import { gameManager } from '../managers/GameManager.js';
import {
  resolveSpriteFlipX,
  STAT_DESCRIPTIONS,
  STAT_KEYS,
  STAT_LABELS,
  UPGRADE_PER_POINT
} from '../systems/StatSystem.js';
import { ELEMENT_COLORS } from '../data/elements.js';
import { createBar, createButton, createPanel, THEME } from '../ui/RetroUI.js';
import { soundFX } from '../utils/SoundFX.js';

export class StatusScene extends Phaser.Scene {
  constructor() {
    super({ key: 'StatusScene' });
  }

  create(data = {}) {
    this.returnScene = data.returnScene ?? 'DungeonScene';
    this.run = gameManager.runManager;

    this.add.image(0, 0, 'bg_cursed_forest').setOrigin(0, 0);
    this.add.rectangle(0, 0, 640, 360, 0x090612, 0.78).setOrigin(0, 0);

    // Header
    createPanel(this, 10, 8, 620, 34);
    this.add
      .text(22, 25, 'SOUL STATUS & POSSESSION FUSION', {
        fontFamily: THEME.fontFamily,
        fontSize: '12px',
        fontStyle: 'bold',
        color: THEME.textCyan
      })
      .setOrigin(0, 0.5);

    this.headerPointsText = this.add
      .text(468, 25, '', {
        fontFamily: THEME.fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color: THEME.textGold
      })
      .setOrigin(1, 0.5);

    createButton(this, 536, 13, 84, 24, 'BACK', () => {
      this.scene.start(this.returnScene);
    });

    // Left Panel: Soul Base / Upgrade Allocation
    createPanel(this, 10, 48, 324, 302);
    // Right Panel: Active Form & Derived Fusion Summary
    createPanel(this, 342, 48, 288, 302);

    this.leftContainer = this.add.container(0, 0);
    this.rightContainer = this.add.container(0, 0);

    this.renderAll();
  }

  renderAll() {
    const soul = this.run.soul;
    this.headerPointsText.setText(`POINTS: ${soul.statusPoints}`);
    this.headerPointsText.setColor(soul.statusPoints > 0 ? THEME.textGold : THEME.textMuted);

    this.renderSoulUpgradePanel();
    this.renderDerivedFusionPanel();
  }

  renderSoulUpgradePanel() {
    this.leftContainer.removeAll(true);
    const soul = this.run.soul;
    const derived = soul.getDerivedStats();
    const nextExp = soul.getNextLevelExp();

    const title = this.add.text(22, 58, `SOUL LV.${soul.level}  (EXP ${soul.exp}/${nextExp})`, {
      fontFamily: THEME.fontFamily,
      fontSize: '11px',
      fontStyle: 'bold',
      color: THEME.textCyan
    });
    const expBar = createBar(this, 22, 74, 300, 7, 0x70d6ff);
    expBar.setRatio(nextExp > 0 ? soul.exp / nextExp : 0);

    const colHeader = this.add.text(22, 88, 'STAT   BASE  PTS  DERIVED   UPGRADE', {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      fontStyle: 'bold',
      color: THEME.textMuted
    });

    this.leftContainer.add([title, expBar.container, colHeader]);

    STAT_KEYS.forEach((key, idx) => {
      const y = 108 + idx * 32;
      const baseVal = soul.baseStats[key];
      const pts = soul.allocatedPoints[key] ?? 0;
      const derivedVal = key === 'hp' ? derived.maxHp : derived[key];
      const gain = UPGRADE_PER_POINT[key];

      const rowText = this.add.text(
        22,
        y + 5,
        `${STAT_LABELS[key].padEnd(4)}   ${String(baseVal).padStart(3)}   +${String(pts).padEnd(2)}    ${String(derivedVal).padStart(3)}`,
        {
          fontFamily: THEME.fontFamily,
          fontSize: '10px',
          color: THEME.textMain
        }
      );

      const descText = this.add.text(22, y + 19, STAT_DESCRIPTIONS[key], {
        fontFamily: THEME.fontFamily,
        fontSize: '7px',
        color: THEME.textMuted
      });

      const canSpend = soul.statusPoints > 0;
      const upBtn = createButton(
        this,
        244,
        y + 2,
        78,
        22,
        `+1 (+${gain})`,
        () => {
          const res = this.run.allocateSoulStat(key);
          if (res.ok) {
            soundFX.heal();
            this.renderAll();
          }
        },
        {
          disabled: !canSpend,
          fontSize: '9px',
          borderColor: canSpend ? 0x5ef2ff : THEME.panelBorder,
          textColor: canSpend ? THEME.textCyan : '#5d5473'
        }
      );

      this.leftContainer.add([rowText, descText, upBtn.container]);
    });

    // Soul Passive footer
    const passiveHeader = this.add.text(22, 304, 'SOUL PASSIVE (APPLIES TO ALL FORMS):', {
      fontFamily: THEME.fontFamily,
      fontSize: '8px',
      fontStyle: 'bold',
      color: THEME.textGold
    });
    const passiveLine = this.add.text(
      22,
      317,
      soul.passives.map((p) => `${p.name}: ${p.description}`).join('\n'),
      {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        color: THEME.textMain,
        wordWrap: { width: 300 }
      }
    );
    this.leftContainer.add([passiveHeader, passiveLine]);
  }

  renderDerivedFusionPanel() {
    this.rightContainer.removeAll(true);
    const soul = this.run.soul;
    const active = this.run.getActiveUnit();
    const soulDerived = soul.getDerivedStats();

    const modeBadge = this.add.text(
      354,
      58,
      active.isSoul ? 'ACTIVE: SOUL FORM' : `POSSESSED FORM: ${active.name.toUpperCase()}`,
      {
        fontFamily: THEME.fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color: active.isSoul ? THEME.textCyan : (ELEMENT_COLORS[active.element] ?? THEME.textGold)
      }
    );

    const sprite = this.add.sprite(386, 104, active.spriteKey).setScale(1.8);
    sprite.setFlipX(resolveSpriteFlipX(active.defaultFacing, 'player'));
    sprite.play(active.idleAnim);

    const hpLine = this.add.text(424, 82, `HP: ${active.hp} / ${active.maxHp}`, {
      fontFamily: THEME.fontFamily,
      fontSize: '10px',
      fontStyle: 'bold',
      color: THEME.textMain
    });

    const roleLine = this.add.text(424, 98, `${active.element} · ${active.role}`, {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      color: THEME.textMuted
    });

    this.rightContainer.add([modeBadge, sprite, hpLine, roleLine]);

    if (!active.isSoul) {
      const formNextExp = active.getNextLevelExp();
      const formLvl = this.add.text(
        424,
        114,
        `Form Lv.${active.level}  EXP ${active.exp}/${formNextExp}`,
        {
          fontFamily: THEME.fontFamily,
          fontSize: '9px',
          color: THEME.textGold
        }
      );
      const formExpBar = createBar(this, 424, 128, 192, 6, 0xffd257);
      formExpBar.setRatio(formNextExp > 0 ? active.exp / formNextExp : 0);

      const monDerived = active.getOwnDerivedStats();
      const fused = active.getDerivedStats();

      const fusionHeader = this.add.text(354, 146, 'FUSION: MONSTER + (SOUL×0.5) = FINAL', {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        fontStyle: 'bold',
        color: THEME.textCyan
      });

      const lines = STAT_KEYS.map((key) => {
        const sVal = key === 'hp' ? soulDerived.maxHp : soulDerived[key];
        const sHalf = Math.round(sVal * 0.5);
        const mVal = key === 'hp' ? monDerived.maxHp : monDerived[key];
        const fVal = key === 'hp' ? fused.maxHp : fused[key];
        return `${STAT_LABELS[key].padEnd(3)} : ${String(mVal).padStart(3)} + ${String(sHalf).padStart(3)} = ${String(fVal).padStart(3)}`;
      });

      const fusionTable = this.add.text(354, 162, lines.join('\n'), {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        color: THEME.textMain,
        lineSpacing: 5
      });

      const passiveHeader = this.add.text(354, 266, 'ACTIVE PASSIVES:', {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        fontStyle: 'bold',
        color: THEME.textGold
      });

      const passiveText = this.add.text(
        354,
        280,
        active
          .getAllPassives()
          .map((p) => `• ${p.name}`)
          .join('\n'),
        {
          fontFamily: THEME.fontFamily,
          fontSize: '9px',
          color: THEME.textMain,
          lineSpacing: 3
        }
      );

      this.rightContainer.add([
        formLvl,
        formExpBar.container,
        fusionHeader,
        fusionTable,
        passiveHeader,
        passiveText
      ]);
    } else {
      const infoHeader = this.add.text(354, 146, 'DERIVED SOUL STATUS', {
        fontFamily: THEME.fontFamily,
        fontSize: '9px',
        fontStyle: 'bold',
        color: THEME.textCyan
      });

      const lines = STAT_KEYS.map((key) => {
        const val = key === 'hp' ? soulDerived.maxHp : soulDerived[key];
        return `${STAT_LABELS[key].padEnd(3)} : ${String(val).padStart(3)}`;
      });

      const statsText = this.add.text(354, 164, lines.join('\n'), {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        color: THEME.textMain,
        lineSpacing: 5
      });

      const note = this.add.text(
        354,
        268,
        'Possess a weakened monster in battle to fuse your Soul stats with its body:\nFinal Stat = Soul Stat + Monster Stat',
        {
          fontFamily: THEME.fontFamily,
          fontSize: '8px',
          color: THEME.textMuted,
          wordWrap: { width: 264 },
          lineSpacing: 3
        }
      );

      this.rightContainer.add([infoHeader, statsText, note]);
    }
  }
}
