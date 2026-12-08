# AGENT_HANDOFF.md — JU_Not_Coders-Decodify

> **Purpose:** Share this file (and paste the prompt at the bottom) into any new AI chat / account so the next agent immediately understands the codebase, hackathon rules, git discipline, and current verified baseline without breaking working features.

---

## 1. Hackathon Overview & Scoring

- **Event:** Decode December: Online Preliminary Hackathon — *Decodify: Hack the Game*
- **Project Name:** `JU_Not_Coders-Decodify` (built on `Forkship/Decodify_Starter`)
- **Stack:** Phaser 3 (Arcade Physics), strict TypeScript, Vite (`dist/`, `base: './'`), Vitest
- **Scoring Rubric:**
  - Gameplay & Fun: **30%**
  - Technical Execution: **25%**
  - Creativity & Identity: **25%**
  - Craft & Polish: **20%**
  - Optional AI Bonus Track: **+15%**

---

## 2. Hard Rules & Gotchas (Never Violate)

1. **Identity Check (`scripts/verify-submission.ts`)** — `npm run check` fails if any of these are missing:
   - `package.json` `"name"` must include `"decodify"` (case-insensitive) -> currently `"ju_not_coders-decodify"`.
   - `index.html` `<title>` must include `"decodify"` (case-insensitive) -> currently `JU_Not_Coders-Decodify | Hack the Game - Decode December Hackathon 2026`.
   - `README.md` first `#` heading must include `"decodify"` (case-insensitive) -> currently `# JU_Not_Coders-Decodify: Debug & Decode the Corrupted Grid`.
   - `src/scenes/BootScene.ts` MUST contain exact uppercase `'DECODIFY'` (case-sensitive!) -> main title renders `'JU_Not_Coders-Decodify'` while the footer preserves `'DECODIFY Edition 1.0 ...'` so both team branding and `verify-submission.ts` pass.
2. **Level Progression & Judge Shortcut:**
   - Only `1-1` is unlocked on a fresh save; completing each stage unlocks the next.
   - Pressing `U` on `src/scenes/LevelSelectScene.ts` MUST keep calling `SaveManager.unlockAll(...)` to unlock every registered stage.
3. **Zero-Crash Offline Playthrough:**
   - Must boot cleanly and run end-to-end from `1-1` through `2-2` and `[G]` AI generation with zero crashes, hangs, or softlocks — even when `.env.local` is absent and any `/llm` AI server is offline (`src/ai/*` fallbacks + `vite.config.ts` `/llm` error handling).
4. **Zero Secrets & Clean Repo:**
   - Never hardcode API keys in `src/`. Never commit `.env.local`, `.vercel/`, or `node_modules/`. Note all `VITE_` env vars are client-public.
5. **Zero External Asset License Risk:**
   - All sprites/tiles are generated procedurally via Canvas 2D (`src/core/textures.ts`), paired with the organizer banner (`docs/images/banner.png`, `public/assets/banner.png`).
   - All SFX and background ambient synth music are generated via Web Audio API (`src/core/sfx.ts`).
6. **Extend, Don't Rewrite:**
   - Preserve existing engine seams (`registerEntity`, `createPlayer`, `TUNING`, `THEMES`, `EventBus`, `SaveManager`, `src/ai/client.ts`) and default controls.

---

## 3. Verified Baseline (Latest State)

- **Branch:** `main`
- **Latest Verified Milestone:** `b57b246` (`feat(ui): update game title to JU_Not_Coders-Decodify`)
- **Automated Gate (`npm run check`):** Exiting `0`:
  - Identity & secret scan: PASS
  - Level validation (`npm run validate`): `6 level(s) valid, 0 warning(s)` (`1-1`, `1-2`, `1-3`, `1-4`, `2-1`, `2-2`)
  - TypeScript (`npm run typecheck`): 0 errors
  - Unit tests (`npm test`): **9 test files, 54/54 tests passing**
  - Production build (`npm run build`): Vite bundles `dist/` cleanly

