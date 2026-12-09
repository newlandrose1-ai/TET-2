# Stage 2 implementation plan

**Repository:** `newlandrose1-ai/TET-2`  
**Prompt alignment:** P006 — Stage 2 Devour, resources, and feedback  
**Plan date:** 2026-12-09  
**Plan status:** Ready for bounded implementation; P006 remains unclaimed until implementation begins.

## Stage 2 goal

Extend the existing Bulwark loop with a separate Devour economy and a readable Devour execution. The feature should reward selected combat actions with Devour charges, let the player hold E to paint a valid Tier 2 target, then complete an uninterruptible lunge and bite sequence. The sequence must restore health, refill the four-shell shotgun resource, and leave Chew charges untouched.

Stage 2 stays inside the existing web TypeScript/canvas architecture. It does not add Wulf, Ace, bosses, new hazards, new missions, a new engine, a new framework, or a new dependency.

## Verified implementation surface

The current repository already contains a Stage 2-labelled foundation. The implementation pass should complete or correct this foundation rather than create parallel systems.

| Existing file | Verified responsibility | Stage 2 work planned |
|---|---|---|
| `lib/game/config.ts` | Central tunables, bindings, Devour and feedback constants | Confirm every changed value is sourced here; do not add magic numbers to engine logic |
| `lib/game/types.ts` | Player, enemy, projectile, and stats state | Preserve separate `biteCharges`, `devourCharges`, and `bloodlust` fields; extend only if a missing state field is proven |
| `lib/game/engine.ts` | Bloodlust conversion, target selection, paint lock, lunge, bites, rewards, hit-stop, trauma, camera state | Audit and repair the bounded Stage 2 behavior; keep Chew and Devour paths separate |
| `lib/game/input.ts` | Key buffering, E hold, Space chomp, Tab and mouse-wheel target cycling, F2/F3 feedback toggles | Verify focus safety and input precedence without changing Stage 1 browser behavior |
| `lib/game/renderer.ts` | Reticle, Devour charge diamonds, Bloodlust meter, cooldown/readiness HUD, bite VFX hooks | Verify ready tell, charge readability, target paint state, and feedback settings |
| `lib/game/DevourLungeVfx.ts` | Paint ring, lunge jaws, reticle helpers | Use existing helpers; add no replacement VFX framework |
| `lib/game/audio.ts` | Synthesized feedback cues | Reuse existing cues or add only small source-local cues if required |
| `lib/game/self-test.ts` | Headless regression cases | Keep and expand deterministic tests for every Stage 2 acceptance rule |
| `STAGE1_IMPLEMENTATION_REGISTRY.md` | Prior file registry format | Register all P006-modified files with source paths and checks |

## Ordered task breakdown

### T2.1 — Establish the Stage 2 baseline

Read the current `CONFIG`, `Player`, `Enemy`, `GameState`, input bindings, engine state machine, renderer HUD, and existing S2 self-tests. Record any mismatch between P006 and the real source before editing.

**Done when:** the implementation uses only verified identifiers, no duplicate Devour or Chew resource exists, and any ambiguity is logged rather than invented.

### T2.2 — Validate the Devour economy

Audit the conversion path from critical cannon kills and shotgun kills to Bloodlust. Confirm the meter converts at the configured threshold, Devour charges cap at the configured maximum, and excess Bloodlust does not silently create charges beyond the cap. Confirm cannon criticals use the real projectile origin and existing Lancer exposure state.

**Tests:** point-blank critical conversion, shotgun-kill conversion, threshold conversion, cap behavior, and no conversion for unrelated kills.

### T2.3 — Validate target eligibility and targeting intent

Keep Devour limited to alive Tier 2 targets within the configured range. Holding E should create a paint state only when a Devour charge exists and the player is not in a conflicting action. The initial target should use the existing cursor/world-aim path. Tab and mouse-wheel cycling should move through eligible targets and reset the approximately one-second lock timer.

