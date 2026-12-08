import Phaser from 'phaser';
import { seededRandom } from '@/utils/math';

/**
 * Procedural Canvas 2D textures generated at boot.
 * Zero external asset dependencies, zero licensing ambiguity, crisp 1px dark outlines.
 */
export const TEX = {
  hero: 'hero',
  walker: 'walker',
  bug: 'bug',
  rival: 'rival',
  npc: 'npc',
  coin: 'coin',
  shard: 'shard',
  heart: 'heart',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  glitchPlatform: 'glitch-platform',
  checkpoint: 'checkpoint',
  patchSwitch: 'patch-switch',
  gate: 'gate',
  crumbleTile: 'crumble-tile',
  particle: 'particle',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
} as const;

/** The hero sheet is 8 frames of 32×32, laid out left to right. */
export const HERO_FRAME_SIZE = 32;
export const HERO_FRAME_COUNT = 8;

type Ctx = CanvasRenderingContext2D;

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

/* ------------------------------------------------------------------ tiles */

function drawDirt(ctx: Ctx): void {
  ctx.fillStyle = '#4c394f';
  ctx.fillRect(0, 0, 32, 32);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.fillRect(0, 22, 32, 10);

  const rand = seededRandom(7);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 10 + Math.floor(rand() * 20), 3, 2);
  }
  ctx.fillStyle = 'rgba(126, 242, 208, 0.1)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 4 + Math.floor(rand() * 16), 2, 2);
  }

  ctx.strokeStyle = 'rgba(13, 17, 23, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawGrassTop(ctx: Ctx): void {
  drawDirt(ctx);

  ctx.fillStyle = '#38a169';
  ctx.fillRect(0, 0, 32, 9);
  ctx.fillStyle = '#68d391';
  ctx.fillRect(0, 0, 32, 4);
  // Subtle cyber-grid edge highlight
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(2, 1, 6, 1);
  ctx.fillRect(14, 1, 10, 1);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 9, 32, 2);

  ctx.fillStyle = '#38a169';
  for (let i = 0; i < 4; i++) {
    const x = 3 + i * 8;
    ctx.fillRect(x, 9, 3, 3);
    ctx.fillRect(x + 1, 12, 1, 2);
  }
}

function drawOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#1f2d40';
  ctx.fillRect(0, 5, 32, 10);
  ctx.fillStyle = '#5aa9f2';
  ctx.fillRect(0, 5, 32, 3);
  ctx.fillStyle = '#9fe6ff';
  ctx.fillRect(2, 6, 28, 1);
  ctx.fillStyle = '#0d1117';
  ctx.fillRect(0, 14, 32, 1);
  ctx.fillStyle = '#3a4f6b';
  ctx.fillRect(6, 15, 3, 4);
  ctx.fillRect(23, 15, 3, 4);
}

function drawCrumbleTile(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#3b1f3f';
  rounded(ctx, 1, 1, 30, 30, 4);
  ctx.fill();

  ctx.fillStyle = '#5c2c5f';
  ctx.fillRect(3, 3, 26, 6);

  // Magenta corruption cracks
  ctx.strokeStyle = '#ff4d8d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(6, 4);
  ctx.lineTo(14, 14);
  ctx.lineTo(10, 22);
  ctx.lineTo(19, 28);
  ctx.moveTo(25, 6);
  ctx.lineTo(18, 16);
  ctx.lineTo(26, 24);
  ctx.stroke();

  ctx.strokeStyle = '#180d1d';
  ctx.lineWidth = 1;
  rounded(ctx, 1.5, 1.5, 29, 29, 4);
  ctx.stroke();
}

function drawSpike(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#252b38';
  ctx.fillRect(2, 26, 28, 5);
  ctx.fillStyle = '#ff4d6d';
  ctx.strokeStyle = '#14171f';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 3.5, 11);
    ctx.lineTo(x + 7, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#ffc2ce';
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.fillRect(x + 3, 15, 1, 8);
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#252b38';
  ctx.fillRect(3, 27, 26, 5);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, 26);
  ctx.lineTo(23, 23);
  ctx.lineTo(9, 20);
  ctx.lineTo(23, 17);
  ctx.stroke();
  ctx.fillStyle = '#00d9c0';
  rounded(ctx, 4, 11, 24, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#99fff2';
  ctx.fillRect(6, 11, 20, 3);
  ctx.strokeStyle = '#122030';
  ctx.lineWidth = 1;
  rounded(ctx, 4.5, 11.5, 23, 6, 3);
  ctx.stroke();
}

function drawPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  ctx.fillStyle = '#2b3d57';
  rounded(ctx, 0.5, 2.5, 95, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#4a6b96';
  ctx.fillRect(3, 3, 90, 5);
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(8, 5, 80, 1);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.fillRect(3, 17, 90, 3);
  ctx.strokeStyle = '#0d1117';
  ctx.lineWidth = 1;
  rounded(ctx, 0.5, 2.5, 95, 18, 5);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  [10, 48, 86].forEach((x) => {
    circle(ctx, x, 11, 2);
    ctx.fill();
  });
}

function drawGlitchPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  ctx.fillStyle = '#142a3a';
  rounded(ctx, 1, 2, 94, 19, 4);
  ctx.fill();

  ctx.fillStyle = '#00f5d4';
  ctx.fillRect(3, 2, 90, 3);
  ctx.fillStyle = '#00bbf9';
  for (let x = 8; x < 90; x += 12) {
    ctx.fillRect(x, 8, 6, 7);
  }

  ctx.strokeStyle = '#081018';
  ctx.lineWidth = 1.5;
  rounded(ctx, 1, 2, 94, 19, 4);
  ctx.stroke();
}

/* ----------------------------------------------------------------- items */

function drawCoin(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  circle(ctx, 12, 12, 10);
  ctx.fillStyle = '#241a12';
  ctx.fill();
  circle(ctx, 12, 12, 9);
  ctx.fillStyle = '#c98a12';
  ctx.fill();
  circle(ctx, 12, 12, 7.5);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  circle(ctx, 12, 12, 4.5);
  ctx.fillStyle = '#f2b632';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(9.5, 8.5, 3, Math.PI * 0.9, Math.PI * 1.7);
  ctx.strokeStyle = '#fff5cc';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#996105';
  ctx.fillRect(11, 7, 2, 10);
}

function drawShard(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  ctx.beginPath();
  ctx.moveTo(12, 1.5);
  ctx.lineTo(21.5, 12);
  ctx.lineTo(12, 22.5);
  ctx.lineTo(2.5, 12);
  ctx.closePath();
  ctx.fillStyle = '#00f5d4';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#111827';
  ctx.stroke();

  // Inner facet
  ctx.beginPath();
  ctx.moveTo(12, 5);
  ctx.lineTo(17.5, 12);
  ctx.lineTo(12, 19);
  ctx.lineTo(6.5, 12);
  ctx.closePath();
  ctx.fillStyle = '#a8ffef';
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(11, 7, 2, 4);
}