Recent commit trail (`git log --oneline`):
- `b57b246` `feat(ui): update game title to JU_Not_Coders-Decodify`
- `21efa98` `fix(ai): allow [H] adaptive hint immediately after level start`
- `a8d652f` `fix(hud): cancel delayed entry hint when a newer toast fires`
- `53e6221` `docs(readme): document [H] adaptive hints, shard dialogue, and coyote tuning`
- `36490aa` `feat(ai): add [H] adaptive hint trigger and dynamic coyote-grace tuning`
- `94b12ad` `feat(ai): pass shards, deaths, and pace into reactive NPC dialogue`
- `8c1200f` `fix(ui): close TuningPanel on pause and show banner credit in-game`
- `1afec2a` `test(tuning): verify TUNING_META bounds, override persistence, and reset`
- `d0548db` `fix(reachability): reject goals placed inside solid tiles`

---

## 4. Architecture & File Map

### Core Engine & Audio/Visuals
- `src/config/game.ts`, `src/config/physics.ts`, `src/config/theme.ts` — Canvas dimensions, physics `TUNING`/`TUNING_META`, and world visual palettes.
- `src/core/Registry.ts`, `src/content/index.ts`, `src/content/player.ts` — Entity registration (`registerEntity`) and `DecodifyHero` (Double Jump + Phase Dash).
- `src/core/textures.ts`, `src/core/animations.ts`, `src/core/background.ts` — Procedural Canvas 2D sprite sheets, tilesets, animations, and parallax backgrounds.
- `src/core/sfx.ts` — Gesture-unlocked Web Audio SFX + ambient synth music loop, pitch variation, pause ducking, and `[M]` mute toggle.
- `src/core/EventBus.ts` — Scene/HUD event bus.

### Scenes & UI
- `src/scenes/BootScene.ts` — `BootScene`, `PreloadScene`, `TitleScene` (renders `banner.png`, `JU_Not_Coders-Decodify`, hero animation, controls, `DECODIFY Edition 1.0` footer, `[M]` mute, `[R]x2` save reset).
- `src/scenes/LevelSelectScene.ts` — World 1 & 2 sector cards, `[G]` Generate AI Level, `[U]` judge unlock-all shortcut.
- `src/scenes/GameScene.ts` — Physics, entities, hazards, `[H]` adaptive hint, dynamic coyote grace, checkpoints, goal transitions.
- `src/scenes/HudScene.ts` — Score, HP, shards, speedrun timer, toast notifications.
- `src/scenes/PauseScene.ts` — Resume, Restart, `Music Loop` & `Assist Mode` toggles, Level Select.
- `src/scenes/ResultScene.ts` — Stage clear summary, best time/rank, Next Sector / Replay.
- `src/ui/Button.ts`, `src/ui/TouchControls.ts`, `src/ui/TuningPanel.ts` (`~` live physics tuning overlay).

### Custom Entities, Hazards & Systems
- `src/entities/enemies/Bug.ts` — Corrupted bug enemy.
- `src/entities/enemies/Rival.ts` — Rival mini-boss enemy.
- `src/entities/enemies/Walker.ts` — Patrol enemy.
- `src/entities/Switch.ts` + `src/entities/Gate.ts` + `src/systems/SwitchNetwork.ts` — Linked switch/gate puzzle channels.
- `src/entities/GlitchPlatform.ts` + `src/systems/glitchTiming.ts` — Phase-cycling glitch platforms.
- `src/entities/CrumbleTile.ts` — Timed crumbling tiles.
- `src/entities/Shard.ts`, `src/entities/Heart.ts`, `src/entities/Checkpoint.ts`, `src/entities/Spring.ts`, `src/entities/Spikes.ts`, `src/entities/Coin.ts`, `src/entities/Goal.ts`, `src/entities/MovingPlatform.ts`, `src/entities/Npc.ts`.
- `src/utils/validateLevel.ts` & `src/utils/reachability.ts` — Schema + jump/goal reachability verification.

