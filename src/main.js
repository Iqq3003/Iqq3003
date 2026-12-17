import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { DungeonScene } from './scenes/DungeonScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { StoryScene } from './scenes/StoryScene.js';
import { NamingScene } from './scenes/NamingScene.js';
import { TownScene } from './scenes/TownScene.js';
import { CollectionScene } from './scenes/CollectionScene.js';
import { StatusScene } from './scenes/StatusScene.js';
import { SoulUpgradeScene } from './scenes/SoulUpgradeScene.js';
import { MasteryScene } from './scenes/MasteryScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 640,
  height: 360,
  backgroundColor: '#090612',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    min: {
      width: 320,
      height: 180
    },
    max: {
      width: 1920,
      height: 1080
    }
  },
  scene: [
    BootScene,
    PreloadScene,
    MenuScene,
    DungeonScene,
    BattleScene,
    StoryScene,
    NamingScene,
    TownScene,
    CollectionScene,
    StatusScene,
    SoulUpgradeScene,
    MasteryScene,
    GameOverScene
  ]
};

new Phaser.Game(config);