function drawHeart(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  ctx.fillStyle = '#ff4d6d';
  ctx.strokeStyle = '#14171f';
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.moveTo(12, 20.5);
  ctx.bezierCurveTo(3.5, 14.5, 2.5, 8.5, 6, 5.5);
  ctx.bezierCurveTo(8.5, 3.5, 11, 5, 12, 7);
  ctx.bezierCurveTo(13, 5, 15.5, 3.5, 18, 5.5);
  ctx.bezierCurveTo(21.5, 8.5, 20.5, 14.5, 12, 20.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffc2ce';
  circle(ctx, 8, 8.5, 1.8);
  ctx.fill();
}

function drawGoal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  // Base pedestal
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(6, 88, 20, 8);
  ctx.strokeStyle = '#0d1117';
  ctx.lineWidth = 1;
  ctx.strokeRect(6.5, 88.5, 19, 7);

  // Pole
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(13, 8, 6, 80);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(14, 8, 2, 80);
  ctx.strokeRect(13.5, 8.5, 5, 79);

  // Signal orb
  circle(ctx, 16, 7, 5);
  ctx.fillStyle = '#00f5d4';
  ctx.fill();
  ctx.stroke();

  // Flag with binary notch
  ctx.fillStyle = '#00f5d4';
  ctx.beginPath();
  ctx.moveTo(19, 12);
  ctx.lineTo(31, 21);
  ctx.lineTo(19, 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(20, 18, 4, 4);
}

function drawCheckpoint(ctx: Ctx): void {
  // 2 frames of 32x32: 0 = dormant, 1 = active
  ctx.clearRect(0, 0, 64, 32);
  const drawFrame = (ox: number, active: boolean) => {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(ox + 9, 26, 14, 6);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(ox + 14, 9, 4, 17);

    // Beacon head
    circle(ctx, ox + 16, 8, 6);
    ctx.fillStyle = active ? '#00f5d4' : '#475569';
    ctx.fill();
    ctx.strokeStyle = '#0d1117';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (active) {
      circle(ctx, ox + 16, 8, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  };
  drawFrame(0, false);
  drawFrame(32, true);
}

function drawPatchSwitch(ctx: Ctx): void {
  // 2 frames of 32x32: 0 = unpatched (amber), 1 = patched (cyan/green)
  ctx.clearRect(0, 0, 64, 32);
  const drawFrame = (ox: number, pressed: boolean) => {
    ctx.fillStyle = '#1f2937';
    rounded(ctx, ox + 3, 24, 26, 8, 2);
    ctx.fill();
    ctx.strokeStyle = '#0d1117';
    ctx.lineWidth = 1;
    ctx.stroke();

    const topY = pressed ? 19 : 13;
    const h = pressed ? 6 : 11;
    ctx.fillStyle = pressed ? '#00f5d4' : '#ff9f1c';
    rounded(ctx, ox + 6, topY, 20, h, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pressed ? '#b8fff3' : '#ffe3a8';
    ctx.fillRect(ox + 9, topY + 2, 14, 2);
  };
  drawFrame(0, false);
  drawFrame(32, true);
}

function drawGate(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 64);
  ctx.fillStyle = '#1b1d2e';
  ctx.fillRect(4, 0, 24, 64);
  ctx.strokeStyle = '#0d1117';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(4.5, 0.5, 23, 63);

  // Laser bars
  ctx.fillStyle = '#ff2a85';
  for (let y = 6; y < 60; y += 10) {
    ctx.fillRect(7, y, 18, 4);
  }
  ctx.fillStyle = '#ffd1e6';
  ctx.fillRect(14, 4, 4, 56);
}

/* ----------------------------------------------------------- characters */

function drawNpc(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 1;

  // Antenna
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 7);
  ctx.lineTo(16, 3);
  ctx.stroke();
  circle(ctx, 16, 3, 2.2);
  ctx.fillStyle = '#00f5d4';
  ctx.fill();

  // Body
  ctx.fillStyle = '#3b82f6';
  rounded(ctx, 7, 7, 18, 20, 7);
  ctx.fill();
  ctx.strokeStyle = '#0d1117';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#60a5fa';
  rounded(ctx, 9, 8.5, 14, 7, 4);
  ctx.fill();

  // Visor
  ctx.fillStyle = '#0f172a';
  rounded(ctx, 9, 14, 14, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#00f5d4';
  circle(ctx, 13, 17.5, 1.7);
  ctx.fill();
  circle(ctx, 19, 17.5, 1.7);
  ctx.fill();

  // Feet
  ctx.fillStyle = '#1e3a8a';
  rounded(ctx, 8, 26, 6, 4, 2);
  ctx.fill();
  rounded(ctx, 18, 26, 6, 4, 2);
  ctx.fill();
}

function drawWalker(ctx: Ctx): void {
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, squash: number, footShift: number) => {
    const h = 18 + squash;
    const top = 30 - h;
    ctx.fillStyle = '#8b5cf6';
    rounded(ctx, ox + 6, top, 20, h, 8);
    ctx.fill();
    ctx.strokeStyle = '#160d2b';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#a78bfa';
    rounded(ctx, ox + 8, top + 2, 16, 6, 4);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#ffffff';
    circle(ctx, ox + 12, top + 8, 3);
    ctx.fill();
    circle(ctx, ox + 20, top + 8, 3);
    ctx.fill();
    ctx.fillStyle = '#1e1b4b';
    circle(ctx, ox + 12.8, top + 8.4, 1.4);
    ctx.fill();
    circle(ctx, ox + 20.8, top + 8.4, 1.4);
    ctx.fill();

    // Feet
    ctx.fillStyle = '#4c1d95';
    rounded(ctx, ox + 7 + footShift, 27, 7, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 18 - footShift, 27, 7, 4, 2);
    ctx.fill();
  };
  frame(0, 0, 1);
  frame(32, 2, -1);
}

function drawBug(ctx: Ctx): void {
  // 2 frames of 32x32: angular crimson/magenta Bug Chaser drone
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, bob: number) => {
    // Antennae
    ctx.strokeStyle = '#ff2a85';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ox + 10, 9 + bob);
    ctx.lineTo(ox + 6, 4 + bob);
    ctx.moveTo(ox + 22, 9 + bob);
    ctx.lineTo(ox + 26, 4 + bob);
    ctx.stroke();

    // Carapace
    ctx.fillStyle = '#be123c';
    rounded(ctx, ox + 4, 9 + bob, 24, 17, 6);
    ctx.fill();
    ctx.strokeStyle = '#14080e';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Shell highlight
    ctx.fillStyle = '#fb7185';
    rounded(ctx, ox + 7, 10.5 + bob, 18, 5, 3);
    ctx.fill();

    // Angry visor
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox + 7, 16 + bob, 18, 5);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(ox + 9, 17 + bob, 4, 3);
    ctx.fillRect(ox + 19, 17 + bob, 4, 3);

    // Legs
    ctx.fillStyle = '#4c0519';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(ox + 7 + i * 7, 26, 3, 4 - (i % 2) * (bob ? 1 : 0));
    }
  };
  frame(0, 0);
  frame(32, 1);
}

