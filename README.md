![Decodify - Hack the Game](docs/images/banner.png)

# JU_Not_Coders-Decodify: Debug & Decode the Corrupted Grid

**Decodify** is an expanded Phaser 3 + TypeScript 2D platformer built for the **Decode December: Online Preliminary Hackathon**. Play across two worlds (6 handcrafted stages plus an AI/Procedural Stage Generator) with responsive Double Jump + Phase Dash movement, original cyber-grid mechanics, procedural Canvas 2D art, a zero-dependency Web Audio synthesizer, automated physics reachability tests, and graceful offline AI integration.

## Quickstart

Install **Node 22.12+ LTS** (`node -v`), then install and run:

```bash
npm install
npm run dev
```

Open the printed URL, press `Enter` twice, and play. On **Level Select**, press **`U`** at any time to unlock every stage immediately (judge shortcut).

---

## Controls

| Action | Keys / Input |
| :--- | :--- |
| Move | `A` / `D` or `Left` / `Right` |
| Jump / Double Jump | `Space`, `W`, `Z`, or `Up` (press again mid-air for Double Jump) |
| **Phase Dash** | `Shift`, `K`, or `X` (brief invulnerability, afterimage trail, refills on land/stomp) |
| Drop through one-way platforms | `Down` or `S` |
| Pause / Resume | `Esc` or `P` (`Q` in Pause menu quits to Level Select) |
| Restart level | `R` (press `R` twice on Title screen to erase saved progress) |
| **Mute / Unmute Web Audio** | `M` (persisted in `localStorage`) |
| **Adaptive Hint** | `H` during gameplay (AI/fallback tip for your current area) |
| **Generate AI / Procedural Level** | `G` on Level Select (or click `[G] Generate AI Level`) |
| **Replay Cached AI / Procedural Seed** | `C` on Level Select (after generating a stage) |
| Unlock all levels (Judge Shortcut) | `U` on Level Select |
| Live Physics Tuning Panel | `~` (backtick) during gameplay |

Touch devices receive on-screen **Left / Right / Dash / Jump** controls automatically.

---

## Levels (2 Worlds, 6 Handcrafted Stages + AI Stage)

| World | ID | Name | Theme | Highlights |
| :---: | :---: | :--- | :--- | :--- |
| 1 — Signal Meadow | `1-1` | First Steps | `meadow` | Core movement, coins, springs, stompable Walkers |
| 1 — Signal Meadow | `1-2` | The Toolkit | `dusk` | Moving bridges, spikes, one-way drop-through, checkpoint, Keeper system logs |
| **1 — Signal Meadow** | **`1-3`** | **Patch Protocol** | `dusk` | **New:** Introduces **Phase Dash**, **Patch Switch + Firewall Gate**, **Checkpoints**, and **Cipher Shards** |
| **1 — Signal Meadow** | **`1-4`** | **Phase Drift** | `night` | **New:** Midnight twinkling stars, **Glitch Platforms**, and **Bug Chasers** |
| **2 — Core Kernel** | **`2-1`** | **Stack Overflow** | `cave` | **New:** Vertical 48×26 climb with **Crumble Tiles**, vertical lifts, secret Cipher Shard alcove, and summit Switch/Gate |
| **2 — Core Kernel** | **`2-2`** | **Root Access** | `corrupted` | **New:** High-contrast cyber finale combining all mechanics, dual Firewall Gates, and AI-reactive NPC `Oracle` |
| 99 — Runtime | `ai-gen` | Sector #Seed | dynamic | **New:** Runtime 40×13 AI-generated level (with 1x validation retry & deterministic procedural fallback) |

---

## Custom Mechanics, Entities & Polish

- **Hero Movement (`src/content/player.ts`, `src/entities/Player.ts`)**:
  - **Double Jump** via `tryAirJump()` with particle puff and pitch-shifted audio.
  - **Phase Dash** (`Shift`/`K`/`X`) with temporary invulnerability, cyan ghost afterimages, dash cooldown bar on the HUD, and live `TUNING` knobs (`dashSpeed`, `dashDurationMs`, `dashCooldownMs`).
  - **One-way drop-through** (`Down`/`S`), **coyote time**, **jump buffer**, **squash-and-stretch**, and **dust bursts**.
