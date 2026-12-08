export interface GlitchPhaseState {
  solid: boolean;
  telegraphing: boolean;
  /** True on the exact tick when entering the telegraph warning window. */
  justStartedTelegraph: boolean;
  cycleProgress: number;
}

/**
 * Pure phase calculator for Glitch Platforms.
 *
 * Cycle split:
 *   - [0.00, 0.60): solid (with [0.42, 0.60) telegraphing imminent phase-out)
 *   - [0.60, 1.00): phased out (non-solid, with [0.90, 1.00) pre-solidify shimmer)
 */
export function computeGlitchPhase(
  elapsedMs: number,
  prevElapsedMs: number,
  periodMs: number,
  offsetMs: number,
  assistMode = false,
): GlitchPhaseState {
  const safePeriod = Math.max(400, periodMs) * (assistMode ? 1.45 : 1);
  const progress = (((elapsedMs + offsetMs) % safePeriod) + safePeriod) % safePeriod / safePeriod;
  const prevProgress =
    (((prevElapsedMs + offsetMs) % safePeriod) + safePeriod) % safePeriod / safePeriod;

  const solid = progress < 0.6;
  const telegraphing = (progress >= 0.42 && progress < 0.6) || progress >= 0.9;
  const justStartedTelegraph = prevProgress < 0.42 && progress >= 0.42;

  return {
    solid,
    telegraphing,
    justStartedTelegraph,
    cycleProgress: progress,
  };
}
