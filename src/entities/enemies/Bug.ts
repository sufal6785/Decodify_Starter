import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

type BugState = 'patrol' | 'telegraph' | 'charge' | 'recover';

/**
 * Original enemy: Bug Chaser (`enemy.bug`).
 * Patrols platforms normally; when the player enters horizontal line-of-sight,
 * flashes a warning tint and charges swiftly along the platform. Stompable for 200 pts.
 */
export class Bug extends Enemy {
  private dir = -1;
  private aiState: BugState = 'patrol';
  private stateTimerMs = 0;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.bug, 0);
    this.body.setSize(24, 24);
    this.body.setOffset(4, 8);
    this.speed = 58;
    this.points = 200;
    this.play('bug-crawl');
    scene.groups.enemies.add(this);
  }

  protected tick(_time: number, delta: number): void {
    const gameScene = this.scene as GameScene;
    const player = gameScene.player;
    const level = gameScene.level;

    if (this.body.blocked.left || this.body.touching.left) this.dir = 1;
    if (this.body.blocked.right || this.body.touching.right) this.dir = -1;

    // Ledge guard while grounded
    if (level && this.body.blocked.down) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 4);
      const footY = this.body.bottom + 4;
      if (!level.isFloorAt(aheadX, footY)) {
        this.dir *= -1;
        if (this.aiState === 'charge') {
          this.aiState = 'recover';
          this.stateTimerMs = 500;
          this.clearTint();
        }
      }
    }

    this.stateTimerMs = Math.max(0, this.stateTimerMs - delta);

    if (this.aiState === 'patrol') {
      if (player && !player.dead) {
        const dx = player.x - this.x;
        const dy = Math.abs(player.y - this.y);
        if (dy < 36 && Math.abs(dx) < 220) {
          this.dir = dx >= 0 ? 1 : -1;
          this.aiState = 'telegraph';
          this.stateTimerMs = 260;
          this.setTint(0xffd166);
          this.setVelocityX(0);
          this.setFlipX(this.dir > 0);
          return;
        }
      }
      this.setVelocityX(this.dir * this.speed);
    } else if (this.aiState === 'telegraph') {
      this.setVelocityX(0);
      this.setTint(Math.floor(this.stateTimerMs / 65) % 2 === 0 ? 0xffd166 : 0xff2a85);
      if (this.stateTimerMs <= 0) {
        this.aiState = 'charge';
        this.stateTimerMs = 620;
        this.setTint(0xff5a8a);
      }
    } else if (this.aiState === 'charge') {
      this.setVelocityX(this.dir * 195);
      if (this.stateTimerMs <= 0) {
        this.aiState = 'recover';
        this.stateTimerMs = 650;
        this.clearTint();
      }
    } else {
      this.setVelocityX(this.dir * (this.speed * 0.6));
      if (this.stateTimerMs <= 0) {
        this.aiState = 'patrol';
      }
    }

    this.setFlipX(this.dir > 0);
  }
}
