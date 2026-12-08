import { describe, expect, it } from 'vitest';
import { MUSIC_STORAGE_KEY, MUTE_STORAGE_KEY, SoundSynth } from '@/core/sfx';
import type { StorageLike } from '@/systems/SaveManager';

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe('SoundSynth audio, music & mute persistence', () => {
  it('defaults to unmuted with music enabled and persists toggles across instances', () => {
    const storage = memoryStorage();
    const first = new SoundSynth(storage);
    expect(first.isMuted()).toBe(false);
    expect(first.isMusicEnabled()).toBe(true);

    expect(first.toggleMute()).toBe(true);
    expect(first.toggleMusic()).toBe(false);
    expect(storage.getItem(MUTE_STORAGE_KEY)).toBe('1');
    expect(storage.getItem(MUSIC_STORAGE_KEY)).toBe('0');

    const second = new SoundSynth(storage);
    expect(second.isMuted()).toBe(true);
    expect(second.isMusicEnabled()).toBe(false);
  });

  it('tracks pause ducking state cleanly', () => {
    const synth = new SoundSynth(null);
    expect(synth.isPausedDucked()).toBe(false);
    synth.setPausedDuck(true);
    expect(synth.isPausedDucked()).toBe(true);
    synth.setPausedDuck(false);
    expect(synth.isPausedDucked()).toBe(false);
  });

  it('fails silently in headless/Node environments without AudioContext', () => {
    const synth = new SoundSynth(null);
    expect(() => {
      synth.unlock();
      synth.play('jump');
      synth.play('coin');
      synth.play('shard');
      synth.play('stomp');
      synth.play('victory');
      synth.stopMusic();
    }).not.toThrow();
  });
});
