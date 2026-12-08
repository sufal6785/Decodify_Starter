import { registerEntity } from '@/core/Registry';
import { Checkpoint } from '@/entities/Checkpoint';
import { Coin } from '@/entities/Coin';
import { CrumbleTile } from '@/entities/CrumbleTile';
import { Gate } from '@/entities/Gate';
import { GlitchPlatform } from '@/entities/GlitchPlatform';
import { Goal } from '@/entities/Goal';
import { Heart } from '@/entities/Heart';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import { Shard } from '@/entities/Shard';
import { PatchSwitch } from '@/entities/Switch';
import { Bug } from '@/entities/enemies/Bug';
import { Rival } from '@/entities/enemies/Rival';
import { Walker } from '@/entities/enemies/Walker';

/* ------------------------------------------------------------ built-ins */

registerEntity('coin', (scene, spec) => new Coin(scene, spec.x, spec.y));

registerEntity('enemy.walker', (scene, spec) => new Walker(scene, spec.x, spec.y));

registerEntity('goal', (scene, spec) => new Goal(scene, spec.x, spec.y));

registerEntity('platform.moving', (scene, spec) => {
  return new MovingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 80),
  });
});

registerEntity('npc.keeper', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Keeper'),
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  });
});

/* ----------------------------------------------------- Decodify entities */

registerEntity('shard', (scene, spec) => new Shard(scene, spec.x, spec.y));

registerEntity('heart', (scene, spec) => new Heart(scene, spec.x, spec.y));

registerEntity('checkpoint', (scene, spec) => new Checkpoint(scene, spec.x, spec.y));

registerEntity('switch.patch', (scene, spec) => {
  return new PatchSwitch(scene, spec.x, spec.y, {
    channel: typeof spec.channel === 'string' ? spec.channel : 'A',
  });
});

registerEntity('gate.locked', (scene, spec) => {
  return new Gate(scene, spec.x, spec.y, {
    channel: typeof spec.channel === 'string' ? spec.channel : 'A',
  });
});

registerEntity('platform.glitch', (scene, spec) => {
  return new GlitchPlatform(scene, spec.x, spec.y, {
    periodMs: spec.periodMs !== undefined ? Number(spec.periodMs) : undefined,
    offsetMs: spec.offsetMs !== undefined ? Number(spec.offsetMs) : undefined,
  });
});

registerEntity('enemy.bug', (scene, spec) => new Bug(scene, spec.x, spec.y));

registerEntity('enemy.rival', (scene, spec) => new Rival(scene, spec.x, spec.y));

registerEntity('tile.crumble', (scene, spec) => new CrumbleTile(scene, spec.x, spec.y));

registerEntity('npc.compiler', (scene, spec) =>
  new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Compiler'),
    lines: Array.isArray(spec.lines) && spec.lines.length > 0
      ? spec.lines.map(String)
      : ['[SYS] Syntax verified.', '[TIP] Phase Dash clears wide gaps.'],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  }).setTint(0x9fe6ff),
);

registerEntity('npc.signal', (scene, spec) =>
  new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Signal'),
    lines: Array.isArray(spec.lines) && spec.lines.length > 0
      ? spec.lines.map(String)
      : ['[NET] Packet drift detected.', '[WARN] Watch flickering platforms.'],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  }).setTint(0x7ef2d0),
);

registerEntity('npc.oracle', (scene, spec) =>
  new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Oracle'),
    lines: Array.isArray(spec.lines) && spec.lines.length > 0
      ? spec.lines.map(String)
      : ['[ROOT] Kernel barrier ahead.', '[WARN] Rival 0xFF guards the core!'],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  }).setTint(0xffb4e6),
);
