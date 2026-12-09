# Stage 2 audit and playtest package

**Prompt:** P007 — Stage 2 audit and human-playtest package  
**Repository:** `newlandrose1-ai/TET-2`  
**Date:** 2026-12-09  
**Status:** Automated audit passed. Human playtest remains outstanding.

## Gate status

Stage 2 is **UNVERIFIED**. The Node self-test suite and project checks provide automated evidence. They do not replace a browser playtest or Director-approved gameplay review.

Do not advance the Stage 2 gate to VERIFIED until a human records the results of the manual checks in this document or an attached run record.

## Scope audited

The audit covers the existing Stage 2 implementation in these tracked modules:

- `lib/game/config.ts`: tunables and input bindings.
- `lib/game/types.ts`: separate Chew and Devour resources, execution state, target scale, shell state, and statistics.
- `lib/game/engine.ts`: Bloodlust conversion, critical and shotgun sources, targeting, lock, lunge, bites, rewards, reset behavior, camera zoom, and feedback.
- `lib/game/input.ts`: hold-E targeting, target cycling, blur/visibility clearing, and accessibility toggles.
- `lib/game/renderer.ts`: meters, charge displays, paint ring, ready tell, reticle, bite VFX, and feedback controls.
- `lib/game/DevourLungeVfx.ts`: existing Devour canvas helpers.
- `lib/game/self-test.ts`: deterministic regression evidence.

No Wulf, Ace, boss, hazard, later mission, or new dependency work is included.

## Automated evidence

Run from the repository root:

```bash
npm test
npm run build
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run start -- -p 3100
curl -i http://localhost:3100/
curl -i http://localhost:3100/api/stats
```

The completed P006 evidence recorded the following results:

- `npm test`: 58/58 non-DOM self-tests passed.
- Two DOM-dependent self-tests were skipped in Node.
- Core-loop smoke passed for 120 fixed ticks.
- `npm run build`: passed.
- `npm run lint`: zero warnings and zero errors.
- SSR lint: passed.
- Homepage: HTTP 200.
- `/api/stats`: HTTP 200.
- Commit: `ff4c2be` on `main`.

The Stage 2 self-tests cover separate pools, Bloodlust conversion and cap, Tier 2 eligibility, no-charge rejection, lock timing, uninterruptible execution, invulnerability, full-health and shell rewards, target cycling, chomp acceleration, shake accessibility, shotgun Bloodlust, point-blank cannon critical Bloodlust, shotgun range and cadence, cannon cadence, and the assumed economy model.

The economy test is a balance assumption. It is not human playtest evidence.

## Actual controls

These bindings are read from `CONFIG.BINDINGS` in `lib/game/config.ts`:

- `WASD`: move.
- Left mouse button: cannon.
- Right mouse button: shotgun.
- `E` tap: Chew when Devour cannot paint.
- Hold `E`: Devour paint and lock when a Devour charge and valid Tier 2 target are available.
- `Tab` or mouse wheel while painting: cycle eligible Devour targets.
- `Space`: dash during normal play; chomp faster during Devour execution.
- `F2`: cycle screen-shake scale.
- `F3`: toggle flash effects.
- `F`: melee.
- `Q`: Astral Blade.

## Browser setup

1. Start the project with `npm run dev`, or use the already built server with `npm run start -- -p 3100`.
2. Open the game homepage in a desktop browser with the browser console visible.
3. Use a fresh run. Record the browser, viewport, commit, and date.
4. Use the existing game HUD and the visible controls. Do not edit configuration values for the first pass.
5. If an exact trigger cannot be produced through normal play, record `NOT OBSERVED` and capture the closest reproducible state. Do not infer a pass.

## Manual audit checklist

Record `PASS`, `FAIL`, or `NOT OBSERVED` for every item. Add a short observation and, for a failure, the exact reproduction steps.

### Resource separation and generation

- [ ] Confirm the HUD shows Chew/Bite charges separately from Devour charges.
- [ ] Use a point-blank cannon hit on a Tier 2 Lancer or an exposed Lancer. Confirm the critical feedback and Bloodlust increase.
- [ ] Kill an enemy with the shotgun. Confirm Bloodlust increases and Chew/Bite charges do not increase.
- [ ] Confirm Bloodlust converts at the configured threshold into one Devour charge.
- [ ] Confirm Devour charges stop at the visible cap and excess Bloodlust does not create a fourth charge.
- [ ] Confirm a normal dash kill awards Chew/Bite charge rather than Devour charge.

