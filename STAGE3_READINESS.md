# Stage 3 readiness audit

**Prompt:** P009 — Stage 3 readiness audit and Stage 4 entry gate  
**Date:** 2026-12-09  
**Repository:** `newlandrose1-ai/TET-2`  
**Decision:** **CONDITIONAL PASS** for the automated implementation gate. Stage 4 must wait for Director approval of this conditional result and the open rubble-clear decision.

## Decision

The tracked implementation has a working shared cover-query service, event-driven cover destruction, rubble state, breach stun, and grapple behavior. The deterministic Stage 3 tests cover the requested rules. The audit found no missing shared cover service and no need to rebuild it as Stage 4 work.

This is not an unconditional PASS because `CONFIG.RUBBLE_DASH_CLEARS` is explicitly marked `OPEN CALL (playtest)` and currently remains `false`. The repository also lacks human/browser readiness evidence. Those are review gates, not invented implementation defects.

## Evidence inspected

The audit inspected the actual source and tests in:

- `lib/game/cover.ts`
- `lib/game/config.ts`
- `lib/game/types.ts`
- `lib/game/engine.ts`
- `lib/game/self-test.ts`
- `STAGE3_IMPLEMENTATION_REGISTRY.md`

The shared query API is implemented in `lib/game/cover.ts`. `blocksHull`, `blocksHullSegment`, `blocksCannonLine`, `liveSmartCover`, `rubbleAt`, `rubbleSpeedMult`, `isRigActivelyUsingCover`, and `findActiveCover` are real exported or internal functions used by the engine. `lib/game/engine.ts` imports and uses the service for player movement, enemy movement, projectile collision, shotgun cover destruction, grapple selection, rubble slowdown, and occupancy updates.

## Readiness findings

### Shared cover API and hot-path behavior

**PASS for automated inspection.** The live Smart Cover index is maintained per `GameState` in a `WeakMap`. It is rebuilt only when the source array is replaced or its length changes. Destruction removes a cover from the indexed live array inside `destroySmartCover` and emits one `CoverEvent`.

The query functions iterate the already indexed live collection. They do not rebuild group state per frame. Geometry helpers use scalar calculations and do not allocate temporary arrays or objects. The enemy update path calls the shared queries for collision and rubble behavior rather than creating a second cover implementation.

### Event-driven destruction and feedback

**PASS for automated inspection.** `destroySmartCover` is the single destruction path for Smart Cover. It applies active-user stun while the cover is still live, removes the cover from the live query set, creates rubble, appends one bounded cover event, and invokes registered listeners. `hookCoverFeedback` subscribes to the event and applies particles, sound, trauma, and stun feedback. The engine does not poll a cover-destroyed flag to reconstruct feedback.

### Cover rules

**PASS for automated tests.** Low Smart Cover blocks hull movement and permits cannon fire over it. Tall Smart Cover blocks hull movement and cannon fire. Shotgun destruction applies to both heights. Explosives destroy Tall cover and leave Low cover alive. Cannon damage chips Smart Cover cosmetically and floors integrity at one instead of destroying the block.

### Rubble rules

**CONDITIONAL PASS.** Destruction creates rubble. Rubble never blocks hull or cannon queries. Movement uses the configured slow multiplier. Overlapping fields use the lowest slow multiplier rather than stacking. Tanks leaving a field clear it when `canClear` is true, while dashing uses `false`. Dash speed and range are reduced by 15% when crossing rubble.

`RUBBLE_DASH_CLEARS` is explicitly open in `lib/game/config.ts`. The current code preserves the disabled behavior and the self-test asserts that the field survives a dash. A Director must resolve whether a dash clears rubble before this behavior can be changed or Stage 4 can receive an unconditional gate.

### Breach stun

**PASS for automated tests.** `destroySmartCover` checks active cover use before applying stun. Active use requires both a recent cannon shot and the rig footprint. Mere proximity, firing while outside the footprint, dashing, grappling, or an already stunned state does not qualify. The configured player and enemy durations are tested. The sacrifice-grapple path exempts the grappling player from self-stun.

### Grapple

**PASS for automated tests.** The implementation uses the configured seven-second cooldown. It selects permanent cover, live Smart Cover, anchors, or the Gullet wall and rejects destroyed cover. Enemy tanks are invalid grapple targets and block a hook line. Cannon and shotgun input are suppressed during the pull. A destroyed cover target cuts the line while retaining pull momentum. Grappling out of actively used cover destroys that cover and records a grapple destruction event without stunning the grappler.

### Scope control

**PASS.** No enemy AI was added by this audit. The existing enemy loop was inspected only to verify shared cover queries, rubble scaling, collision resolution, stun handling, and occupancy updates. The Mission 5 cap and locked guardrails remain unchanged.

## Automated evidence

The Stage 3 test section in `lib/game/self-test.ts` covers the findings above. The following commands were run for this audit:

```bash
npm test
npm run build
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run start -- -p 3100
curl -i http://localhost:3100/
curl -i http://localhost:3100/api/stats
```

Results:

- 58/58 non-DOM regression self-tests passed.
- Two browser-only self-tests were skipped in Node.
- Core-loop smoke passed for 120 fixed ticks.
- Production build passed.
- Regular lint passed with zero warnings and zero errors.
- SSR lint passed.
- Homepage returned HTTP 200.
- `/api/stats` returned HTTP 200.

## Defects and required repairs

No implementation defect was found that requires a code repair within P009.

Required before unconditional Stage 4 entry:

1. Director review must approve this conditional pass or request a repair.
2. Director must resolve `RUBBLE_DASH_CLEARS` before the behavior is changed.
3. Human/browser readiness checks must be recorded for the Stage 3 visual and end-to-end behavior.
4. Existing Stage 2 human gate V-004 and Stage 3 readiness gate V-005 must remain visible in the workbook until resolved or explicitly carried forward.

## Verification status

This audit does not claim human or browser verification. V-001 through V-005 remain open. The conditional pass is based on source inspection and automated evidence only.

## Modified-file registry

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `STAGE3_READINESS.md` | Records the P009 Stage 4 entry-gate audit and conditional-pass decision | Stage 3 readiness, durable handoff, open-decision tracking | 2026-12-09 | Complete; Director review open | Review source mapping; rerun tests/build/lint; review open rubble decision; complete browser readiness checks |

## Handoff

The next workbook prompt is P010. The conditional pass must not be converted to an unconditional Stage 4 gate without Director approval and resolution or explicit carry-forward of the open human checks.
