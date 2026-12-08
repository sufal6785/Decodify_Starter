import { DEPTH } from '@/config/game';
import { TUNING } from '@/config/physics';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { Player } from '@/entities/Player';
import { input } from '@/systems/InputManager';
import type { GameScene } from '@/scenes/GameScene';

export interface PlayerSpec {
  texture: string;
  body: { width: number; height: number; offsetX: number; offsetY: number };
  anims: {
    idle: number[];
    run: number[];
    jump: number[];
    fall: number[];
    hurt: number[];
  };
  runFrameRate: number;
}

export const PLAYER_SPEC: PlayerSpec = {
  texture: 'hero',
  body: { width: 16, height: 24, offsetX: 8, offsetY: 5 },
  anims: {
    idle: [0],
    run: [1, 2, 3, 4],
    jump: [5],
    fall: [6],
    hurt: [7],
  },
  runFrameRate: 12,
};

/** Pure cooldown state helper for unit testing and HUD rendering. */
export function computeDashCooldownState(
  remainingMs: number,
  cooldownMs: number,
): { ready: boolean; ratio: number } {
  if (cooldownMs <= 0 || remainingMs <= 0) return { ready: true, ratio: 1 };
  const clamped = Math.min(remainingMs, cooldownMs);
  return {
    ready: false,
    ratio: Math.max(0, Math.min(1, 1 - clamped / cooldownMs)),
  };
}

/**
 * Decodify hero: supports Double Jump (`tryAirJump`) and Phase Dash (`Shift`/`K`/`X`)
 * with brief dash invulnerability, afterimage trail, and landing/stomp refill.
 */
export class DecodifyHero extends Player {
  private airJumps = 1;
  private dashUntil = 0;
  private dashCooldownRemaining = 0;
  private dashDir = 1;
  private nextTrailAt = 0;
  private lastEmittedRatio = -1;

  constructor(scene: GameScene, x: number, y: number, spec: PlayerSpec) {
    super(scene, x, y, spec);
    bus.emit('dash:cooldown', { ratio: 1, ready: true });
  }

  override isDashing(time: number): boolean {
    return time < this.dashUntil;
  }

  override bounce(strength = TUNING.stompBounce): void {
    super.bounce(strength);
    this.airJumps = 1;
    this.dashCooldownRemaining = 0;
    this.emitDashState();
  }

  override springBounce(): void {
    super.springBounce();
    this.airJumps = 1;
  }

  override update(time: number, delta: number): void {
    if (this.dead) return;

    if (this.body.blocked.down) {
      this.airJumps = 1;
      if (this.dashCooldownRemaining > 0 && !this.isDashing(time)) {
        this.dashCooldownRemaining = Math.max(0, this.dashCooldownRemaining - delta * 2.5);
      }
    } else if (this.dashCooldownRemaining > 0) {
      this.dashCooldownRemaining = Math.max(0, this.dashCooldownRemaining - delta);
    }

    if (input.consumeDash() && this.dashCooldownRemaining <= 0 && !this.isDashing(time)) {
      this.startDash(time);
    }

    if (this.isDashing(time)) {
      this.body.setAllowGravity(false);
      this.body.setVelocity(this.dashDir * TUNING.dashSpeed, 0);
      if (time >= this.nextTrailAt) {
        this.nextTrailAt = time + 28;
        this.spawnAfterimage();
      }
    } else {
      this.body.setAllowGravity(true);
    }

    super.update(time, delta);
    this.emitDashState();
  }

  protected override tryAirJump(): boolean {
    if (this.airJumps <= 0) return false;
    this.airJumps -= 1;
    this.body.setVelocityY(-TUNING.jumpVelocity * 0.88);
    this.setScale(0.84, 1.18);
    sfx.play('doubleJump');
    this.spawnDust(0x00f5d4, 7);
    return true;
  }

  private startDash(time: number): void {
    const dirInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    this.dashDir = dirInput !== 0 ? dirInput : this.direction;
    this.facing = this.dashDir;
    this.setFlipX(this.dashDir < 0);

    this.dashUntil = time + TUNING.dashDurationMs;
    this.dashCooldownRemaining = TUNING.dashCooldownMs;
    this.nextTrailAt = time;

    this.body.setAllowGravity(false);
    this.body.setVelocity(this.dashDir * TUNING.dashSpeed, 0);
    this.setScale(1.24, 0.8);
    this.setTint(0x7ef2d0);
    this.scene.time.delayedCall(TUNING.dashDurationMs, () => {
      if (this.active) {
        this.clearTint();
        this.body?.setAllowGravity(true);
      }
    });

    sfx.play('dash');
    this.spawnDust(0x7ef2d0, 8);
  }

  private spawnAfterimage(): void {
    if (!this.scene?.add) return;
    const ghost = this.scene.add
      .sprite(this.x, this.y, this.texture.key, this.frame.name)
      .setFlipX(this.flipX)
      .setDepth(DEPTH.player - 1)
      .setTint(0x00f5d4)
      .setAlpha(0.55);

    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      scaleX: 0.85,
      scaleY: 0.85,
      duration: 160,
      onComplete: () => ghost.destroy(),
    });
  }

  private emitDashState(): void {
    const state = computeDashCooldownState(this.dashCooldownRemaining, TUNING.dashCooldownMs);
    if (Math.abs(state.ratio - this.lastEmittedRatio) > 0.03 || (state.ready && this.lastEmittedRatio < 1)) {
      this.lastEmittedRatio = state.ratio;
      bus.emit('dash:cooldown', state);
    }
  }
}

/** Factory called by GameScene to spawn the hero. */
export function createPlayer(scene: GameScene, x: number, y: number): Player {
  return new DecodifyHero(scene, x, y, PLAYER_SPEC);
}
