import { describe, expect, it } from 'vitest';
import { gameState } from '@/systems/GameState';
import { computeGlitchPhase } from '@/systems/glitchTiming';
import { SwitchNetwork } from '@/systems/SwitchNetwork';
import { computeDashCooldownState, formatTimeMs } from '@/utils/math';

describe('GlitchPlatform phase timing', () => {
  it('starts solid, enters telegraph at 42%, and phases out at 60%', () => {
    const start = computeGlitchPhase(100, 0, 1000, 0, false);
    expect(start.solid).toBe(true);
    expect(start.telegraphing).toBe(false);

    const warn = computeGlitchPhase(430, 410, 1000, 0, false);
    expect(warn.solid).toBe(true);
    expect(warn.telegraphing).toBe(true);
    expect(warn.justStartedTelegraph).toBe(true);

    const phasedOut = computeGlitchPhase(650, 620, 1000, 0, false);
    expect(phasedOut.solid).toBe(false);
  });

  it('slows down cycle duration in Assist Mode', () => {
    // At 650ms of a 1000ms base period: normal is phased out, assist (1450ms) is still solid.
    const normal = computeGlitchPhase(650, 630, 1000, 0, false);
    const assist = computeGlitchPhase(650, 630, 1000, 0, true);
    expect(normal.solid).toBe(false);
    expect(assist.solid).toBe(true);
  });
});

describe('SwitchNetwork state', () => {
  it('activates channels once and resets cleanly', () => {
    const net = new SwitchNetwork();
    expect(net.isActive('A')).toBe(false);
    expect(net.activate('A')).toBe(true);
    expect(net.activate('A')).toBe(false);
    expect(net.isActive('A')).toBe(true);
    expect(net.activeChannels()).toEqual(['A']);

    net.reset();
    expect(net.isActive('A')).toBe(false);
    expect(net.activeChannels()).toEqual([]);
  });
});

describe('Dash cooldown state', () => {
  it('reports ready when remaining <= 0 and clamps ratio while cooling', () => {
    expect(computeDashCooldownState(0, 750)).toEqual({ ready: true, ratio: 1 });
    const half = computeDashCooldownState(375, 750);
    expect(half.ready).toBe(false);
    expect(half.ratio).toBeCloseTo(0.5, 5);
  });
});

describe('formatTimeMs', () => {
  it('formats milliseconds cleanly for HUD and Result screens', () => {
    expect(formatTimeMs(0)).toBe('0:00.0');
    expect(formatTimeMs(65432)).toBe('1:05.4');
    expect(formatTimeMs(undefined)).toBe('--:--.-');
  });
});

describe('GameState Heart recovery', () => {
  it('restores +1 life when below maxLives and awards +50 score when already full', () => {
    gameState.startRun('1-4');
    expect(gameState.lives).toBe(3);
    expect(gameState.gainLife(3)).toBe(false);
    expect(gameState.score).toBe(50);

    expect(gameState.loseLife()).toBe(true);
    expect(gameState.lives).toBe(2);
    expect(gameState.gainLife(3)).toBe(true);
    expect(gameState.lives).toBe(3);
    gameState.reset();
  });
});
