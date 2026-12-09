# TET-2 vertical-slice audit — Flow, Soul, Art, Anchor

**Prompt:** P014 — Vertical-slice audit — Flow, Soul, Art, Anchor  
**Date:** 2026-12-10  
**Repository:** `newlandrose1-ai/TET-2`  
**Audit mode:** Static source/document inspection plus automated validation. No human/browser playtest is claimed.

## Decision

**RESET / NOT COMPLETE.** The automated implementation is coherent enough to continue safely, but the vertical slice does not pass the P014 gate. The score is **8/12**, below the 10/12 threshold, and **Anchor Match = 0**, which independently triggers a reset.

The reset is caused by unresolved source-of-truth gaps, not by an invented repair: Agent Orange is not a verified enemy type; the exact Toxic Causeway geometry and route-clock contract are absent; and browser/human feel evidence is not recorded. The chain must preserve the current implementation while carrying these gates forward.

## Scorecard

| Dimension | Score | Evidence | Finding |
|---|---:|---|---|
| **Flow** | 2/2 | `lib/game/engine.ts` has entry, breather, spawning, active, victory, and death states; `CONFIG.WAVES` defines five waves; `lib/game/self-test.ts` checks the Toxic Causeway wave transition. | The deterministic loop is internally connected for the currently implemented encounter set. Browser pacing and fun are not verified. |
| **Soul** | 1/2 | Astral Blade, dash, Chew, Devour, shotgun, Bloodlust, armour, and feedback systems are represented in the live engine and HUD. | The intended feel cannot be scored as complete without a recorded human playtest. Values marked proposed/untested remain tuning assumptions. |
| **Art** | 2/2 | `lib/game/renderer.ts` contains the industrial deck presentation, tank model details, hazard stripes, acid-pool treatment, cover/readability cues, muzzle/projectile feedback, Devour impact, and HUD states; `lib/game/art.ts` owns verified sprite assets. | Static presentation coverage is present. Actual readability at runtime and different zoom levels remains a human/browser gate. |
| **Anchor Match** | 0/2 | `P011_ENCOUNTER_REGISTRY.md` records that Agent Orange, route-clock data, barrel entities, and the requested exact geometry are absent from the repository. `DEC-101` and `DEC-102` remain OPEN. | No score can be awarded for an exact canonical encounter match that is not present in the source of truth. Do not fabricate the missing identifiers or geometry. |
| **Clarity** | 1/2 | Input bindings, separate Devour/Chew state, wave HUD, mission completion/death states, and review registries are explicit in code and documentation. | Browser input, HUD hierarchy, target readability, and Devour/chomp/audio clarity have not been observed in a real browser session. |
| **Handover State** | 2/2 | `P011_ENCOUNTER_REGISTRY.md`, `P010_AI_FOUNDATION.md`, `STAGE3_READINESS.md`, and the workbook verification queue preserve assumptions, open decisions, and human-review gates. | The next decision-maker has a durable map and clear non-invention boundaries. |

### Gate calculation

- Total: **8/12** — required minimum is 10/12; **FAIL**.
- Flow: **2** — required minimum is 2; passes this dimension.
- Anchor Match: **0** — any 0 in Flow, Anchor Match, or Clarity triggers reset; **RESET**.
- Clarity: **1** — no independent zero, but browser review remains required.

## Evidence inspected

The audit used only tracked repository identifiers and durable workbook state:

- `lib/game/engine.ts` — fixed-step simulation, wave state machine, Devour/Chew separation, victory/death transitions, camera and feedback integration.
- `lib/game/config.ts` — arena dimensions, five-wave roster, bindings, Devour/Chew tunables, Stage 3 cover/rubble rules, and explicit `RUBBLE_DASH_CLEARS` open call.
- `lib/game/types.ts` — player, enemy, cover, rubble, grapple, particle, and statistics contracts.
- `lib/game/renderer.ts` and `lib/game/art.ts` — live visual presentation and verified asset identifiers.
- `lib/game/DevourLungeVfx.ts` and `lib/game/audio.ts` — Devour lock, bite, impact, and chomp feedback.
- `lib/game/self-test.ts` — deterministic Stage 1–3 and Stage 2 Devour/Chew coverage.
- `P010_AI_FOUNDATION.md` — shared AI foundation and unresolved Foundry archetype boundary.
- `P011_ENCOUNTER_REGISTRY.md` — verified Agent Orange and Toxic Causeway canon gaps.
- `STAGE1_IMPLEMENTATION_REGISTRY.md`, `STAGE2_IMPLEMENTATION_REGISTRY.md`, and `STAGE3_IMPLEMENTATION_REGISTRY.md` — implementation inventories and evidence contracts.
- `STAGE3_READINESS.md` — conditional Stage 3 gate and open rubble/human-review requirements.
- Workbook Control, P014, Decisions and blockers, Run log, and Verification Queue — durable chain state and open reviews.

## Defects, blockers, and safe decisions

### Blocking the P014 pass