function drawRival(ctx: Ctx): void {
  // 2 frames of 32x32: cyber-phantom Rival ("0xFF") with visor & scarf
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, bob: number) => {
    // Horns / antennae
    ctx.fillStyle = '#ff2a85';
    ctx.beginPath();
    ctx.moveTo(ox + 9, 9 + bob);
    ctx.lineTo(ox + 6, 2 + bob);
    ctx.lineTo(ox + 13, 8 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ox + 23, 9 + bob);
    ctx.lineTo(ox + 26, 2 + bob);
    ctx.lineTo(ox + 19, 8 + bob);
    ctx.closePath();
    ctx.fill();

    // Dark cloak body
    ctx.fillStyle = '#1e1b4b';
    rounded(ctx, ox + 6, 8 + bob, 20, 19, 6);
    ctx.fill();
    ctx.strokeStyle = '#ff2a85';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Glowing magenta visor
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 8, 12 + bob, 16, 6);
    ctx.fillStyle = '#ff2a85';
    ctx.fillRect(ox + 10, 14 + bob, 5, 2.5);
    ctx.fillRect(ox + 17, 14 + bob, 5, 2.5);

    // Scarf & boots
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(ox + 7, 19 + bob, 18, 3);
    ctx.fillStyle = '#312e81';
    rounded(ctx, ox + 7, 26, 6, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 19, 26, 6, 4, 2);
    ctx.fill();
  };
  frame(0, 0);
  frame(32, 1);
}

