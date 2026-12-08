import { describe, expect, it } from 'vitest';
import { allLevels } from '@/levels/worlds';
import { checkLevelReachability } from '@/utils/reachability';
import { validateLevel } from '@/utils/validateLevel';

describe('Level validation & reachability', () => {
  const levels = allLevels();

  it('includes at least 6 registered levels across 2 worlds', () => {
    expect(levels.length).toBeGreaterThanOrEqual(6);
  });

  for (const level of levels) {
    it(`level ${level.id} ("${level.name}") passes structural validation and reachability`, () => {
      const validation = validateLevel(level, level.id);
      expect(validation.errors).toEqual([]);

      const reach = checkLevelReachability(level);
      expect(reach.reachable, reach.reason).toBe(true);
    });
  }

  it('requires unlocking switch channels in levels with firewall gates', () => {
    const byId = new Map(levels.map((l) => [l.id, l]));
    expect(checkLevelReachability(byId.get('1-3')!).unlockedChannels).toContain('A');
    expect(checkLevelReachability(byId.get('1-4')!).unlockedChannels).toContain('B');
    expect(checkLevelReachability(byId.get('2-1')!).unlockedChannels).toContain('A');
    const finalReach = checkLevelReachability(byId.get('2-2')!);
    expect(finalReach.unlockedChannels).toEqual(expect.arrayContaining(['A', 'B']));
  });

  it('rejects a level whose goal is behind a locked gate with no reachable switch', () => {
    const blocked = {
      id: 'blocked-test',
      world: 99,
      name: 'Blocked',
      playerStart: { x: 1, y: 3 },
      legend: { '#': 'solid' as const },
      map: [
        '########',
        '#....#.#',
        '#....#.#',
        '#......#',
        '########',
      ],
      objects: [
        { type: 'gate.locked', x: 5, y: 3, channel: 'Z' },
        { type: 'goal', x: 6, y: 3 },
      ],
    };

    const reach = checkLevelReachability(blocked);
    expect(reach.reachable).toBe(false);
  });

  it('rejects a goal placed inside a solid tile', () => {
    const buriedGoal = {
      id: 'buried-goal',
      world: 99,
      name: 'Buried',
      playerStart: { x: 1, y: 3 },
      legend: { '#': 'solid' as const },
      map: [
        '########',
        '#......#',
        '#......#',
        '#.....##',
        '########',
      ],
      objects: [{ type: 'goal', x: 6, y: 3 }],
    };

    const reach = checkLevelReachability(buriedGoal);
    expect(reach.reachable).toBe(false);
    expect(reach.reason).toContain('solid tile');
  });
});