1. **Agent Orange is not a verified live identifier.** The repository's current `EnemyType` and configuration do not define its health, speed, weapon, toxic behavior, sprite, or encounter identity. The chain must not add these values by inference.
2. **Exact Toxic Causeway geometry is unavailable.** The live arena has verified dimensions and existing acid, gullet, permanent-cover, Smart Cover, and spawn data, but the requested canonical structure/barrel/spawn contract is not present. Preserve the current geometry until a Director-approved registry exists.
3. **Route-as-clock is not implemented as a verified contract.** It remains a design requirement in `P011_ENCOUNTER_REGISTRY.md`, not a permission to invent pacing or encounter data.
4. **Human/browser review is open.** V-004, V-005, V-006, and V-007 remain open. This audit does not close them.
5. **`RUBBLE_DASH_CLEARS` remains an explicit open call.** Current behavior is preserved as configured and must not be silently changed.

### Safe continuation decisions

- Keep the existing five-wave, verified enemy roster and current arena implementation stable.
- Keep Devour charges separate from Chew/bite charges and preserve the current execution timing and controls.
- Keep the current presentation-only Stage 5 changes and Devour execution feedback; no locked geometry or combat contract changes are justified by this audit.
- Log the reset as a review gate and advance the workbook chain to the explicit next prompt rather than halting on reversible uncertainty.

## Director sign-off checklist

The vertical slice must remain **NOT COMPLETE** until each applicable item is recorded in the workbook:

- [ ] Provide or approve a canonical Agent Orange identifier, stats, behavior, visual identity, and encounter role.
- [ ] Provide or approve the exact Toxic Causeway geometry, including structures, barrels/hazards, and spawn/route contract.
- [ ] Resolve DEC-101 (Agent Orange speed) and DEC-102 (Toxic Causeway geometry).
- [ ] Resolve or explicitly carry forward DEC-103 / `RUBBLE_DASH_CLEARS`.
- [ ] Review and record V-004 Stage 2 human gameplay results.
- [ ] Review and record V-005 Stage 3 readiness and rubble behavior.
- [ ] Review and record V-006 Stage 5 industrial presentation results.
- [ ] Review and record V-007 Devour VFX, chomp SFX, zoom comfort, and audio distinction results.
- [ ] Run the playtest checklist below in a real browser with audio enabled.
- [ ] Re-score Flow, Soul, Art, Anchor Match, Clarity, and Handover State after the canonical gaps and human gates are addressed.

## Human/browser playtest instructions

This checklist is guidance only; it is not evidence until a human records the result.

1. Start a fresh production build and verify the canvas loads without console/runtime errors.
2. Confirm WASD arcade movement, standard dash, long dash, cannon, shotgun, Astral Blade, and melee input feel responsive and distinct.
3. Play through the entry, wave warning, active-wave, breather, and final-wave transitions. Confirm the victory and death states are reachable and readable.
4. Confirm Devour requires a Tier 2 target and a separate Devour charge; confirm Chew remains a separate action/resource.
5. Inspect Devour lock readability, target impact ring, `CHOMP n/5` cue, bite burst clarity at different zoom levels, chomp loudness/distinction from Chew, and camera zoom-punch comfort.
6. Inspect cover, grapple, rubble, breach stun, acid pools, gullet boundary, enemy firing, line-of-sight movement, and projectile feedback.
7. Inspect Stage 5 palette, wayfinding, acid warnings, cover highlights, muzzle flashes, shell/round ejection, and projectile cores at normal play speed.
8. Record PASS, FAIL, or NOT OBSERVED for every item, including browser-only input and audio behavior. Do not convert automated evidence into human verification.

## Automated verification plan

Run from the repository root:

```bash
npm test
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run build
npm run start -- -p 3106
curl -i http://127.0.0.1:3106/
curl -i http://127.0.0.1:3106/api/stats
git diff --check
```

Expected evidence for this bounded audit run:

- deterministic regression suite passes; only the two documented browser-only checks may be skipped in Node;
- regular lint and SSR lint pass;
- production build passes;
- homepage and stats endpoint return HTTP 200;
- no whitespace errors or uncommitted generated artifacts remain.

## Modified-file registry

| File | Purpose | Systems touched | Date | Status | Full source | Verification checks |
|---|---|---|---|---|---|---|
| `VERTICAL_SLICE_AUDIT.md` | Records the P014 scorecard, reset decision, evidence map, blockers, playtest checklist, and Director handoff | Vertical-slice audit, durable chain handoff, human-review gates | 2026-12-10 | Complete for static/automated scope; Director and human review open | This tracked file | Read score mapping; run `npm test`; run lint and SSR lint; run production build; run HTTP smoke; inspect `git diff --check` |

## Handoff

P014 is **NEEDS_REVIEW** for the automated/static audit scope. The explicit next workbook prompt is P015. The chain may continue with reversible, source-grounded work, but the vertical slice must not be marked complete until the canonical encounter gaps and human/browser review gates are resolved or explicitly carried forward by the Director.
