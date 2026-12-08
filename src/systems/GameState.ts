import { bus } from '@/core/EventBus';
import { save } from '@/systems/SaveManager';

export interface CheckpointCoords {
  x: number;
  y: number;
}

/**
 * Run state that survives scene restarts: lives, coins, score, level stats,
 * active checkpoint, and assist mode.
 */
class GameState {
  lives = 3;
  /** Coins/shards collected across the whole run. */
  coins = 0;
  score = 0;
  /** Per-level stats for accurate level bests and ResultScene breakdown. */
  levelCoins = 0;
  levelShards = 0;
  levelScore = 0;
  levelDeaths = 0;
  levelElapsedMs = 0;
  adaptiveCoyoteBonusMs = 0;
  currentLevelId = '';
  checkpoint: CheckpointCoords | null = null;
  assistMode = save.assistMode;

  startRun(levelId: string): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.startLevel(levelId, true);
  }

  /** Entering or fully restarting a level resets per-level counters and checkpoint. */
  startLevel(levelId: string, resetLevelProgress = true): void {
    this.currentLevelId = levelId;
    if (resetLevelProgress) {
      this.levelCoins = 0;
      this.levelShards = 0;
      this.levelScore = 0;
      this.levelDeaths = 0;
      this.levelElapsedMs = 0;
      this.adaptiveCoyoteBonusMs = 0;
      this.checkpoint = null;
    }
  }

  setCheckpoint(x: number, y: number): void {
    this.checkpoint = { x, y };
    bus.emit('checkpoint:activated', { x, y });
  }

  clearCheckpoint(): void {
    this.checkpoint = null;
  }

  addCoin(bonusScore = 0): void {
    this.coins += 1;
    this.levelCoins += 1;
    if (bonusScore > 0) this.levelShards += 1;
    this.addScore(10 + bonusScore);
    bus.emit('coins:changed', { coins: this.coins, levelCoins: this.levelCoins });
  }

  addScore(points: number): void {
    this.score += points;
    this.levelScore += points;
    bus.emit('score:changed', { score: this.score, levelScore: this.levelScore });
  }

  /** Returns true when the player still has lives left. */
  loseLife(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    this.levelDeaths += 1;
    bus.emit('lives:changed', { lives: this.lives });
    return this.lives > 0;
  }

  /** Restore +1 life up to maxLives (3). Returns true if a life was restored, false if already full. */
  gainLife(maxLives = 3): boolean {
    if (this.lives >= maxLives) {
      this.addScore(50);
      return false;
    }
    this.lives += 1;
    bus.emit('lives:changed', { lives: this.lives });
    return true;
  }

  setAssistMode(enabled: boolean): void {
    this.assistMode = enabled;
    save.setAssistMode(enabled);
    bus.emit('assist:changed', { enabled });
  }

  toggleAssistMode(): boolean {
    this.setAssistMode(!this.assistMode);
    return this.assistMode;
  }

  reset(): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.levelShards = 0;
    this.levelScore = 0;
    this.levelDeaths = 0;
    this.levelElapsedMs = 0;
    this.adaptiveCoyoteBonusMs = 0;
    this.currentLevelId = '';
    this.checkpoint = null;
  }
}

export const gameState = new GameState();
