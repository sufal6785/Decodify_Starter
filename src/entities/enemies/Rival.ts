import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Challenge 10 Part B: Named recurring Rival ("RIVAL // 0xFF").
 * Has a 2-HP cyber-shield: first stomp cracks the shield and triggers
 * faster hop-patrol phase; second stomp defeats it for 350 pts.
 */
export class Rival extends Enemy {
  private dir = -1;
  private hp = 2;
  private hopCooldownMs = 0;
  private nameplate: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.rival, 0);
    this.body.setSize(22, 26);
    this.body.setOffset(5, 6);
    this.speed = 88;
    this.points = 350;
    this.play('rival-stride');
    scene.groups.enemies.add(this);

    this.nameplate = scene.add
      .text(x, y - 22, '0xFF [2/2]', {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        color: '#ff8ba5',
        backgroundColor: '#0d1117bb',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.enemies + 1);

    this.once('destroy', () => this.nameplate.destroy());
  }

  override onStomp(): boolean {
    if (this.hp > 1) {
      this.hp -= 1;
      this.speed = 138;
      this.setTint(0xffd166);
      this.nameplate.setText('0xFF [1/2!]').setColor('#ffd166');
      bus.emit('toast', { text: '0xFF shield cracked! Stomp once more!' });
      this.scene.time.delayedCall(220, () => {
        if (this.active && this.alive) this.setTint(0xff6b8b);
      });
      return false;
    }

    this.nameplate.setVisible(false);
    this.kill();
    bus.emit('toast', { text: 'Rival 0xFF debugged! (+350 pts)' });
    return true;
  }

  protected tick(_time: number, delta: number): void {
    const gameScene = this.scene as GameScene;
    const level = gameScene.level;
    const player = gameScene.player;

    if (this.body.blocked.left || this.body.touching.left) this.dir = 1;
    if (this.body.blocked.right || this.body.touching.right) this.dir = -1;

    if (level && this.body.blocked.down) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 5);
      const footY = this.body.bottom + 4;
      if (!level.isFloorAt(aheadX, footY)) this.dir *= -1;
    }

    // Face player when enraged (hp === 1) and nearby on same level
    if (this.hp === 1 && player && !player.dead && Math.abs(player.y - this.y) < 48) {
      const dist = player.x - this.x;
      if (Math.abs(dist) > 16 && Math.abs(dist) < 200) {
        this.dir = dist >= 0 ? 1 : -1;
      }
    }

    this.hopCooldownMs = Math.max(0, this.hopCooldownMs - delta);
    if (this.hp === 1 && this.body.blocked.down && this.hopCooldownMs <= 0) {
      this.setVelocityY(-300);
      this.hopCooldownMs = 1100;
    }

    this.setVelocityX(this.dir * this.speed);
    this.setFlipX(this.dir > 0);
    this.nameplate.setPosition(this.x, this.y - 22);
  }
}
