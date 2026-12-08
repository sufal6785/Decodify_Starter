import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Signal beacon checkpoint. Overlapping it sets mid-level respawn coordinates
 * so life loss does not wipe the player back to the start of the stage.
 */
export class Checkpoint extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private activated = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.checkpoint, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);
    this.body.setSize(24, 28);
    this.body.setOffset(4, 4);

    scene.groups.checkpoints.add(this);
  }

  activate(): boolean {
    if (this.activated) return false;
    this.activated = true;
    this.setFrame(1);
    gameState.setCheckpoint(this.x, this.y - 4);
    sfx.play('checkpoint');

    this.scene.tweens.add({
      targets: this,
      scaleY: 1.2,
      scaleX: 1.15,
      duration: 140,
      yoyo: true,
    });

    const emitter = this.scene.add.particles(this.x, this.y - 8, TEX.particle, {
      speed: { min: 40, max: 130 },
      angle: { min: 210, max: 330 },
      lifespan: 380,
      scale: { start: 0.9, end: 0 },
      tint: 0x00f5d4,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(12);
    this.scene.time.delayedCall(500, () => emitter.destroy());

    return true;
  }
}
