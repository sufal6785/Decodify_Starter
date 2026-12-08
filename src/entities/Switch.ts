import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface PatchSwitchOptions {
  channel?: string;
}

/**
 * Patch Switch (`switch.patch`): overlapping it patches the linked channel
 * and opens any matching `gate.locked` barriers.
 */
export class PatchSwitch extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly channel: string;
  private triggered = false;

  constructor(scene: GameScene, x: number, y: number, options: PatchSwitchOptions = {}) {
    super(scene, x, y, TEX.patchSwitch, 0);
    this.channel = options.channel ?? 'A';

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);
    this.body.setSize(24, 18);
    this.body.setOffset(4, 14);

    scene.groups.switches.add(this);

    const label = scene.add
      .text(x, y - 18, `PATCH ${this.channel}`, {
        fontFamily: 'ui-monospace, monospace',
        fontSize: '9px',
        color: '#ffd166',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.items + 1);

    this.once('destroy', () => label.destroy());
  }

  trigger(): boolean {
    if (this.triggered) return false;
    const gameScene = this.scene as GameScene;
    if (!gameScene.switches.activate(this.channel)) {
      return false;
    }

    this.triggered = true;
    this.setFrame(1);
    sfx.play('switch');
    bus.emit('switch:toggled', { channel: this.channel, active: true });
    bus.emit('toast', { text: `Patch ${this.channel} applied — firewall unlocked!` });

    const emitter = this.scene.add.particles(this.x, this.y, TEX.particle, {
      speed: { min: 50, max: 140 },
      angle: { min: 190, max: 350 },
      lifespan: 360,
      scale: { start: 0.85, end: 0 },
      tint: 0x00f5d4,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(14);
    this.scene.time.delayedCall(450, () => emitter.destroy());
    return true;
  }
}
