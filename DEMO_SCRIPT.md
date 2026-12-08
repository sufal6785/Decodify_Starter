# Decodify — 2–5 Minute Demo & Walkthrough Script (`DEMO_SCRIPT.md`)

Target duration: **4 minutes 30 seconds** (fits cleanly inside the 2–5 minute window).

---

## 0:00 – 0:25 | Intro & Title Flow
- **Action:** Open the running game (`npm run dev`), show the browser tab (`Decodify`), the `Decodify - Hack the Game` pixel-art banner, and the real `DECODIFY` title text + animated hero.
- **Voiceover:**
  > "Hi, this is **Decodify** — rebuilt around the theme *Debugging a Corrupted World*. Everything in gameplay is self-contained: Canvas 2D procedural sprites and a gesture-unlocked Web Audio API synth for SFX and ambient music. Let's press Enter to enter Sector Select."
- **Action:** Press `Enter` to open `LevelSelectScene`. Point out the 2-world layout (`Signal Meadow` and `Core Kernel`), best time/score tracking, the `[G] Generate AI Level` button, and press **`U`** to demonstrate the judge shortcut unlocking all 6 stages instantly.

## 0:25 – 2:00 | Live Gameplay, Mechanics, Audio & Polish
- **Action (0:25–0:55):** Launch **`1-3: Patch Protocol`** (`dusk` theme).
  - Talk to NPC `Compiler` to show system-log dialogue.
  - Demonstrate **Double Jump** and **Phase Dash** (`Shift`/`K`/`X`), pointing out the cyan afterimages and the **Dash Cooldown Bar** + **Speedrun Timer** on the HUD.
  - Hit the **Checkpoint** beacon, bounce on the Spring, step on **Patch Switch A**, watch **Firewall Gate A** unlock, and collect a **Cipher Shard** (`+50 pts`).
- **Action (0:55–1:25):** Jump to **`1-4: Phase Drift`** (`night` theme with twinkling stars).
  - Show **Glitch Platforms** flickering + ticking before phasing out.
  - Bait a **Bug Chaser (`enemy.bug`)** so judges see its yellow/magenta charge telegraph, then stomp it for **200 pts**, hitstop, and particle burst.
  - Press `Esc` to open **Pause**, toggle **Audio Mute (`M`)** and **Assist Mode** (noting slower Glitch Platform cycles & extra coyote time), then resume.
- **Action (1:25–2:00):** Jump to **`2-1: Stack Overflow`** (vertical climb with **Crumble Tiles** and secret shard alcove) and **`2-2: Root Access`** (`corrupted` finale with dual Patch Switches + `Oracle` NPC). Reach the goal to show `ResultScene` (`LEVEL DECODED`, clear time, deaths, and persisted personal best).

## 2:00 – 3:30 | Technical Architecture & Automated Reachability Tests
- **Action:** Switch to IDE / Terminal. Show key files briefly:
  1. `src/content/player.ts` — `DecodifyHero` extending `Player` via `createPlayer` with `tryAirJump()` and Phase Dash.
  2. `src/content/index.ts` — Clean `registerEntity()` registrations for `shard`, `checkpoint`, `switch.patch`, `gate.locked`, `platform.glitch`, `enemy.bug`, and `tile.crumble`.
  3. `src/utils/reachability.ts` & `tests/unit/reachability.test.ts` — Physics-envelope BFS verifying every stage is solvable and switch-to-gate progression works.
  4. `src/systems/SaveManager.ts` — Version 2 schema with `v1 -> v2` migration.
- **Action:** Run `git log --oneline -10` and `npm run check` in the terminal, highlighting feature-by-feature commits, `[PASS] Identity check`, `6 level(s) valid`, `49 passed` Vitest tests, and clean `vite build`.

## 3:30 – 4:30 | AI Bonus Track (Live + Offline Fallback Proof)
- **Action (3:30–4:00):** Explain the 3 isolated modules in `src/ai/`:
  - `src/ai/dialogue.ts` (Reactive NPC lines, `npc.active` + `runToken` guarded).
  - `src/ai/hints.ts` (Adaptive stuck-player hint toast).
  - `src/ai/levelGen.ts` (40×13 AI level generator using `askJson`, validated by BOTH `validateLevel()` AND `checkLevelReachability()`, with 1 automatic retry appending validator errors).
  - *(If local gateway is running during recording: click `[G] Generate AI Level` and show a live AI-generated level launching.)*
- **Action (4:00–4:30 — Offline Proof):** Stop the AI gateway (or confirm `.env.local` is absent), return to Level Select, and press **`G`**.
  - Point out `"Offline Mode: Procedural Stage"` toast and immediately play the generated `ai-gen` stage (`src/ai/fallbackLevel.ts`) with zero crashes or hangs.
  - State the design guarantee in one sentence: *"The AI decides creative layout and system-log flavor; the engine guarantees structural validity, physics reachability, and uninterrupted offline playability."*

## 4:30 – 5:00 | Closing Summary
- **Voiceover:**
  > "That's **Decodify**: 6 handcrafted stages across 2 worlds, original cyber-grid mechanics, procedural Canvas art and Web Audio synth, automated physics reachability tests, and zero-crash offline AI fallbacks — all passing `npm run check` with exit code 0. Thanks for watching!"
