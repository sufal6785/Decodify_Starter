import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TUNING } from '@/config/physics';
import { sfx } from '@/core/sfx';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { approach } from '@/utils/math';
import type { PlayerSpec } from '@/content/player';

export const PLAYER_ANIM = {
  idle: 'player-idle',
  run: 'player-run',
  jump: 'player-jump',
  fall: 'player-fall',
  hurt: 'player-hurt',
} as const;

/**
 * Character controller with acceleration, variable-height jump, coyote time,
 * jump buffer, one-way drop-through, and squash/stretch + dust feedback.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly spec: PlayerSpec;
  dead = false;

  protected coyote = 0;
  protected buffer = 0;
  protected jumpCutDone = true;
  protected invulnUntil = 0;
  protected facing = 1;
  private dropThroughUntil = 0;
  private wasOnGround = false;
  private downWasHeld = false;

  constructor(scene: Phaser.Scene, x: number, y: number, spec: PlayerSpec) {
    super(scene, x, y, spec.texture, spec.anims.idle[0] ?? 0);
    this.spec = spec;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.player);
    this.body.setSize(spec.body.width, spec.body.height);
    this.body.setOffset(spec.body.offsetX, spec.body.offsetY);
    this.body.setCollideWorldBounds(false);
    this.play(PLAYER_ANIM.idle);
  }

  /** Facing direction: 1 = right, -1 = left. */
  get direction(): number {
    return this.facing;
  }

  isInvulnerable(time: number): boolean {
    return time < this.invulnUntil || this.isDashing(time);
  }

  isDashing(_time: number): boolean {
    return false;
  }

  isDroppingThrough(time: number): boolean {
    return time < this.dropThroughUntil;
  }

  override update(time: number, delta: number): void {
    if (this.dead) return;

    const dt = Math.min(delta, 40) / 1000;
    const onGround = this.body.blocked.down;

    if (onGround && !this.wasOnGround && this.body.velocity.y >= 0) {
      this.onLanded();
    }
    this.wasOnGround = onGround;

    // Smooth squash/stretch recovery
    this.setScale(
      approach(this.scaleX, 1, 4.5 * dt),
      approach(this.scaleY, 1, 4.5 * dt),
    );

    // Terminal velocity is enforced here so the tuning panel can change it.
    this.body.setMaxVelocity(Math.max(TUNING.maxRun * 2.2, TUNING.dashSpeed), TUNING.maxFall);

    // One-way platform drop-through intent (ArrowDown / S)
    const downHeld = input.down;
    if (downHeld && !this.downWasHeld && onGround) {
      this.dropThroughUntil = time + 190;
      this.body.y += 2;
    }
    this.downWasHeld = downHeld;

    // --- coyote time + jump buffer -------------------------------------
    const coyoteWindow =
      (gameState.assistMode ? TUNING.coyoteMs + 75 : TUNING.coyoteMs) +
      gameState.adaptiveCoyoteBonusMs;
    this.coyote = onGround ? coyoteWindow : Math.max(0, this.coyote - delta);
    if (input.consumeJump()) this.buffer = TUNING.jumpBufferMs;
    else this.buffer = Math.max(0, this.buffer - delta);

    // --- horizontal movement -------------------------------------------
    if (!this.isDashing(time)) {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const target = dir * TUNING.maxRun;
      const accel = onGround ? (dir !== 0 ? TUNING.runAccel : TUNING.runDecel) : TUNING.airAccel;
      this.body.setVelocityX(approach(this.body.velocity.x, target, accel * dt));

      if (dir !== 0) {
        this.facing = dir;
        this.setFlipX(dir < 0);
      }
    }

    // --- jump ------------------------------------------------------------
    if (this.buffer > 0) {
      if (this.coyote > 0) {
        this.body.setVelocityY(-TUNING.jumpVelocity);
        this.buffer = 0;
        this.coyote = 0;
        this.jumpCutDone = false;
        this.setScale(0.84, 1.18);
        sfx.play('jump');
        this.spawnDust(0xeaf3ff, 5);
      } else if (this.tryAirJump()) {
        this.buffer = 0;
        this.jumpCutDone = false;
      }
    }

    // Release early => shorter hop. Only cut once per jump.
    if (!input.jumpHeld && !this.jumpCutDone && this.body.velocity.y < 0) {
      this.body.setVelocityY(this.body.velocity.y * TUNING.jumpCut);
      this.jumpCutDone = true;
    }

    // --- animation -------------------------------------------------------
    const vx = Math.abs(this.body.velocity.x);
    if (!onGround) {
      this.play(this.body.velocity.y < 0 ? PLAYER_ANIM.jump : PLAYER_ANIM.fall, true);
    } else if (vx > 18) {
      this.play(PLAYER_ANIM.run, true);
    } else {
      this.play(PLAYER_ANIM.idle, true);
    }

    // --- invulnerability blink -------------------------------------------
    if (this.isDashing(time)) {
      this.setAlpha(0.88);
    } else {
      this.setAlpha(time < this.invulnUntil ? 0.45 + 0.25 * Math.sin(time / 55) : 1);
    }
  }

  protected onLanded(): void {
    this.setScale(1.18, 0.84);
    sfx.play('land');
    this.spawnDust(0xc9d6e8, 4);
  }

  protected spawnDust(tint: number, count: number): void {
    if (!this.scene?.add) return;
    const emitter = this.scene.add.particles(this.x, this.body.bottom - 2, 'particle', {
      speed: { min: 25, max: 95 },
      angle: { min: 200, max: 340 },
      lifespan: 240,
      scale: { start: 0.65, end: 0 },
      alpha: { start: 0.75, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(count);
    this.scene.time.delayedCall(320, () => emitter.destroy());
  }

  /** A stomp bounce. Refills air actions so chaining feels good. */
  bounce(strength = TUNING.stompBounce): void {
    this.body.setVelocityY(-strength);
    this.jumpCutDone = true;
    this.setScale(0.86, 1.16);
  }

  /** Extension hook for extra air jumps. */
  protected tryAirJump(): boolean {
    return false;
  }

  springBounce(): void {
    this.body.setVelocityY(-TUNING.springVelocity);
    this.jumpCutDone = false;
    this.setScale(0.78, 1.26);
    sfx.play('spring');
  }

  /**
   * Take a hit. Returns false when still invulnerable (nothing happened).
   */
  hurt(fromX: number, time: number): boolean {
    if (this.dead || this.isInvulnerable(time)) return false;

    this.invulnUntil = time + TUNING.invulnMs;
    const away = this.x < fromX ? -1 : 1;
    this.body.setVelocity(away * TUNING.knockbackX, -TUNING.knockbackY);
    this.play(PLAYER_ANIM.hurt, true);
    sfx.play('hurt');

    this.setTint(0xff8a8a);
    this.scene.time.delayedCall(150, () => this.clearTint());
    return true;
  }

  /** Revive and reposition the player at a checkpoint or start tile. */
  respawnAt(x: number, y: number, time: number): void {
    this.dead = false;
    this.scene.tweens.killTweensOf(this);
    this.setAlpha(1);
    this.setScale(1, 1);
    this.clearTint();
    this.body.checkCollision.none = false;
    this.body.setAllowGravity(true);
    this.body.reset(x, y);
    this.invulnUntil = time + TUNING.invulnMs;
    this.play(PLAYER_ANIM.idle, true);
  }

  /** Death animation. The scene decides when to respawn or end the run. */
  kill(): void {
    if (this.dead) return;
    this.dead = true;
    this.body.checkCollision.none = true;
    this.body.setVelocity(0, -260);
    this.body.setAllowGravity(true);
    this.play(PLAYER_ANIM.hurt, true);
    this.setTint(0xff6b6b);
    sfx.play('hurt');
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      y: this.y - 48,
      duration: 550,
      delay: 120,
    });
  }
}