### Levels
- World 1 (`Signal Meadow`): `1-1.json`, `1-2.json`, `1-3.json` (*Patch Protocol*), `1-4.json` (*Phase Drift*)
- World 2 (`Core Kernel`): `2-1.json` (*Stack Overflow*), `2-2.json` (*Root Access*)
- Registry: `src/levels/worlds.ts`

### AI Bonus Module (`src/ai/`)
- `src/ai/client.ts` — OpenAI-compatible `/llm/v1` helper (`ask`, `askJson`, `askLines`, 25s timeout) with offline safety.
- `src/ai/dialogue.ts` — Reactive NPC lines using deaths, shards collected, and pace.
- `src/ai/hints.ts` — `[H]` context-aware hint generator + deterministic offline tips.
- `src/ai/levelGen.ts` + `src/ai/fallbackLevel.ts` — Procedural AI level generator validated via `validateLevel()` + offline deterministic fallback seed stage.

### Existing Project Docs
- `README.md` — Submission overview, controls, levels, mechanics, offline AI notes, credits.
- `DEMO_SCRIPT.md` — 2–5 minute hackathon walkthrough script.
- `UPDATE_AUDIT.md`, `BUGS_AND_UX.md`, `PLAYTEST_AND_SUBMISSION_GUIDE.md` — Audit trail and QA reference.
- `docs/` — Organizer problem statement (`Decodify_Problem_Statement.pdf`) and starter guides (`AI.md`, `ASSETS.md`, `CHALLENGES.md`, `CHARACTERS.md`, `EXTENDING.md`, `LEVEL_FORMAT.md`, `TUNING.md`).

---

## 5. Engineering & Git Discipline (Follow Strictly)

1. **Extend, never break:** Treat existing passing code and tests as baseline. Do not revert working features or rewrite unrelated systems.
2. **One feature or fix per Conventional Commit:** e.g. `feat(level): ...`, `fix(ui): ...`, `test(ai): ...`, `docs(readme): ...`. Keep git history linear and readable. Never use `git reset --hard` or force push.
3. **Verify before every commit:**
   ```bash
   npm run validate && npm run typecheck && npm test
   ```
   And before finishing any milestone / deployment:
   ```bash
   npm run check
   ```
4. **Live Browser QA:** When changing scenes, physics, HUD, or deployment config, verify with Vite preview (`npm run build && npm run preview`) or headless Chromium that there are zero console errors, zero uncaught page errors, and smooth end-to-end playability.

---

## 6. Copy-Paste Prompt for a New Chat / Agent

Copy everything inside the block below into your new chat:

```text
You are taking over work as a Senior Game Engineer (Phaser 3 Arcade Physics, strict TypeScript, Vite, Vitest, 2D platformer design, game feel, and safe offline-first AI integration) on the hackathon project **JU_Not_Coders-Decodify** ("Decode December: Online Preliminary Hackathon — Decodify: Hack the Game").

First, read these files before editing anything:
1. AGENT_HANDOFF.md
2. README.md
3. scripts/verify-submission.ts
Then run `git status`, `git log --oneline -15`, and `npm run check`.

Rules you MUST follow strictly:
- Build incrementally on the existing working codebase; DO NOT delete or rewrite working features.
- Keep one feature or fix per Conventional Commit (`feat(...)`, `fix(...)`, `test(...)`, `docs(...)`). Never rewrite git history.
- Keep `package.json` `"name"` containing `decodify`, `index.html` `<title>` containing `Decodify`, `README.md` H1 containing `Decodify`, and exact uppercase `'DECODIFY'` present in `src/scenes/BootScene.ts` so `npm run check` stays green while preserving the `JU_Not_Coders-Decodify` team branding.
- Never hardcode API keys in `src/` or commit `.env.local` / `node_modules/`. Ensure full offline playability with zero console errors or softlocks when no AI server is running.
- Run `npm run validate && npm run typecheck && npm test` before every commit, and `npm run check` before reporting completion.

Here is my next request for you:
[DESCRIBE YOUR NEXT FEATURE, POLISH, OR DEPLOYMENT TASK HERE]
```
