import Phaser from 'phaser';
import { gameManager } from '../managers/GameManager.js';
import { ROOM_TYPES } from '../systems/DungeonSystem.js';
import { CHAPTER_0_HINTS, getFloorDefinition } from '../data/balance.js';
import { resolveSpriteFlipX } from '../systems/StatSystem.js';
import { createBar, createButton, createPanel, THEME } from '../ui/RetroUI.js';
import { soundFX } from '../utils/SoundFX.js';

export class DungeonScene extends Phaser.Scene {
  constructor() {
    super({ key: 'DungeonScene' });
  }

  create() {
    this.run = gameManager.runManager;
    this.modalContainer = null;

    this.add.image(0, 0, 'bg_cursed_forest').setOrigin(0, 0);
    this.add.rectangle(0, 0, 640, 360, 0x0b0714, 0.58).setOrigin(0, 0);

    // Header
    const floorDef = getFloorDefinition(this.run.floor);
    createPanel(this, 10, 8, 620, 34);
    this.add
      .text(22, 25, `F${this.run.floor}: ${floorDef.name.toUpperCase()} (${floorDef.difficulty})`, {
        fontFamily: THEME.fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color: THEME.textCyan
      })
      .setOrigin(0, 0.5);

    this.add
      .text(
        618,
        25,
        `SOUL LV.${this.run.soul.level}  |  PTS: ${this.run.soul.statusPoints}  |  ${gameManager.saveManager.getSoulEssence()} SE`,
        {
          fontFamily: THEME.fontFamily,
          fontSize: '10px',
          color: THEME.textGold
        }
      )
      .setOrigin(1, 0.5);

    // Node Path Panel
    createPanel(this, 10, 50, 620, 140);
    const hint = this.run.isPrologue
      ? CHAPTER_0_HINTS[Math.min(5, this.run.floor)] ?? 'DUNGEON PATH'
      : `DUNGEON PATH — ${floorDef.description}`;
    this.add.text(22, 58, hint, {
      fontFamily: THEME.fontFamily,
      fontSize: '8px',
      fontStyle: 'bold',
      color: this.run.isPrologue ? THEME.textGold : THEME.textMuted
    });

    this.renderRoomNodes();

    // Bottom Status & Controls Panel
    createPanel(this, 10, 198, 336, 152);
    this.renderPlayerSummary();

    createPanel(this, 356, 198, 274, 152);
    this.renderActionControls();
  }

  renderRoomNodes() {
    const rooms = this.run.rooms;
    const startX = 68;
    const stepX = 126;
    const y = 116;

    const gfx = this.add.graphics();
    for (let i = 0; i < rooms.length - 1; i++) {
      const x1 = startX + i * stepX;
      const x2 = startX + (i + 1) * stepX;
      const done = rooms[i].completed;
      gfx.lineStyle(2, done ? 0x5ef2ff : 0x3a285c, 1);
      gfx.lineBetween(x1 + 26, y, x2 - 26, y);
    }

    rooms.forEach((room, idx) => {
      const x = startX + idx * stepX;
      const isCurrent = idx === this.run.currentRoomIndex;
      const isDone = room.completed;

      let nodeColor = 0x24173d;
      let badge = 'CMB';
      if (room.type === ROOM_TYPES.ELITE) {
        nodeColor = 0x3b1847;
        badge = 'ELT';
      } else if (room.type === ROOM_TYPES.TREASURE) {
        nodeColor = 0x382e17;
        badge = 'TRS';
      } else if (room.type === ROOM_TYPES.EVENT) {
        nodeColor = 0x183047;
        badge = 'EVT';
      } else if (room.type === ROOM_TYPES.BOSS) {
        nodeColor = 0x4f1526;
        badge = 'BOS';
      }

      const borderCol = isCurrent ? 0x5ef2ff : isDone ? 0x4fd17b : 0x4b3078;
      const rect = this.add.rectangle(x, y, 52, 36, nodeColor, 1);
      rect.setStrokeStyle(isCurrent ? 2 : 1, borderCol, 1);

      this.add
        .text(x, y - 4, badge, {
          fontFamily: THEME.fontFamily,
          fontSize: '12px',
          fontStyle: 'bold',
          color: isCurrent ? THEME.textCyan : isDone ? '#6be38e' : THEME.textMain
        })
        .setOrigin(0.5);

      this.add
        .text(x, y + 10, isDone ? 'DONE' : isCurrent ? 'NEXT' : `R${idx + 1}`, {
          fontFamily: THEME.fontFamily,
          fontSize: '8px',
          color: isCurrent ? THEME.textGold : THEME.textMuted
        })
        .setOrigin(0.5);

      this.add
        .text(x, y + 32, room.label, {
          fontFamily: THEME.fontFamily,
          fontSize: '8px',
          color: isCurrent ? THEME.textMain : THEME.textMuted,
          align: 'center',
          wordWrap: { width: 108 }
        })
        .setOrigin(0.5, 0);

      if (isCurrent) {
        this.tweens.add({
          targets: rect,
          scaleX: 1.06,
          scaleY: 1.06,
          duration: 650,
          yoyo: true,
          repeat: -1
        });
      }
    });
  }

