import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { input } from '@/systems/InputManager';

type TouchAction = 'left' | 'right' | 'down' | 'jump' | 'dash';

/**
 * On-screen controls rendered inside the canvas for landscape touch devices.
 * In portrait mobile mode, the external handheld gamepad deck is used instead.
 */
export class TouchControls {
  private objects: Phaser.GameObjects.GameObject[] = [];

  constructor(private scene: Phaser.Scene) {
    scene.input.addPointer(3);

    this.makeButton(68, GAME.HEIGHT - 74, 36, '◀', 'left');
    this.makeButton(148, GAME.HEIGHT - 56, 30, '▼', 'down');
    this.makeButton(228, GAME.HEIGHT - 74, 36, '▶', 'right');
    this.makeButton(GAME.WIDTH - 176, GAME.HEIGHT - 76, 36, '⚡', 'dash');
    this.makeButton(GAME.WIDTH - 82, GAME.HEIGHT - 90, 44, '⤒', 'jump');
  }

  private makeButton(
    x: number,
    y: number,
    radius: number,
    glyph: string,
    action: TouchAction,
  ): void {
    const circle = this.scene.add
      .circle(x, y, radius, 0xffffff, 0.16)
      .setStrokeStyle(2, 0xffffff, 0.35)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: false });

    const label = this.scene.add
      .text(x, y, glyph, {
        fontFamily: GAME.FONT,
        fontSize: `${Math.round(radius * 0.78)}px`,
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    const press = (down: boolean) => {
      input.setTouch(action, down);
      circle.setFillStyle(0xffffff, down ? 0.36 : 0.16);
    };

    circle.on('pointerdown', () => press(true));
    circle.on('pointerup', () => press(false));
    circle.on('pointerout', () => press(false));
    circle.on('pointerupoutside', () => press(false));
    circle.on('pointercancel', () => press(false));

    this.objects.push(circle, label);
  }

  destroy(): void {
    input.clearTouch();
    this.objects.forEach((object) => object.destroy());
    this.objects = [];
  }
}
