# Launch flow implementation registry

P026 adds a reversible launch presentation contract without inventing a missing MenuFX project or changing the existing Bulwark combat loop.

`lib/game/launchFlow.ts` owns the non-interactive intro phase, the HUNGRY transition, the ready state, and the safe menu result contract. The intro is fixed at three seconds. Input cannot skip or advance it. The HUNGRY phase has a slow pulse value for the red overlay treatment and transitions to ready after the presentation hold.

The beat names are recorded exactly as the prompt describes: hum, laser sweep, silence, jaw twitch, hard bite, accelerating bites, final reveal, and ready. Exact authored beat timestamps were not present in the tracked repository. The current normalized map is therefore a reversible provisional layout and is explicitly retained for Director review rather than presented as canon.

The safe menu exposes `start-mission`, `gadgets`, and `tuning`. Start mission returns a start result. Gadgets and tuning return `needs-review`; no unapproved destination, tuning control, loadout route, or MenuFX dependency was invented.

## Modified files

| File | Purpose |
| --- | --- |
| `lib/game/launchFlow.ts` | Launch phases, beat map, safe menu, selection results, and audit. |
| `lib/game/self-test.ts` | Deterministic P026 timing and safe-menu tests. |
| `LAUNCH_FLOW_IMPLEMENTATION_REGISTRY.md` | Scope, assumptions, and verification record. |

## Automated evidence

P026 covers the three-second non-skippable intro, the HUNGRY-to-ready transition, safe menu cycling, review-marked destinations, and launch-flow audit invariants. The full repository test, lint, SSR lint, build, and diff evidence is recorded in the workbook run log.

## Human review checklist

Run a real browser session with audio enabled. Confirm the full intro cannot be skipped by keyboard, mouse, blur, or reload timing. Confirm the hum, laser sweep, silence, jaw twitch, bite acceleration, final reveal, and ready handoff read as one complete sequence. Confirm the HUNGRY overlay keeps the gunmetal background, slow red pulse, ragged black-overlay bites, and laser accents limited to the teeth. Confirm the safe menu presents only the approved start route while Gadgets and Tuning remain visibly review-marked.

The normalized beat timestamps and final menu destination wording remain open for Director approval. No human or browser verification is claimed by this run.
