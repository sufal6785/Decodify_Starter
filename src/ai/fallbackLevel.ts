import { seededRandom } from '@/utils/math';
import type { LevelDef, SpawnSpec, ThemeName } from '@/types';

const THEMES_CYCLE: ThemeName[] = ['night', 'corrupted', 'dusk'];

/**
 * Deterministic seeded procedural 40x13 level generator.
 * Guaranteed to satisfy both `validateLevel()` and `checkLevelReachability()`.
 */
export function generateProceduralLevel(seed = 2026): LevelDef {
  const rand = seededRandom(seed);
  const width = 40;
  const height = 13;

  const grid: string[][] = Array.from({ length: height }, () => Array<string>(width).fill('.'));

  // Solid base floor with 2 safe, jumpable/dashable gaps
  const gap1Start = 11 + Math.floor(rand() * 3); // 11..13 (width 3)
  const gap2Start = 24 + Math.floor(rand() * 3); // 24..26 (width 4)

  for (let x = 0; x < width; x++) {
    const inGap1 = x >= gap1Start && x < gap1Start + 3;
    const inGap2 = x >= gap2Start && x < gap2Start + 4;
    if (!inGap1 && !inGap2) {
      grid[11][x] = '#';
      grid[12][x] = '#';
    }
  }

  // Add elevated one-way platforms
  for (let x = 7; x < 11; x++) grid[8][x] = '=';
  for (let x = 18; x < 23; x++) grid[8][x] = '=';
  for (let x = 30; x < 35; x++) grid[8][x] = '=';

  // Add a safe spike pair away from playerStart and gaps
  const spikeX = 16;
  grid[10][spikeX] = '^';

  // Add a spring before the second elevated ledge
  grid[10][29] = 'S';

  const objects: SpawnSpec[] = [
    {
      type: 'npc.keeper',
      x: 4,
      y: 10,
      name: 'Node',
      lines: [
        `[SEED ${seed}] Procedural backup sector online.`,
        '[LOG] Phase Dash across corrupted gaps.',
        '[LOG] Reach the signal beacon on the right.',
      ],
    },
    { type: 'coin', x: 8, y: 7 },
    { type: 'coin', x: 9, y: 7 },
    { type: 'coin', x: 12, y: 9 },
    { type: 'coin', x: 19, y: 7 },
    { type: 'shard', x: 20, y: 7 },
    { type: 'coin', x: 25, y: 9 },
    { type: 'coin', x: 31, y: 7 },
    { type: 'shard', x: 32, y: 7 },
    { type: 'platform.glitch', x: gap2Start + 1, y: 10, periodMs: 2800, offsetMs: 0 },
    { type: 'enemy.walker', x: 20, y: 10 },
    { type: 'enemy.bug', x: 33, y: 10 },
    { type: 'checkpoint', x: 22, y: 10 },
    { type: 'goal', x: 37, y: 10 },
  ];

  const theme = THEMES_CYCLE[Math.abs(seed) % THEMES_CYCLE.length];

  return {
    id: 'ai-gen',
    world: 99,
    name: `Sector #${seed % 1000}`,
    theme,
    playerStart: { x: 2, y: 9 },
    legend: {
      '#': 'solid',
      '=': 'oneway',
      '^': 'spike',
      S: 'spring',
    },
    map: grid.map((row) => row.join('')),
    objects,
    hint: 'Procedural/AI sector: use Double Jump and Phase Dash (Shift/K/X) to reach the exit!',
  };
}
