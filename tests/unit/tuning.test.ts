import { afterEach, describe, expect, it } from 'vitest';
import { TUNING_KEY } from '@/config/game';
import {
  TUNING,
  TUNING_KEYS,
  TUNING_META,
  loadTuningOverrides,
  resetTuning,
  saveTuningOverrides,
} from '@/config/physics';

function mockLocalStorage(): Map<string, string> {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
  });
  return store;
}

describe('Physics TUNING & TUNING_META', () => {
  afterEach(() => {
    resetTuning();
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it('keeps every default TUNING value within its TUNING_META [min, max] bounds', () => {
    for (const key of TUNING_KEYS) {
      const meta = TUNING_META[key];
      expect(TUNING[key]).toBeGreaterThanOrEqual(meta.min);
      expect(TUNING[key]).toBeLessThanOrEqual(meta.max);
      expect(meta.step).toBeGreaterThan(0);
    }
  });

  it('saves, loads, and resets tuning overrides safely and survives corrupt JSON', () => {
    const store = mockLocalStorage();
    const originalDash = TUNING.dashSpeed;

    TUNING.dashSpeed = 620;
    saveTuningOverrides();
    expect(JSON.parse(store.get(TUNING_KEY) ?? '{}').dashSpeed).toBe(620);

    TUNING.dashSpeed = originalDash;
    loadTuningOverrides();
    expect(TUNING.dashSpeed).toBe(620);

    resetTuning();
    expect(TUNING.dashSpeed).toBe(originalDash);
    expect(store.has(TUNING_KEY)).toBe(false);

    store.set(TUNING_KEY, '{corrupt json');
    expect(() => loadTuningOverrides()).not.toThrow();
  });
});
