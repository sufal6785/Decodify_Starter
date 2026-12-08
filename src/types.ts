/**
 * Shared, framework-free types.
 *
 * Everything here is data only. Nothing in this file imports Phaser, which is
 * why the level validator and the unit tests can use it in plain Node.
 */

/** The kinds of tile the level loader understands. */
export type TileKind = 'solid' | 'oneway' | 'spike' | 'spring';

/** A point in **tile** units (fractional values are allowed). */
export interface TilePoint {
  x: number;
  y: number;
}

/**
 * One thing to place in a level. `type` is looked up in the entity registry,
 * so participants add new object types without touching the loader.
 */
export interface SpawnSpec {
  type: string;
  x: number;
  y: number;
  [key: string]: unknown;
}

/**
 * A level is plain JSON: a rectangular ASCII map plus a list of objects.
 * See docs/LEVEL_FORMAT.md for a guided tour.
 */
export interface LevelDef {
  id: string;
  world: number;
  name: string;
  /** Visual theme. Defaults to `meadow`. */
  theme?: ThemeName;
  /** Optional override; defaults to GAME.TILE_SIZE (32). */
  tileSize?: number;
  /** Where the player appears, in tile units. */
  playerStart: TilePoint;
  /** Maps single characters in `map` to a tile kind. Unlisted chars are empty. */
  legend: Record<string, TileKind>;
  /** Equal-length rows of characters. */
  map: string[];
  /** Enemies, coins, NPCs, the goal, platforms… */
  objects?: SpawnSpec[];
  /** Short line shown when the level starts. */
  hint?: string;
}

export type ThemeName = 'meadow' | 'cave' | 'dusk' | 'night' | 'corrupted';

/** Theme colours + which tile textures to draw. */
export interface Theme {
  sky: number;
  hillFar: number;
  hillNear: number;
  cloud: number;
  accent: number;
}

/** Payloads for the global event bus. Add your own events here. */
export interface GameEvents {
  'coins:changed': { coins: number; levelCoins?: number };
  'lives:changed': { lives: number };
  'score:changed': { score: number; levelScore?: number };
  'level:started': {
    levelId: string;
    name: string;
    hint?: string;
    lives: number;
    coins: number;
    score: number;
    totalCollectibles?: number;
  };
  'level:complete': {
    levelId: string;
    coins: number;
    score: number;
    lives: number;
    timeMs?: number;
    deaths?: number;
  };
  'game:over': { levelId: string; coins: number; score: number };
  'dash:cooldown': { ratio: number; ready: boolean };
  'mute:changed': { muted: boolean };
  'assist:changed': { enabled: boolean };
  'checkpoint:activated': { x: number; y: number };
  'switch:toggled': { channel: string; active: boolean };
  'player:died': { levelId: string; x: number; y: number; deaths: number };
  toast: { text: string; durationMs?: number };
  'tuning:changed': { key: string; value: number };
  'hint:request': Record<string, never>;
  'restart:request': Record<string, never>;
  'pause:request': Record<string, never>;
}

/** Result handed to the ResultScene. */
export interface RunResult {
  outcome: 'complete' | 'gameover';
  levelId: string;
  coins: number;
  score: number;
  lives: number;
  levelCoins?: number;
  levelScore?: number;
  timeMs?: number;
  deaths?: number;
}
