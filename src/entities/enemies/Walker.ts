import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Patrol enemy: walks, turns at walls/enemies, and turns at ledges (including one-ways).
 */
export class Walker extends Enemy {
  private dir = -1;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.walker, 0);
    this.body.setSize(24, 26);
    this.body.setOffset(4, 6);
    this.speed = 62;
    this.play('walker-walk');
    scene.groups.enemies.add(this);
  }

  protected tick(_time: number, _delta: number): void {
    if (this.body.blocked.left || this.body.touching.left) this.dir = 1;
    if (this.body.blocked.right || this.body.touching.right) this.dir = -1;

    // Only check for ledges when standing on ground; check both solid & one-way tiles.
    const level = (this.scene as GameScene).level;
    if (level && this.body.blocked.down) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 4);
      const footY = this.body.bottom + 4;
      if (!level.isFloorAt(aheadX, footY)) this.dir *= -1;
    }

    this.setVelocityX(this.dir * this.speed);
    this.setFlipX(this.dir > 0);
  }
}