function drawHero(ctx: Ctx): void {
  const ink = '#14171f';
  const body = '#f59e0b';
  const bodyDark = '#d97706';
  const scarf = '#00f5d4';
  const shoe = '#1e293b';

  const drawFrame = (index: number) => {
    const ox = index * HERO_FRAME_SIZE;
    ctx.save();
    ctx.clearRect(ox, 0, 32, 32);

    const isRun = index >= 1 && index <= 4;
    const phase = isRun ? index - 1 : 0;
    const bob = isRun && phase % 2 === 1 ? 1 : 0;
    const hurt = index === 7;

    let footA = 26;
    let footB = 26;
    let offA = -6;
    let offB = 2;

    if (isRun) {
      const swing = [0, 2, 0, -2][phase] ?? 0;
      const lift = [0, 1, 0, 1][phase] ?? 0;
      offA = -6 + swing;
      offB = 2 - swing;
      footA = 26 - lift;
      footB = 26 - (1 - lift);
    } else if (index === 5) {
      footA = 24;
      footB = 24;
      offA = -5;
      offB = 1;
    } else if (index === 6) {
      offA = -8;
      offB = 4;
    } else if (hurt) {
      footA = 25;
      footB = 25;
      offA = -8;
      offB = 4;
    }

    // Shoes
    ctx.fillStyle = shoe;
    rounded(ctx, ox + 16 + offA, footA, 6, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 16 + offB, footB, 6, 4, 2);
    ctx.fill();

    // Body
    ctx.fillStyle = body;
    rounded(ctx, ox + 8, 7 + bob, 16, 20, 7);
    ctx.fill();
    ctx.fillStyle = bodyDark;
    rounded(ctx, ox + 8, 21 + bob, 16, 6, 5);
    ctx.fill();

    // Cyber scarf / decoder band
    ctx.fillStyle = scarf;
    rounded(ctx, ox + 8, 16 + bob, 16, 4, 2);
    ctx.fill();
    ctx.fillRect(ox + 21, 18 + bob, 5, 3);

    // Signal antenna on head
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ox + 15, 7 + bob);
    ctx.lineTo(ox + 13, 3 + bob);
    ctx.stroke();
    circle(ctx, ox + 13, 2.5 + bob, 1.7);
    ctx.fillStyle = scarf;
    ctx.fill();

    // Cyber decoder visor band across eyes
    ctx.fillStyle = '#0f172a';
    rounded(ctx, ox + 9, 9.5 + bob, 15, 6, 2);
    ctx.fill();
    ctx.fillStyle = hurt ? '#ff4d6d' : '#00f5d4';
    ctx.fillRect(ox + 11, 11 + bob, 4, 2.5);
    ctx.fillRect(ox + 18, 11 + bob, 4, 2.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 11, 11 + bob, 1.5, 1);
    ctx.fillRect(ox + 18, 11 + bob, 1.5, 1);

    // Arms
    ctx.fillStyle = body;
    if (index === 5) {
      rounded(ctx, ox + 5, 10 + bob, 4, 8, 2);
      ctx.fill();
    } else {
      rounded(ctx, ox + 5, 15 + bob, 4, 7, 2);
      ctx.fill();
      rounded(ctx, ox + 23, 15 + bob, 4, 7, 2);
      ctx.fill();
    }

    // 1px dark outline
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    rounded(ctx, ox + 8.5, 7.5 + bob, 15, 19, 6.5);
    ctx.stroke();

    ctx.restore();
  };

  for (let i = 0; i < HERO_FRAME_COUNT; i++) drawFrame(i);
}

/* ------------------------------------------------------------------- entry */

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrassTop);
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.crumbleTile, 32, 32, drawCrumbleTile);
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.glitchPlatform, 96, 24, drawGlitchPlatform);
  makeCanvas(scene, TEX.coin, 24, 24, drawCoin);
  makeCanvas(scene, TEX.shard, 24, 24, drawShard);
  makeCanvas(scene, TEX.heart, 24, 24, drawHeart);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.npc, 32, 32, drawNpc);
  makeCanvas(scene, TEX.walker, 64, 32, drawWalker);
  makeCanvas(scene, TEX.bug, 64, 32, drawBug);
  makeCanvas(scene, TEX.rival, 64, 32, drawRival);
  makeCanvas(scene, TEX.checkpoint, 64, 32, drawCheckpoint);
  makeCanvas(scene, TEX.patchSwitch, 64, 32, drawPatchSwitch);
  makeCanvas(scene, TEX.gate, 32, 64, drawGate);
  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    circle(ctx, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  makeCanvas(scene, TEX.hero, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, (ctx) => {
    drawHero(ctx);
  });
  addStripFrames(scene, TEX.hero, HERO_FRAME_COUNT, HERO_FRAME_SIZE);
  addStripFrames(scene, TEX.walker, 2, 32);
  addStripFrames(scene, TEX.bug, 2, 32);
  addStripFrames(scene, TEX.rival, 2, 32);
  addStripFrames(scene, TEX.checkpoint, 2, 32);
  addStripFrames(scene, TEX.patchSwitch, 2, 32);
}

function addStripFrames(scene: Phaser.Scene, key: string, count: number, size: number): void {
  const texture = scene.textures.get(key);
  if (texture.frameTotal > 1) return;
  for (let i = 0; i < count; i++) {
    texture.add(i, 0, i * size, 0, size, size);
  }
}
