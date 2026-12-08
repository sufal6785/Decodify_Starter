/** Small maths helpers used by movement code. */

/** Move `value` toward `target` by at most `maxDelta`. */
export function approach(value: number, target: number, maxDelta: number): number {
  if (value < target) return Math.min(value + maxDelta, target);
  if (value > target) return Math.max(value - maxDelta, target);
  return target;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function signOrZero(value: number): number {
  if (value > 0) return 1;
  if (value < 0) return -1;
  return 0;
}

/** Centre of a tile, in pixels. */
export function tileCenter(tile: number, tileSize: number): number {
  return tile * tileSize + tileSize / 2;
}

/** Deterministic pseudo-random generator, so generated art is stable. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

/** Format milliseconds as M:SS.d for speedrun timers and level bests. */
export function formatTimeMs(ms?: number): string {
  if (ms === undefined || !Number.isFinite(ms) || ms < 0) return '--:--.-';
  const totalTenths = Math.floor(ms / 100);
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  return `${minutes}:${seconds.toString().padStart(2, '0')}.${tenths}`;
}

/** Pure dash cooldown state helper for unit testing and HUD rendering. */
export function computeDashCooldownState(
  remainingMs: number,
  cooldownMs: number,
): { ready: boolean; ratio: number } {
  if (cooldownMs <= 0 || remainingMs <= 0) return { ready: true, ratio: 1 };
  const clamped = Math.min(remainingMs, cooldownMs);
  return {
    ready: false,
    ratio: Math.max(0, Math.min(1, 1 - clamped / cooldownMs)),
  };
}
