import { describe, expect, it, vi } from 'vitest';
import { ask } from '@/ai/client';
import { fetchReactiveDialogue } from '@/ai/dialogue';
import { generateProceduralLevel } from '@/ai/fallbackLevel';
import {
  DETERMINISTIC_HINTS,
  computeAdaptiveCoyoteBonus,
  fetchAdaptiveHint,
} from '@/ai/hints';
import {
  clearLastGeneratedLevel,
  generateAiLevel,
  getLastGeneratedLevel,
} from '@/ai/levelGen';
import { checkLevelReachability } from '@/utils/reachability';
import { validateLevel } from '@/utils/validateLevel';
import type { LevelDef } from '@/types';

describe('AI Track E features & offline fallbacks', () => {
  it('falls back to authored dialogue lines when gateway is offline', async () => {
    const fallback = ['Line one.', 'Line two.'];
    const result = await fetchReactiveDialogue(
      {
        levelId: '2-2',
        levelName: 'Root Access',
        theme: 'corrupted',
        npcName: 'Oracle',
        fallbackLines: fallback,
        deaths: 1,
        elapsedSec: 12,
        coinsCollected: 5,
      },
      async () => null,
    );

    expect(result.source).toBe('fallback');
    expect(result.lines).toEqual(fallback);
  });

  it('sanitizes live AI dialogue lines to <= 3 short lines and includes shards/deaths in prompt', async () => {
    let capturedPrompt = '';
    const result = await fetchReactiveDialogue(
      {
        levelId: '2-2',
        levelName: 'Root Access',
        theme: 'corrupted',
        npcName: 'Oracle',
        fallbackLines: ['Fallback'],
        deaths: 2,
        elapsedSec: 18,
        coinsCollected: 5,
        shardsCollected: 3,
      },
      async (prompt) => {
        capturedPrompt = prompt;
        return [
          '"One two three four five six seven eight nine ten eleven twelve thirteen fourteen"',
          'Second line ready',
          'Third line ready',
          'Fourth line dropped',
        ];
      },
    );

    expect(capturedPrompt).toContain('deaths=2');
    expect(capturedPrompt).toContain('cipherShards=3');
    expect(result.source).toBe('ai');
    expect(result.lines).toHaveLength(3);
    expect(result.lines[0].split(/\s+/).length).toBeLessThanOrEqual(12);
  });

  it('returns deterministic per-level hint when offline and AI hint when online', async () => {
    const offline = await fetchAdaptiveHint(
      { levelId: '1-3', levelName: 'Patch Protocol', deaths: 2, regionXTile: 40, regionYTile: 14, reason: 'deaths' },
      async () => null,
    );
    expect(offline.source).toBe('fallback');
    expect(offline.hint).toBe(DETERMINISTIC_HINTS['1-3']);

    const online = await fetchAdaptiveHint(
      { levelId: '1-3', levelName: 'Patch Protocol', deaths: 2, regionXTile: 40, regionYTile: 14, reason: 'deaths' },
      async () => ['Hit the spring then step on Patch Switch A above.'],
    );
    expect(online.source).toBe('ai');
    expect(online.hint).toContain('[AI HINT]');
    expect(computeAdaptiveCoyoteBonus(1)).toBe(0);
    expect(computeAdaptiveCoyoteBonus(3)).toBe(50);
  });

  it('procedural fallback level passes validateLevel and reachability across multiple seeds', () => {
    for (const seed of [101, 2026, 7777, 9999]) {
      const level = generateProceduralLevel(seed);
      expect(validateLevel(level, `seed-${seed}`).errors).toEqual([]);
      expect(checkLevelReachability(level).reachable).toBe(true);
    }
  });

  it('AI level generator retries once with validator errors and falls back cleanly if offline', async () => {
    const validLevel = generateProceduralLevel(42);
    const badLevel = { ...validLevel, objects: [] }; // missing goal

    let calls = 0;
    const prompts: string[] = [];

    // Retry path: 1st response fails guard, 2nd succeeds
    const retryResult = await generateAiLevel({
      seed: 42,
      askJsonFn: async <T>(prompt: string, guard: (v: unknown) => v is T): Promise<T | null> => {
        calls += 1;
        prompts.push(prompt);
        const candidate = calls === 1 ? badLevel : validLevel;
        return guard(candidate) ? candidate : null;
      },
    });

    expect(retryResult.source).toBe('ai');
    expect(retryResult.attempts).toBe(2);
    expect(prompts[1]).toContain('no `goal`');

    // Offline path: gateway returns null immediately -> procedural fallback
    clearLastGeneratedLevel();
    const offlineResult = await generateAiLevel({
      seed: 555,
      askJsonFn: async () => null,
    });
    expect(offlineResult.source).toBe('fallback');
    expect(offlineResult.seed).toBe(555);
    expect(getLastGeneratedLevel()?.seed).toBe(555);
    expect(validateLevel(offlineResult.level as LevelDef).errors).toEqual([]);
    expect(checkLevelReachability(offlineResult.level).reachable).toBe(true);
  });

  it('ask() returns null gracefully when proxy reports offline empty choices', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ offline: true, choices: [] }),
    }) as unknown as typeof fetch;

    try {
      const reply = await ask('hello');
      expect(reply).toBeNull();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
