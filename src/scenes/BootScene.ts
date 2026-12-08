import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { registerAnimations } from '@/core/animations';
import { createBackground } from '@/core/background';
import { sfx } from '@/core/sfx';
import { createGameTextures } from '@/core/textures';
import { PLAYER_SPEC } from '@/content/player';
import { save } from '@/systems/SaveManager';

/**
 * Boot: build the generated art and restore tuning, then move on.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    createGameTextures(this);
    this.scene.start(SCENES.PRELOAD);
  }
}

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
    // Banner artwork provided by the hackathon organizers; gameplay art & SFX are procedural.
    this.load.image('banner', 'assets/banner.png');
  }

  create(): void {
    registerAnimations(this, PLAYER_SPEC);
    this.scene.start(SCENES.TITLE);
  }
}

export class TitleScene extends Phaser.Scene {
  private resetArmed = false;
  private footer!: Phaser.GameObjects.Text;
  private muteLabel!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    this.resetArmed = false;
    const theme = resolveTheme('night');
    createBackground(this, theme, GAME.WIDTH);

    const centerX = GAME.WIDTH / 2;

    if (this.textures.exists('banner')) {
      const banner = this.add.image(centerX, 160, 'banner').setDisplaySize(600, 300);
      banner.setOrigin(0.5);
    }

    this.add
      .text(centerX + 36, 338, 'JU_Not_Coders-Decodify', {
        fontFamily: GAME.FONT,
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0d1117',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setShadow(0, 4, '#00f5d455', 10);

    const hero = this.add.sprite(centerX - 245, 336, PLAYER_SPEC.texture, 0).setScale(2.3);
    hero.play('player-run');
    this.tweens.add({
      targets: hero,
      y: 326,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(centerX, 388, 'Press ENTER or tap to start', {
        fontFamily: GAME.FONT,
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#ffd166',
      })
      .setOrigin(0.5)
      .setShadow(0, 3, '#00000088', 6);

    this.add
      .text(
        centerX,
        442,
        'A/D or ←/→ move   ·   SPACE/W/Z jump (x2 double jump)   ·   SHIFT/K/X phase dash\n↓/S drop through   ·   ESC/P pause   ·   R restart   ·   M mute   ·   ~ tuning',
        {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#dbe7ff',
          align: 'center',
          lineSpacing: 6,
        },
      )
      .setOrigin(0.5);

    this.muteLabel = this.add
      .text(GAME.WIDTH - 20, 20, '', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#9fe6ff',
        backgroundColor: '#16202ecc',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', (
        _pointer: Phaser.Input.Pointer,
        _lx: number,
        _ly: number,
        event: Phaser.Types.Input.EventData,
      ) => {
        event.stopPropagation();
        sfx.unlock();
        sfx.toggleMute();
        this.refreshMuteLabel();
      });
    this.refreshMuteLabel();

    this.footer = this.add
      .text(
        centerX,
        GAME.HEIGHT - 24,
        'DECODIFY Edition 1.0   ·   Banner: Forkship / HackZar   ·   Press R twice to reset save',
        {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#9fb4cc',
        },
      )
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown-ENTER', () => this.play());
    this.input.keyboard?.on('keydown-SPACE', () => this.play());
    this.input.once('pointerdown', () => this.play());
    this.input.keyboard?.on('keydown-R', () => this.resetProgress());
    this.input.keyboard?.on('keydown-M', () => {
      sfx.unlock();
      sfx.toggleMute();
      this.refreshMuteLabel();
    });
  }

  private refreshMuteLabel(): void {
    this.muteLabel.setText(sfx.isMuted() ? 'AUDIO: MUTED [M]' : 'AUDIO: ON [M]');
  }

  private play(): void {
    sfx.unlock();
    sfx.play('ui');
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText('Press R again to erase saved progress').setColor('#ffb4b4');
      this.time.delayedCall(2500, () => {
        if (!this.scene.isActive()) return;
        this.resetArmed = false;
        this.footer
          .setText('DECODIFY Edition 1.0   ·   Banner: Forkship / HackZar   ·   Press R twice to reset save')
          .setColor('#9fb4cc');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('Progress erased.').setColor('#7ef2d0');
  }
}
