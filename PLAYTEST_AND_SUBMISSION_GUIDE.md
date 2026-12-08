# Decodify — Problem Statement Guide, Feature Walkthrough & Self-Testing Checklist

This guide explains the hackathon problem statement from scratch, summarizes everything built in this repository, shows you how to manually test every single feature yourself, and lists the exact steps to finish and submit.

---

## Part 1: Understanding the Problem Statement (Plain English)

In the **Decode December: Online Preliminary Hackathon**, you are given a **working but minimal 2-level 2D platformer starter** called **Decodify** (built with Phaser 3, TypeScript, and Vite) and **5 hours** to turn it into an original, polished game. The **Top 50 teams** advance to the Onsite Final.

### What the Starter Gave You
Out of the box, the starter only had:
- 2 basic levels (`1-1` and `1-2`), basic left/right/jump movement, coins, spikes, springs, moving platforms, and 1 enemy (`Walker`).
- Simple placeholder Canvas art and **no audio at all** (the PDF overview claimed a sound synth existed, but the actual code was completely silent).
- Several subtle bugs and UX gaps (e.g., `LevelSelectScene` leaked cards when restarting, one-way drop-through `Down/S` wasn't wired up, no checkpoints, no timer/dash HUD, and `ResultScene` mixed run totals with per-level bests).

### The 7 Core Rules (`R1`–`R7`)
1. **R1 — Keep the Name `Decodify`**: Never rename the game on the Title screen, `index.html` `<title>`, `README.md`, or `package.json`.
2. **R2 — Zero-Crash Playthrough**: Boot cleanly and play end-to-end from `1-1` through every added level with zero crashes, hangs, or softlocks—even when no AI server is running.
3. **R3 — New/Expanded Levels**: Add at least 2 original playable levels (we built **4 new levels** + a procedural/AI stage). Unchanged starter levels do not count.
4. **R4 — Original Mechanics & Entities**: Do not just copy `Bouncer` or `Gem` unchanged from `docs/CHALLENGES.md`. Build original player movement, hazards, puzzles, and enemies.
5. **R5 — Polish & Feedback**: Upgrade controls, game feel ("juice"), audio, visuals, HUD, dialogue, and menus.
6. **R6 — Complete `README.md`**: Document added levels, custom mechanics, new controls, asset/audio credits, and offline AI behavior.
7. **R7 — Green Check Gate & Demo Video**: `npm run check` must exit `0`, and you must submit a **2–5 minute demo video** (see [DEMO_SCRIPT.md](DEMO_SCRIPT.md)).

### Hard Disqualification / Safety Rules
- **Keep Judge Shortcut `U`**: Pressing `U` on Level Select must unlock every registered level immediately.
- **No Secrets in Git**: Never hardcode API keys in `src/` and never commit `.env.local` or `node_modules`.
- **Zero License Risk**: All art/audio must be self-made or properly licensed & credited.

### How Judges Score Your Submission (`100% + 15% Bonus`)
| Criterion | Weight | What Judges Check |
| :--- | :---: | :--- |
| **Gameplay & Fun** | 30% | Responsive controls, fair pacing, fun mechanics, clear challenge curve |
| **Technical Execution** | 25% | Clean strict TypeScript, reliable collisions/restarts, green `npm run check`, unit tests |
| **Creativity & Identity** | 25% | Original mechanics/enemies/levels & cohesive theme (beyond starter tutorials) |
| **Craft & Polish** | 20% | Visual readability, audio feedback, particles/hitstop, clean HUD/menus, README & video |
| **AI Bonus (Optional)** | +15% | Runtime AI (dialogue, hints, level gen) that **never crashes or blocks when offline** |

---

## Part 2: What Was Built & Fixed

Everything follows the unified theme: **"Decodify = Debugging a Corrupted World."**

### 1. Bug Fixes ([BUGS_AND_UX.md](BUGS_AND_UX.md))
- Fixed `LevelSelectScene` leaking old destroyed cards whenever `U` or scene restart ran.
- Guarded `R` restart during 0-life Game Over and fixed a `GameScene` shutdown null-physics crash on restart.
- Implemented one-way platform drop-through (`Down` / `S`), fixed `PauseScene` leaking queued jumps on resume, fixed `HudScene` toast timer races, fixed `Walker` spinning on one-way platforms, fixed `MovingPlatform` downward rider jitter, and pinned background hill Y-parallax so tall vertical levels keep their horizon.

### 2. Custom Movement & Original Entities
- **Hero Movement (`src/content/player.ts`, `src/entities/Player.ts`)**:
  - **Double Jump** (`Space` / `W` / `Z` / `Up` mid-air) with cyan dust puff.
  - **Phase Dash** (`Shift` / `K` / `X`): horizontal burst with brief invulnerability, afterimages, cooldown bar on HUD, and refill on landing or stomping. Live-tunable via `~` (`dashSpeed`, `dashDurationMs`, `dashCooldownMs`).
  - **Juice**: Squash-and-stretch on jump/land, dust particles, 45 ms hitstop on enemy stomp, and subtle screen shake.
- **Original Entities (`src/content/index.ts`, `src/entities/`)**:
  - **Patch Switch (`switch.patch`) & Firewall Gate (`gate.locked`)**: Stepping on a switch opens matching locked laser gates (`SwitchNetwork`).
  - **Glitch Platforms (`platform.glitch`)**: Timed holographic blocks that flicker and emit a warning tick before phasing out.
  - **Bug Chaser (`enemy.bug`)**: Patrols platforms, flashes yellow/magenta warning tint when spotting you horizontally, then charges swiftly (stompable for 200 pts).
  - **Corrupted Crumble Tile (`tile.crumble`)**: Shakes on contact, breaks into particles, and respawns after 2.4s.
  - **Checkpoint (`checkpoint`)**: Saves mid-level respawn coordinates without resetting switches or collected items.
  - **Cipher Shard (`shard`)**: Diamond collectible worth 50 pts (10 + 40 bonus).

### 3. Levels & Themes (6 Handcrafted Stages + AI Stage)
- **World 1 — Signal Meadow**:
  - `1-1` *First Steps* (`meadow`) — Starter intro
  - `1-2` *The Toolkit* (`dusk`) — Updated Keeper system-log dialogue
  - `1-3` *Patch Protocol* (`dusk`) — **New:** Phase Dash, Patch Switch A + Gate A, Checkpoint, Shards
  - `1-4` *Phase Drift* (`night`, twinkling stars) — **New:** Glitch Platforms + Bug Chasers + Switch/Gate B
- **World 2 — Core Kernel**:
  - `2-1` *Stack Overflow* (`cave`) — **New:** 48×26 vertical climb with Crumble Tiles, vertical lift, secret Shard alcove, summit Switch/Gate
  - `2-2` *Root Access* (`corrupted`) — **New:** Neon indigo/magenta finale combining every mechanic + dual gates + `Oracle` NPC
- **Runtime AI Stage (`ai-gen`)**: Triggered by `[G] Generate AI Level` on Level Select.

### 4. Audio, Art, UI, Save v2 & Automated Tests
- **100% Procedural Assets**: Canvas 2D sprites (`src/core/textures.ts`) + Web Audio API synth (`src/core/sfx.ts`) with persistent `M` mute (`decodify.muted.v1`). Zero external files, zero license risk.
- **HUD, Pause & Result UX**: Speedrun timer, level item counter, Dash cooldown bar, Mute & Assist badges (`HudScene.ts`); Pause menu with Mute and **Assist Mode** (extra coyote time + 1.45× slower Glitch Platforms); `SaveManager` v2 migrating v1 saves and tracking best time & deaths.
- **Optional AI Track (`src/ai/`)**:
  - Reactive NPC dialogue (`src/ai/dialogue.ts`)
  - Adaptive stuck-player hints (`src/ai/hints.ts`)
  - 40×13 AI Level Generator (`src/ai/levelGen.ts`) validated by `validateLevel()` + `checkLevelReachability()`, with 1 automatic retry and deterministic procedural fallback (`src/ai/fallbackLevel.ts`).
- **46 Automated Tests (`tests/unit/`)**: Includes an automated physics-envelope reachability test (`src/utils/reachability.ts`) proving every stage and switch-to-gate path is solvable.

---

## Part 3: How YOU Can Check Every Feature Yourself

Open a terminal inside `Decodify_Starter` and follow these steps in order:

### Step 1: Run the Automated Gate
```bash
npm run check
```
Verify it prints `[PASS] Identity check passed`, `6 level(s) valid`, `46 passed`, clean Vite build, and `[PASS] All submission checks passed.`

### Step 2: Launch the Game in Your Browser
```bash
npm run dev
```
Open the printed local URL (usually `http://localhost:5173`) in Chrome/Firefox/Edge.

### Step 3: Check Title Screen & Audio
1. Confirm the big title says **DECODIFY** and the browser tab title includes **Decodify**.
2. Press **`M`** (or click `AUDIO: ON [M]` in the top-right) — confirm it toggles to `MUTED` and back.
3. Optional: Press **`R`** twice on the Title screen to verify saved-progress reset works (you'll see *"Press R again..."* then *"Progress erased."*).

### Step 4: Check Level Select & Judge Shortcut (`U`)
Press **`Enter`** to enter **Choose a Sector**:
1. Confirm **World 1 — Signal Meadow** (`1-1` to `1-4`) and **World 2 — Core Kernel** (`2-1`, `2-2`) are visible, with `1-1` unlocked and the others locked.
2. Press **`U`** on your keyboard — confirm **all 6 stages immediately unlock** (`PLAY`), and arrow keys (`← → ↑ ↓`) / number keys (`1`–`6`) navigate cleanly.

### Step 5: Playtest Every Stage & Mechanic
Play through the stages (or jump straight to each using `U` + arrow keys + `Enter`):
- **Controls to test in `1-1` / `1-2`**:
  - Move (`A`/`D` or `←`/`→`), Jump (`Space`/`W`/`Z`/`Up`), Double Jump (press Jump again mid-air — watch cyan dust + higher pitch sound).
  - **Phase Dash** (`Shift` / `K` / `X`): verify rapid horizontal dash, cyan afterimages, invulnerability past enemies, and the **DASH** bar in the top HUD recharging.
  - **One-way drop-through**: Stand on a thin blue `=` platform in `1-2` and tap `Down` or `S` to drop through.
  - Bump into `Keeper` in `1-2` to read the updated system-log dialogue.
- **Test `1-3` (*Patch Protocol*)**:
  - Collect golden Coins (`+10`) and cyan diamond **Cipher Shards** (`+50`).
  - Walk past the **Checkpoint** beacon (turns bright cyan + toast *"Checkpoint patched"*).
  - Bounce on the Spring to the upper catwalk, step on **Patch Switch A**, and watch **Firewall Gate A** slide open so you can reach the goal.
  - Intentionally hit spikes or fall in a pit *after* activating the Checkpoint: confirm you respawn at the Checkpoint with Gate A still open!
- **Test `1-4` (*Phase Drift*)**:
  - Observe twinkling night stars and **Glitch Platforms**: watch them flicker yellow/magenta and emit warning ticks before phasing transparent/non-solid.
  - Approach a red **Bug Chaser**: watch it flash yellow/magenta before charging at you; stomp it from above for `+200` pts + brief hitstop punch.
- **Test `2-1` (*Stack Overflow*)**:
  - Climb upward through the vertical cavern; step on cracked magenta **Crumble Tiles** and watch them shake, break, and respawn ~2.4s later.
  - Ride the vertical Moving Platform and check the far-right Tier 2 ledge for secret Cipher Shards.
- **Test `2-2` (*Root Access*)**:
  - Talk to `Oracle`, chain Double Jump + Phase Dash across the crumble/glitch gaps, unlock both Gates `A` and `B`, and reach the final goal to see **LEVEL DECODED** with clear time, deaths, and saved bests.

### Step 6: Check Pause, Assist Mode, Tuning (`~`) & Edge Cases
1. During any level, press **`Esc`** or **`P`** to open **PAUSED**.
2. Click **Assist Mode: OFF -> ON** and **Sound: ON -> MUTED**, then resume (`Esc`).
   - Notice the yellow **ASSIST** badge on the HUD and verify Glitch Platforms cycle noticeably slower.
3. Press **`~`** (backtick) during gameplay to open the **Tuning Panel**. Use `[` / `]` to select `dashSpeed` or `jumpVelocity`, `-` / `=` to tweak live, then press **`0`** to reset back to defaults.
4. Press **`R`** mid-level to confirm a clean full restart (timer resets to `0:00.0`, checkpoint clears).
5. Resize the browser window smaller/larger and verify the canvas + HUD scale cleanly without clipping.

### Step 7: Check AI Bonus Track (Offline + Optional Live AI)
1. **Offline Test (default, no `.env.local`)**:
   - On Level Select, press **`G`** (or click **`[G] Generate AI Level`**).
   - Confirm it briefly shows `"Generating..."`, switches to `"Offline Mode: Procedural Stage"`, and launches a playable `40×13` stage (`ai-gen`) with zero crashes.
   - Die twice in a stage (or stand still for 18 seconds) to see the non-blocking fallback hint toast appear.
2. **Optional Live AI Test (if you have FreeLLMAPI or an OpenAI-compatible `/v1` server)**:
   - Copy `.env.example` to `.env.local`, set `VITE_AI_BASE_URL`, `VITE_AI_API_KEY`, `VITE_AI_MODEL`, and `FREELLMAPI_URL`.
   - Restart `npm run dev`, enter `2-2` to see `Oracle` receive live AI lines, and press `G` on Level Select to generate a live LLM level (automatically validated & reachability-checked).
   - **Important:** Delete or stop the gateway afterward to verify offline fallback again, and **never commit `.env.local`**.

---

## Part 4: What To Do Next (Final Submission Steps)

1. **Play through once yourself** using Part 3 above so you are comfortable demonstrating every mechanic smoothly.
2. **Record your 2–5 minute demo video** following the exact shot list and timestamps in [DEMO_SCRIPT.md](DEMO_SCRIPT.md):
   - `0:00–2:00`: Live gameplay (`Title` → `Level Select` + `U` → `1-3`, `1-4`, `2-1`, `2-2`, Pause/Assist/Mute).
   - `2:00–3:30`: Show code structure (`src/content/player.ts`, `src/content/index.ts`, `src/utils/reachability.ts`) and run `npm run check` in terminal.
   - `3:30–4:30`: Show AI modules (`src/ai/`) + press `G` with gateway off to prove `"Offline Mode: Procedural Stage"`.
   - `4:30–5:00`: Quick closing summary.
3. **Final Git & Repo Check**:
   ```bash
   git status
   npm run check
   ```
   Confirm `.env.local` and `node_modules` are NOT tracked in git, `npm run check` exits `0`, and push your commits to your GitHub repository:
   ```bash
   git push origin main
   ```
4. *(Optional)* Deploy `dist/` (built by `npm run build`) to Vercel, Netlify, or GitHub Pages if you want a live playable URL alongside your repo and video.
5. **Submit** your GitHub repository link and 2–5 minute video link on the hackathon portal!
