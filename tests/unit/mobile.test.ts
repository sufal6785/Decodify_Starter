import { describe, expect, it } from 'vitest';
import { input } from '@/systems/InputManager';
import { shouldUsePortraitDeck } from '@/ui/mobileDeck';

describe('mobile responsive helpers & touch inputs', () => {
  it('enables portrait touch deck only on portrait touch or narrow portrait viewports', () => {
    expect(shouldUsePortraitDeck(390, 844, true)).toBe(true);
    expect(shouldUsePortraitDeck(768, 1024, true)).toBe(true);
    expect(shouldUsePortraitDeck(420, 800, false)).toBe(true);

    expect(shouldUsePortraitDeck(844, 390, true)).toBe(false);
    expect(shouldUsePortraitDeck(1280, 720, false)).toBe(false);
    expect(shouldUsePortraitDeck(800, 900, false)).toBe(false);
  });

  it('tracks drop-down touch state and clears all held touch actions', () => {
    input.clearTouch();
    expect(input.down).toBe(false);

    input.setTouch('down', true);
    input.setTouch('left', true);
    expect(input.down).toBe(true);
    expect(input.left).toBe(true);

    input.clearTouch();
    expect(input.down).toBe(false);
    expect(input.left).toBe(false);
    expect(input.right).toBe(false);
    expect(input.jumpHeld).toBe(false);
  });
});
