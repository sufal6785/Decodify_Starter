import { sfx } from '@/core/sfx';

/**
 * One global input abstraction: keyboard today, touch (and whatever you add)
 * behind the same intents.
 *
 * Game code never asks "is Space down?" — it asks for the *intent*:
 * `input.left`, `input.right`, `input.jumpHeld`, `input.consumeJump()`, `input.consumeDash()`.
 */

const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const DOWN_KEYS = ['ArrowDown', 'KeyS'];
const JUMP_KEYS = ['Space', 'KeyZ', 'KeyW', 'ArrowUp'];
const DASH_KEYS = ['ShiftLeft', 'ShiftRight', 'KeyK', 'KeyX'];

const CAPTURED = new Set([...LEFT_KEYS, ...RIGHT_KEYS, ...DOWN_KEYS, ...JUMP_KEYS, ...DASH_KEYS]);

class InputManager {
  private held = new Set<string>();
  private jumpQueued = false;
  private dashQueued = false;
  private touch = { left: false, right: false, down: false, jump: false, dash: false };

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('pointerdown', this.onPointerGesture, { passive: true });
  }

  private onPointerGesture = (): void => {
    sfx.unlock();
  };

  private onKeyDown = (event: KeyboardEvent): void => {
    sfx.unlock();
    if (CAPTURED.has(event.code)) {
      event.preventDefault();
      if (event.repeat) return;
      this.held.add(event.code);
      if (JUMP_KEYS.includes(event.code)) this.jumpQueued = true;
      if (DASH_KEYS.includes(event.code)) this.dashQueued = true;
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    if (CAPTURED.has(event.code)) {
      event.preventDefault();
      this.held.delete(event.code);
    }
  };

  private onBlur = (): void => {
    this.held.clear();
    this.clearTouch();
    this.clearTransient();
  };

  /** Release all active touch inputs (e.g. when hiding/rotating touch UI). */
  clearTouch(): void {
    this.touch.left = false;
    this.touch.right = false;
    this.touch.down = false;
    this.touch.jump = false;
    this.touch.dash = false;
  }

  get left(): boolean {
    return this.touch.left || LEFT_KEYS.some((k) => this.held.has(k));
  }

  get right(): boolean {
    return this.touch.right || RIGHT_KEYS.some((k) => this.held.has(k));
  }

  get down(): boolean {
    return this.touch.down || DOWN_KEYS.some((k) => this.held.has(k));
  }

  /** True while a jump button is held — used for variable jump height. */
  get jumpHeld(): boolean {
    return this.touch.jump || JUMP_KEYS.some((k) => this.held.has(k));
  }

  /**
   * Returns true exactly once per jump press. The player calls this every
   * frame; the result feeds the jump buffer.
   */
  consumeJump(): boolean {
    if (!this.jumpQueued) return false;
    this.jumpQueued = false;
    return true;
  }

  /** Returns true exactly once per dash press. */
  consumeDash(): boolean {
    if (!this.dashQueued) return false;
    this.dashQueued = false;
    return true;
  }

  /** Called by on-screen touch buttons. */
  setTouch(action: 'left' | 'right' | 'down' | 'jump' | 'dash', down: boolean): void {
    sfx.unlock();
    this.touch[action] = down;
    if (action === 'jump' && down) this.jumpQueued = true;
    if (action === 'dash' && down) this.dashQueued = true;
  }

  /** Drop transient state between levels or on pause/resume so presses do not leak. */
  clearTransient(): void {
    this.jumpQueued = false;
    this.dashQueued = false;
  }

  destroy(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pointerdown', this.onPointerGesture);
  }
}

export const input = new InputManager();
