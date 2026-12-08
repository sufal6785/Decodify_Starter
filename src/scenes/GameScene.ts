import Phaser from 'phaser';
import { fetchReactiveDialogue } from '@/ai/dialogue';
import { computeAdaptiveCoyoteBonus, fetchAdaptiveHint } from '@/ai/hints';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { createPlayer } from '@/content/player';
import type { Checkpoint } from '@/entities/Checkpoint';
import type { Coin } from '@/entities/Coin';
import type { CrumbleTile } from '@/entities/CrumbleTile';
import type { Enemy } from '@/entities/Enemy';
import type { Heart } from '@/entities/Heart';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { Spring } from '@/entities/Spring';
import type { PatchSwitch } from '@/entities/Switch';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { save } from '@/systems/SaveManager';
import { SwitchNetwork } from '@/systems/SwitchNetwork';
import { TuningPanel } from '@/ui/TuningPanel';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  hearts: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
  checkpoints: Phaser.Physics.Arcade.StaticGroup;
  switches: Phaser.Physics.Arcade.StaticGroup;
  gates: Phaser.Physics.Arcade.StaticGroup;
  crumbleTiles: Phaser.Physics.Arcade.Group;
}

interface GameSceneData {
  levelId?: string;
  entryToast?: string;
}

