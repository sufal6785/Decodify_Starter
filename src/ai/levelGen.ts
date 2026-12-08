import { askJson } from '@/ai/client';
import { generateProceduralLevel } from '@/ai/fallbackLevel';
import { checkLevelReachability } from '@/utils/reachability';
import { validateLevel } from '@/utils/validateLevel';
import type { LevelDef } from '@/types';

const EXAMPLE_LEVEL = JSON.stringify({
  id: 'ai-gen',
  world: 99,
  name: 'Signal Sector',
  theme: 'night',
  playerStart: { x: 2, y: 9 },
  legend: { '#': 'solid', '=': 'oneway', '^': 'spike', S: 'spring' },
  map: [
    '........................................',
    '........................................',
    '........................................',
    '........................................',
    '........................................',
    '........................................',
    '........................................',
    '........................................',
    '........=====........=====..............',
    '........................................',
    '..................^...........S.........',
    '###########...##########....############',
    '###########...##########....############',
  ],
  objects: [
    {
      type: 'npc.signal',
      x: 4,
      y: 10,
      name: 'Echo',
      lines: ['[AI] Sector compiled.', '[TIP] Phase Dash across the void.'],
    },
    { type: 'coin', x: 9, y: 7 },
    { type: 'shard', x: 23, y: 7 },
    { type: 'heart', x: 21, y: 7 },
    { type: 'platform.glitch', x: 25, y: 10, periodMs: 2800, offsetMs: 0 },
    { type: 'enemy.bug', x: 18, y: 10 },
    { type: 'checkpoint', x: 16, y: 10 },
    { type: 'goal', x: 37, y: 10 },
  ],
  hint: 'Reach the signal goal using double jumps and Phase Dash!',
});

const SYSTEM_PROMPT = `You design 40x13 levels with a custom NPC cast for the 2D platformer Decodify. Return ONE valid JSON object only.
Schema:
{
  "id": "ai-gen", "world": 99, "name": string,
  "theme": "meadow" | "cave" | "dusk" | "night" | "corrupted",
  "playerStart": { "x": number, "y": number },
  "legend": { "#": "solid", "=": "oneway", "^": "spike", "S": "spring" },
  "map": string[], // exactly 13 rows, each 40 chars wide
  "objects": [{ "type": string, "x": number, "y": number, ... }],
  "hint": string
}
Allowed object types ONLY: "coin", "shard", "heart", "goal", "checkpoint", "enemy.walker", "enemy.bug", "enemy.rival", "platform.moving", "platform.glitch", "tile.crumble", "npc.keeper", "npc.compiler", "npc.signal", "npc.oracle".
Rules:
- '.' is empty. Every other map char must be in "legend".
- playerStart must be on an empty tile.
- Include 1 generated NPC ("npc.signal" or "npc.oracle") with { "name", "lines": [2-3 short lines <= 12 words] }.
- Include exactly one "goal" placed on an empty tile directly above solid ground.
- Ensure goal is reachable from playerStart.
Valid 40x13 example:
${EXAMPLE_LEVEL}`;

export interface LevelGenResult {
  level: LevelDef;
  source: 'ai' | 'fallback';
  attempts: number;
  seed: number;
}

let cachedResult: LevelGenResult | null = null;

export function getLastGeneratedLevel(): LevelGenResult | null {
  return cachedResult;
}

export function clearLastGeneratedLevel(): void {
  cachedResult = null;
}

function validateAndCheckReachability(candidate: unknown): { ok: boolean; errors: string[] } {
  const structural = validateLevel(candidate, 'ai-generated');
  if (structural.errors.length > 0) {
    return { ok: false, errors: structural.errors };
  }
  const reach = checkLevelReachability(candidate as LevelDef);
  if (!reach.reachable) {
    return { ok: false, errors: [reach.reason ?? 'Goal is not reachable from playerStart'] };
  }
  return { ok: true, errors: [] };
}

/**
 * Feature C: Generate a 40x13 playable level + NPC cast via OpenAI-compatible AI gateway.
 * - Validates structure (`validateLevel`) AND physics solvability (`checkLevelReachability`).
 * - Retries ONCE with specific validation/reachability errors appended.
 * - Falls back deterministically to `generateProceduralLevel(seed)` if offline or invalid twice.
 * - Caches the last generated result & seed so judges can replay the exact stage.
 */
export async function generateAiLevel(options: {
  seed?: number;
  askJsonFn?: typeof askJson;
} = {}): Promise<LevelGenResult> {
  const seed = options.seed ?? (Date.now() % 10000);
  const askFn = options.askJsonFn ?? askJson;
  let lastErrors: string[] = [];

  for (let attempt = 1; attempt <= 2; attempt++) {
    const prompt =
      attempt === 1
        ? `Create a fun 40x13 Decodify level (seed ${seed}) with a custom NPC cast member, a checkpoint, 5-8 coins/shards, 1-2 enemies, and a glitch platform.`
        : `Your previous level JSON failed validation with these errors:\n${lastErrors.join('\n')}\nFix every error and return one valid 40x13 JSON level.`;

    let candidateErrors: string[] = [];
    const candidate = await askFn<LevelDef>(
      prompt,
      (value): value is LevelDef => {
        const check = validateAndCheckReachability(value);
        candidateErrors = check.errors;
        return check.ok;
      },
      { system: SYSTEM_PROMPT, temperature: 0.6 },
    );

    if (candidate) {
      const result: LevelGenResult = {
        level: { ...candidate, id: 'ai-gen', world: 99 },
        source: 'ai',
        attempts: attempt,
        seed,
      };
      cachedResult = result;
      return result;
    }

    lastErrors = candidateErrors;
    if (lastErrors.length === 0) {
      break;
    }
  }

  const fallback: LevelGenResult = {
    level: generateProceduralLevel(seed),
    source: 'fallback',
    attempts: lastErrors.length > 0 ? 2 : 1,
    seed,
  };
  cachedResult = fallback;
  return fallback;
}
