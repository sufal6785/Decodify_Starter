import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { Button } from '@/ui/Button';
import { setMobileGameplayActive } from '@/ui/mobileDeck';

/** Pause overlay. Ducks music volume while paused and offers audio & assist toggles. */
export class PauseScene extends Phaser.Scene {
  private levelId = '1-1';
  private muteBtn!: Button;
  private musicBtn!: Button;
  private assistBtn!: Button;

  constructor() {
    super(SCENES.PAUSE);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? '1-1';
    input.clearTransient();
    input.clearTouch();
    setMobileGameplayActive(false);
    sfx.setPausedDuck(true);

    this.events.once('shutdown', () => {
      sfx.setPausedDuck(false);
    });

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05080d, 0.78)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay - 1);

    this.add
      .text(GAME.WIDTH / 2, 74, 'PAUSED', {
        fontFamily: GAME.FONT,
        fontSize: '46px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    new Button(this, GAME.WIDTH / 2, 150, 'Resume', {
      primary: true,
      onClick: () => this.resume(),
    }).setDepth(DEPTH.overlay);
    new Button(this, GAME.WIDTH / 2, 204, 'Restart level', { onClick: () => this.restart() }).setDepth(
      DEPTH.overlay,
    );

    this.muteBtn = new Button(this, GAME.WIDTH / 2, 258, this.muteText(), {
      onClick: () => this.toggleMute(),
    }).setDepth(DEPTH.overlay);
    this.musicBtn = new Button(this, GAME.WIDTH / 2, 312, this.musicText(), {
      onClick: () => this.toggleMusic(),
    }).setDepth(DEPTH.overlay);
    this.assistBtn = new Button(this, GAME.WIDTH / 2, 366, this.assistText(), {
      onClick: () => this.toggleAssist(),
    }).setDepth(DEPTH.overlay);

    new Button(this, GAME.WIDTH / 2, 420, 'Quit to level select', {
      onClick: () => this.quit(),
    }).setDepth(DEPTH.overlay);

    this.add
      .text(GAME.WIDTH / 2, 476, 'ESC / P  resume      R  restart      M  mute      Q  quit', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#c9d6e8',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
    this.input.keyboard?.on('keydown-R', () => this.restart());
    this.input.keyboard?.on('keydown-M', () => this.toggleMute());
    this.input.keyboard?.on('keydown-Q', () => this.quit());
  }

  private muteText(): string {
    return sfx.isMuted() ? 'Audio: MUTED [M]' : 'Audio: ON [M]';
  }

  private musicText(): string {
    return sfx.isMusicEnabled() ? 'Music Loop: ON' : 'Music Loop: OFF';
  }

  private assistText(): string {
    return gameState.assistMode ? 'Assist Mode: ON' : 'Assist Mode: OFF';
  }

  private toggleMute(): void {
    sfx.toggleMute();
    this.muteBtn.setLabel(this.muteText());
  }

  private toggleMusic(): void {
    sfx.toggleMusic();
    this.musicBtn.setLabel(this.musicText());
  }

  private toggleAssist(): void {
    const enabled = gameState.toggleAssistMode();
    this.assistBtn.setLabel(this.assistText());
    bus.emit('toast', {
      text: enabled
        ? 'Assist Mode ON: extra coyote time & slower glitch blocks'
        : 'Assist Mode OFF',
    });
  }

  private resume(): void {
    input.clearTransient();
    setMobileGameplayActive(true);
    sfx.setPausedDuck(false);
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private restart(): void {
    input.clearTransient();
    sfx.setPausedDuck(false);
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.GAME, { levelId: this.levelId });
  }

  private quit(): void {
    input.clearTransient();
    sfx.setPausedDuck(false);
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.LEVEL_SELECT);
  }
}