  renderPlayerSummary() {
    const active = this.run.getActiveUnit();
    const soul = this.run.soul;

    const preview = this.add.sprite(54, 266, active.spriteKey).setScale(2);
    preview.setFlipX(resolveSpriteFlipX(active.defaultFacing, 'player'));
    preview.play(active.idleAnim);

    const activeLabel = active.isSoul
      ? `ACTIVE: Soul Lv.${soul.level}`
      : `POSSESSED: ${active.name} Lv.${active.level}`;
    this.add.text(100, 206, activeLabel, {
      fontFamily: THEME.fontFamily,
      fontSize: '11px',
      fontStyle: 'bold',
      color: active.isSoul ? THEME.textCyan : THEME.textGold
    });

    this.add.text(
      100,
      222,
      `ATK ${active.atk} DEF ${active.def} SPD ${active.spd} INT ${active.int} LUK ${active.luk}`,
      {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        color: THEME.textMuted
      }
    );

    // Active Vessel HP
    this.add.text(100, 238, `${active.isSoul ? 'Soul' : 'Fused'} HP: ${active.hp}/${active.maxHp}`, {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      color: THEME.textMain
    });
    const activeBar = createBar(this, 100, 250, 232, 8, THEME.hpGreen);
    activeBar.setRatio(active.getHpRatio());

    // Soul EXP
    const soulNext = soul.getNextLevelExp();
    this.add.text(100, 264, `Soul Lv.${soul.level} EXP: ${soul.exp}/${soulNext}`, {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      color: '#9ee8ff'
    });
    const soulExpBar = createBar(this, 100, 276, 232, 6, 0x70d6ff);
    soulExpBar.setRatio(soulNext > 0 ? soul.exp / soulNext : 0);

    // Form EXP (if possessed) or Soul HP
    if (!active.isSoul) {
      const formNext = active.getNextLevelExp();
      this.add.text(100, 288, `${active.name} Lv.${active.level} EXP: ${active.exp}/${formNext}`, {
        fontFamily: THEME.fontFamily,
        fontSize: '9px',
        color: THEME.textGold
      });
      const formExpBar = createBar(this, 100, 300, 232, 6, 0xffd257);
      formExpBar.setRatio(formNext > 0 ? active.exp / formNext : 0);
    } else {
      this.add.text(100, 288, `Soul Energy: ${soul.energy}/${soul.maxEnergy}`, {
        fontFamily: THEME.fontFamily,
        fontSize: '9px',
        color: THEME.textCyan
      });
      const enBar = createBar(this, 100, 300, 232, 6, THEME.energyCyan);
      enBar.setRatio(soul.energy / soul.maxEnergy);
    }

    this.add.text(
      100,
      314,
      `Soul HP: ${soul.hp}/${soul.maxHp}  |  EN: ${soul.energy}/${soul.maxEnergy}  |  Forms: ${this.run.forms.length}`,
      {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        color: THEME.textMuted
      }
    );
  }

