import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { computeGlitchPhase } from '@/systems/glitchTiming';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';

export interface GlitchPlatformOptions {
  periodMs?: number;
  offsetMs?: number;
}

/**
 * Glitch Platform (`platform.glitch`): cycles between solid and phased-out
 * on a deterministic period, telegraphing phase-out with flicker + warning tick.
 */
export class GlitchPlatform extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly periodMs: number;
  private readonly offsetMs: number;
  private elapsedMs = 0;

  constructor(scene: GameScene, x: number, y: number, options: GlitchPlatformOptions = {}) {
    super(scene, x, y, TEX.glitchPlatform);
    this.periodMs = Math.max(800, options.periodMs ?? 2800);
    this.offsetMs = options.offsetMs ?? 0;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.platforms);

    // Join group before configuring immovable kinematic body.
    scene.groups.platforms.add(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(94, 18);
    this.body.setOffset(1, 3);

    this.applyPhase(0, 0);
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    const prev = this.elapsedMs;
    this.elapsedMs += delta;
    this.applyPhase(prev, time);
  }

  private applyPhase(prevElapsedMs: number, time: number): void {
    const phase = computeGlitchPhase(
      this.elapsedMs,
      prevElapsedMs,
      this.periodMs,
      this.offsetMs,
      gameState.assistMode,
    );

    if (phase.justStartedTelegraph) {
      sfx.play('glitchTick');
    }

    this.body.enable = phase.solid;

    if (phase.solid) {
      if (phase.telegraphing) {
        const flicker = Math.sin(time / 42) > 0;
        this.setAlpha(flicker ? 0.95 : 0.45);
        this.setTint(flicker ? 0xffd166 : 0xff2a85);
      } else {
        this.setAlpha(1);
        this.clearTint();
      }
    } else {
      const shimmer = phase.telegraphing && Math.sin(time / 45) > 0;
      this.setAlpha(shimmer ? 0.42 : 0.18);
      this.setTint(0x5bc0be);
    }
  }
}
