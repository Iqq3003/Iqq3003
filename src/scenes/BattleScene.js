import Phaser from 'phaser';
import { gameManager } from '../managers/GameManager.js';
import { TurnSystem } from '../systems/TurnSystem.js';
import { executeAction, processTurnStartStatuses } from '../systems/CombatSystem.js';
import {
  attemptPossession,
  evaluatePossession,
  TRANSFORM_ENERGY_COST
} from '../systems/PossessionSystem.js';
import { resolveSpriteFlipX } from '../systems/StatSystem.js';
import { BattleMasteryTracker } from '../systems/MasterySystem.js';
import { PossessionAnimation } from '../systems/PossessionAnimation.js';
import { generateBattleReward } from '../systems/RewardSystem.js';
import { buildQuickBattleEncounter } from '../systems/DungeonSystem.js';
import { getSkillById } from '../data/skills.js';
import { getItemById } from '../data/items.js';
import { COMBAT_BALANCE } from '../data/balance.js';
import { ELEMENT_COLORS } from '../data/elements.js';
import { createBar, createButton, createPanel, THEME } from '../ui/RetroUI.js';
import { soundFX } from '../utils/SoundFX.js';

export class BattleScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BattleScene' });
  }

  create(data = {}) {
    this.run = gameManager.runManager;
    this.battleMode = data.mode ?? this.run.mode ?? 'quick_battle';
    this.roomLabel = data.roomLabel ?? 'Cursed Forest — Battle';
    this.roomType = data.roomType ?? 'combat';
    this.enemies =
      Array.isArray(data.enemies) && data.enemies.length > 0
        ? data.enemies
        : buildQuickBattleEncounter();

    for (const enemy of this.enemies) {
      gameManager.saveManager.discoverMonster(enemy.id);
    }

    this.turnSystem = new TurnSystem();
    this.selectedEnemyIndex = 0;
    this.currentTurnEntry = null;
    this.isPlayerTurn = false;
    this.isBusy = false;
    this.battleEnded = false;
    this.menuState = 'root'; // 'root' | 'skill' | 'possess' | 'forms' | 'item'
    this.expAwardedEnemies = new Set();
    this.masteryTracker = new BattleMasteryTracker();
    this.possessionAnim = new PossessionAnimation(this, {
      onExtract: () => soundFX.possessExtract(),
      onMove: () => soundFX.possessMove(),
      onImpact: () => soundFX.possessImpact(),
      onTransform: () => soundFX.possessTransform(),
      onFailure: () => soundFX.possessFail()
    });

    this.run.clearAllBattleStates();

    // Background & Arena
    this.add.image(0, 0, 'bg_cursed_forest').setOrigin(0, 0);

    // Top HUD Bar
    this.buildTopHud();

    // Arena Actors (Player + Enemies)
    this.buildPlayerActor();
    this.buildEnemyActors();

    // Battle Log Bar
    this.buildBattleLog();

    // Bottom Left Status Panel
    this.buildStatusPanel();

    // Bottom Right Menu Panel
    createPanel(this, 252, 256, 380, 96);
    this.menuContainer = this.add.container(0, 0);
    this.modalContainer = null;

    this.refreshAllUI();
    this.setLog(`Encountered ${this.enemies.map((e) => e.name).join(' & ')}! Choose wisely.`);

    this.time.delayedCall(350, () => {
      this.startNewRound();
    });
  }

  // ==================== UI CONSTRUCTION ====================

  buildTopHud() {
    createPanel(this, 8, 6, 624, 26, { alpha: 0.9 });

    this.add
      .text(16, 19, this.roomLabel, {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        fontStyle: 'bold',
        color: THEME.textCyan
      })
      .setOrigin(0, 0.5);

    this.turnOrderText = this.add
      .text(320, 19, 'TURN: ...', {
        fontFamily: THEME.fontFamily,
        fontSize: '9px',
        color: THEME.textGold
      })
      .setOrigin(0.5);

    this.muteBtn = createButton(
      this,
      514,
      10,
      54,
      18,
      soundFX.muted ? 'SFX:OFF' : 'SFX:ON',
      () => {
        const muted = soundFX.toggleMute();
        this.muteBtn.text.setText(muted ? 'SFX:OFF' : 'SFX:ON');
      },
      { fontSize: '8px' }
    );

    createButton(
      this,
      572,
      10,
      54,
      18,
      'MENU',
      () => {
        this.scene.start('MenuScene');
      },
      { fontSize: '8px' }
    );
  }

  buildPlayerActor() {
    this.playerBaseX = 148;
    this.playerBaseY = 166;

    this.playerShadow = this.add.ellipse(this.playerBaseX, this.playerBaseY + 30, 56, 14, 0x05030a, 0.65);

    const active = this.run.getActiveUnit();
    this.playerSprite = this.add
      .sprite(this.playerBaseX, this.playerBaseY, active.spriteKey)
      .setScale(active.spriteScale ?? 2);
    this.playerSprite.setFlipX(resolveSpriteFlipX(active.defaultFacing, 'player'));
    this.playerSprite.play(active.idleAnim);

    this.playerFormBadge = this.add
      .text(this.playerBaseX, this.playerBaseY - 52, '', {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        fontStyle: 'bold',
        color: THEME.textCyan,
        backgroundColor: '#1a1033',
        padding: { x: 3, y: 1 }
      })
      .setOrigin(0.5);

    this.playerStatusTag = this.add
      .text(this.playerBaseX, this.playerBaseY - 38, '', {
        fontFamily: THEME.fontFamily,
        fontSize: '9px',
        fontStyle: 'bold',
        color: THEME.textGold
      })
      .setOrigin(0.5);
  }

  syncPlayerSprite() {
    const active = this.run.getActiveUnit();
    this.playerSprite.setTexture(active.spriteKey);
    this.playerSprite.setScale(active.spriteScale ?? 2);
    // Ensure possessed monsters face enemies (right) and Soul Form restores proper facing
    this.playerSprite.setFlipX(resolveSpriteFlipX(active.defaultFacing, 'player'));
    this.playerSprite.play(active.idleAnim);
  }

  buildEnemyActors() {
    this.enemyViews = [];
    const positions =
      this.enemies.length === 1
        ? [{ x: 472, y: 158 }]
        : [
            { x: 422, y: 146 },
            { x: 538, y: 162 }
          ];

    this.enemies.forEach((enemy, idx) => {
      const pos = positions[idx] ?? { x: 480, y: 160 };
      const shadow = this.add.ellipse(pos.x, pos.y + 30, 56, 14, 0x05030a, 0.65);

      const sprite = this.add
        .sprite(pos.x, pos.y, enemy.spriteKey)
        .setScale(enemy.spriteScale ?? 2)
        .setInteractive({ useHandCursor: true });
      // Enemies always face left (toward the player)
      sprite.setFlipX(resolveSpriteFlipX(enemy.defaultFacing, 'enemy'));
      sprite.play(enemy.idleAnim);

      sprite.on('pointerdown', () => {
        if (!enemy.isAlive() || this.battleEnded || this.isBusy || this.possessionAnim?.isPlaying) return;
        soundFX.click();
        this.selectedEnemyIndex = idx;
        this.refreshEnemyViews();
      });

      const targetMarker = this.add
        .text(pos.x, pos.y - 54, '▼ TARGET', {
          fontFamily: THEME.fontFamily,
          fontSize: '8px',
          fontStyle: 'bold',
          color: THEME.textCyan
        })
        .setOrigin(0.5);

      const possessBadge = this.add
        .text(pos.x, pos.y - 66, '[POSSESSABLE]', {
          fontFamily: THEME.fontFamily,
          fontSize: '8px',
          fontStyle: 'bold',
          color: '#5ef2ff',
          backgroundColor: '#1a1033',
          padding: { x: 3, y: 1 }
        })
        .setOrigin(0.5)
        .setVisible(false);

      const nameText = this.add
        .text(pos.x, pos.y - 42, enemy.name, {
          fontFamily: THEME.fontFamily,
          fontSize: '10px',
          fontStyle: 'bold',
          color: THEME.textMain
        })
        .setOrigin(0.5);

      const hpBar = createBar(this, pos.x - 42, pos.y - 32, 84, 8, THEME.danger);

      const hpText = this.add
        .text(pos.x, pos.y + 40, `${enemy.hp}/${enemy.maxHp}`, {
          fontFamily: THEME.fontFamily,
          fontSize: '9px',
          color: THEME.textMain
        })
        .setOrigin(0.5);

      const statusText = this.add
        .text(pos.x, pos.y + 51, '', {
          fontFamily: THEME.fontFamily,
          fontSize: '8px',
          color: THEME.textGold
        })
        .setOrigin(0.5);

      this.enemyViews.push({
        enemy,
        baseX: pos.x,
        baseY: pos.y,
        shadow,
        sprite,
        targetMarker,
        possessBadge,
        nameText,
        hpBar,
        hpText,
        statusText
      });
    });
  }

  buildBattleLog() {
    createPanel(this, 8, 228, 624, 24, { alpha: 0.94, borderColor: 0x3b2661 });
    this.logText = this.add
      .text(18, 240, '', {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        color: THEME.textMain
      })
      .setOrigin(0, 0.5);
  }

  buildStatusPanel() {
    createPanel(this, 8, 256, 236, 96);

    this.formNameText = this.add.text(16, 261, '', {
      fontFamily: THEME.fontFamily,
      fontSize: '10px',
      fontStyle: 'bold',
      color: THEME.textCyan
    });

    this.formStatsText = this.add.text(16, 274, '', {
      fontFamily: THEME.fontFamily,
      fontSize: '7px',
      color: THEME.textMuted
    });

    // Active Vessel HP (or Soul HP if in Soul form)
    this.vesselHpLabel = this.add.text(16, 286, '', {
      fontFamily: THEME.fontFamily,
      fontSize: '8px',
      color: THEME.textMain
    });
    this.vesselHpBar = createBar(this, 16, 297, 218, 7, THEME.hpGreen);

    // Soul HP + Soul Level/EXP
    this.soulHpLabel = this.add.text(16, 307, '', {
      fontFamily: THEME.fontFamily,
      fontSize: '8px',
      color: '#9ee8ff'
    });
    this.soulHpBar = createBar(this, 128, 309, 106, 6, 0x70d6ff);

    // Soul Energy
    this.soulEnLabel = this.add.text(16, 320, '', {
      fontFamily: THEME.fontFamily,
      fontSize: '8px',
      color: THEME.textCyan
    });
    this.soulEnBar = createBar(this, 128, 322, 106, 6, THEME.energyCyan);

    // EXP readout line
    this.expSummaryText = this.add.text(16, 335, '', {
      fontFamily: THEME.fontFamily,
      fontSize: '7px',
      color: THEME.textGold
    });
  }

  setLog(message) {
    this.logText.setText(message);
  }

  // ==================== UI REFRESH ====================

  refreshAllUI() {
    this.ensureValidTarget();
    this.refreshStatusPanel();
    this.refreshEnemyViews();
    this.refreshTurnOrderHud();
    this.renderActionMenu();
  }

  refreshStatusPanel() {
    const active = this.run.getActiveUnit();
    const soul = this.run.soul;

    const elColor = ELEMENT_COLORS[active.element] ?? THEME.textCyan;
    const prefix = active.isSoul ? '' : '★ ';
    this.formNameText.setText(`${prefix}${active.name} Lv.${active.level} [${active.element}]`);
    this.formNameText.setColor(elColor);

    this.formStatsText.setText(
      `ATK ${active.getEffectiveAtk()} DEF ${active.getEffectiveDef()} SPD ${active.spd} INT ${active.int} LUK ${active.luk}`
    );

    const hpRatio = active.getHpRatio();
    const barColor = hpRatio <= 0.3 ? THEME.danger : hpRatio <= 0.6 ? THEME.hpWarn : THEME.hpGreen;
    const hpTitle = active.isSoul ? 'Soul HP' : 'Fused HP';
    this.vesselHpLabel.setText(`${hpTitle}: ${active.hp}/${active.maxHp}`);
    this.vesselHpBar.setRatio(hpRatio, barColor);

    this.soulHpLabel.setText(`Soul HP: ${soul.hp}/${soul.maxHp}`);
    this.soulHpBar.setRatio(soul.getHpRatio());

    this.soulEnLabel.setText(`Energy: ${soul.energy}/${soul.maxEnergy}`);
    this.soulEnBar.setRatio(soul.energy / soul.maxEnergy);

    const soulExpStr = `Soul Lv.${soul.level} (${soul.exp}/${soul.getNextLevelExp()})`;
    const formExpStr = active.isSoul
      ? `Pts:${soul.statusPoints}`
      : `Form (${active.exp}/${active.getNextLevelExp()})`;
    this.expSummaryText.setText(`${soulExpStr} | ${formExpStr}`);

    // Active form visual badge above player sprite
    if (!active.isSoul) {
      this.playerFormBadge.setText(`POSSESSED · LV.${active.level}`).setVisible(true);
    } else {
      this.playerFormBadge.setText(`SOUL · LV.${soul.level}`).setVisible(true);
    }

    const badges = [];
    if (active.defending) badges.push('DEF');
    for (const s of active.statuses) {
      badges.push(`${s.name.toUpperCase()}(${s.turns})`);
    }
    this.playerStatusTag.setText(badges.join(' '));
  }

  refreshEnemyViews() {
    const soul = this.run.soul;
    this.enemyViews.forEach((view, idx) => {
      const { enemy } = view;
      const alive = enemy.isAlive();
      view.sprite.setVisible(alive);
      view.shadow.setVisible(alive);
      view.nameText.setVisible(alive);
      view.hpBar.container.setVisible(alive);
      view.hpText.setVisible(alive);
      view.statusText.setVisible(alive);
      view.targetMarker.setVisible(alive && idx === this.selectedEnemyIndex);

      if (!alive) {
        view.possessBadge.setVisible(false);
        return;
      }

      const ratio = enemy.getHpRatio();
      const mBonuses = gameManager.saveManager.getMasteryBonuses(enemy.id);
      const check = evaluatePossession(soul, enemy, mBonuses);
      const hpBarColor = ratio <= (enemy.possession?.maxHpRatio ?? 0.3) ? 0x5ef2ff : THEME.danger;
      view.hpBar.setRatio(ratio, hpBarColor);
      view.hpText.setText(`HP ${enemy.hp}/${enemy.maxHp} (${Math.round(ratio * 100)}%)`);
      view.possessBadge.setVisible(check.hpRatio <= check.maxHpRatio && enemy.possession?.eligible);

      const badges = [];
      if (enemy.defending) badges.push('DEF');
      for (const s of enemy.statuses) {
        badges.push(`${s.name.toUpperCase()}(${s.turns})`);
      }
      view.statusText.setText(badges.join(' '));
    });
  }

  refreshTurnOrderHud() {
    const upcoming = this.turnSystem.getUpcoming(this.currentTurnEntry);
    if (upcoming.length === 0) {
      this.turnOrderText.setText('TURN ORDER: —');
      return;
    }
    const labels = upcoming.slice(0, 4).map((entry, i) => {
      const name = entry.side === 'player' ? 'YOU' : entry.unit.name.slice(0, 8);
      return i === 0 ? `[${name}]` : name;
    });
    this.turnOrderText.setText(`TURN: ${labels.join(' > ')}`);
  }

  ensureValidTarget() {
    const current = this.enemies[this.selectedEnemyIndex];
    if (current && current.isAlive()) return current;
    const nextIdx = this.enemies.findIndex((e) => e.isAlive());
    if (nextIdx >= 0) {
      this.selectedEnemyIndex = nextIdx;
      return this.enemies[nextIdx];
    }
    return null;
  }

  getSelectedEnemy() {
    return this.ensureValidTarget();
  }

  // ==================== EXP ON ENEMY DEFEAT ====================

  checkNewlyDefeatedEnemiesExp() {
    for (const enemy of this.enemies) {
      if (!enemy.isAlive() && !this.expAwardedEnemies.has(enemy.uid)) {
        this.expAwardedEnemies.add(enemy.uid);
        const res = this.run.awardEnemyDefeatExp(enemy, this.masteryTracker);
        this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 46, `+${res.exp} EXP`, '#ffd257');
        if (res.soulResult.levelsGained > 0) {
          this.spawnFloatingText(
            this.playerBaseX,
            this.playerBaseY - 62,
            `SOUL LV.${res.soulResult.newLevel}!`,
            '#5ef2ff'
          );
        }
        if (res.formResult && res.formResult.levelsGained > 0) {
          this.spawnFloatingText(
            this.playerBaseX,
            this.playerBaseY - 76,
            `FORM LV.${res.formResult.newLevel}!`,
            '#ffd257'
          );
        }
        if (res.masteryResult && res.masteryResult.levelsGained > 0) {
          this.spawnFloatingText(
            this.playerBaseX,
            this.playerBaseY - 90,
            `MASTERY LV.${res.masteryResult.newLevel}!`,
            '#6be38e'
          );
        }
      }
    }
  }

  // ==================== ACTION MENUS ====================

  renderActionMenu() {
    this.menuContainer.removeAll(true);

    if (this.battleEnded) return;

    if (!this.isPlayerTurn || this.isBusy) {
      const waitText = this.add
        .text(442, 304, this.isBusy ? 'Resolving action...' : 'Enemy turn...', {
          fontFamily: THEME.fontFamily,
          fontSize: '11px',
          color: THEME.textMuted
        })
        .setOrigin(0.5);
      this.menuContainer.add(waitText);
      return;
    }

    if (this.menuState === 'root') {
      this.renderRootMenu();
    } else if (this.menuState === 'skill') {
      this.renderSkillMenu();
    } else if (this.menuState === 'possess') {
      this.renderPossessMenu();
    } else if (this.menuState === 'forms') {
      this.renderFormsMenu();
    } else if (this.menuState === 'item') {
      this.renderItemMenu();
    }
  }

  renderRootMenu() {
    const buttons = [
      { label: 'ATTACK', col: 0, row: 0, onClick: () => this.onPlayerBasicAttack() },
      { label: 'SKILL', col: 1, row: 0, onClick: () => this.openSubmenu('skill') },
      {
        label: 'POSSESS',
        col: 2,
        row: 0,
        borderColor: 0x5ef2ff,
        textColor: THEME.textCyan,
        onClick: () => this.openSubmenu('possess')
      },
      {
        label: `FORMS (${this.run.forms.length + 1})`,
        col: 0,
        row: 1,
        onClick: () => this.openSubmenu('forms')
      },
      { label: `DEFEND (+${COMBAT_BALANCE.defendEnergyGain} EN)`, col: 1, row: 1, onClick: () => this.onPlayerDefend() },
      { label: 'ITEM', col: 2, row: 1, onClick: () => this.openSubmenu('item') }
    ];

    const startX = 262;
    const startY = 266;
    const bw = 114;
    const bh = 34;
    const gapX = 9;
    const gapY = 8;

    for (const b of buttons) {
      const btn = createButton(
        this,
        startX + b.col * (bw + gapX),
        startY + b.row * (bh + gapY),
        bw,
        bh,
        b.label,
        b.onClick,
        {
          fontSize: '10px',
          borderColor: b.borderColor,
          textColor: b.textColor
        }
      );
      this.menuContainer.add(btn.container);
    }
  }

  openSubmenu(state) {
    this.menuState = state;
    this.renderActionMenu();
  }

  addBackButton() {
    const back = createButton(
      this,
      574,
      262,
      50,
      22,
      'BACK',
      () => this.openSubmenu('root'),
      { fontSize: '9px' }
    );
    this.menuContainer.add(back.container);
  }

  renderSkillMenu() {
    const active = this.run.getActiveUnit();
    const soul = this.run.soul;

    const header = this.add.text(262, 264, `${active.name.toUpperCase()} SKILLS (EN: ${soul.energy})`, {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      fontStyle: 'bold',
      color: THEME.textCyan
    });
    this.menuContainer.add(header);
    this.addBackButton();

    active.skills.slice(0, 3).forEach((skillId, idx) => {
      const skill = getSkillById(skillId);
      if (!skill) return;
      const affordable = soul.energy >= skill.energyCost;
      const rowH = active.skills.length > 2 ? 20 : 27;
      const y = 285 + idx * (rowH + 3);
      const summary =
        skill.type === 'heal'
          ? `Heal ${Math.round((skill.healPercent ?? 0.3) * 100)}%+INT`
          : skill.type === 'buff'
            ? 'Halve dmg & counter'
            : `${skill.multiplier}x ${(skill.scaling ?? 'atk').toUpperCase()}${skill.statusEffect ? ` + ${skill.statusEffect.name}` : ''}`;
      const btn = createButton(
        this,
        262,
        y,
        362,
        rowH,
        `${skill.name} [${skill.energyCost} EN] — ${summary}`,
        () => this.onPlayerSkill(skill),
        {
          disabled: !affordable,
          fontSize: '8px',
          textColor: affordable ? THEME.textMain : '#6d6285'
        }
      );
      this.menuContainer.add(btn.container);
    });
  }

  renderPossessMenu() {
    const soul = this.run.soul;
    const header = this.add.text(262, 264, `SOUL POSSESS (Energy: ${soul.energy} | Fuses Soul+Monster)`, {
      fontFamily: THEME.fontFamily,
      fontSize: '8px',
      fontStyle: 'bold',
      color: THEME.textCyan
    });
    this.menuContainer.add(header);
    this.addBackButton();

    const living = this.enemies.filter((e) => e.isAlive());
    living.forEach((enemy, idx) => {
      const mBonuses = gameManager.saveManager.getMasteryBonuses(enemy.id);
      const check = evaluatePossession(soul, enemy, mBonuses);
      const y = 286 + idx * 31;
      const pct = Math.round(check.chance * 100);
      const label = check.canAttempt
        ? `POSSESS ${enemy.name} (${check.energyCost} EN | ${pct}% | Keep ${enemy.hp} HP)`
        : `${enemy.name}: ${check.reason}`;

      const btn = createButton(
        this,
        262,
        y,
        362,
        27,
        label,
        () => this.onPlayerPossess(enemy),
        {
          disabled: !check.canAttempt,
          fontSize: '8px',
          borderColor: check.canAttempt ? 0x5ef2ff : THEME.panelBorder,
          textColor: check.canAttempt ? THEME.textCyan : '#786c91'
        }
      );
      this.menuContainer.add(btn.container);
    });
  }

  renderFormsMenu() {
    const soul = this.run.soul;
    const header = this.add.text(
      262,
      264,
      `SWITCH FORM (Monster: ${TRANSFORM_ENERGY_COST} EN | Soul: Free | Keeps HP)`,
      {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        fontStyle: 'bold',
        color: THEME.textCyan
      }
    );
    this.menuContainer.add(header);
    this.addBackButton();

    const options = [
      {
        index: -1,
        label: `Soul Lv.${soul.level} (${soul.hp}/${soul.maxHp})`,
        canSwitch: this.run.activeFormIndex !== -1
      },
      ...this.run.forms.map((form, i) => ({
        index: i,
        label: `${form.name} Lv.${form.level} (${form.hp}/${form.maxHp})`,
        canSwitch: this.run.activeFormIndex !== i && soul.energy >= TRANSFORM_ENERGY_COST
      }))
    ];

    options.slice(0, 4).forEach((opt, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const isCurrent = opt.index === this.run.activeFormIndex;
      const btn = createButton(
        this,
        262 + col * 184,
        286 + row * 31,
        178,
        27,
        isCurrent ? `★ ${opt.label}` : opt.label,
        () => this.onPlayerSwitchForm(opt.index),
        {
          disabled: !opt.canSwitch,
          fontSize: '8px',
          borderColor: isCurrent ? 0x5ef2ff : THEME.panelBorder
        }
      );
      this.menuContainer.add(btn.container);
    });
  }

  renderItemMenu() {
    const header = this.add.text(262, 264, 'RUN ITEMS (Consumes Turn)', {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      fontStyle: 'bold',
      color: THEME.textGold
    });
    this.menuContainer.add(header);
    this.addBackButton();

    const itemIds = ['forest_herb', 'soul_shard', 'spirit_elixir'];
    itemIds.forEach((id, idx) => {
      const item = getItemById(id);
      const count = this.run.inventory[id] ?? 0;
      const y = 284 + idx * 22;
      const btn = createButton(
        this,
        262,
        y,
        362,
        19,
        `${item.name} (x${count}) — ${item.description}`,
        () => this.onPlayerUseItem(id),
        {
          disabled: count <= 0,
          fontSize: '8px'
        }
      );
      this.menuContainer.add(btn.container);
    });
  }

  // ==================== TURN FLOW ====================

  startNewRound() {
    if (this.battleEnded) return;
    this.turnSystem.buildRound(this.run.getActiveUnit(), this.enemies);
    this.advanceTurn();
  }

  advanceTurn() {
    if (this.battleEnded) return;

    this.checkNewlyDefeatedEnemiesExp();
    if (this.checkVictoryOrDefeat()) return;

    const next = this.turnSystem.nextTurn();
    if (!next) {
      this.startNewRound();
      return;
    }

    this.currentTurnEntry = next;
    const statusTick = processTurnStartStatuses(next.unit);
    if (statusTick.poisonDamage > 0) {
      soundFX.hit();
      this.spawnFloatingText(
        next.side === 'player' ? this.playerBaseX : this.getEnemyView(next.unit)?.baseX ?? 480,
        next.side === 'player' ? this.playerBaseY - 24 : (this.getEnemyView(next.unit)?.baseY ?? 160) - 24,
        `-${statusTick.poisonDamage} PSN`,
        '#6be36b'
      );
      this.setLog(statusTick.messages.join(' '));

      if (next.side === 'player') {
        const defeatCheck = this.run.handleActiveUnitDefeatIfNeeded();
        if (defeatCheck.formDied) {
          this.handleFormShatterEffect(defeatCheck.messages);
          this.turnSystem.updatePlayerUnit(this.run.getActiveUnit());
        }
      } else {
        this.checkNewlyDefeatedEnemiesExp();
      }

      this.refreshAllUI();
      if (this.checkVictoryOrDefeat()) return;

      if (!next.unit.isAlive()) {
        this.time.delayedCall(600, () => this.advanceTurn());
        return;
      }
    }

    if (next.side === 'player') {
      this.isPlayerTurn = true;
      this.isBusy = false;
      this.menuState = 'root';
      this.refreshAllUI();
    } else {
      this.isPlayerTurn = false;
      this.isBusy = true;
      this.refreshAllUI();
      this.time.delayedCall(500, () => this.executeEnemyTurn(next.unit));
    }
  }

  // ==================== PLAYER ACTIONS ====================

  onPlayerBasicAttack() {
    if (!this.isPlayerTurn || this.isBusy) return;
    const target = this.getSelectedEnemy();
    if (!target) return;

    this.isBusy = true;
    this.isPlayerTurn = false;
    this.menuState = 'root';
    this.renderActionMenu();

    const actor = this.run.getActiveUnit();
    this.run.soul.restoreEnergy(COMBAT_BALANCE.basicAttackEnergyGain);
    if (!actor.isSoul) {
      this.run.awardMasteryExp(actor.id, 'combat_use', this.masteryTracker);
    }

    this.playLungeAnimation(this.playerSprite, 28, () => {
      const res = executeAction(actor, target, { type: 'attack' });
      this.applyAttackFeedback(res, 'player');
      this.finishPlayerAction();
    });
  }

  onPlayerSkill(skill) {
    if (!this.isPlayerTurn || this.isBusy) return;
    if (!this.run.soul.spendEnergy(skill.energyCost)) {
      this.setLog('Not enough Soul Energy!');
      return;
    }

    const actor = this.run.getActiveUnit();
    const target = skill.target === 'self' ? actor : this.getSelectedEnemy();
    if (!target) return;

    if (!actor.isSoul) {
      this.run.awardMasteryExp(actor.id, 'combat_use', this.masteryTracker);
      this.run.awardMasteryExp(actor.id, 'species_skill', this.masteryTracker);
    }

    this.isBusy = true;
    this.isPlayerTurn = false;
    this.menuState = 'root';
    this.renderActionMenu();

    if (skill.type === 'heal' || skill.type === 'buff') {
      const res = executeAction(actor, actor, { type: 'skill', skillId: skill.id });
      soundFX.heal();
      this.spawnParticles(this.playerBaseX, this.playerBaseY, skill.type === 'heal' ? 0x6be38e : 0x5ef2ff);
      if (res.healed > 0) {
        this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 26, `+${res.healed} HP`, '#6be38e');
      } else {
        this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 26, skill.name.toUpperCase(), '#5ef2ff');
      }
      this.setLog(res.messages.join(' '));
      this.finishPlayerAction();
      return;
    }

    this.playLungeAnimation(this.playerSprite, 34, () => {
      const res = executeAction(actor, target, { type: 'skill', skillId: skill.id });
      this.applyAttackFeedback(res, 'player');
      this.finishPlayerAction();
    });
  }

  onPlayerDefend() {
    if (!this.isPlayerTurn || this.isBusy) return;
    this.isBusy = true;
    this.isPlayerTurn = false;
    this.menuState = 'root';
    this.renderActionMenu();

    const actor = this.run.getActiveUnit();
    const res = executeAction(actor, actor, { type: 'defend' });
    const gained = this.run.soul.restoreEnergy(COMBAT_BALANCE.defendEnergyGain);
    soundFX.defend();
    this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 24, `DEF +${gained} EN`, '#5ef2ff');
    this.setLog(`${res.messages[0]} (+${gained} Soul Energy)`);
    this.finishPlayerAction();
  }

  async onPlayerPossess(enemy) {
    if (!this.isPlayerTurn || this.isBusy || this.possessionAnim?.isPlaying) return;

    const mBonuses = gameManager.saveManager.getMasteryBonuses(enemy.id);
    const relicBonus = gameManager.saveManager.getPossessionRelicBonus();
    const result = attemptPossession(this.run.soul, enemy, Math.random, mBonuses, relicBonus);
    if (!result.attempted) {
      this.setLog(result.reason ?? 'Cannot possess target.');
      return;
    }

    // Lock combat progression & player input for the entire cinematic sequence
    this.isBusy = true;
    this.isPlayerTurn = false;
    this.menuState = 'root';
    this.renderActionMenu();

    const view = this.getEnemyView(enemy);
    const enemyX = view?.baseX ?? 480;
    const enemyY = view?.baseY ?? 160;
    const enemySprite = view?.sprite ?? null;

    if (result.success) {
      this.setLog(`Extracting Soul to invade ${enemy.name}...`);
      const animRes = await this.possessionAnim.playSuccess({
        playerSprite: this.playerSprite,
        playerX: this.playerBaseX,
        playerY: this.playerBaseY,
        enemySprite,
        enemyX,
        enemyY,
        onCommitPossession: () => {
          this.run.addPossessedForm(result.possessedForm, true, this.masteryTracker);
          this.syncPlayerSprite();
          this.turnSystem.updatePlayerUnit(this.run.getActiveUnit());
          this.refreshEnemyViews();
          this.refreshStatusPanel();
          this.setLog(result.messages.join(' '));
        }
      });

      if (!animRes.completed || !this.scene.isActive()) return;

      // Chapter 0 Story Boss (Fatehowl) -> Transition to Post-Boss Story & Cave Exit!
      if (enemy.isStoryBoss) {
        this.battleEnded = true;
        this.time.delayedCall(450, () => {
          if (this.scene.isActive()) {
            this.scene.start('StoryScene');
          }
        });
        return;
      }

      this.finishPlayerAction();
      return;
    }

    // Failed possession sequence — active character remains unchanged, enemy stays an enemy
    this.setLog(`Soul lunges toward ${enemy.name}...`);
    const animRes = await this.possessionAnim.playFailure({
      playerSprite: this.playerSprite,
      playerX: this.playerBaseX,
      playerY: this.playerBaseY,
      enemySprite,
      enemyX,
      enemyY
    });

    if (!animRes.completed || !this.scene.isActive()) return;
    if (result.soulDamage) {
      this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 26, `-${result.soulDamage} SOUL`, '#ff5c77');
    }
    this.setLog(result.messages.join(' '));
    this.finishPlayerAction();
  }

  onPlayerSwitchForm(targetIndex) {
    if (!this.isPlayerTurn || this.isBusy) return;
    const res = this.run.switchForm(targetIndex);
    if (!res.ok) {
      this.setLog(res.message);
      return;
    }

    this.isBusy = true;
    this.isPlayerTurn = false;
    this.menuState = 'root';
    this.renderActionMenu();

    soundFX.possessSuccess();
    this.syncPlayerSprite();
    this.turnSystem.updatePlayerUnit(this.run.getActiveUnit());
    this.spawnParticles(this.playerBaseX, this.playerBaseY, 0x5ef2ff, 16);
    this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 26, `FORM: ${res.unit.name.toUpperCase()}`, '#5ef2ff');
    this.setLog(res.message);

    this.finishPlayerAction();
  }

  onPlayerUseItem(itemId) {
    if (!this.isPlayerTurn || this.isBusy) return;
    const res = this.run.useItem(itemId);
    if (!res.ok) {
      this.setLog(res.message);
      return;
    }

    this.isBusy = true;
    this.isPlayerTurn = false;
    this.menuState = 'root';
    this.renderActionMenu();

    soundFX.heal();
    this.spawnParticles(this.playerBaseX, this.playerBaseY, 0x6be38e, 12);
    this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 26, `+${res.amount}`, '#6be38e');
    this.setLog(res.message);
    this.finishPlayerAction();
  }

  finishPlayerAction() {
    this.checkNewlyDefeatedEnemiesExp();

    const defeatCheck = this.run.handleActiveUnitDefeatIfNeeded();
    if (defeatCheck.formDied) {
      this.handleFormShatterEffect(defeatCheck.messages);
      this.turnSystem.updatePlayerUnit(this.run.getActiveUnit());
    }

    this.refreshAllUI();

    this.time.delayedCall(620, () => {
      if (!this.checkVictoryOrDefeat()) {
        this.advanceTurn();
      }
    });
  }

  // ==================== ENEMY TURN ====================

  executeEnemyTurn(enemy) {
    if (this.battleEnded || !enemy.isAlive()) {
      this.advanceTurn();
      return;
    }

    const action = enemy.chooseAction();
    const view = this.getEnemyView(enemy);
    const playerUnit = this.run.getActiveUnit();

    if (action.phaseTransition && view) {
      this.spawnFloatingText(view.baseX, view.baseY - 56, `PHASE ${enemy.getBossPhase()}!`, '#c586ff');
      this.setLog(action.phaseTransition);
    }

    if (action.type === 'defend') {
      const res = executeAction(enemy, enemy, action);
      soundFX.defend();
      this.setLog(res.messages.join(' '));
      this.refreshAllUI();
      this.time.delayedCall(620, () => this.advanceTurn());
      return;
    }

    if (action.type === 'skill') {
      const skill = getSkillById(action.skillId);
      if (skill && (skill.type === 'heal' || skill.type === 'buff')) {
        const res = executeAction(enemy, enemy, action);
        soundFX.heal();
        if (view) {
          this.spawnParticles(view.baseX, view.baseY, 0x6be38e, 10);
          if (res.healed > 0) {
            this.spawnFloatingText(view.baseX, view.baseY - 26, `+${res.healed} HP`, '#6be38e');
          }
        }
        this.setLog(res.messages.join(' '));
        this.refreshAllUI();
        this.time.delayedCall(650, () => this.advanceTurn());
        return;
      }
    }

    const sprite = view?.sprite;
    this.playLungeAnimation(sprite, -28, () => {
      const res = executeAction(enemy, playerUnit, action);
      this.applyAttackFeedback(res, 'enemy');

      this.checkNewlyDefeatedEnemiesExp();

      const defeatCheck = this.run.handleActiveUnitDefeatIfNeeded();
      if (defeatCheck.formDied) {
        this.handleFormShatterEffect(defeatCheck.messages);
        this.turnSystem.updatePlayerUnit(this.run.getActiveUnit());
      }

      this.refreshAllUI();
      this.time.delayedCall(700, () => {
        if (!this.checkVictoryOrDefeat()) {
          this.advanceTurn();
        }
      });
    });
  }

  // ==================== VISUAL FEEDBACK ====================

  applyAttackFeedback(res, attackerSide) {
    if (res.isCrit) {
      soundFX.crit();
      this.cameras.main.shake(150, 0.009);
    } else {
      soundFX.hit();
      this.cameras.main.shake(90, 0.004);
    }

    if (attackerSide === 'player') {
      const view = this.getEnemyView(res.target);
      if (view) {
        this.flashSprite(view.sprite, 0xff4d6d);
        this.spawnParticles(view.baseX, view.baseY, res.isCrit ? 0xffd257 : 0xff5c77, 10);
        this.spawnFloatingText(
          view.baseX,
          view.baseY - 26,
          res.isCrit ? `CRIT -${res.damage}!` : `-${res.damage}`,
          res.isCrit ? '#ffd257' : '#ff5c77'
        );
      }
    } else {
      this.flashSprite(this.playerSprite, 0xff4d6d);
      this.spawnParticles(this.playerBaseX, this.playerBaseY, 0xff5c77, 10);
      this.spawnFloatingText(
        this.playerBaseX,
        this.playerBaseY - 26,
        res.isCrit ? `CRIT -${res.damage}!` : `-${res.damage}`,
        res.isCrit ? '#ffd257' : '#ff5c77'
      );
    }

    if (res.counterResult) {
      const counterTargetX =
        attackerSide === 'player' ? this.playerBaseX : this.getEnemyView(res.actor)?.baseX ?? 480;
      const counterTargetY =
        attackerSide === 'player' ? this.playerBaseY : this.getEnemyView(res.actor)?.baseY ?? 160;
      this.spawnFloatingText(counterTargetX, counterTargetY - 40, `CTR -${res.counterResult.damage}`, '#c586ff');
    }

    this.setLog(res.messages.join(' '));
  }

  handleFormShatterEffect(messages) {
    soundFX.possessFail();
    this.cameras.main.shake(220, 0.012);
    this.spawnParticles(this.playerBaseX, this.playerBaseY, 0xe83b52, 20);
    this.syncPlayerSprite();
    this.spawnFloatingText(this.playerBaseX, this.playerBaseY - 36, 'VESSEL SHATTERED!', '#ff5c77');
    this.setLog(messages.join(' '));
  }

  getEnemyView(enemy) {
    return this.enemyViews.find((v) => v.enemy === enemy) ?? null;
  }

  playLungeAnimation(sprite, deltaX, onImpact) {
    if (!sprite) {
      onImpact?.();
      return;
    }
    const startX = sprite.x;
    this.tweens.add({
      targets: sprite,
      x: startX + deltaX,
      duration: 110,
      ease: 'Quad.easeOut',
      onComplete: () => {
        onImpact?.();
        this.tweens.add({
          targets: sprite,
          x: startX,
          duration: 140,
          ease: 'Quad.easeIn'
        });
      }
    });
  }

  flashSprite(sprite, tint) {
    if (!sprite || !sprite.active) return;
    sprite.setTint(tint);
    this.time.delayedCall(140, () => {
      if (sprite && sprite.active) sprite.clearTint();
    });
  }

  spawnFloatingText(x, y, message, color = '#ffffff') {
    const txt = this.add
      .text(x, y, message, {
        fontFamily: THEME.fontFamily,
        fontSize: '11px',
        fontStyle: 'bold',
        color,
        stroke: '#090612',
        strokeThickness: 3
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.tweens.add({
      targets: txt,
      y: y - 24,
      alpha: 0,
      duration: 780,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy()
    });
  }

  spawnParticles(x, y, tint = 0x5ef2ff, count = 12) {
    for (let i = 0; i < count; i++) {
      const p = this.add.image(x, y, 'fx_particle').setTint(tint).setDepth(18);
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 18 + Math.random() * 34;
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        duration: 380 + Math.random() * 200,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy()
      });
    }
  }

  // ==================== VICTORY & DEFEAT ====================

  checkVictoryOrDefeat() {
    if (this.battleEnded) return true;

    if (!this.run.soul.isAlive()) {
      this.battleEnded = true;
      this.isPlayerTurn = false;
      this.renderActionMenu();
      this.time.delayedCall(650, () => {
        this.scene.start('GameOverScene', { mode: this.battleMode });
      });
      return true;
    }

    const anyEnemyAlive = this.enemies.some((e) => e.isAlive());
    if (!anyEnemyAlive) {
      this.battleEnded = true;
      this.isPlayerTurn = false;
      this.renderActionMenu();
      this.handleVictory();
      return true;
    }

    return false;
  }

  handleVictory() {
    soundFX.victory();
    const reward = generateBattleReward(this.roomType, this.run.floor);
    const { soulLevelResult, formLevelResult, specialMasteryResult } = this.run.applyBattleReward(
      reward,
      this.roomType
    );

    const item = getItemById(reward.itemDrop.id);
    const lines = [
      `Essence: +${reward.essence}  |  Soul HP: +${reward.soulHeal}  |  EN: +${reward.energyRestore}`,
      `Item Found: ${item?.name ?? reward.itemDrop.id} x${reward.itemDrop.count}`,
      `Soul EXP: +${reward.soulExp}  (Lv.${this.run.soul.level}, Pts: ${this.run.soul.statusPoints})`
    ];

    if (formLevelResult && formLevelResult.gainedExp > 0) {
      const active = this.run.getActiveUnit();
      lines.push(`Form EXP: +${formLevelResult.gainedExp} (${active.name} Lv.${active.level})`);
    }
    if (soulLevelResult.levelsGained > 0) {
      lines.push(`★ SOUL LEVEL UP! (+${soulLevelResult.pointsAwarded} Status Points)`);
    }
    if (formLevelResult && formLevelResult.levelsGained > 0) {
      lines.push(`★ ${this.run.getActiveUnit().name.toUpperCase()} LEVEL UP!`);
    }
    if (specialMasteryResult && specialMasteryResult.levelsGained > 0) {
      lines.push(`★ MASTERY LEVEL UP! (Lv.${specialMasteryResult.newLevel})`);
    }

    this.modalContainer = this.add.container(0, 0).setDepth(30);
    const dimmer = this.add.rectangle(0, 0, 640, 360, 0x05030a, 0.72).setOrigin(0, 0).setInteractive();
    const panel = createPanel(this, 130, 56, 380, 236, { borderColor: 0x5ef2ff, alpha: 0.98 });

    const title = this.add
      .text(320, 80, 'VICTORY!', {
        fontFamily: THEME.fontFamily,
        fontSize: '20px',
        fontStyle: 'bold',
        color: THEME.textCyan
      })
      .setOrigin(0.5);

    const body = this.add
      .text(320, 162, lines.join('\n'), {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        color: THEME.textMain,
        align: 'center',
        lineSpacing: 6
      })
      .setOrigin(0.5);

    this.modalContainer.add([dimmer, panel.container, title, body]);

    if (this.battleMode === 'dungeon') {
      const hasPts = this.run.soul.statusPoints > 0;
      if (hasPts) {
        const upgBtn = createButton(
          this,
          152,
          246,
          160,
          28,
          `UPGRADE STATS (+${this.run.soul.statusPoints})`,
          () => {
            this.run.completeCurrentRoom();
            this.scene.start('StatusScene', { returnScene: 'DungeonScene' });
          },
          { borderColor: 0xffd257, textColor: THEME.textGold }
        );
        const contBtn = createButton(
          this,
          328,
          246,
          160,
          28,
          'CONTINUE DUNGEON',
          () => {
            this.run.completeCurrentRoom();
            this.scene.start('DungeonScene');
          },
          { borderColor: 0x5ef2ff, textColor: THEME.textCyan }
        );
        this.modalContainer.add([upgBtn.container, contBtn.container]);
      } else {
        const continueBtn = createButton(
          this,
          240,
          246,
          160,
          28,
          'CONTINUE DUNGEON',
          () => {
            this.run.completeCurrentRoom();
            this.scene.start('DungeonScene');
          },
          { borderColor: 0x5ef2ff, textColor: THEME.textCyan }
        );
        this.modalContainer.add(continueBtn.container);
      }
    } else {
      const againBtn = createButton(
        this,
        152,
        246,
        106,
        28,
        'FIGHT AGAIN',
        () => {
          this.scene.restart({
            mode: 'quick_battle',
            roomLabel: 'Cursed Clearing — Quick Battle',
            roomType: 'combat',
            enemies: buildQuickBattleEncounter()
          });
        },
        { borderColor: 0x5ef2ff, textColor: THEME.textCyan, fontSize: '9px' }
      );
      const statusBtn = createButton(
        this,
        267,
        246,
        106,
        28,
        this.run.soul.statusPoints > 0 ? `STATUS (+${this.run.soul.statusPoints})` : 'STATUS',
        () => {
          this.scene.start('StatusScene', { returnScene: 'MenuScene' });
        },
        {
          borderColor: this.run.soul.statusPoints > 0 ? 0xffd257 : THEME.panelBorder,
          textColor: this.run.soul.statusPoints > 0 ? THEME.textGold : THEME.textMain,
          fontSize: '9px'
        }
      );
      const menuBtn = createButton(
        this,
        382,
        246,
        106,
        28,
        'MAIN MENU',
        () => {
          this.scene.start('MenuScene');
        },
        { fontSize: '9px' }
      );
      this.modalContainer.add([againBtn.container, statusBtn.container, menuBtn.container]);
    }
  }
}