  renderActionControls() {
    const room = this.run.getCurrentRoom();
    const pts = this.run.soul.statusPoints;

    this.add.text(368, 206, `NEXT: ${room.label}`, {
      fontFamily: THEME.fontFamily,
      fontSize: '11px',
      fontStyle: 'bold',
      color: THEME.textGold
    });

    const desc =
      room.type === ROOM_TYPES.COMBAT
        ? 'Hostile creatures lurk ahead. Weaken & possess them!'
        : room.type === ROOM_TYPES.ELITE
          ? 'A powerful Cursed Elite guards the ruins.'
          : room.type === ROOM_TYPES.BOSS
            ? 'The Alpha Direwolf awaits at the heart of the forest.'
            : room.type === ROOM_TYPES.TREASURE
              ? 'An ancient shrine holding relics and spirit herbs.'
              : 'A glowing spirit well offers mysterious energy.';

    this.add.text(368, 222, desc, {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      color: THEME.textMuted,
      wordWrap: { width: 250 }
    });

    createButton(
      this,
      368,
      254,
      250,
      28,
      room.type === ROOM_TYPES.TREASURE || room.type === ROOM_TYPES.EVENT ? 'EXPLORE ROOM' : 'ENTER BATTLE',
      () => this.enterCurrentRoom(),
      { borderColor: 0x5ef2ff, textColor: THEME.textCyan }
    );

    createButton(
      this,
      368,
      286,
      80,
      24,
      pts > 0 ? `STATUS +${pts}` : 'STATUS',
      () => {
        this.scene.start('StatusScene', { returnScene: 'DungeonScene' });
      },
      {
        fontSize: '8px',
        borderColor: pts > 0 ? 0xffd257 : THEME.panelBorder,
        textColor: pts > 0 ? THEME.textGold : THEME.textMain
      }
    );

    createButton(
      this,
      453,
      286,
      80,
      24,
      `FORMS (${this.run.forms.length + 1})`,
      () => {
        this.scene.start('CollectionScene', { mode: 'run', returnScene: 'DungeonScene' });
      },
      { fontSize: '8px' }
    );

    createButton(
      this,
      538,
      286,
      80,
      24,
      'MASTERY',
      () => {
        this.scene.start('MasteryScene', { returnScene: 'DungeonScene' });
      },
      { fontSize: '8px', borderColor: 0x5ef2ff, textColor: THEME.textCyan }
    );

    createButton(
      this,
      368,
      316,
      122,
      24,
      'END RUN (SUMMARY)',
      () => {
        const summary = this.run.finalizeRun('retreat');
        this.scene.start('GameOverScene', { result: 'retreat', summary, mode: 'dungeon' });
      },
      { fontSize: '8px', borderColor: 0xffd257, textColor: THEME.textGold }
    );

    createButton(
      this,
      496,
      316,
      122,
      24,
      'MAIN MENU',
      () => {
        this.run.saveCurrentRun();
        this.scene.start('MenuScene');
      },
      { fontSize: '8px' }
    );
  }

  enterCurrentRoom() {
    const room = this.run.getCurrentRoom();
    if (!room) return;

    if (room.type === ROOM_TYPES.TREASURE) {
      soundFX.heal();
      this.run.addItem('forest_herb', 1);
      this.run.addItem('soul_shard', 1);
      this.run.essence += 20;
      const expRes = this.run.awardDungeonProgressExp('treasure');
      const extra = expRes.messages.length ? `\n${expRes.messages.join('\n')}` : '';
      this.showNonCombatModal(
        'FORGOTTEN SHRINE',
        `You discover ancient offerings:\n+1 Forest Herb  |  +1 Soul Shard\n+20 Essence  |  +${expRes.gainedExp} Soul EXP${extra}`
      );
      return;
    }

    if (room.type === ROOM_TYPES.EVENT) {
      soundFX.heal();
      const soulHeal = this.run.soul.heal(20);
      const energyGain = this.run.soul.restoreEnergy(25);
      const active = this.run.getActiveUnit();
      const formHeal = !active.isSoul ? active.heal(20) : 0;
      const expRes = this.run.awardDungeonProgressExp('event');
      let text = `You drink from the Whispering Well.\nSoul HP +${soulHeal}  |  Energy +${energyGain}\n+${expRes.gainedExp} Soul EXP`;
      if (formHeal > 0) text += `  |  ${active.name} HP +${formHeal}`;
      if (expRes.messages.length) text += `\n${expRes.messages.join('\n')}`;
      this.showNonCombatModal('WHISPERING WELL', text);
      return;
    }

    this.scene.start('BattleScene', {
      mode: 'dungeon',
      roomLabel: `Floor ${this.run.floor} — ${room.label}`,
      roomType: room.type,
      enemies: room.encounter
    });
  }

  showNonCombatModal(title, body) {
    if (this.modalContainer) this.modalContainer.destroy();
    this.modalContainer = this.add.container(0, 0).setDepth(30);

    const dimmer = this.add.rectangle(0, 0, 640, 360, 0x05030a, 0.72).setOrigin(0, 0).setInteractive();
    const panel = createPanel(this, 150, 82, 340, 188, { borderColor: 0x5ef2ff, alpha: 0.98 });

    const titleText = this.add
      .text(320, 106, title, {
        fontFamily: THEME.fontFamily,
        fontSize: '15px',
        fontStyle: 'bold',
        color: THEME.textCyan
      })
      .setOrigin(0.5);

    const bodyText = this.add
      .text(320, 168, body, {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        color: THEME.textMain,
        align: 'center',
        lineSpacing: 5
      })
      .setOrigin(0.5);

    const btn = createButton(
      this,
      250,
      228,
      140,
      28,
      'CONTINUE',
      () => {
        this.run.completeCurrentRoom();
        this.scene.restart();
      },
      { borderColor: 0x5ef2ff, textColor: THEME.textCyan }
    );

    this.modalContainer.add([dimmer, panel.container, titleText, bodyText, btn.container]);
  }
}
