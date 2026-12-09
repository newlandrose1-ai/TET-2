# Stage 3 implementation registry

**Prompt:** P008 — Stage 3 Smart Cover, grapple, and rubble  
**Date:** 2026-12-09  
**Repository:** `newlandrose1-ai/TET-2`  
**Status:** Automated verification passed; Stage 3 readiness and human review remain open.

## Audit result

The existing Stage 3 implementation was verified against the P008 task scope. The repository already contains a shared cover-query service, Smart Cover destruction events, rubble fields, breach stun, grapple state, and deterministic self-tests. This P008 pass did not add gameplay code or begin enemy AI. It added this registry as the durable source and evidence record.

## Verified source inventory

| File | Purpose | Systems touched | Full source | Status |
|---|---|---|---|---|
| `lib/game/cover.ts` | Shared cover queries, live Smart Cover registry, destruction events, rubble fields, active-cover detection, and grapple-related destruction | Hull collision, cannon line of fire, cover destruction, rubble, breach stun | Tracked file `lib/game/cover.ts` | Verified |
| `lib/game/config.ts` | Stage 3 tunables and bindings | Cover heights, shotgun cover range, stun durations, rubble multipliers, grapple cooldown and pull | Tracked file `lib/game/config.ts` | Verified; proposed values remain proposed unless marked locked |
| `lib/game/types.ts` | Cover, rubble, grapple, event, player, and enemy state | Shared state contracts | Tracked file `lib/game/types.ts` | Verified |
| `lib/game/engine.ts` | Integrates shared queries into movement, firing, enemy loop, stun, grapple, projectile collision, explosives, and camera/game state | Player and enemy behavior; no new enemy AI | Tracked file `lib/game/engine.ts` | Verified |
| `lib/game/self-test.ts` | Deterministic acceptance tests | Cover queries, destruction, rubble, stun, grapple, input remap | Tracked file `lib/game/self-test.ts` | Verified |
| `STAGE3_IMPLEMENTATION_REGISTRY.md` | Durable P008 audit and evidence record | Chain handoff and readiness review | This tracked file | Complete |

## Acceptance mapping

- One shared cover system: `cover.ts` exports the hull and cannon-line queries used by both player and enemy paths.
- Low cover: blocks hull movement and permits cannon fire over the cover.
- Tall cover: blocks hull movement and cannon fire.
- Shotgun destruction: destroys Low and Tall Smart Cover in the configured cone and range.
- Explosive destruction: destroys Tall Smart Cover in the blast area while Low cover survives.
- Cannon damage: chips Smart Cover cosmetically and floors integrity above zero; it does not destroy cover.
- Rubble: destruction creates rubble, removes the cover from live queries, slows crossing, and uses the strongest overlapping field without stacking.
- Dash through rubble: configured 15% speed and 15% range reductions are tested. `RUBBLE_DASH_CLEARS` remains explicitly open and is currently disabled, so the test records that dash does not clear rubble.
- Breach stun: only a rig actively using the destroyed cover is stunned. The configured player and enemy durations are tested. Mere proximity is rejected.
- Grapple: valid/invalid target filtering, default cooldown, cannon/shotgun lock during pull, retained momentum after line cut, and sacrifice-grapple behavior are tested.
- Enemy AI: no new enemy AI was started by this prompt.

## Automated verification evidence

Commands run from the repository root:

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

- `npm test`: 58/58 non-DOM self-tests passed.
- Two browser-only self-tests were skipped in Node.
- Core-loop smoke passed for 120 fixed ticks.
- `npm run build`: passed.
- Regular lint: passed with zero warnings and zero errors.
- SSR lint: passed.
- Homepage: HTTP 200.
- `/api/stats`: HTTP 200.

The Stage 3 self-tests are located in `lib/game/self-test.ts` beginning at the Stage 3 section around line 620. They cover cover-query semantics, Low/Tall destruction, cosmetic cannon damage, rubble speed, strongest-field-wins, rubble lifecycle, dash penalties, active-cover breach stun, stun blocking, grapple pull and cooldown, invalid targets, line cut, and sacrifice-grapple.

## Open readiness gates

- `RUBBLE_DASH_CLEARS` is an explicit open call in `lib/game/config.ts`. The current behavior is preserved and tested with the flag disabled. No canon decision was invented.
- V-001, V-002, V-003, and V-004 remain open in the workbook. Stage 2 remains unverified pending human playtest and Director approval.
- Stage 3 visual and end-to-end browser behavior still needs a human readiness review before Stage 4.

## Verification checks for the next review

1. Re-run `npm test` and confirm all non-DOM checks pass.
2. Re-run `npm run build`, regular lint, and SSR lint.
3. Start the production server and confirm homepage and `/api/stats` return HTTP 200.
4. Review the Stage 3 self-test output against the acceptance mapping above.
5. Run a browser playtest of cover visibility, cannon-over-Low behavior, Tall blocking, shotgun/explosive destruction, rubble feel, breach stun, grapple targeting, line cut, and sacrifice-grapple.
6. Obtain Director resolution for `RUBBLE_DASH_CLEARS` before changing that behavior.

## Handoff

P008 verifies the existing Stage 3 implementation and records the readiness gates. The next workbook prompt is P009. Stage 4 must not begin until the Stage 3 readiness review is recorded and the chain’s human gates are resolved or explicitly carried forward.
