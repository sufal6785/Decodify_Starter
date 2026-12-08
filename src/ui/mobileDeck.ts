import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { input } from '@/systems/InputManager';

type TouchAction = 'left' | 'right' | 'down' | 'jump' | 'dash';

let gameplayActive = false;
let initialized = false;
let refreshScaleFn: (() => void) | undefined;

export function isTouchCapable(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const touchPoints = typeof navigator !== 'undefined' && (navigator.maxTouchPoints ?? 0) > 0;
  const hasOnTouch = 'ontouchstart' in window;
  return coarse || touchPoints || hasOnTouch;
}

/**
 * Use the dedicated handheld DOM gamepad below the canvas when in a portrait
 * touch or narrow mobile viewport so thumbs never cover the 16:9 game view.
 */
export function shouldUsePortraitDeck(
  width = typeof window !== 'undefined' ? window.innerWidth : 960,
  height = typeof window !== 'undefined' ? window.innerHeight : 540,
  touchCapable = isTouchCapable(),
): boolean {
  if (height <= width) return false;
  return touchCapable || width <= 680;
}

function updateDeckVisibility(): void {
  if (typeof document === 'undefined') return;
  const deck = document.getElementById('mobile-deck');
  const shell = document.getElementById('app-shell');
  if (!deck || !shell) return;

  const show = gameplayActive && shouldUsePortraitDeck();
  const changed = deck.hidden === show;
  deck.hidden = !show;
  shell.classList.toggle('has-mobile-deck', show);

  if (!show) {
    input.clearTouch();
    deck.querySelectorAll('.deck-btn.is-pressed').forEach((el) => el.classList.remove('is-pressed'));
  }

  if (changed) {
    refreshScaleFn?.();
  }
}

export function setMobileGameplayActive(active: boolean): void {
  gameplayActive = active;
  updateDeckVisibility();
}

export function initMobileDeck(refreshScale?: () => void): void {
  refreshScaleFn = refreshScale;
  if (initialized || typeof document === 'undefined') return;
  initialized = true;

  const deck = document.getElementById('mobile-deck');
  if (!deck) return;

  const activePointers = new Map<number, { action: TouchAction; el: HTMLElement }>();

  const syncActionState = (action: TouchAction) => {
    let stillHeld = false;
    for (const entry of activePointers.values()) {
      if (entry.action === action) {
        stillHeld = true;
        break;
      }
    }
    input.setTouch(action, stillHeld);
  };

  deck.querySelectorAll<HTMLElement>('[data-touch-action]').forEach((btn) => {
    const action = btn.dataset.touchAction as TouchAction | undefined;
    if (!action) return;

    btn.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      sfx.unlock();
      try {
        btn.setPointerCapture?.(event.pointerId);
      } catch {
        // Synthetic test pointer events may not support capture.
      }
      activePointers.set(event.pointerId, { action, el: btn });
      btn.classList.add('is-pressed');
      input.setTouch(action, true);
    });

    const release = (event: PointerEvent) => {
      const entry = activePointers.get(event.pointerId);
      if (!entry) return;
      activePointers.delete(event.pointerId);
      entry.el.classList.remove('is-pressed');
      syncActionState(entry.action);
    };

    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
  });

  const muteBtn = deck.querySelector<HTMLElement>('[data-deck-cmd="mute"]');
  const syncMuteLabel = () => {
    if (!muteBtn) return;
    muteBtn.textContent = sfx.isMuted() ? 'AUDIO: OFF' : 'AUDIO: ON';
    muteBtn.classList.toggle('is-muted', sfx.isMuted());
  };
  syncMuteLabel();
  bus.on('mute:changed', syncMuteLabel);

  deck.querySelectorAll<HTMLElement>('[data-deck-cmd]').forEach((btn) => {
    btn.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      sfx.unlock();
      const cmd = btn.dataset.deckCmd;
      if (cmd === 'hint') bus.emit('hint:request', {});
      else if (cmd === 'retry') bus.emit('restart:request', {});
      else if (cmd === 'pause') bus.emit('pause:request', {});
      else if (cmd === 'mute') {
        sfx.toggleMute();
        syncMuteLabel();
      }
    });
  });

  window.addEventListener('resize', updateDeckVisibility);
  window.addEventListener('orientationchange', () => {
    window.setTimeout(updateDeckVisibility, 120);
  });
  window.addEventListener('blur', () => {
    activePointers.clear();
    deck.querySelectorAll('.deck-btn.is-pressed').forEach((el) => el.classList.remove('is-pressed'));
    input.clearTouch();
  });
}
