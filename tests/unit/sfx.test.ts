import { describe, expect, it } from 'vitest';
import { MUTE_STORAGE_KEY, SoundSynth } from '@/core/sfx';
import type { StorageLike } from '@/systems/SaveManager';

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe('SoundSynth audio & mute persistence', () => {
  it('defaults to unmuted and persists mute toggle across instances', () => {
    const storage = memoryStorage();
    const first = new SoundSynth(storage);
    expect(first.isMuted()).toBe(false);

    expect(first.toggleMute()).toBe(true);
    expect(storage.getItem(MUTE_STORAGE_KEY)).toBe('1');

    const second = new SoundSynth(storage);
    expect(second.isMuted()).toBe(true);
  });

  it('fails silently in headless/Node environments without AudioContext', () => {
    const synth = new SoundSynth(null);
    expect(() => {
      synth.unlock();
      synth.play('jump');
      synth.play('victory');
      synth.stopMusic();
    }).not.toThrow();
  });
});
