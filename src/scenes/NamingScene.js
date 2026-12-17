import Phaser from 'phaser';
import { gameManager } from '../managers/GameManager.js';
import { MAX_PLAYER_NAME_LENGTH, validatePlayerName } from '../systems/TownSystem.js';
import { resolveSpriteFlipX } from '../systems/StatSystem.js';
import { createButton, createPanel, THEME } from '../ui/RetroUI.js';
import { soundFX } from '../utils/SoundFX.js';

export class NamingScene extends Phaser.Scene {
  constructor() {
    super({ key: 'NamingScene' });
  }

  create() {
    this.currentName = gameManager.saveManager.getPlayerName() || 'Fatehowl';
    this.errorMsg = '';

    this.add.image(0, 0, 'bg_cave_exit').setOrigin(0, 0);
    this.add.rectangle(0, 0, 640, 360, 0x0b0714, 0.62).setOrigin(0, 0);

    createPanel(this, 70, 44, 500, 272, { borderColor: 0xffd257, alpha: 0.96 });

    this.add
      .text(320, 68, 'NAME YOUR AWAKENED VESSEL', {
        fontFamily: THEME.fontFamily,
        fontSize: '16px',
        fontStyle: 'bold',
        color: THEME.textGold
      })
      .setOrigin(0.5);

    // Left: Possessed Fatehowl preview
    const previewBox = this.add.rectangle(156, 174, 128, 154, 0x160f28, 1);
    previewBox.setStrokeStyle(1, 0x5ef2ff, 1);

    const sprite = this.add.sprite(156, 160, 'monster_fatehowl').setScale(2.5);
    sprite.setFlipX(resolveSpriteFlipX('left', 'player'));
    sprite.play('fatehowl_idle');

    this.add
      .text(156, 226, 'Original Vessel:\nFatehowl', {
        fontFamily: THEME.fontFamily,
        fontSize: '8px',
        color: THEME.textCyan,
        align: 'center'
      })
      .setOrigin(0.5);

    // Right: Name input box + validation + quick presets
    this.add.text(240, 102, 'Type a custom display name (1–16 chars):', {
      fontFamily: THEME.fontFamily,
      fontSize: '10px',
      color: THEME.textMain
    });

    const inputBg = this.add.rectangle(240, 122, 304, 34, 0x0b0714, 1).setOrigin(0, 0);
    inputBg.setStrokeStyle(2, 0x5ef2ff, 1);

    this.nameDisplay = this.add
      .text(252, 139, '', {
        fontFamily: THEME.fontFamily,
        fontSize: '15px',
        fontStyle: 'bold',
        color: THEME.textCyan
      })
      .setOrigin(0, 0.5);

    this.charCountText = this.add
      .text(538, 139, '', {
        fontFamily: THEME.fontFamily,
        fontSize: '9px',
        color: THEME.textMuted
      })
      .setOrigin(1, 0.5);

    this.errorText = this.add.text(240, 162, '', {
      fontFamily: THEME.fontFamily,
      fontSize: '9px',
      color: THEME.textRed
    });

    this.add.text(240, 182, 'Quick Suggestions (or type with keyboard):', {
      fontFamily: THEME.fontFamily,
      fontSize: '8px',
      color: THEME.textMuted
    });

    const presets = ['Fatehowl', 'Kael', 'Lycan', 'Ash'];
    presets.forEach((preset, i) => {
      createButton(
        this,
        240 + i * 76,
        198,
        70,
        24,
        preset,
        () => {
          this.currentName = preset;
          this.errorMsg = '';
          this.refreshInput();
        },
        { fontSize: '9px' }
      );
    });

    createButton(
      this,
      240,
      230,
      94,
      24,
      'BACKSPACE',
      () => {
        this.currentName = this.currentName.slice(0, -1);
        this.errorMsg = '';
        this.refreshInput();
      },
      { fontSize: '8px' }
    );

    createButton(
      this,
      340,
      230,
      74,
      24,
      'CLEAR',
      () => {
        this.currentName = '';
        this.errorMsg = '';
        this.refreshInput();
      },
      { fontSize: '8px' }
    );

    createButton(
      this,
      240,
      268,
      304,
      32,
      'CONFIRM NAME & ENTER DAWNWATCH',
      () => this.confirmName(),
      { borderColor: 0xffd257, textColor: THEME.textGold, fontSize: '11px' }
    );

    // Keyboard typing listener with automatic cleanup on shutdown
    this._onKeyDown = (event) => {
      if (event.key === 'Enter') {
        this.confirmName();
        return;
      }
      if (event.key === 'Backspace') {
        this.currentName = this.currentName.slice(0, -1);
        this.errorMsg = '';
        this.refreshInput();
        return;
      }
      if (event.key.length === 1 && /^[A-Za-z0-9 _-]$/.test(event.key)) {
        if (this.currentName.length < MAX_PLAYER_NAME_LENGTH) {
          this.currentName += event.key;
          this.errorMsg = '';
          this.refreshInput();
        }
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
      this.events.once('shutdown', () => {
        window.removeEventListener('keydown', this._onKeyDown);
      });
    }

    this.refreshInput();
  }

  refreshInput() {
    this.nameDisplay.setText(`${this.currentName}_`);
    this.charCountText.setText(`${this.currentName.length}/${MAX_PLAYER_NAME_LENGTH}`);
    this.errorText.setText(this.errorMsg);
  }

  confirmName() {
    const check = validatePlayerName(this.currentName);
    if (!check.ok) {
      soundFX.possessFail();
      this.errorMsg = check.reason;
      this.refreshInput();
      return;
    }

    soundFX.victory();
    gameManager.completePrologueAndEnterTown(check.name);
    this.scene.start('TownScene');
  }
}