- **Patch Switch (`switch.patch`) & Firewall Gate (`gate.locked`)**: Stepping on a Patch Switch activates its channel via `SwitchNetwork` (`src/systems/SwitchNetwork.ts`), unlocking matching barriers with particle bursts and chimes.
- **Glitch Platforms (`platform.glitch`)**: Deterministic timed phase blocks (`src/systems/glitchTiming.ts`) that flicker and emit a warning tick before phasing out.
- **Bug Chaser (`enemy.bug`)**: Original enemy in `src/entities/enemies/Bug.ts` that patrols platforms, flashes a warning telegraph when the player enters horizontal line-of-sight, and charges swiftly. Stompable for 200 pts with 45 ms hitstop.
- **Rival `0xFF` (`enemy.rival`)**: Named recurring mini-boss in `2-2` (`src/entities/enemies/Rival.ts`) with a 2-HP cyber-shield, enraged hopping phase after shield break, and 350 pts reward.
- **Original NPC Cast (`npc.compiler`, `npc.signal`, `npc.oracle`)**: Distinct cast personalities in `src/content/index.ts` whose lines react dynamically via `Npc.setLines()` when firewall switches unlock.
- **Corrupted Crumble Tile (`tile.crumble`)**: Shakes on contact, crumbles into particles, and respawns cleanly after a cooldown.
- **Heart Pickup (`heart`)**: Dedicated `scene.groups.hearts` recovery item restoring +1 life (up to 3) or awarding +50 pts at full integrity.
- **Checkpoint (`checkpoint`) & Cipher Shard (`shard`)**: Checkpoints lock mid-level respawn coordinates without resetting switches or shards; Cipher Shards award 50 pts (10 + 40 bonus).
- **UI, Accessibility & Save Migration (`src/scenes/`, `src/systems/SaveManager.ts`)**:
  - HUD displays live speedrun timer, stage item counter, run score, Dash cooldown bar, Mute indicator, and Assist Mode badge.
  - Pause menu includes **Audio Mute (`M`)**, **Music Loop ON/OFF** (music automatically ducks volume while paused), and **Assist Mode** (extra coyote time + 1.45× slower Glitch Platform cycles).
  - `SaveManager` v2 tracks best time (`bestTimeMs`), lowest deaths, coins, score, and automatically migrates `v1` saves without data loss.

---

## Optional AI Track & Offline Fallback (`src/ai/`)

Decodify runs 100% offline with zero crashes, hangs, or softlocks when `.env.local` is absent or the AI gateway is off. When connected to an OpenAI-compatible `/v1` endpoint (configured via `.env.example` → `.env.local`, never committed):

1. **Reactive NPC Dialogue (`src/ai/dialogue.ts`)**: Asynchronously refreshes NPC lines via `Npc.setLines()` on level entry and respawn using deaths, Cipher Shards collected, and pace (`npc.active` + `runToken` guarded). Authored JSON lines are the instant fallback.
2. **Adaptive Stuck-Player Hints & Dynamic Challenge Tuning (`src/ai/hints.ts`)**: Triggers a non-blocking contextual hint toast on 2+ deaths in one region, 18 s stall, or anytime on **`H`**, and dynamically grants `+50 ms` coyote grace in the current stage after 3 deaths—falling back cleanly to `DETERMINISTIC_HINTS` offline.
3. **AI Level Generator (`src/ai/levelGen.ts`, `src/ai/fallbackLevel.ts`)**: Pressing `G` on Level Select requests a `40×13` `LevelDef`, validates both structure (`validateLevel`) and physics solvability (`checkLevelReachability`), retries **once** with validator errors on failure, and falls back to a deterministic seeded procedural generator (`"Offline Mode: Procedural Stage"`) if offline or invalid twice.

---

## Asset & Audio Credits

- **Banner (`docs/images/banner.png`, `public/assets/banner.png`)**: Banner: provided by the Decode December organizers (Forkship / HackZar), used only for this hackathon submission.
- **Visual Art (`src/core/textures.ts`, `src/core/background.ts`)**: 100% original procedural pixel/vector art generated at boot via the HTML5 Canvas 2D API. **License:** Project code (no third-party sprite/tile files required).
- **Audio (`src/core/sfx.ts`)**: 100% procedural chiptune/synth sound effects and ambient synth loop generated at runtime via the browser Web Audio API (`AudioContext` unlocked on first user gesture). **License:** Project code (zero external audio files).

---

## Verification & Test Commands

```bash
npm run check       # Identity check ("Decodify"), secret scan on src/, validate, typecheck, test, build
npm run validate    # Validate all level JSON files
npm run typecheck   # Strict TypeScript check (tsc --noEmit)
npm test            # Run Vitest unit & automated reachability suite (54 tests across 9 files)
npm run build       # Production Vite bundle into dist/
```

---

## What We Would Add Next

- **Onsite Final Expansion**: Boss arena phase-patterns for Rival `0xFF`, a World 3 corrupted-gravity sector, and a shareable speedrun ghost-replay exported directly from the run timer.
