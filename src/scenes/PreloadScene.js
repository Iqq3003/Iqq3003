import Phaser from 'phaser';
import { generateAllPixelArt } from '../utils/PixelArtGenerator.js';
import { gameManager } from '../managers/GameManager.js';
import { THEME } from '../ui/RetroUI.js';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  create() {
    this.cameras.main.setBackgroundColor('#090612');

    this.add
      .text(320, 165, 'AWAKENING SPIRIT...', {
        fontFamily: THEME.fontFamily,
        fontSize: '14px',
        fontStyle: 'bold',
        color: THEME.textCyan
      })
      .setOrigin(0.5);

    generateAllPixelArt(this);

    this.time.delayedCall(250, () => {
      if (import.meta.env.DEV && typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const devScene = params.get('devScene');
        if (devScene === 'story') {
          this.scene.start('StoryScene');
          return;
        }
        if (devScene === 'naming') {
          this.scene.start('NamingScene');
          return;
        }
        if (devScene === 'town') {
          gameManager.completePrologueAndEnterTown('Kael');
          this.scene.start('TownScene');
          return;
        }
      }
      this.scene.start('MenuScene');
    });
  }
}
