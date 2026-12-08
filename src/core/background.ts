import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { seededRandom } from '@/utils/math';
import type { Theme } from '@/types';

/**
 * Parallax backdrop: moon/sun, twinkling stars on dark skies, clouds/signal bars,
 * and two hill layers pinned vertically so tall vertical levels keep their horizon.
 */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  const isDark = isDarkColor(theme.sky);
  if (isDark) {
    const rand = seededRandom(42);
    const starColor = theme.accent;
    for (let i = 0; i < 42; i++) {
      const sx = Math.floor(rand() * GAME.WIDTH);
      const sy = Math.floor(rand() * (GAME.HEIGHT * 0.65));
      const size = rand() > 0.75 ? 2.2 : 1.3;
      const star = scene.add
        .circle(sx, sy, size, i % 4 === 0 ? starColor : 0xffffff, 0.35 + rand() * 0.5)
        .setScrollFactor(0)
        .setDepth(DEPTH.hills - 2);

      if (i % 3 === 0) {
        scene.tweens.add({
          targets: star,
          alpha: 0.15,
          duration: 900 + Math.floor(rand() * 1400),
          delay: Math.floor(rand() * 1000),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }
  }

  // Sun / moon, pinned to the camera.
  const sun = scene.add
    .graphics()
    .setScrollFactor(0)
    .setDepth(DEPTH.hills - 1);
  sun.fillStyle(isDark ? theme.accent : 0xffffff, 0.16);
  sun.fillCircle(GAME.WIDTH - 150, 110, 76);
  sun.fillStyle(isDark ? theme.accent : 0xffffff, 0.28);
  sun.fillCircle(GAME.WIDTH - 150, 110, 48);

  const farWidth = widthPx * 0.25 + GAME.WIDTH;
  const far = scene.add.graphics().setScrollFactor(0.25, 0).setDepth(DEPTH.hills);
  far.fillStyle(theme.hillFar, 1);
  for (let x = -80; x < farWidth + 200; x += 180) {
    far.fillEllipse(x, GAME.HEIGHT - 6, 340, 220);
  }

  const nearWidth = widthPx * 0.45 + GAME.WIDTH;
  const near = scene.add
    .graphics()
    .setScrollFactor(0.45, 0)
    .setDepth(DEPTH.hills + 1);
  near.fillStyle(theme.hillNear, 1);
  for (let x = 40; x < nearWidth + 200; x += 240) {
    near.fillEllipse(x, GAME.HEIGHT + 18, 420, 210);
  }

  const cloudWidth = widthPx * 0.1 + GAME.WIDTH;
  const clouds = scene.add.graphics().setScrollFactor(0.1, 0).setDepth(DEPTH.clouds);
  clouds.fillStyle(theme.cloud, isDark ? 0.22 : 0.72);
  let seed = 3;
  for (let x = 0; x < cloudWidth + 300; x += 260) {
    const y = 70 + ((seed = (seed * 7 + 5) % 11) / 11) * 110;
    clouds.fillEllipse(x, y, 150, 34);
    clouds.fillEllipse(x + 50, y - 12, 100, 30);
  }
}

function isDarkColor(color: number): boolean {
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  return 0.299 * r + 0.587 * g + 0.114 * b < 110;
}
