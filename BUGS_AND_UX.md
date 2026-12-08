# Decodify Starter — Bug & UX Audit (`BUGS_AND_UX.md`)

Audit conducted during Phase 0 across `src/`, `docs/`, `scripts/`, and live headless Chromium + Vitest baseline runs (`npm run check` passed 25/25 unit tests, 2/2 levels valid, build succeeded).

**Docs vs. Code Discrepancy Verified:**
- `docs/Decodify_Problem_Statement.pdf` (p. 2) states *"sound synth ... already built"*, whereas the actual codebase (`src/`, `README.md`, `docs/CHALLENGES.md`, `docs/ASSETS.md`) ships **completely silent** with no audio files and no `src/core/sfx.ts`. Trusting the code: Web Audio synth + mute toggle must be built from scratch.

---

## Ranked Bugs & UX Issues (Ordered by Judging Score Impact)

### P0 — Critical Functional & Progression Bugs (Technical Execution 25% & Gameplay 30%)

1. **`LevelSelectScene.cards` leaks across scene restarts (breaks Judge Shortcut `U` and replay navigation)**
   - **Location:** [src/scenes/LevelSelectScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/LevelSelectScene.ts#L22-L97)
   - **Bug:** `private cards: Card[] = []` is initialized at class instantiation, never cleared inside `create()`. Because Phaser reuses the scene instance on `this.scene.restart()` (triggered by pressing `U` to unlock all levels, or re-entering Level Select from Pause/Result), `createCard()` appends new cards onto stale destroyed `Card` references.
   - **Impact:** Pressing `U` or returning to Level Select breaks `select()`, `Digit1-9` shortcuts, and arrow navigation.

2. **`R` restart during death sequence bypasses Game Over into a 0-lives zombie state**
   - **Location:** [src/scenes/GameScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/GameScene.ts#L183-L185) and [src/scenes/GameScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/GameScene.ts#L231-L248)
   - **Bug:** Pressing `R` calls `this.scene.restart()` whenever `!this.finished`, even if `this.dying === true` after losing the final life (`lives === 0`). `GameScene.create()` calls `gameState.startLevel()`, which preserves `lives = 0`, allowing the player to keep playing with `♡♡♡` until the next hit. Also, on 0-lives enemy contact (`handleEnemy`), `gameOver()` schedules a 120 ms delay without setting `this.dying = true` or disabling player input, allowing movement/goal overlap during those 120 ms.
   - **Impact:** State desync and soft-broken game-over flow.

3. **One-way platform drop-through (`Down` / `S`) is documented but unimplemented**
   - **Location:** [src/systems/InputManager.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/systems/InputManager.ts#L57-L59), [src/entities/Player.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/entities/Player.ts), [src/scenes/GameScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/GameScene.ts#L145)
   - **Bug:** `input.down` is captured and documented in `Decodify_Problem_Statement.pdf` Section 7 (*"ArrowDown or S: Duck / drop-through intent on one-way platforms"*), yet neither `Player` nor `GameScene`'s `oneways` collider reads `input.down`.
   - **Impact:** Players trying to drop through `=` platforms cannot do so.

4. **Pause -> Resume leaks queued jump input**
   - **Location:** [src/scenes/PauseScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/PauseScene.ts#L58-L61), [src/systems/InputManager.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/systems/InputManager.ts#L28-L35)
   - **Bug:** `InputManager` listens directly to `window.keydown` even while `GameScene` is paused. Pressing `Space` while paused sets `jumpQueued = true`, and `PauseScene.resume()` does not call `input.clearTransient()`. On resume, the player involuntarily jumps on frame 1.
   - **Impact:** Unintended deaths near hazards right after unpausing.

5. **Vertical background parallax floats into the sky in tall levels + Downward `MovingPlatform` rider jitter**
   - **Location:** [src/core/background.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/core/background.ts#L22-L37), [src/scenes/GameScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/GameScene.ts#L310-L337)
   - **Bug A:** Hills use `.setScrollFactor(0.25)` and `.setScrollFactor(0.45)` on both X and Y. In vertical levels taller than `540px`, scrolling the camera vertically pulls the horizon hills up into mid-air instead of pinning Y (`setScrollFactor(0.25, 0)`).
   - **Bug B:** `carryRiders()` checks `if (!body.blocked.down) continue;`. When a `MovingPlatform` tweens downward (`dy > 0`) before `update()`, Arcade separation leaves the player momentarily airborne (`blocked.down === false`), causing jittery step-falling instead of smooth riding.

---

### P1 — Gameplay Feel, Collision Reliability & Progression Bugs (Gameplay 30% & Craft 20%)

6. **High-speed enemy stomp detection can misregister as player damage**
   - **Location:** [src/scenes/GameScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/GameScene.ts#L204)
   - **Bug:** Stomp check `player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18` only inspects post-step position. At `maxFall = 900 px/s` (15 px/frame), a falling player can penetrate >18 px into an enemy's top in one tick and take damage on a valid stomp.
   - **Fix:** Also check previous-tick bottom (`body.prev.y + body.height <= enemy.body.top + 14`) and `velocity.y > 0`.

7. **Walker enemy spins on one-way/moving platforms and stalls against other enemies**
   - **Location:** [src/entities/enemies/Walker.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/entities/enemies/Walker.ts#L24-L33)
   - **Bug:** `Walker.tick()` only checks `level.isSolidAt()` for ledges (spinning in place every frame if placed on a one-way `=` tile) and only checks `body.blocked.left/right` (ignoring `body.touching.left/right` from enemy-vs-enemy collisions).

8. **Spikes instantly wipe the level from start with no checkpoints & re-trigger hint toast**
   - **Location:** [src/scenes/GameScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/GameScene.ts#L161-L163), [src/scenes/GameScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/GameScene.ts#L231-L243)
   - **UX Friction:** Enemy hits give knockback + invulnerability, whereas touching spikes triggers `killPlayer()` which restarts the entire `GameScene` from `playerStart`, resetting all coins/enemies and re-popping the entry hint toast on every death. Adding `Checkpoint` beacons and respawning at the active checkpoint on life loss (without wiping level state on non-full-restart) dramatically improves pacing.

9. **Run vs. Per-Level Score/Coin Mismatch on `ResultScene` and `SaveManager`**
   - **Location:** [src/scenes/GameScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/GameScene.ts#L257-L291), [src/scenes/ResultScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/ResultScene.ts#L51-L84), [src/systems/SaveManager.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/systems/SaveManager.ts#L10-L21)
   - **UX/Data Bug:** `save.recordBest()` saves `gameState.levelCoins` alongside cumulative `gameState.score` (which carries over from previous levels in a multi-level run), while `ResultScene` displays cumulative `data.coins` above `best on this level: ${best.coins}`. Additionally, `SaveManager` does not track per-level best time or deaths, and `migrate()` discards saves if `version !== 1` instead of migrating v1 -> v2.

10. **Level Select layout overflows with >3 levels per world or >1 world**
    - **Location:** [src/scenes/LevelSelectScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/LevelSelectScene.ts#L52-L66), [src/scenes/LevelSelectScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/LevelSelectScene.ts#L88-L106)
    - **UX Bug:** 4+ levels in one row exceed 960 px (`4 * 230 + 3 * 34 = 1022 px`), multi-world rows lack `UP`/`DOWN` keyboard navigation, and `Digit1-9` caps out at 9. With 6 total levels across 2 worlds plus an AI-generated stage button (`[G]`), cards need a compact 2-world grid with full arrow navigation.

---

### P2 — Polish, Audio, HUD & Identity Gaps (Craft 20% & Creativity 25%)

11. **Zero Audio Feedback & No Mute Toggle**
    - **Location:** Missing `src/core/sfx.ts` and mute persistence.
    - **Gap:** Jumps, landings, stomps, coins, hits, springs, and level completion are completely silent.

12. **HUD Toast Timer Race & Missing Gameplay Readouts**
    - **Location:** [src/scenes/HudScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/HudScene.ts#L123-L137)
    - **Bug/Gap:** `showToast()` does not cancel the prior `delayedCall(4200, ...)`, so consecutive toasts prematurely fade out the newer message. HUD also lacks speedrun timer, Dash cooldown bar, level coin/shard progress, mute icon, and Assist Mode badge.

13. **Missing Juice & Starter Lore Friction**
    - **Location:** [src/entities/Player.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/entities/Player.ts), [src/core/textures.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/core/textures.ts), [src/levels/world1/1-2.json](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/levels/world1/1-2.json#L44)
    - **Gap:** No squash-and-stretch on jump/land, no dust bursts on jump/land/dash, no hitstop on stomp, and Level 1-2's NPC breaks the fourth wall (*"Open src/content/index.ts to add your own rules"*).

14. **Title & Pause Controls Discoverability / Accessibility**
    - **Location:** [src/scenes/BootScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/BootScene.ts#L130-L140), [src/scenes/PauseScene.ts](file:///home/sufal/Desktop/decoder/Decodify_Starter/src/scenes/PauseScene.ts#L36-L55)
    - **Gap:** Title screen omits `R`, `M`, `Shift/K/X` (dash), and `Down/S` (drop-through); Pause menu lacks Mute and Assist Mode toggles.
