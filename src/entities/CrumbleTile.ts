import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Crumbling Corrupted Tile (`tile.crumble`): shakes on player step, crumbles
 * after a short telegraph, and respawns cleanly after a cooldown.
 */
export class CrumbleTile extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly anchorX: number;
  private readonly anchorY: number;
  private crumbleState: 'solid' | 'shaking' | 'broken' = 'solid';

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.crumbleTile);
    this.anchorX = x;
    this.anchorY = y;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.tiles + 1);

    scene.groups.crumbleTiles.add(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(32, 32);
  }

  triggerCrumble(): void {
    if (this.crumbleState !== 'solid' || !this.active) return;
    this.crumbleState = 'shaking';
    sfx.play('crumble');

    this.scene.tweens.add({
      targets: this,
      x: { from: this.anchorX - 2, to: this.anchorX + 2 },
      duration: 55,
      yoyo: true,
      repeat: 6,
      onComplete: () => {
        if (!this.active) return;
        this.breakTile();
      },
    });
  }

  private breakTile(): void {
    this.crumbleState = 'broken';
    this.x = this.anchorX;
    this.body.enable = false;
    this.setAlpha(0.16);
    this.setTint(0xff2a85);

    const emitter = this.scene.add.particles(this.anchorX, this.anchorY, TEX.particle, {
      speed: { min: 40, max: 110 },
      angle: { min: 40, max: 140 },
      gravityY: 420,
      lifespan: 340,
      scale: { start: 0.75, end: 0 },
      tint: 0xff4d8d,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(8);
    this.scene.time.delayedCall(450, () => emitter.destroy());

    this.scene.time.delayedCall(2400, () => {
      if (!this.active) return;
      this.crumbleState = 'solid';
      this.body.enable = true;
      this.setAlpha(1);
      this.clearTint();
      this.setScale(0.8);
      this.scene.tweens.add({
        targets: this,
        scale: 1,
        duration: 160,
        ease: 'Back.easeOut',
      });
    });
  }
}