**Tests:** Tier 2-only eligibility, no-charge rejection, out-of-range rejection, target cycling, lock reset, and target-loss recovery.

### T2.4 — Validate lock and execution transitions

At the configured lock duration, consume exactly one Devour charge and enter the uninterruptible lunge. Freeze the player’s movement during the lunge and bite sequence. Keep the player invulnerable during execution. Prevent normal movement, cannon, shotgun, melee, Chew, grapple, and a second Devour from interrupting the sequence.

**Tests:** lock timing, exactly-one charge consumption, stationary player, invulnerability, no interruption, and transition to the bite phase.

### T2.5 — Validate bite sequence and feedback

Use the configured bite count and maximum execution time. Pull the target inward, reduce its display scale per bite, and vary the existing bite feedback by bite index without adding a separate effect system. Apply the configured hit-stop and capped trauma only where the current constants define them. Ensure F2 shake scaling and F3 flash settings remain respected.

**Tests:** approximately five bites within the maximum window, target inward movement, scale progression, Space chomp acceleration, shake cap, shake-off behavior, and flash-off behavior.

### T2.6 — Validate completion rewards and resource separation

On completion, kill the target, restore health to maximum, refill the four-shell shotgun resource, increment Devour statistics, clear transient Devour state, and leave Chew/Bite charges unchanged. A Devour kill must not award a Chew charge. Death and restart must clear Devour state and resources according to the existing Stage 1 reset rules.

**Tests:** target death, full-health restore, shell refill, Devour-stat increment, Chew-charge preservation, death reset, and restart reset.

### T2.7 — Validate presentation and ready tell

Confirm the existing renderer communicates Bloodlust progress, Devour charge count, target paint progress, lunge/bite state, and the ready state. Confirm the reticle and HUD use the existing bindings and configured colors. Check that the Devour HUD does not obscure the Stage 1 health, armour, dash, blade, wave, or shell information.

**Tests:** use headless state assertions where possible. Leave canvas layout and feel checks for the human playtest package.

### T2.8 — Regression and handoff

Run the complete project suite, build, regular lint, SSR lint, and runtime smoke checks. Register every modified file. Create or update a Stage 2 implementation evidence document. Do not claim human verification. Add any browser or visual checks to the Verification Queue.

**Required evidence:** Stage 1 tests remain green, Stage 2 self-tests pass, build exits 0, lint has zero warnings and errors, homepage and `/api/stats` return HTTP 200, and a focused commit is pushed normally.

## Data and state invariants

- `player.biteCharges` is the Chew resource and is never converted into or consumed by Devour.
- `player.bloodlust` is the Devour progress meter.
- `player.devourCharges` is the Devour resource and is consumed once at lock commit.
- A Devour kill awards no Chew/Bite charge.
- Only Tier 2 enemies are eligible.
- A Devour execution is uninterruptible after lock commit.
- The player is stationary and invulnerable during the lunge and bites.
- Devour completion restores health and refills the configured shotgun shell count.
- The Mission 5 cap and Stage 1 systems remain unchanged.

## Explicit non-goals

Do not add Wulf, Ace, bosses, hazards, campaign content, new missions, factions, new dependencies, new engines, or an alternate input system. Do not promote the missing Master Bible, MenuFX, Godot, or Unity identifiers to confirmed facts. Do not treat human playtest, visual feel, or browser-only behavior as passed from Node tests.

## Open verification items

- V-001 remains open because no authoritative Master Bible/code registry or MenuFX project is present.
- V-002 remains open for the browser context-menu and mouseup/blur checks.
- V-003 remains open for Director-owned canon decisions.
- Stage 2 human playtest remains required after automated implementation evidence.

## Handoff

This file is a planning artifact only. It does not mark P006 complete and does not authorize skipping P006’s implementation and verification gates. The next implementation run should claim P006, inspect the current source again, execute one bounded task slice, and record its own evidence before advancing to P007.
