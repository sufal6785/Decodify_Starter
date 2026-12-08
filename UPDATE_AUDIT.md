# Decodify — Update Audit (`UPDATE_AUDIT.md`)

**Baseline Inspected:** `main` @ `21bc036` (`npm run check` passing: 6 levels valid, 46/46 unit tests passing, TypeScript strict clean, Vite build clean).

---

## 1. Requirement & Rule Audit Table

| Requirement / Rule | Status | Evidence | Planned Action |
| :--- | :---: | :--- | :--- |
| **R1 — Name "Decodify" preserved** | **DONE** | `BootScene.ts` (`'DECODIFY'` real Phaser text), `index.html` `<title>`, `README.md` H1, `package.json` `"decodify-starter"`. `npm run check` passes. | Keep unchanged; ensure Banner supplements (never replaces) real `"DECODIFY"` text. |
| **R2 — Playable end-to-end (offline safe)** | **DONE** | Boots cleanly in `npm run dev` & `vite preview`, playable `1-1` → `2-2` + `ai-gen` offline without `.env.local`. | Verify full fresh-tab playthrough after banner, level, and audio updates. |
| **R3 — 4+ new/expanded levels** | **PARTIAL** | 4 new stages (`1-3`, `1-4`, `2-1`, `2-2`) + `1-2` lore + `ai-gen`. However: `2-1` summit has a tight 10-tile horizontal / 6-tile vertical jump gap, and `1-2` (72 tiles) lacks a checkpoint. | Rework `2-1` summit stepping ledge (`===`) and add a `checkpoint` to `1-2` in dedicated level commit. |
| **R4 — Original custom mechanics/entities** | **DONE** | `DecodifyHero` (Double Jump + Phase Dash), `Switch` + `Gate`, `GlitchPlatform`, `Bug` (`enemy.bug`), `CrumbleTile`, `Checkpoint`, `Shard` registered in `src/content/index.ts`. | Keep intact. |
| **R5 — Polish, audio, HUD, UX** | **PARTIAL** | WebAudio SFX (`src/core/sfx.ts`), particles, 45ms hitstop, squash/stretch, HUD timer/dash bar, Assist Mode, `SaveManager` v2 all work. Missing: gesture-gated procedural WebAudio background music loop (prompt explicitly requests SFX + music only after first gesture, working with audio off). | Add lightweight procedural WebAudio ambient synth loop in `src/core/sfx.ts` (gesture-unlocked, respects `M` mute). |
| **R6 — Complete `README.md`** | **PARTIAL** | Documents levels, mechanics, controls, Canvas/WebAudio credits, AI fallback, tests. Missing the required top Banner image and organizer banner attribution line. | Add banner at top of `README.md` + exact Forkship / HackZar attribution in the Banner commit. |
| **R7 — `npm run check` & `DEMO_SCRIPT.md`** | **PARTIAL** | `npm run check` exits `0`; `DEMO_SCRIPT.md` exists (4:30 shot list). Needs update to reference Title banner and new commits. | Update `DEMO_SCRIPT.md` in final docs commit and verify `npm run check` exits `0`. |
| **Judge shortcut `U` & unlock flow** | **DONE** | `LevelSelectScene.ts` `U` calls `save.unlockAll(...)` for all 6 levels; `1-1` unlocked initially, beating levels unlocks next. | Keep unchanged. |
| **Clean repo / no secrets / controls intact** | **DONE** | `.gitignore` ignores `.env.local`, `node_modules`, `dist`. Secret scan clean. All default controls + new keys working. | Keep clean; verify zero untracked files before completion. |
| **Banner Integration** | **MISSING** | Untracked `docs/images/Decodify_ Hack the Game Banner.png` (`1774×887`, 1.7 MB) exists; not yet in `public/assets/banner.png`, `PreloadScene`, `TitleScene`, or `README.md`. | Place full copy at `docs/images/banner.png`, downscaled `720×360` pixel-art copy at `public/assets/banner.png`, preload `'banner'`, display on `TitleScene` alongside real `"DECODIFY"` text, add to `README.md`. |
| **Git History Quality** | **PARTIAL** | Commits `d59b4c8` and `fa20532` bundled multiple features; `92dbe85` and `21bc036` were clean single-fix commits. | Do NOT rewrite history. Make every new update a single focused Conventional Commit. |
| **AI Bonus Track (`src/ai/`)** | **PARTIAL** | `dialogue.ts`, `hints.ts`, `levelGen.ts`, `fallbackLevel.ts` work offline & have unit tests. Minor issue: offline `/llm/v1` proxy logs `502 Bad Gateway` console errors in `npm run dev` / `vite preview` when no gateway is running. | Harden `vite.config.ts` / `client.ts` or proxy error handling so offline gameplay has zero console errors while preserving `/llm/v1/models` diagnostic check (`docs/AI.md`). |

---

## 2. Ranked Bugs / UX Issues Remaining

1. **[P1 — Console Noise] Offline `/llm/v1/chat/completions` logs `502` console errors when AI gateway is down**: `GameScene` fires dialogue/hint requests in `1-3`..`2-2`; when Vite's `/llm` proxy fails to reach `localhost:3001`, Chromium logs red `502 Bad Gateway` console errors (and static builds without proxy log `404`).
2. **[P1 — Level Pacing] `2-1` Summit Gap & `1-2` Missing Checkpoint**: `2-1` requires jumping `10` tiles horizontally or `6` tiles straight up to reach the summit switch ledge; `1-2` (72 tiles) has spikes/pit/4 walkers with no checkpoint.
3. **[P2 — Audio Completeness] No Background Music Loop**: `sfx.ts` has 15 SFX cues, but no gesture-unlocked ambient synth loop.
4. **[P2 — Asset Size & Banner] `Decodify_ Hack the Game Banner.png` is 1.7 MB & untracked**: Needs downscaled `720×360` copy for `public/assets/banner.png`, full copy at `docs/images/banner.png`, and integration into `PreloadScene`, `TitleScene`, and `README.md`.

---

## 3. Feature-by-Feature Update Plan (One Commit Each)

1. `docs(audit): add Phase 0 UPDATE_AUDIT.md` — record baseline audit.
2. `feat(ui): add Decodify banner to title screen and README` — install `docs/images/banner.png` & downscaled `public/assets/banner.png`, preload `'banner'`, lay out `TitleScene` cleanly with real `"DECODIFY"` text, update `README.md` top banner + credit, verify `npm run dev` & `npm run build`.
3. `fix(level): add checkpoint to 1-2 and summit ledge to 2-1` — improve pacing/fairness, validate with `npm run validate` + `reachability.test.ts`.
4. `feat(audio): add gesture-unlocked WebAudio ambient synth music loop` — extend `sfx.ts` with toggleable ambient pulse respecting `M` mute + unit tests.
5. `fix(ai): prevent offline console errors when gateway is unconfigured or down` — harden `src/ai/client.ts` / `vite.config.ts` while keeping `/llm/v1/models` probe intact + tests.
6. `docs(demo): update DEMO_SCRIPT.md for banner, music, and commit walkthrough` — polish demo script and run full `npm run check` + live browser verification.