### Eligibility and targeting

- [ ] With zero Devour charges, hold `E` near an eligible target. Confirm no paint lock begins.
- [ ] With a Devour charge, hold `E` near a Tier 2 Lancer within range. Confirm the target receives the paint ring and the lock timer advances.
- [ ] Aim at a Tier 1 grunt, Tier 1 Swarmer, or Tier 3 Bastion. Confirm it cannot be Devoured.
- [ ] Move the aim outside the configured Devour range. Confirm the paint state clears.
- [ ] Place two eligible targets in range. Hold `E`, then press `Tab` or use the mouse wheel. Confirm the target changes and the lock timer resets.
- [ ] Release `E` before lock completion. Confirm the paint state clears without consuming a Devour charge.

### Lock and execution

- [ ] Hold `E` continuously for about one second. Confirm the lock tell appears and exactly one Devour charge is consumed at lock commit.
- [ ] Release `E` after lock. Confirm the lunge still completes.
- [ ] During the lunge and bite sequence, hold movement, press `Space`, fire cannon, fire shotgun, use melee, and attempt Chew. Confirm the player remains stationary and the execution is not interrupted.
- [ ] Allow an enemy projectile to hit during the lunge or bite sequence. Confirm the player remains invulnerable.
- [ ] Confirm the camera zoom and Devour visual state engage during execution and return to normal afterward.

### Bites and rewards

- [ ] Confirm the execution produces approximately five bites before completion and remains within the configured five-second maximum.
- [ ] Confirm the target is drawn inward and visibly shrinks between bites.
- [ ] Press `Space` during the bite sequence. Confirm the sequence advances faster without adding extra bites.
- [ ] Confirm the target dies at completion.
- [ ] Start below maximum health before a Devour. Confirm completion restores full health.
- [ ] Spend or empty shotgun shells before a Devour. Confirm completion refills the configured four shells.
- [ ] Confirm the Devour completion does not add a Chew/Bite charge.
- [ ] Confirm the Devour statistics and visible ready/resource feedback update after completion.

### Feedback and accessibility

- [ ] Confirm hit markers and bite feedback appear for cannon, shotgun, and Devour events.
- [ ] Confirm bite feedback varies across the bite sequence and remains visible at different charge counts where the state permits.
- [ ] Set F2 shake to the lower levels. Confirm shake decreases and reaches zero at the disabled setting.
- [ ] Toggle F3 flashes off. Confirm flash feedback stops while the game loop remains functional.
- [ ] Confirm the ready tell appears when a Devour charge is available and clears when the pool is empty.
- [ ] Confirm HUD text for health, armour, Chew/Bite charges, Devour charges, Bloodlust, shells, and cooldowns remains readable during and after execution.

### Reset and failure handling

- [ ] Die during normal play. Confirm Devour charges, Bloodlust, and transient Devour execution state reset with the run.
- [ ] Restart after death. Confirm Devour and Chew/Bite resources return to their initial state.
- [ ] Attempt to target a dead, removed, or out-of-range enemy. Record whether the state clears or recovers.
- [ ] If a failure case has no specified canonical behavior, record `NEEDS_REVIEW` in the result. Do not invent a rule or change code during the playtest.

## Known open checks

- V-001: Stage 1–2 gameplay and MenuFX filenames remain unknown because no authoritative external registry is present.
- V-002: Browser context-menu suppression and mouseup/blur input clearing remain open and require the browser self-test.
- V-003: Director-owned canon decisions remain open.
- Human Stage 2 gameplay verification remains open. No automated result in this package claims human verification.

## Failure capture format

For every failed or unobserved item, record:

```text
Item ID:
Result: PASS / FAIL / NOT OBSERVED / NEEDS_REVIEW
Commit:
Browser and viewport:
Setup:
Steps:
Expected:
Observed:
Console errors:
Screenshot or recording:
Suggested follow-up:
```

Do not alter the workbook gate to VERIFIED from an automated run. Add the completed human record to the Verification Queue or Run log after Director review.

## Handoff

P007 produces the audit and manual package only. The next workbook prompt is P008. Stage 3 must not begin until Stage 2 self-tests remain green and the Director-approved human playtest gate is recorded.
