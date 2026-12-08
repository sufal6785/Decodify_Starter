import { bus } from '@/core/EventBus';
import type { StorageLike } from '@/systems/SaveManager';

export const MUTE_STORAGE_KEY = 'decodify.muted.v1';
export const MUSIC_STORAGE_KEY = 'decodify.music.v1';

export type SfxKind =
  | 'jump'
  | 'doubleJump'
  | 'dash'
  | 'land'
  | 'coin'
  | 'shard'
  | 'stomp'
  | 'hurt'
  | 'switch'
  | 'glitchTick'
  | 'checkpoint'
  | 'spring'
  | 'crumble'
  | 'victory'
  | 'ui';

const AMBIENT_NOTES = [220, 261.63, 329.63, 392, 329.63, 293.66, 261.63, 196];

function defaultStorage(): StorageLike | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export class SoundSynth {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private musicEnabled: boolean;
  private pausedDuck = false;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private noteStep = 0;

  constructor(private storage: StorageLike | null = defaultStorage()) {
    this.muted = this.loadMute();
    this.musicEnabled = this.loadMusicEnabled();
  }

  private loadMute(): boolean {
    try {
      return this.storage?.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  private loadMusicEnabled(): boolean {
    try {
      const val = this.storage?.getItem(MUSIC_STORAGE_KEY);
      return val === null || val === undefined ? true : val !== '0';
    } catch {
      return true;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  setMusicEnabled(value: boolean): void {
    this.musicEnabled = value;
    try {
      this.storage?.setItem(MUSIC_STORAGE_KEY, value ? '1' : '0');
    } catch {
      // Ignore storage errors in private mode.
    }
  }

  toggleMusic(): boolean {
    this.setMusicEnabled(!this.musicEnabled);
    return this.musicEnabled;
  }

  setPausedDuck(paused: boolean): void {
    this.pausedDuck = paused;
  }

  isPausedDucked(): boolean {
    return this.pausedDuck;
  }

  setMuted(value: boolean): void {
    this.muted = value;
    try {
      this.storage?.setItem(MUTE_STORAGE_KEY, value ? '1' : '0');
    } catch {
      // Ignore storage errors in private mode.
    }
    bus.emit('mute:changed', { muted: value });
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /** Unlock/create AudioContext safely on first user gesture and start ambient synth loop. */
  unlock(): void {
    try {
      if (typeof window === 'undefined') return;
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      this.startMusic();
    } catch {
      this.ctx = null;
    }
  }

  private startMusic(): void {
    if (this.musicTimer || typeof window === 'undefined') return;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      if (typeof document !== 'undefined' && document.hidden) return;
      const freq = AMBIENT_NOTES[this.noteStep % AMBIENT_NOTES.length];
      const bass = this.noteStep % 4 === 0 ? freq / 2 : 0;
      this.noteStep += 1;
      const duck = this.pausedDuck ? 0.35 : 1;
      const now = this.ctx.currentTime;
      this.tone('sine', freq, 0.24, 0.022 * duck, now);
      if (bass > 0) this.tone('triangle', bass, 0.42, 0.026 * duck, now);
    }, 340);
  }

  stopMusic(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  play(kind: SfxKind): void {
    if (this.muted) return;
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    switch (kind) {
      case 'jump':
        this.sweep('square', 240, 520, 0.09, 0.1, now);
        break;
      case 'doubleJump':
        this.sweep('triangle', 360, 740, 0.1, 0.12, now);
        break;
      case 'dash':
        this.sweep('sawtooth', 580, 180, 0.11, 0.11, now);
        this.sweep('triangle', 880, 420, 0.08, 0.07, now);
        break;
      case 'land':
        this.sweep('triangle', 150, 70, 0.055, 0.08, now);
        break;
      case 'coin': {
        const pitch = 0.94 + Math.random() * 0.14;
        this.tone('sine', 988 * pitch, 0.055, 0.11, now);
        this.tone('sine', 1319 * pitch, 0.11, 0.11, now + 0.055);
        break;
      }
      case 'shard': {
        const pitch = 0.96 + Math.random() * 0.08;
        this.tone('triangle', 784 * pitch, 0.06, 0.12, now);
        this.tone('triangle', 1047 * pitch, 0.06, 0.12, now + 0.05);
        this.tone('sine', 1568 * pitch, 0.14, 0.13, now + 0.1);
        break;
      }
      case 'stomp': {
        const pitch = 0.92 + Math.random() * 0.16;
        this.sweep('square', 280 * pitch, 110 * pitch, 0.08, 0.12, now);
        this.tone('triangle', 520 * pitch, 0.07, 0.1, now + 0.03);
        break;
      }
      case 'hurt':
        this.sweep('sawtooth', 220, 75, 0.22, 0.15, now);
        break;
      case 'switch':
        this.tone('square', 523, 0.06, 0.1, now);
        this.tone('square', 784, 0.12, 0.1, now + 0.06);
        break;
      case 'glitchTick':
        this.tone('square', 660, 0.03, 0.045, now);
        break;
      case 'checkpoint':
        this.tone('sine', 587, 0.07, 0.11, now);
        this.tone('sine', 880, 0.07, 0.11, now + 0.065);
        this.tone('sine', 1175, 0.16, 0.12, now + 0.13);
        break;
      case 'spring':
        this.sweep('sine', 280, 920, 0.16, 0.12, now);
        break;
      case 'crumble':
        this.sweep('sawtooth', 180, 65, 0.1, 0.09, now);
        break;
      case 'victory':
        [523, 659, 784, 1047].forEach((freq, idx) => {
          this.tone('triangle', freq, idx === 3 ? 0.26 : 0.09, 0.13, now + idx * 0.085);
        });
        break;
      case 'ui':
        this.tone('sine', 640, 0.04, 0.07, now);
        break;
    }
  }

  private tone(
    type: OscillatorType,
    freq: number,
    duration: number,
    volume: number,
    startTime: number,
  ): void {
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.01);
    } catch {
      // Fail silently if audio scheduling fails.
    }
  }

  private sweep(
    type: OscillatorType,
    fromFreq: number,
    toFreq: number,
    duration: number,
    volume: number,
    startTime: number,
  ): void {
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fromFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, toFreq), startTime + duration);
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.01);
    } catch {
      // Fail silently if audio scheduling fails.
    }
  }
}

export const sfx = new SoundSynth();
