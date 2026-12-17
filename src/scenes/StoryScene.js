import Phaser from 'phaser';
import { resolveSpriteFlipX } from '../systems/StatSystem.js';
import { createButton, createPanel, THEME } from '../ui/RetroUI.js';
import { soundFX } from '../utils/SoundFX.js';

/**
 * Post-Boss Scripted Story Sequence & Playable Cave Exit (Chapter 0 -> Town).
 * Beats:
 *   1. Awakening: Fatehowl collapses briefly, Soul settles in, Fatehowl slowly stands up.
 *   2. Inspection: Character turns left/right inspecting his new physical body + narrative text.
 *   3. Cave Exit: Transitions to warmer dawn/twilight cave mouth; player walks out (Arrow/A-D or button).
 *   4. Town Reveal: Dawnwatch appears on the sunrise horizon -> transitions to NamingScene.
 */
export class StoryScene extends Phaser.Scene {
  constructor() {
    super({ key: 'StoryScene' });
  }

  create() {
    this.stage = 'awakening'; // 'awakening' | 'inspection' | 'cave_exit' | 'reveal'
    this.walkHolding = false;
    this.cursors = this.input.keyboard?.createCursorKeys();
    this.keyA = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.D);

    // Phase A background: Dark Boss Cave
    this.bg = this.add.image(0, 0, 'bg_cursed_forest').setOrigin(0, 0);
    this.darkOverlay = this.add.rectangle(0, 0, 640, 360, 0x090514, 0.52).setOrigin(0, 0);

    // Fatehowl sprite (initially collapsed / lowered after possession)
    this.hero = this.add.sprite(320, 212, 'monster_fatehowl').setScale(2.4);
    this.hero.setAngle(-75);
    this.hero.setAlpha(0.9);
    this.hero.play('fatehowl_idle');

    // Bottom Narrative Box
    this.dialoguePanel = createPanel(this, 24, 256, 592, 92, {
      borderColor: 0x5ef2ff,
      alpha: 0.95
    });

    this.speakerText = this.add.text(40, 266, 'CHAPTER 0 — THE AWAKENING', {
      fontFamily: THEME.fontFamily,
      fontSize: '10px',
      fontStyle: 'bold',
      color: THEME.textCyan
    });

    this.storyText = this.add.text(
      40,
      284,
      'The werewolf adventurer collapses as your ghostly essence surges into his vessel...',
      {
        fontFamily: THEME.fontFamily,
        fontSize: '10px',
        color: THEME.textMain,
        wordWrap: { width: 440 },
        lineSpacing: 4
      }
    );

    this.controlsContainer = this.add.container(0, 0);

    this.playAwakeningBeat();
  }

  playAwakeningBeat() {
    soundFX.possessExtract();
    // Cyan spirit motes rising around Fatehowl as he slowly stands up
    for (let i = 0; i < 14; i++) {
      const mote = this.add
        .rectangle(300 + Math.random() * 40, 218, 4, 4, 0x5ef2ff, 0.9)
        .setDepth(10);
      this.tweens.add({
        targets: mote,
        y: 130 + Math.random() * 40,
        alpha: 0,
        duration: 1100 + Math.random() * 500,
        onComplete: () => mote.destroy()
      });
    }

    this.time.delayedCall(900, () => {
      if (!this.scene.isActive()) return;
      this.tweens.add({
        targets: this.hero,
        angle: 0,
        y: 184,
        duration: 950,
        ease: 'Sine.easeOut',
        onComplete: () => {
          this.playInspectionBeat();
        }
      });
    });
  }

  playInspectionBeat() {
    this.stage = 'inspection';
    this.speakerText.setText('A PHYSICAL BODY AT LAST');
    this.storyText.setText(
      'Fatehowl slowly rises. For the first time, your wandering Soul feels breath, weight, and strength. You inspect your clawed hands—you have claimed a living body.'
    );

    // Short character inspection animation: look left, look right, settle facing right
    this.hero.setFlipX(false);
    this.time.delayedCall(450, () => {
      if (this.hero?.active) this.hero.setFlipX(true);
    });
    this.time.delayedCall(950, () => {
      if (this.hero?.active) this.hero.setFlipX(false);
    });
    this.time.delayedCall(1400, () => {
      if (this.hero?.active) this.hero.setFlipX(resolveSpriteFlipX('left', 'player'));
    });

    this.controlsContainer.removeAll(true);
    const nextBtn = createButton(
      this,
      490,
      292,
      112,
      36,
      'EXIT CAVE →',
      () => this.enterCaveExitStage(),
      { borderColor: 0x5ef2ff, textColor: THEME.textCyan }
    );
    this.controlsContainer.add(nextBtn.container);
  }

  enterCaveExitStage() {
    this.stage = 'cave_exit';
    this.controlsContainer.removeAll(true);

    // Smooth fade into the warmer dawn/twilight Cave Exit
    this.cameras.main.fadeOut(320, 9, 6, 18);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.bg.setTexture('bg_cave_exit');
      this.darkOverlay.setVisible(false);

      this.hero.setPosition(112, 224);
      this.hero.setScale(2.1);
      this.hero.setFlipX(resolveSpriteFlipX('left', 'player'));

      this.speakerText.setText('LEAVING THE CURSED CAVERN').setColor(THEME.textGold);
      this.storyText.setText(
        'Warm dawn light pours through the cave mouth. Walk forward (Arrow Keys / A-D or button) to step outside into the world.'
      );

      // Interactive button for mouse users alongside keyboard walking
      const walkBtn = createButton(
        this,
        482,
        290,
        122,
        36,
        'WALK FORWARD →',
        () => {
          if (this.stage === 'cave_exit') {
            this.hero.x = Math.min(486, this.hero.x + 88);
            this.checkCaveExitReached();
          }
        },
        { borderColor: 0xffd257, textColor: THEME.textGold, fontSize: '9px' }
      );
      this.controlsContainer.add(walkBtn.container);

      this.cameras.main.fadeIn(400, 9, 6, 18);
    });
  }

  update(_time, delta) {
    if (this.stage !== 'cave_exit' || !this.hero) return;

    const dt = delta / 1000;
    const speed = 130;
    const moveRight = this.cursors?.right?.isDown || this.keyD?.isDown;
    const moveLeft = this.cursors?.left?.isDown || this.keyA?.isDown;

    if (moveRight) {
      this.hero.x = Math.min(490, this.hero.x + speed * dt);
      this.hero.setFlipX(resolveSpriteFlipX('left', 'player'));
      this.checkCaveExitReached();
    } else if (moveLeft) {
      this.hero.x = Math.max(96, this.hero.x - speed * dt);
      this.hero.setFlipX(false);
    }
  }

  checkCaveExitReached() {
    if (this.stage !== 'cave_exit' || this.hero.x < 440) return;

    this.stage = 'reveal';
    soundFX.victory();
    this.controlsContainer.removeAll(true);

    this.speakerText.setText('DAWNWATCH — THE FIRST TOWN').setColor(THEME.textGold);
    this.storyText.setText(
      'Beyond the ridge, warm lanterns glow across the frontier town of Dawnwatch. A new life begins in this body. What name will you carry?'
    );

    const contBtn = createButton(
      this,
      482,
      290,
      122,
      36,
      'CHOOSE NAME →',
      () => {
        this.scene.start('NamingScene');
      },
      { borderColor: 0x5ef2ff, textColor: THEME.textCyan, fontSize: '9px' }
    );
    this.controlsContainer.add(contBtn.container);
  }
}
