import Phaser from 'phaser';
import { gameManager } from '../managers/GameManager.js';
import { QUESTS } from '../data/quests.js';
import { SHOP_ITEMS } from '../data/shop.js';
import { getMaterialById, MATERIALS } from '../data/materials.js';
import {
  buyShopItem,
  canCompleteQuest,
  restAtTavern,
  sellMaterial,
  submitQuest
} from '../systems/TownSystem.js';
import { resolveSpriteFlipX } from '../systems/StatSystem.js';
import { createButton, createPanel, THEME } from '../ui/RetroUI.js';
import { soundFX } from '../utils/SoundFX.js';

const TOWN_LOCATIONS = [
  { id: 'dungeon_gate', label: 'DUNGEON GATE', x: 52, y: 152, color: '#5ef2ff', isMain: false },
  { id: 'quest_board', label: 'QUEST BOARD', x: 180, y: 146, color: '#ffd257', isMain: true },
  { id: 'item_shop', label: 'ITEM SHOP', x: 332, y: 106, color: '#ffd257', isMain: true },
  { id: 'tavern', label: 'TAVERN', x: 522, y: 80, color: '#ffd257', isMain: true }
];

export class TownScene extends Phaser.Scene {
  constructor() {
    super({ key: 'TownScene' });
  }

