import { TUNING } from '@/config/physics';
import { kindForChar, levelHeight, levelWidth } from '@/data/legend';
import type { LevelDef } from '@/types';

export interface ReachabilityReport {
  reachable: boolean;
  reason?: string;
  unlockedChannels: string[];
  visitedCount: number;
}

/**
 * Physics-envelope reachability checker for Decodify levels.
 *
 * Simulates tile traversal from `playerStart` using `TUNING` jump/dash
 * envelopes, solid/one-way collision, springs, moving/glitch/crumble
 * platforms, and switch->gate progression.
 */
export function checkLevelReachability(level: LevelDef): ReachabilityReport {
  const width = levelWidth(level);
  const height = levelHeight(level);
  const tileSize = level.tileSize ?? 32;

  if (width === 0 || height === 0) {
    return { reachable: false, reason: 'Empty map', unlockedChannels: [], visitedCount: 0 };
  }

  const objects = level.objects ?? [];
  const goal = objects.find((o) => o.type === 'goal');
  if (!goal) {
    return { reachable: false, reason: 'No goal object found', unlockedChannels: [], visitedCount: 0 };
  }

  // Derive tile jump limits from TUNING physics.
  const doubleJumpPx =
    (TUNING.jumpVelocity ** 2 + (TUNING.jumpVelocity * 0.88) ** 2) / (2 * TUNING.gravity);
  const springPx = TUNING.springVelocity ** 2 / (2 * TUNING.gravity);
  const maxJumpUp = Math.max(3, Math.floor(doubleJumpPx / tileSize));
  const maxSpringUp = Math.max(maxJumpUp, Math.floor(springPx / tileSize));
  const maxAirHoriz = 8; // double-jump + phase-dash horizontal envelope

  const isSolid = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= width || y >= height) return false;
    const ch = level.map[y]?.[x] ?? '.';
    return kindForChar(level, ch) === 'solid';
  };

  const isSpike = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= width || y >= height) return false;
    const ch = level.map[y]?.[x] ?? '.';
    return kindForChar(level, ch) === 'spike';
  };

  const isSpring = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= width || y >= height) return false;
    const ch = level.map[y]?.[x] ?? '.';
    return kindForChar(level, ch) === 'spring';
  };

  // Precompute dynamic/object support tiles (oneways, crumble tiles, moving & glitch platforms).
  const supportTiles = new Set<string>();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const kind = kindForChar(level, level.map[y]?.[x] ?? '.');
      if (kind === 'solid' || kind === 'oneway' || kind === 'spring') {
        supportTiles.add(`${x},${y}`);
      }
    }
  }

  for (const obj of objects) {
    if (obj.type === 'tile.crumble') {
      supportTiles.add(`${Math.round(obj.x)},${Math.round(obj.y)}`);
    } else if (obj.type === 'platform.glitch') {
      const cx = Math.round(obj.x);
      const cy = Math.round(obj.y);
      for (let dx = -1; dx <= 1; dx++) {
        supportTiles.add(`${cx + dx},${cy}`);
      }
    } else if (obj.type === 'platform.moving') {
      const sx = Math.round(obj.x);
      const sy = Math.round(obj.y);
      const dxSpan = Math.round(Number(obj.dx ?? 0));
      const dySpan = Math.round(Number(obj.dy ?? 0));
      const steps = Math.max(1, Math.abs(dxSpan), Math.abs(dySpan));
      for (let s = 0; s <= steps; s++) {
        const px = Math.round(sx + (dxSpan * s) / steps);
        const py = Math.round(sy + (dySpan * s) / steps);
        for (let wx = -1; wx <= 1; wx++) {
          supportTiles.add(`${px + wx},${py}`);
        }
      }
    }
  }

  const switches = objects
    .filter((o) => o.type === 'switch.patch')
    .map((o) => ({
      x: Math.round(o.x),
      y: Math.round(o.y),
      channel: typeof o.channel === 'string' ? o.channel : 'A',
    }));

  const gates = objects
    .filter((o) => o.type === 'gate.locked')
    .map((o) => ({
      x: Math.round(o.x),
      y: Math.round(o.y),
      channel: typeof o.channel === 'string' ? o.channel : 'A',
    }));

  const unlocked = new Set<string>();

  const isBlocked = (x: number, y: number): boolean => {
    if (x < 0 || x >= width || y < 0 || y >= height) return true;
    if (isSolid(x, y)) return true;
    for (const gate of gates) {
      if (!unlocked.has(gate.channel) && x === gate.x && (y === gate.y || y === gate.y - 1)) {
        return true;
      }
    }
    return false;
  };

  const hasSupport = (x: number, y: number): boolean => supportTiles.has(`${x},${y + 1}`);

  const startX = Math.floor(level.playerStart.x);
  const startY = Math.floor(level.playerStart.y);
  if (isBlocked(startX, startY)) {
    return {
      reachable: false,
      reason: 'playerStart is blocked',
      unlockedChannels: [],
      visitedCount: 0,
    };
  }

  const goalX = Math.round(goal.x);
  const goalY = Math.round(goal.y);
  if (isSolid(goalX, goalY)) {
    return {
      reachable: false,
      reason: `Goal at (${goalX}, ${goalY}) is inside a solid tile`,
      unlockedChannels: [],
      visitedCount: 0,
    };
  }

  // Iterative fixed-point BFS: each time a new switch channel unlocks, re-run from start.
  let visitedCount = 0;
  for (let pass = 0; pass <= switches.length; pass++) {
    const bestState = new Map<string, number>();
    const queue: Array<{ x: number; y: number; up: number; horiz: number }> = [
      { x: startX, y: startY, up: maxJumpUp, horiz: maxAirHoriz },
    ];
    let head = 0;
    let goalReached = false;
    let unlockedNew = false;

    const tryEnqueue = (x: number, y: number, up: number, horiz: number) => {
      if (isBlocked(x, y) || isSpike(x, y)) return;
      const key = `${x},${y}`;
      const score = up * 32 + horiz;
      if ((bestState.get(key) ?? -1) >= score) return;
      bestState.set(key, score);
      queue.push({ x, y, up, horiz });
    };

    bestState.set(`${startX},${startY}`, maxJumpUp * 32 + maxAirHoriz);

    while (head < queue.length) {
      const cur = queue[head++];

      // Check goal overlap (goal is 3 tiles tall, bottom-anchored at goal.y)
      const gx = Math.round(goal.x);
      const gy = Math.round(goal.y);
      if (Math.abs(cur.x - gx) <= 1 && cur.y >= gy - 2 && cur.y <= gy) {
        goalReached = true;
      }

      // Check switches
      for (const sw of switches) {
        if (!unlocked.has(sw.channel) && Math.abs(cur.x - sw.x) <= 1 && Math.abs(cur.y - sw.y) <= 1) {
          unlocked.add(sw.channel);
          unlockedNew = true;
        }
      }

      // Refresh budgets when standing on a support or spring
      const onSupport = hasSupport(cur.x, cur.y);
      const onSpring = isSpring(cur.x, cur.y) || isSpring(cur.x, cur.y + 1);
      const upBudget = onSpring ? maxSpringUp : onSupport ? maxJumpUp : cur.up;
      const horizBudget = onSupport || onSpring ? maxAirHoriz : cur.horiz;

      // 1. Walk / air-move left and right
      if (onSupport) {
        tryEnqueue(cur.x - 1, cur.y, maxJumpUp, maxAirHoriz);
        tryEnqueue(cur.x + 1, cur.y, maxJumpUp, maxAirHoriz);
      } else if (horizBudget > 0) {
        tryEnqueue(cur.x - 1, cur.y, upBudget, horizBudget - 1);
        tryEnqueue(cur.x + 1, cur.y, upBudget, horizBudget - 1);
      }

      // 2. Jump up
      if (upBudget > 0) {
        tryEnqueue(cur.x, cur.y - 1, upBudget - 1, horizBudget);
        if (horizBudget > 0) {
          tryEnqueue(cur.x - 1, cur.y - 1, upBudget - 1, horizBudget - 1);
          tryEnqueue(cur.x + 1, cur.y - 1, upBudget - 1, horizBudget - 1);
        }
      }

      // 3. Fall / drop down (allows diagonal air drift while falling)
      if (!isBlocked(cur.x, cur.y + 1)) {
        const fallHoriz = Math.max(horizBudget, 3);
        tryEnqueue(cur.x, cur.y + 1, 0, fallHoriz);
        if (fallHoriz > 0) {
          tryEnqueue(cur.x - 1, cur.y + 1, 0, fallHoriz - 1);
          tryEnqueue(cur.x + 1, cur.y + 1, 0, fallHoriz - 1);
        }
      }
    }

    visitedCount = bestState.size;
    if (goalReached) {
      return {
        reachable: true,
        unlockedChannels: [...unlocked],
        visitedCount,
      };
    }
    if (!unlockedNew) break;
  }

  return {
    reachable: false,
    reason: `Goal at (${goal.x}, ${goal.y}) is not reachable from playerStart (${startX}, ${startY})`,
    unlockedChannels: [...unlocked],
    visitedCount,
  };
}