/**
 * The level scene: builds the world, owns the player, and resolves every
 * interaction (collect, stomp, hurt, bounce, switch/gate, checkpoint, finish).
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;
  switches = new SwitchNetwork();

  private finished = false;
  private dying = false;
  private tuning?: TuningPanel;
  private spawnPos = { x: 0, y: 0 };
  private runToken = 0;
  private hintRequestedCount = 0;
  private lastManualHintAt = -3000;
  private lastProgressX = 0;
  private stallMs = 0;
  private deathRegions = new Map<number, number>();
  /** Last-seen platform positions, so we can compute their per-frame motion. */
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.finished = false;
    this.dying = false;
    this.runToken += 1;
    this.hintRequestedCount = 0;
    this.lastManualHintAt = -3000;
    this.stallMs = 0;
    this.deathRegions.clear();
    this.platformPrev.clear();
    this.switches.reset();
    gameState.startLevel(def.id, true);
    input.clearTransient();

    this.physics.world.resume();
    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      hearts: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
      checkpoints: this.physics.add.staticGroup(),
      switches: this.physics.add.staticGroup(),
      gates: this.physics.add.staticGroup(),
      crumbleTiles: this.physics.add.group({ allowGravity: false, immovable: true }),
    };

    this.level = new LevelManager(this, def);
    this.level.build();

    this.spawnPos = this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.player = createPlayer(this, this.spawnPos.x, this.spawnPos.y);
    this.lastProgressX = this.player.x;

    this.setupCamera();
    this.setupCollisions();

    this.scene.launch(SCENES.HUD, {
      levelId: def.id,
      totalCollectibles: this.groups.coins.getLength(),
    });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: data.entryToast ?? def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
      totalCollectibles: this.groups.coins.getLength(),
    });

    if (data.entryToast) {
      this.time.delayedCall(200, () => {
        if (this.scene.isActive()) bus.emit('toast', { text: data.entryToast!, durationMs: 4200 });
      });
    }

    this.requestAiDialogue(this.runToken);
    this.bindKeys();

    const offSwitch = bus.on('switch:toggled', ({ channel, active }) => {
      if (!active || !this.scene.isActive()) return;
      for (const child of this.groups.npcs.getChildren()) {
        const npc = child as Npc;
        if (npc.active) {
          npc.setLines([
            `[PATCH ${channel}] Firewall channel ${channel} cleared!`,
            '[SYS] Path to the exit beacon is open.',
          ]);
        }
      }
    });

    const offHint = bus.on('hint:request', () => this.triggerManualHint());
    const offRestart = bus.on('restart:request', () => this.restartCurrentLevel());

    this.events.once('shutdown', () => {
      offSwitch();
      offHint();
      offRestart();
      this.runToken += 1;
      input.clearTouch();
      if (this.physics?.world) this.physics.world.resume();
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    // Live-tunable gravity.
    this.physics.world.gravity.y = TUNING.gravity;

    if (this.finished || this.dying) return;

    gameState.levelElapsedMs += delta;
    this.player.update(time, delta);
    this.carryRiders();

    if (Math.abs(this.player.x - this.lastProgressX) > GAME.TILE_SIZE * 3) {
      this.lastProgressX = this.player.x;
      this.stallMs = 0;
    } else {
      this.stallMs += delta;
      if (this.stallMs >= 18_000 && this.hintRequestedCount === 0) {
        this.requestAdaptiveHint('stall', this.player.x, this.player.y);
      }
    }

    if (this.player.y > this.level.heightPx + 120) this.killPlayer();
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(
      this.player,
      this.level.oneways,
      undefined,
      () => !this.player.isDroppingThrough(this.time.now),
    );
    this.physics.add.collider(this.player, this.groups.platforms);
    this.physics.add.collider(this.player, this.groups.gates);
    this.physics.add.collider(this.player, this.groups.crumbleTiles, (_p, tileObj) => {
      const tile = tileObj as CrumbleTile;
      if (this.player.body.blocked.down && this.player.body.bottom <= tile.body.top + 10) {
        tile.triggerCrumble();
      }
    });

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.gates);
    this.physics.add.collider(this.groups.enemies, this.groups.crumbleTiles);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.hearts, (_p, object) => {
      this.handleHeart(object as Heart);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      if (!this.player.isInvulnerable(this.time.now)) {
        this.killPlayer();
      }
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.checkpoints, (_p, object) => {
      if ((object as Checkpoint).activate()) {
        bus.emit('toast', { text: 'Checkpoint patched — respawn locked here.' });
      }
    });

    this.physics.add.overlap(this.player, this.groups.switches, (_p, object) => {
      (object as PatchSwitch).trigger();
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      (object as Npc).talk(this.time.now);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-M', () => {
      const muted = sfx.toggleMute();
      bus.emit('toast', { text: muted ? 'Audio muted (M)' : 'Audio unmuted (M)' });
    });
    this.input.keyboard?.on('keydown-H', () => this.triggerManualHint());
    this.input.keyboard?.on('keydown-R', () => this.restartCurrentLevel());
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  private triggerManualHint(): void {
    if (this.finished || this.dying) return;
    if (this.time.now - this.lastManualHintAt < 3000) return;
    this.lastManualHintAt = this.time.now;
    this.requestAdaptiveHint('manual', this.player.x, this.player.y);
  }

  private restartCurrentLevel(): void {
    if (this.finished) return;
    if (this.dying && gameState.lives <= 0) return;
    if (gameState.lives <= 0) {
      gameState.startRun(this.levelDef.id);
    }
    this.scene.restart({ levelId: this.levelDef.id });
  }

  /* ------------------------------------------------------- interaction */

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    gameState.addCoin(coin.bonusScore);
    const isShard = coin.bonusScore > 0;
    sfx.play(isShard ? 'shard' : 'coin');
    this.burst(coin.x, coin.y, isShard ? 0x00f5d4 : 0xffd166, isShard ? 10 : 6);
  }

  private handleHeart(heart: Heart): void {
    if (!heart.collect()) return;
    const healed = gameState.gainLife(3);
    sfx.play('checkpoint');
    this.burst(heart.x, heart.y, 0xff4d6d, 10);
    bus.emit('toast', { text: healed ? 'Integrity restored (+1 life)!' : 'Full integrity (+50 pts)!' });
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive) return;

    const player = this.player;
    const prevBottom = player.body.prev.y + player.body.height;
    const stomping =
      player.body.velocity.y > 0 &&
      (player.body.bottom <= enemy.body.top + 22 || prevBottom <= enemy.body.top + 14);

    if (stomping) {
      const defeated = enemy.onStomp();
      player.bounce();
      if (defeated) gameState.addScore(enemy.points);
      sfx.play('stomp');
      this.burst(enemy.x, enemy.y, defeated ? 0x9a6cff : 0xffd166, 10);
      this.cameras.main.shake(75, 0.004);
      this.triggerHitstop(45);
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    this.burst(player.x, player.y, 0xff6b6b, 6);
    this.cameras.main.shake(100, 0.005);
    if (!gameState.loseLife()) {
      this.dying = true;
      this.player.kill();
      this.gameOver();
    }
  }

  private handleSpring(spring: Spring): void {
    const player = this.player;
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    this.burst(spring.x, spring.y - 8, 0x00f5d4, 7);
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    const deathX = this.player.x;
    const deathY = this.player.y;
    this.player.kill();
    const alive = gameState.loseLife();
    this.cameras.main.shake(140, 0.009);

    bus.emit('player:died', {
      levelId: this.levelDef.id,
      x: deathX,
      y: deathY,
      deaths: gameState.levelDeaths,
    });

    const regionBucket = Math.floor(deathX / (GAME.TILE_SIZE * 5));
    const regionDeaths = (this.deathRegions.get(regionBucket) ?? 0) + 1;
    this.deathRegions.set(regionBucket, regionDeaths);
    const adaptiveBonus = computeAdaptiveCoyoteBonus(gameState.levelDeaths);
    if (adaptiveBonus > gameState.adaptiveCoyoteBonusMs) {
      gameState.adaptiveCoyoteBonusMs = adaptiveBonus;
    }
    if (alive && (regionDeaths >= 2 || gameState.levelDeaths >= 2) && this.hintRequestedCount < 2) {
      this.requestAdaptiveHint('deaths', deathX, deathY);
    }

    this.time.delayedCall(620, () => {
      if (this.finished) return;
      if (alive) {
        const target = gameState.checkpoint ?? this.spawnPos;
        this.player.respawnAt(target.x, target.y, this.time.now);
        this.dying = false;
        this.cameras.main.flash(140, 0, 245, 212);
        if (gameState.checkpoint) {
          bus.emit('toast', { text: 'Respawned at Checkpoint' });
        }
        this.requestAiDialogue(this.runToken);
      } else {
        this.gameOver();
      }
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    this.dying = true;
    this.time.delayedCall(180, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;
    this.finished = true;

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;
    sfx.play('victory');

    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.levelScore,
      bestTimeMs: Math.round(gameState.levelElapsedMs),
      deaths: gameState.levelDeaths,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.levelScore,
      lives: gameState.lives,
      timeMs: Math.round(gameState.levelElapsedMs),
      deaths: gameState.levelDeaths,
    });

    this.burst(this.player.x, this.player.y - 24, 0x00f5d4, 22);
    this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(550, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
      levelCoins: gameState.levelCoins,
      levelScore: gameState.levelScore,
      timeMs: Math.round(gameState.levelElapsedMs),
      deaths: gameState.levelDeaths,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  private pauseGame(): void {
    if (this.finished || this.dying) return;
    if (this.tuning?.isOpen) this.tuning.toggle();
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  private triggerHitstop(durationMs: number): void {
    if (this.physics.world.isPaused) return;
    this.physics.world.pause();
    this.time.delayedCall(durationMs, () => {
      if (this.scene.isActive() && !this.scene.isPaused()) {
        this.physics.world.resume();
      }
    });
  }

  /* -------------------------------------------------------- platform ride */

  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      const ridingVertically =
        body.blocked.down || (dy > 0 && body.velocity.y >= -15 && Math.abs(body.bottom - platformBody.top) <= 8 + dy);
      if (!ridingVertically) continue;
      if (Math.abs(body.bottom - platformBody.top) > 10 + Math.abs(dy)) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private requestAiDialogue(token: number): void {
    const npcs = this.groups.npcs.getChildren() as Npc[];
    if (npcs.length === 0) return;

    const hasAiEnv = Boolean(
      import.meta.env?.VITE_AI_BASE_URL || import.meta.env?.VITE_AI_API_KEY,
    );
    if (!hasAiEnv && (this.levelDef.id === '1-1' || this.levelDef.id === '1-2')) {
      return;
    }

    const npc = npcs[0];
    const fallbackLines = npc.getLines();

    void fetchReactiveDialogue({
      levelId: this.levelDef.id,
      levelName: this.levelDef.name,
      theme: this.levelDef.theme ?? 'meadow',
      npcName: npc.npcName,
      fallbackLines,
      deaths: gameState.levelDeaths,
      elapsedSec: Math.round(gameState.levelElapsedMs / 1000),
      coinsCollected: gameState.coins,
      shardsCollected: gameState.levelShards,
    }).then((result) => {
      if (token !== this.runToken || !this.scene.isActive() || !npc.active) return;
      if (result.source === 'ai') {
        npc.setLines(result.lines);
      }
    });
  }

  private requestAdaptiveHint(
    reason: 'deaths' | 'stall' | 'manual',
    worldX: number,
    worldY: number,
  ): void {
    this.hintRequestedCount += 1;
    const token = this.runToken;
    const regionXTile = Math.max(0, Math.floor(worldX / GAME.TILE_SIZE));
    const regionYTile = Math.max(0, Math.floor(worldY / GAME.TILE_SIZE));

    void fetchAdaptiveHint({
      levelId: this.levelDef.id,
      levelName: this.levelDef.name,
      deaths: gameState.levelDeaths,
      regionXTile,
      regionYTile,
      reason,
    }).then((result) => {
      if (token !== this.runToken || this.finished || !this.scene.isActive()) return;
      const bonusNote =
        gameState.adaptiveCoyoteBonusMs > 0
          ? ` (+${gameState.adaptiveCoyoteBonusMs}ms coyote grace active)`
          : '';
      bus.emit('toast', { text: `${result.hint}${bonusNote}`, durationMs: 5200 });
    });
  }

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }
}