  create() {
    this.run = gameManager.runManager;
    this.save = gameManager.saveManager;
    this.activeModal = null;
    this.modalContainer = null;
    this.targetWalkX = null;
    this.pendingLocationId = null;
    this.toastTimer = null;

    this.save.setInTown(true);

    // Warmer Dawn/Twilight Town Background
    this.add.image(0, 0, 'bg_town_dawnwatch').setOrigin(0, 0);

    // Top HUD
    createPanel(this, 8, 6, 624, 28, { alpha: 0.92, borderColor: 0xffd257 });
    this.hudLeft = this.add
      .text(16, 20, 'DAWNWATCH — FIRST TOWN', {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        fontStyle: 'bold',
        color: THEME.textGold
      })
      .setOrigin(0, 0.5);

    this.hudCenter = this.add
      .text(318, 20, '', {
        fontFamily: THEME.fontFamily,
        fontSize: '9px',
        color: THEME.textMain
      })
      .setOrigin(0.5);

    this.hudRight = this.add
      .text(622, 20, '', {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        fontStyle: 'bold',
        color: THEME.textGold
      })
      .setOrigin(1, 0.5);

    // Interactive Town Landmarks
    this.locationTags = [];
    for (const loc of TOWN_LOCATIONS) {
      const hitZone = this.add
        .rectangle(loc.x, 194, loc.isMain ? 104 : 68, 86, 0xffffff, 0.001)
        .setInteractive({ useHandCursor: true });

      const tag = this.add
        .text(loc.x, loc.y, loc.label, {
          fontFamily: THEME.fontFamily,
          fontSize: '9px',
          fontStyle: 'bold',
          color: loc.color,
          backgroundColor: '#1a1126',
          padding: { x: 5, y: 2 }
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      const onSelect = () => {
        if (this.activeModal) return;
        soundFX.click();
        this.walkToAndInteract(loc);
      };

      hitZone.on('pointerdown', onSelect);
      tag.on('pointerdown', onSelect);
      hitZone.on('pointerover', () => tag.setScale(1.06));
      hitZone.on('pointerout', () => tag.setScale(1));

      this.locationTags.push({ loc, tag });
    }

    // Navigable Player Character (Named Fatehowl)
    const active = this.run.getActiveUnit();
    const spriteKey = active.isSoul ? 'monster_fatehowl' : active.spriteKey;
    const idleAnim = active.isSoul ? 'fatehowl_idle' : active.idleAnim;
    this.heroDefaultFacing = active.isSoul ? 'left' : active.defaultFacing;

    this.heroShadow = this.add.ellipse(260, 272, 44, 12, 0x090612, 0.55);
    this.hero = this.add.sprite(260, 246, spriteKey).setScale(1.9);
    this.hero.setFlipX(resolveSpriteFlipX(this.heroDefaultFacing, 'player'));
    this.hero.play(idleAnim);

    const displayName = this.save.getPlayerName() || 'Fatehowl';
    this.heroNameTag = this.add
      .text(260, 200, displayName, {
        fontFamily: THEME.fontFamily,
        fontSize: '9px',
        fontStyle: 'bold',
        color: THEME.textCyan,
        backgroundColor: '#120b1f',
        padding: { x: 4, y: 1 }
      })
      .setOrigin(0.5);

    this.interactHint = this.add
      .text(320, 294, 'Move: Arrow Keys / A-D  |  Click any building or press [E] to interact', {
        fontFamily: THEME.fontFamily,
        fontSize: '9px',
        color: THEME.textMain,
        backgroundColor: '#120b1f',
        padding: { x: 6, y: 2 }
      })
      .setOrigin(0.5);

    // Bottom Quick Utility Bar
    createPanel(this, 8, 316, 624, 36, { alpha: 0.94, borderColor: 0x4b3078 });
    const navButtons = [
      { label: 'QUEST BOARD', x: 16, w: 96, onClick: () => this.openLocation('quest_board'), color: THEME.textGold },
      { label: 'ITEM SHOP', x: 118, w: 86, onClick: () => this.openLocation('item_shop'), color: THEME.textGold },
      { label: 'TAVERN', x: 210, w: 74, onClick: () => this.openLocation('tavern'), color: THEME.textGold },
      { label: 'STATUS', x: 290, w: 72, onClick: () => this.scene.start('StatusScene', { returnScene: 'TownScene' }) },
      { label: 'UPGRADES', x: 368, w: 82, onClick: () => this.scene.start('SoulUpgradeScene', { returnScene: 'TownScene' }) },
      { label: 'MASTERY', x: 456, w: 76, onClick: () => this.scene.start('MasteryScene', { returnScene: 'TownScene' }) },
      { label: 'MENU', x: 538, w: 86, onClick: () => this.scene.start('MenuScene') }
    ];

    for (const nb of navButtons) {
      createButton(this, nb.x, 322, nb.w, 24, nb.label, () => {
        if (this.activeModal) this.closeModal();
        nb.onClick();
      }, { fontSize: '8px', textColor: nb.color });
    }

    // Toast feedback text
    this.toastText = this.add
      .text(320, 50, '', {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        fontStyle: 'bold',
        color: THEME.textCyan,
        backgroundColor: '#120b1f',
        padding: { x: 8, y: 3 }
      })
      .setOrigin(0.5)
      .setDepth(50)
      .setVisible(false);

    // Keyboard controls
    this.cursors = this.input.keyboard?.createCursorKeys();
    this.keyA = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyE = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.E);

    this.refreshHud();
  }

  refreshHud() {
    const active = this.run.getActiveUnit();
    const soul = this.run.soul;
    const name = this.save.getPlayerName() || 'Fatehowl';
    this.hudCenter.setText(`${name} (Fatehowl) | HP ${active.hp}/${active.maxHp} | EN ${soul.energy}/${soul.maxEnergy}`);
    this.hudRight.setText(`${this.save.getGold()}G | ${this.save.getSoulEssence()} SE`);
  }

  showToast(msg, color = THEME.textCyan) {
    this.toastText.setText(msg).setColor(color).setVisible(true);
    if (this.toastTimer) this.toastTimer.remove(false);
    this.toastTimer = this.time.delayedCall(2200, () => {
      if (this.toastText?.active) this.toastText.setVisible(false);
    });
  }

  walkToAndInteract(loc) {
    this.targetWalkX = loc.x;
    this.pendingLocationId = loc.id;
  }

  getNearestLocation() {
    let best = null;
    let bestDist = Infinity;
    for (const loc of TOWN_LOCATIONS) {
      const d = Math.abs(this.hero.x - loc.x);
      if (d < 56 && d < bestDist) {
        best = loc;
        bestDist = d;
      }
    }
    return best;
  }

  update(_time, delta) {
    if (this.activeModal) return;

    const dt = delta / 1000;
    const speed = 175;
    let moved = false;

    if (this.cursors?.left?.isDown || this.keyA?.isDown) {
      this.targetWalkX = null;
      this.pendingLocationId = null;
      this.hero.x = Math.max(48, this.hero.x - speed * dt);
      this.hero.setFlipX(false);
      moved = true;
    } else if (this.cursors?.right?.isDown || this.keyD?.isDown) {
      this.targetWalkX = null;
      this.pendingLocationId = null;
      this.hero.x = Math.min(590, this.hero.x + speed * dt);
      this.hero.setFlipX(resolveSpriteFlipX(this.heroDefaultFacing, 'player'));
      moved = true;
    } else if (this.targetWalkX !== null) {
      const dx = this.targetWalkX - this.hero.x;
      if (Math.abs(dx) <= 6) {
        this.hero.x = this.targetWalkX;
        const locId = this.pendingLocationId;
        this.targetWalkX = null;
        this.pendingLocationId = null;
        if (locId) this.openLocation(locId);
      } else {
        const dir = Math.sign(dx);
        this.hero.x += dir * speed * dt;
        this.hero.setFlipX(dir > 0 ? resolveSpriteFlipX(this.heroDefaultFacing, 'player') : false);
      }
      moved = true;
    }

    if (moved) {
      this.heroShadow.x = this.hero.x;
      this.heroNameTag.x = this.hero.x;
    }

    const near = this.getNearestLocation();
    if (near) {
      this.interactHint.setText(`Near ${near.label} — Press [E] or click to interact`);
      if (this.keyE && Phaser.Input.Keyboard.JustDown(this.keyE)) {
        soundFX.click();
        this.openLocation(near.id);
      }
    } else {
      this.interactHint.setText('Move: Arrow Keys / A-D  |  Click any building or press [E] to interact');
    }
  }

  openLocation(locationId) {
    if (locationId === 'dungeon_gate') {
      this.save.setInTown(false);
      gameManager.startNewRun('dungeon', { keepTownVessel: true });
      this.scene.start('DungeonScene');
      return;
    }
    if (locationId === 'quest_board') {
      this.openQuestBoardModal();
      return;
    }
    if (locationId === 'item_shop') {
      this.openItemShopModal();
      return;
    }
    if (locationId === 'tavern') {
      this.openTavernModal();
    }
  }

  closeModal() {
    if (this.modalContainer) {
      this.modalContainer.destroy();
      this.modalContainer = null;
    }
    this.activeModal = null;
    this.refreshHud();
  }

  createBaseModal(title, borderColor = 0xffd257) {
    this.closeModal();
    this.activeModal = title;
    this.modalContainer = this.add.container(0, 0).setDepth(30);

    const dimmer = this.add.rectangle(0, 0, 640, 360, 0x05030a, 0.72).setOrigin(0, 0).setInteractive();
    const panel = createPanel(this, 44, 42, 552, 272, { borderColor, alpha: 0.98 });

    const header = this.add.text(60, 56, title, {
      fontFamily: THEME.fontFamily,
      fontSize: '13px',
      fontStyle: 'bold',
      color: THEME.textGold
    });

    const closeBtn = createButton(
      this,
      512,
      50,
      72,
      22,
      'CLOSE',
      () => this.closeModal(),
      { fontSize: '9px' }
    );

    this.modalContainer.add([dimmer, panel.container, header, closeBtn.container]);
    return this.modalContainer;
  }

  // ==================== A. QUEST BOARD ====================

  openQuestBoardModal() {
    const container = this.createBaseModal('DAWNWATCH QUEST BOARD — MATERIAL DELIVERIES', 0xffd257);
    const mats = this.save.getMaterials();
    const completed = this.save.getCompletedQuests();

    const matSummary = Object.values(MATERIALS)
      .map((m) => `${m.name}: ${mats[m.id] ?? 0}`)
      .join('   |   ');

    const bagTxt = this.add.text(60, 78, `Your Materials: ${matSummary}`, {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      color: THEME.textCyan
    });
    container.add(bagTxt);

    QUESTS.forEach((q, idx) => {
      const y = 98 + idx * 52;
      const isDone = completed.includes(q.id);
      const check = canCompleteQuest(q.id, mats, completed);

      const rowBg = this.add.rectangle(60, y, 520, 46, isDone ? 0x162624 : 0x1a122c, 1).setOrigin(0, 0);
      rowBg.setStrokeStyle(1, isDone ? 0x4fd17b : check.ok ? 0xffd257 : 0x3b285c, 1);

      const reqStr = q.requirements
        .map((r) => {
          const m = getMaterialById(r.materialId);
          return `${m?.name ?? r.materialId} ${mats[r.materialId] ?? 0}/${r.count}`;
        })
        .join(', ');

      const titleTxt = this.add.text(68, y + 5, `${q.title} (${q.giver})`, {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        fontStyle: 'bold',
        color: isDone ? '#6be38e' : THEME.textMain
      });

      const detailTxt = this.add.text(
        68,
        y + 19,
        `Need: ${reqStr}  |  Reward: ${q.rewards.gold}G, ${q.rewards.soulExp} EXP, ${q.rewards.soulEssence} SE`,
        {
          fontFamily: THEME.fontFamily,
          fontSize: '8px',
          color: THEME.textMuted
        }
      );

      const btnLabel = isDone ? 'DONE' : check.ok ? 'DELIVER' : 'LOCKED';
      const btn = createButton(
        this,
        490,
        y + 10,
        82,
        24,
        btnLabel,
        () => {
          const res = submitQuest(q.id, this.run, this.save);
          if (res.ok) {
            soundFX.victory();
            this.showToast(res.message, '#6be38e');
            this.openQuestBoardModal();
          } else {
            soundFX.possessFail();
            this.showToast(res.message, THEME.textRed);
          }
        },
        {
          disabled: isDone || !check.ok,
          fontSize: '9px',
          borderColor: check.ok ? 0xffd257 : THEME.panelBorder,
          textColor: isDone ? '#6be38e' : check.ok ? THEME.textGold : '#5d5473'
        }
      );

      container.add([rowBg, titleTxt, detailTxt, btn.container]);
    });
  }

  // ==================== B. ITEM SHOP ====================

  openItemShopModal() {
    const container = this.createBaseModal(`DAWNWATCH ITEM SHOP — GOLD: ${this.save.getGold()}G`, 0x5ef2ff);

    SHOP_ITEMS.forEach((item, idx) => {
      const y = 80 + idx * 32;
      const ownedEquip = item.category === 'equipment' && this.save.hasEquipment(item.id);
      const ownedRelic = item.category === 'possession' && this.save.hasRelic(item.id);
      const ownedCount = item.category === 'consumable' ? (this.run.inventory[item.id] ?? 0) : (ownedEquip || ownedRelic ? 1 : 0);
      const canBuy = !ownedEquip && !ownedRelic && this.save.getGold() >= item.price;

      const labelTxt = this.add.text(
        60,
        y + 3,
        `${item.name} (${item.category === 'consumable' ? `Bag: ${ownedCount}` : ownedCount ? 'OWNED' : item.category})`,
        {
          fontFamily: THEME.fontFamily,
          fontSize: '9px',
          fontStyle: 'bold',
          color: THEME.textMain
        }
      );

      const descTxt = this.add.text(60, y + 16, item.description, {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        color: THEME.textMuted
      });

      const btn = createButton(
        this,
        486,
        y + 3,
        94,
        24,
        ownedEquip || ownedRelic ? 'OWNED' : `BUY ${item.price}G`,
        () => {
          const res = buyShopItem(item.id, this.run, this.save);
          if (res.ok) {
            soundFX.heal();
            this.showToast(res.message, '#6be38e');
            this.openItemShopModal();
          } else {
            soundFX.possessFail();
            this.showToast(res.message, THEME.textRed);
          }
        },
        {
          disabled: !canBuy,
          fontSize: '9px',
          borderColor: canBuy ? 0xffd257 : THEME.panelBorder,
          textColor: canBuy ? THEME.textGold : '#5d5473'
        }
      );

      container.add([labelTxt, descTxt, btn.container]);
    });

    // Sell Monster Materials row at bottom of Shop
    const sellHeader = this.add.text(60, 276, 'SELL MATERIALS:', {
      fontFamily: THEME.fontFamily,
      fontSize: '8px',
      fontStyle: 'bold',
      color: THEME.textGold
    });
    container.add(sellHeader);

    const mats = this.save.getMaterials();
    Object.values(MATERIALS).forEach((m, i) => {
      const count = mats[m.id] ?? 0;
      const btn = createButton(
        this,
        158 + i * 142,
        272,
        136,
        24,
        `${m.name} (${count}) +${m.sellPrice}G`,
        () => {
          const res = sellMaterial(m.id, this.save);
          if (res.ok) {
            soundFX.click();
            this.showToast(res.message, THEME.textGold);
            this.openItemShopModal();
          }
        },
        { disabled: count <= 0, fontSize: '8px' }
      );
      container.add(btn.container);
    });
  }

  // ==================== C. TAVERN (RECOVERY & SAVE) ====================

  openTavernModal(confirmOverwrite = false) {
    const container = this.createBaseModal('THE AMBER HEARTH TAVERN — REST & SAVE', 0xffd257);
    const name = this.save.getPlayerName() || 'Fatehowl';
    const active = this.run.getActiveUnit();
    const soul = this.run.soul;

    const greeting = this.add.text(
      64,
      90,
      `Innkeeper Bram:\n"Welcome to The Amber Hearth, ${name}! Warm yourself by the fire.\nRest here to recover all HP & Soul Energy, or record your journey."`,
      {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        color: THEME.textMain,
        lineSpacing: 5
      }
    );

    const statusLine = this.add.text(
      64,
      154,
      `Current Vessel (${active.name}): HP ${active.hp}/${active.maxHp}   |   Soul HP: ${soul.hp}/${soul.maxHp}   |   Energy: ${soul.energy}/${soul.maxEnergy}`,
      {
        fontFamily: THEME.fontFamily,
        fontSize: '9px',
        color: THEME.textCyan
      }
    );

    container.add([greeting, statusLine]);

    if (confirmOverwrite) {
      const warn = this.add
        .text(320, 206, 'Overwrite your existing saved game with your current Dawnwatch progress?', {
          fontFamily: THEME.fontFamily,
          fontSize: '10px',
          fontStyle: 'bold',
          color: THEME.textGold
        })
        .setOrigin(0.5);

      const yesBtn = createButton(
        this,
        176,
        236,
        136,
        32,
        'CONFIRM SAVE',
        () => {
          soundFX.victory();
          this.save.setInTown(true);
          this.run.saveCurrentRun();
          this.save.save();
          this.showToast('Game progress saved at The Amber Hearth!', '#6be38e');
          this.openTavernModal(false);
        },
        { borderColor: 0x5ef2ff, textColor: THEME.textCyan }
      );

      const noBtn = createButton(this, 328, 236, 136, 32, 'CANCEL', () => {
        this.openTavernModal(false);
      });

      container.add([warn, yesBtn.container, noBtn.container]);
      return;
    }

    const restBtn = createButton(
      this,
      128,
      204,
      180,
      36,
      'REST AT TAVERN (FULL HEAL)',
      () => {
        const res = restAtTavern(this.run, false);
        if (res.ok) {
          soundFX.heal();
          this.showToast(res.message, '#6be38e');
          this.openTavernModal(false);
        }
      },
      { borderColor: 0x4fd17b, textColor: '#6be38e', fontSize: '9px' }
    );

    const saveBtn = createButton(
      this,
      332,
      204,
      180,
      36,
      'SAVE GAME',
      () => {
        if (this.save.hasSavedRun() || this.save.isPrologueCompleted()) {
          this.openTavernModal(true);
        } else {
          this.save.setInTown(true);
          this.run.saveCurrentRun();
          this.save.save();
          soundFX.victory();
          this.showToast('Game saved!', '#6be38e');
        }
      },
      { borderColor: 0x5ef2ff, textColor: THEME.textCyan, fontSize: '9px' }
    );

    const note = this.add
      .text(320, 268, 'Safe Haven: Resting is only available inside Dawnwatch, never during combat.', {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        color: THEME.textMuted
      })
      .setOrigin(0.5);

    container.add([restBtn.container, saveBtn.container, note]);
  }
}
