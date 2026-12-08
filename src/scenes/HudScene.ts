import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';
import { isTouchCapable, setMobileGameplayActive, shouldUsePortraitDeck } from '@/ui/mobileDeck';
import { formatTimeMs } from '@/utils/math';

/**
 * Heads-up display running as a parallel scene above GameScene.
 * Shows collectibles, score, timer, dash cooldown bar, mute & assist indicators, and lives.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private muteBadge!: Phaser.GameObjects.Text;
  private assistBadge!: Phaser.GameObjects.Text;
  private dashFill!: Phaser.GameObjects.Rectangle;
  private dashLabel!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private toastTimer?: Phaser.Time.TimerEvent;
  private entryHintTimer?: Phaser.Time.TimerEvent;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';
  private totalCollectibles = 0;

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string; totalCollectibles?: number }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    this.totalCollectibles = data.totalCollectibles ?? 0;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 54, 0x0b1220, 0.62)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.image(26, 27, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(44, 27, '', { fontFamily: GAME.MONO, fontSize: '15px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(122, 27, '', { fontFamily: GAME.MONO, fontSize: '13px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    // Dash cooldown bar
    this.dashLabel = this.add
      .text(242, 16, 'DASH', { fontFamily: GAME.MONO, fontSize: '10px', color: '#7ef2d0' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .rectangle(242, 33, 76, 8, 0x1e293b, 0.95)
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, 0x475569, 0.8)
      .setDepth(DEPTH.hud);

    this.dashFill = this.add
      .rectangle(243, 33, 74, 6, 0x00f5d4, 1)
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud + 1);

    this.add
      .text(GAME.WIDTH / 2, 11, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.timerText = this.add
      .text(GAME.WIDTH / 2, 34, '0:00.0', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#9fe6ff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud);

    this.assistBadge = this.add
      .text(GAME.WIDTH - 196, 27, 'ASSIST', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#0b1220',
        backgroundColor: '#ffd166',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH - 256, 27, 'HINT', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#9fe6ff',
        backgroundColor: '#1e293b',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => bus.emit('hint:request', {}));

    this.muteBadge = this.add
      .text(GAME.WIDTH - 134, 27, '', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#dbe7ff',
        backgroundColor: '#1e293b',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => sfx.toggleMute());

    this.livesText = this.add
      .text(GAME.WIDTH - 54, 27, '', { fontFamily: GAME.FONT, fontSize: '20px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH - 24, 27, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    this.toast = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 68, '', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#ffffff',
        backgroundColor: '#0b1220dd',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 640 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.refreshStats();
    this.refreshBadges();

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('mute:changed', () => this.refreshBadges()),
      bus.on('assist:changed', () => this.refreshBadges()),
      bus.on('dash:cooldown', ({ ratio, ready }) => {
        this.dashFill.width = Math.max(0, 74 * ratio);
        this.dashFill.setFillStyle(ready ? 0x00f5d4 : 0x5bc0be, ready ? 1 : 0.65);
        this.dashLabel.setText(ready ? 'DASH READY' : 'DASH ...');
        this.dashLabel.setColor(ready ? '#7ef2d0' : '#9fb4cc');
      }),
      bus.on('toast', ({ text, durationMs }) => this.showToast(text, durationMs)),
      bus.on('pause:request', () => this.pauseGame()),
    );

    if (level?.hint) {
      this.entryHintTimer = this.time.delayedCall(350, () => {
        this.entryHintTimer = undefined;
        this.showToast(level.hint ?? '', 4400, true);
      });
    }

    const syncTouchUi = () => {
      setMobileGameplayActive(true);
      const useCanvasTouch = isTouchCapable() && !shouldUsePortraitDeck();
      if (useCanvasTouch && !this.touch) {
        this.touch = new TouchControls(this);
      } else if (!useCanvasTouch && this.touch) {
        this.touch.destroy();
        this.touch = undefined;
      }
      if (useCanvasTouch) {
        this.toast.setOrigin(0.5, 0).setPosition(GAME.WIDTH / 2, 72);
      } else {
        this.toast.setOrigin(0.5, 0.5).setPosition(GAME.WIDTH / 2, GAME.HEIGHT - 68);
      }
    };
    syncTouchUi();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', syncTouchUi);
    }

    this.events.once('shutdown', () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', syncTouchUi);
      }
      setMobileGameplayActive(false);
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.entryHintTimer?.remove(false);
      this.entryHintTimer = undefined;
      this.toastTimer?.remove(false);
      this.toastTimer = undefined;
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  override update(): void {
    if (this.timerText) {
      this.timerText.setText(formatTimeMs(gameState.levelElapsedMs));
    }
  }

  private refreshStats(): void {
    const coinLabel =
      this.totalCollectibles > 0
        ? `${gameState.levelCoins}/${this.totalCollectibles}`
        : `${gameState.levelCoins}`;
    this.coinsText.setText(coinLabel);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private refreshBadges(): void {
    this.muteBadge.setText(sfx.isMuted() ? 'MUTE' : 'SFX');
    this.muteBadge.setColor(sfx.isMuted() ? '#ffb4b4' : '#7ef2d0');
    this.assistBadge.setVisible(gameState.assistMode);
  }

  private showToast(text: string, durationMs = 3600, fromEntryHint = false): void {
    if (!fromEntryHint) {
      this.entryHintTimer?.remove(false);
      this.entryHintTimer = undefined;
    }
    if (!text) {
      this.toastTimer?.remove(false);
      this.tweens.killTweensOf(this.toast);
      this.toast.setAlpha(0);
      return;
    }

    this.toastTimer?.remove(false);
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 160,
      onComplete: () => {
        this.toastTimer = this.time.delayedCall(durationMs, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 350 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
