import { askLines } from '@/ai/client';

export const DETERMINISTIC_HINTS: Record<string, string> = {
  '1-1': '[HINT] Hold Space longer for higher jumps, and land on Walkers from above.',
  '1-2': '[HINT] Use the Spring to reach high platforms, and ride the moving bridge slowly.',
  '1-3': '[HINT] Use the Spring to reach Patch Switch A above, then pass through Gate A.',
  '1-4': '[HINT] Wait for Glitch Platforms to stop flickering before jumping, and stomp Bug Chasers after their charge.',
  '2-1': '[HINT] Jump quickly off magenta crumbling tiles, and ride the vertical lift to the summit switch.',
  '2-2': '[HINT] Combine Double Jump + Phase Dash (Shift/K/X) across gaps, and hit both Switches A and B.',
  'ai-gen': '[HINT] Use Double Jump and Phase Dash (Shift/K/X) to clear wide gaps toward the goal.',
};

export interface HintContext {
  levelId: string;
  levelName: string;
  deaths: number;
  regionXTile: number;
  regionYTile: number;
  reason: 'deaths' | 'stall' | 'manual';
}

export function computeAdaptiveCoyoteBonus(deathsInLevel: number): number {
  return deathsInLevel >= 3 ? 50 : 0;
}

export function fallbackHintFor(levelId: string): string {
  return (
    DETERMINISTIC_HINTS[levelId] ??
    '[HINT] Use Double Jump and Phase Dash (Shift/K/X) to reach high ledges safely.'
  );
}

/**
 * Feature B: Adaptive Stuck-Player Hints.
 * Non-blocking: returns one short contextual tip or deterministic per-level fallback.
 */
export async function fetchAdaptiveHint(
  ctx: HintContext,
  askLinesFn: typeof askLines = askLines,
): Promise<{ hint: string; source: 'ai' | 'fallback' }> {
  const prompt = [
    `The player seems stuck in Decodify level "${ctx.levelId} ${ctx.levelName}" near tile (${ctx.regionXTile}, ${ctx.regionYTile}).`,
    `Trigger: ${ctx.reason}, deaths in level: ${ctx.deaths}.`,
    'Available moves: Double Jump, Phase Dash (Shift/K/X), Drop-Through one-way platforms (Down/S).',
    'Write 1 concise helpful gameplay hint (max 14 words). No quotes or markdown.',
  ].join('\n');

  const lines = await askLinesFn(prompt, { temperature: 0.5 });
  const line = lines?.[0]?.replace(/^["'`]+|["'`]+$/g, '').trim();
  if (!line) {
    return { hint: fallbackHintFor(ctx.levelId), source: 'fallback' };
  }
  const clipped = line.split(/\s+/).slice(0, 14).join(' ');
  return { hint: `[AI HINT] ${clipped}`, source: 'ai' };
}
