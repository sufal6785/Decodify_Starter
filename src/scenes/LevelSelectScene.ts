import Phaser from 'phaser';
import { generateAiLevel, getLastGeneratedLevel } from '@/ai/levelGen';
import { GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { sfx } from '@/core/sfx';
import { WORLDS, registerLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import { formatTimeMs } from '@/utils/math';
import type { LevelDef } from '@/types';

interface Card {
  level: LevelDef;
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Rectangle;
  locked: boolean;
  row: number;
}

/**
 * Level select: multi-world grid, judge shortcut (`U` unlocks all), best time/score
 * stats, and `[G] Generate AI Level` entry point.
 */
export class LevelSelectScene extends Phaser.Scene {
  private cards: Card[] = [];
  private selected = 0;
  private aiBtn?: Button;
  private aiStatusText?: Phaser.GameObjects.Text;
  private aiBusy = false;

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create(): void {
    // Reset state on scene restart so cards never leak across restarts (e.g. `U` shortcut).
    this.cards = [];
    this.selected = 0;
    this.aiBusy = false;

    const theme = resolveTheme('night');
    createBackground(this, theme, GAME.WIDTH);

    new Button(this, 78, 38, '< Back', {
      width: 98,
      height: 32,
      onClick: () => {
        sfx.play('ui');
        this.scene.start(SCENES.TITLE);
      },
    });

    new Button(this, GAME.WIDTH - 96, 38, 'Unlock All [U]', {
      width: 152,
      height: 32,
      onClick: () => this.unlockAllLevels(),
    });

    this.add
      .text(GAME.WIDTH / 2, 42, 'Choose a Sector', {
        fontFamily: GAME.FONT,
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0d1117',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME.WIDTH / 2, 76, 'Decode each stage to unlock the next   ·   Press U to unlock all', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#9fe6ff',
      })
      .setOrigin(0.5);

    const rowY = [184, 344];
    WORLDS.forEach((world, worldIndex) => {
      const y = rowY[worldIndex] ?? 184 + worldIndex * 160;
      this.add
        .text(GAME.WIDTH / 2, y - 66, `WORLD ${world.id} — ${world.name.toUpperCase()}`, {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#ffd166',
        })
        .setOrigin(0.5);

      world.levels.forEach((level, localIndex) => {
        this.createCard(world.levels.length, level, localIndex, y, worldIndex);
      });
    });

    const cached = getLastGeneratedLevel();
    if (cached) {
      this.aiBtn = new Button(this, GAME.WIDTH / 2 - 145, 462, '[G] Generate AI Level', {
        width: 260,
        height: 40,
        primary: true,
        onClick: () => void this.handleGenerateAiLevel(),
      });
      new Button(this, GAME.WIDTH / 2 + 145, 462, `[C] Replay #${cached.seed}`, {
        width: 230,
        height: 40,
        onClick: () => this.replayCachedAiLevel(),
      });
    } else {
      this.aiBtn = new Button(this, GAME.WIDTH / 2, 462, '[G] Generate AI Level', {
        width: 280,
        height: 40,
        primary: true,
        onClick: () => void this.handleGenerateAiLevel(),
      });
    }

    this.aiStatusText = this.add
      .text(GAME.WIDTH / 2, 492, '', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#7ef2d0',
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 18,
        '← → ↑ ↓ select   ·   ENTER play   ·   1-9 quick play   ·   G AI stage   ·   C replay seed   ·   U unlock all   ·   M mute',
        { fontFamily: GAME.MONO, fontSize: '11px', color: '#dbe7ff' },
      )
      .setOrigin(0.5);

    this.select(0);

    this.input.keyboard?.on('keydown-LEFT', () => this.move(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.move(1));
    this.input.keyboard?.on('keydown-UP', () => this.moveRow(-1));
    this.input.keyboard?.on('keydown-DOWN', () => this.moveRow(1));
    this.input.keyboard?.on('keydown-ENTER', () => this.startSelected());
    this.input.keyboard?.on('keydown-SPACE', () => this.startSelected());
    this.input.keyboard?.on('keydown-G', () => void this.handleGenerateAiLevel());
    this.input.keyboard?.on('keydown-C', () => this.replayCachedAiLevel());
    this.input.keyboard?.on('keydown-M', () => sfx.toggleMute());
    this.input.keyboard?.on('keydown-U', () => this.unlockAllLevels());
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SCENES.TITLE));
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      const match = /^Digit([1-9])$/.exec(event.code);
      if (!match) return;
      const index = Number(match[1]) - 1;
      if (index < this.cards.length) {
        this.select(index);
        this.startSelected();
      }
    });
  }

  private createCard(
    countInWorld: number,
    level: LevelDef,
    localIndex: number,
    y: number,
    row: number,
  ): void {
    const unlocked = save.isUnlocked(level.id);
    const width = countInWorld > 3 ? 206 : 230;
    const height = 104;
    const gap = countInWorld > 3 ? 18 : 28;
    const total = countInWorld * width + (countInWorld - 1) * gap;
    const x = GAME.WIDTH / 2 - total / 2 + width / 2 + localIndex * (width + gap);

    const frame = this.add.rectangle(0, 0, width, height, 0x16202e, 0.94).setOrigin(0.5);
    frame.setStrokeStyle(2, 0xffffff, 0.2);

    const number = this.add
      .text(0, -height / 2 + 8, level.id, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#9fb4cc',
      })
      .setOrigin(0.5, 0);

    const name = this.add
      .text(0, -14, level.name, {
        fontFamily: GAME.FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        color: unlocked ? '#ffffff' : '#7d8ea6',
        align: 'center',
        wordWrap: { width: width - 18 },
      })
      .setOrigin(0.5);

    const best = save.bestFor(level.id);
    const bestText = best
      ? `${best.coins} items · ${best.score} pts${best.bestTimeMs !== undefined ? ` · ${formatTimeMs(best.bestTimeMs)}` : ''}`
      : 'not cleared yet';

    const stats = this.add
      .text(0, 14, bestText, {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        color: '#b9c9dd',
        align: 'center',
      })
      .setOrigin(0.5);

    const badge = this.add
      .text(0, height / 2 - 14, unlocked ? 'PLAY' : 'LOCKED', {
        fontFamily: GAME.FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: unlocked ? '#7ef2d0' : '#c98a8a',
      })
      .setOrigin(0.5);

    const container = this.add.container(x, y, [frame, number, name, stats, badge]);
    container.setSize(width, height);
    container.setInteractive({ useHandCursor: true });

    const cardIndex = this.cards.length;
    container.on('pointerover', () => this.select(cardIndex));
    container.on('pointerdown', () => {
      this.select(cardIndex);
      this.startSelected();
    });

    this.cards.push({ level, container, frame, locked: !unlocked, row });
  }

  private select(index: number): void {
    if (this.cards.length === 0) return;
    this.selected = (index + this.cards.length) % this.cards.length;
    this.cards.forEach((card, i) => {
      const active = i === this.selected;
      card.frame.setStrokeStyle(active ? 3 : 2, active ? 0xffd166 : 0xffffff, active ? 0.95 : 0.2);
      card.frame.setFillStyle(active ? 0x1f2d40 : 0x16202e, 0.96);
    });
  }

  private move(delta: number): void {
    this.select(this.selected + delta);
  }

  private moveRow(deltaRow: number): void {
    if (this.cards.length === 0) return;
    const current = this.cards[this.selected];
    const targetRow = current.row + deltaRow;
    const matchIndex = this.cards.findIndex((c) => c.row === targetRow);
    if (matchIndex >= 0) {
      this.select(matchIndex);
    }
  }

  private startSelected(): void {
    const card = this.cards[this.selected];
    if (!card) return;

    if (card.locked) {
      this.cameras.main.shake(120, 0.004);
      return;
    }

    sfx.play('ui');
    gameState.startRun(card.level.id);
    this.scene.start(SCENES.GAME, { levelId: card.level.id });
  }

  protected async handleGenerateAiLevel(): Promise<void> {
    if (this.aiBusy) return;
    this.aiBusy = true;
    this.aiBtn?.setLabel('Generating...');
    this.aiStatusText?.setText('Querying AI level architect (non-blocking)...').setColor('#7ef2d0');

    const result = await generateAiLevel();
    if (!this.scene.isActive()) return;

    this.aiBusy = false;
    this.aiBtn?.setLabel('[G] Generate AI Level');

    registerLevel({ ...result.level, id: 'ai-gen', world: 99 });
    const toast =
      result.source === 'fallback'
        ? `Offline Mode: Procedural Stage #${result.seed}`
        : `AI-Generated Sector #${result.seed} (${result.attempts} attempt${result.attempts > 1 ? 's' : ''})`;
    this.aiStatusText?.setText(toast).setColor(result.source === 'fallback' ? '#ffd166' : '#7ef2d0');

    sfx.play('switch');
    gameState.startRun('ai-gen');
    this.scene.start(SCENES.GAME, { levelId: 'ai-gen', entryToast: toast });
  }

  private unlockAllLevels(): void {
    save.unlockAll(WORLDS.flatMap((w) => w.levels.map((l) => l.id)));
    sfx.play('switch');
    this.scene.restart();
  }

  private replayCachedAiLevel(): void {
    const cached = getLastGeneratedLevel();
    if (!cached || this.aiBusy) return;
    registerLevel({ ...cached.level, id: 'ai-gen', world: 99 });
    sfx.play('ui');
    gameState.startRun('ai-gen');
    this.scene.start(SCENES.GAME, {
      levelId: 'ai-gen',
      entryToast: `Replaying Seed #${cached.seed}`,
    });
  }
}
