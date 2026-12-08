import { askLines } from '@/ai/client';

export interface DialogueContext {
  levelId: string;
  levelName: string;
  theme: string;
  npcName: string;
  fallbackLines: string[];
  deaths: number;
  elapsedSec: number;
  coinsCollected: number;
  shardsCollected?: number;
}

/**
 * Clamp each dialogue line so it fits cleanly inside the NPC speech bubble.
 */
export function sanitizeDialogueLines(lines: string[] | null, fallback: string[]): string[] {
  if (!lines || lines.length === 0) return fallback;
  const cleaned = lines
    .map((line) => line.replace(/^["'`]+|["'`]+$/g, '').trim())
    .filter((line) => line.length > 0)
    .slice(0, 3)
    .map((line) => {
      const words = line.split(/\s+/).slice(0, 12);
      const joined = words.join(' ');
      return joined.length > 72 ? `${joined.slice(0, 69)}...` : joined;
    });

  return cleaned.length > 0 ? cleaned : fallback;
}

/**
 * Feature A: Asynchronously request in-world "system log" NPC lines.
 * Falls back cleanly to authored JSON lines when offline.
 */
export async function fetchReactiveDialogue(
  ctx: DialogueContext,
  askLinesFn: typeof askLines = askLines,
): Promise<{ lines: string[]; source: 'ai' | 'fallback' }> {
  const shards = ctx.shardsCollected ?? 0;
  const prompt = [
    `You are ${ctx.npcName}, an AI terminal NPC in the platformer "Decodify" (theme: debugging a corrupted grid).`,
    `Level: "${ctx.levelId} ${ctx.levelName}" (theme: ${ctx.theme}).`,
    `Player stats so far: deaths=${ctx.deaths}, time=${ctx.elapsedSec}s, items=${ctx.coinsCollected}, cipherShards=${shards}.`,
    'Write 3 short in-world system-log dialogue lines reacting to deaths, shards, or pace (max 12 words per line).',
    'No quotes, no numbering, no markdown.',
  ].join('\n');

  const reply = await askLinesFn(prompt, { temperature: 0.7 });
  if (!reply || reply.length === 0) {
    return { lines: ctx.fallbackLines, source: 'fallback' };
  }
  return { lines: sanitizeDialogueLines(reply, ctx.fallbackLines), source: 'ai' };
}
