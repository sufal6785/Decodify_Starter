import Phaser from 'phaser';
// Side-effect import: registers every entity type used by level JSON.
import '@/content';

import { GAME } from '@/config/game';
import { TUNING } from '@/config/physics';
import { BootScene, PreloadScene, TitleScene } from '@/scenes/BootScene';
import { GameScene } from '@/scenes/GameScene';
import { HudScene } from '@/scenes/HudScene';
import { LevelSelectScene } from '@/scenes/LevelSelectScene';
import { PauseScene } from '@/scenes/PauseScene';
import { ResultScene } from '@/scenes/ResultScene';
import { initMobileDeck } from '@/ui/mobileDeck';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME.WIDTH,
  height: GAME.HEIGHT,
  backgroundColor: '#0d1117',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: TUNING.gravity },
      // Flip this to true to see every collision body. Very useful.
      debug: false,
    },
  },
  scene: [
    BootScene,
    PreloadScene,
    TitleScene,
    LevelSelectScene,
    GameScene,
    HudScene,
    PauseScene,
    ResultScene,
  ],
};

const game = new Phaser.Game(config);

if (typeof window !== 'undefined') {
  let rafId = 0;
  const scheduleScaleRefresh = () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      game.scale.refresh();
    });
  };
  window.addEventListener('resize', scheduleScaleRefresh);
  window.addEventListener('orientationchange', () => {
    window.setTimeout(scheduleScaleRefresh, 120);
  });
  window.visualViewport?.addEventListener('resize', scheduleScaleRefresh);
  initMobileDeck(scheduleScaleRefresh);
}

declare global {
  interface Window {
    /** Exposed for Playwright and for poking at the game in devtools. */
    __DECODIFY__?: Phaser.Game;
  }
}

window.__DECODIFY__ = game;

export default game;
