import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface GateOptions {
  channel?: string;
}

/**
 * Firewall Gate (`gate.locked`): 2-tile tall solid barrier that unlocks
 * when its linked Patch Switch channel activates.
 */
export class Gate extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly channel: string;
  private unlocked = false;
  private label: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number, options: GateOptions = {}) {
    // Bottom-aligned across 2 tiles: tile (x, y) is the bottom tile of the 64px gate.
    super(scene, x, y + GAME.TILE_SIZE / 2, TEX.gate);
    this.channel = options.channel ?? 'A';

    this.setOrigin(0.5, 1);
    this.setDepth(DEPTH.tiles + 2);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(24, 64);
    this.body.setOffset(4, 0);

    scene.groups.gates.add(this);

    this.label = scene.add
      .text(this.x, this.y - 34, this.channel, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#1b1d2ecc',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.tiles + 3);

    const off = bus.on('switch:toggled', ({ channel, active }) => {
      if (channel === this.channel && active) {
        this.unlock();
      }
    });

    this.once('destroy', () => {
      off();
      this.label.destroy();
    });
  }

  unlock(): void {
    if (this.unlocked || !this.active) return;
    this.unlocked = true;
    this.body.enable = false;
    this.label.setVisible(false);

    this.scene.tweens.add({
      targets: this,
      y: this.y - 48,
      alpha: 0,
      scaleX: 0.4,
      duration: 280,
      ease: 'Cubic.easeOut',
      onComplete: () => this.destroy(),
    });
  }
}
