import { TEX } from '@/core/textures';
import { Coin } from '@/entities/Coin';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Cipher Shard: high-value data fragment (+40 bonusScore -> 50 total points)
 * using custom diamond Canvas art and distinct chime feedback.
 */
export class Shard extends Coin {
  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.shard);
    this.bonusScore = 40;
  }
}
