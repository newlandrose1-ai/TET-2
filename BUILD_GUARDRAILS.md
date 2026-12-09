# TET-2 build guardrails

**Prompt:** P002 — Canon reconciliation and build guardrails  
**Repository:** `newlandrose1-ai/TET-2`  
**Date:** 2026-12-09  
**Source status:** The requested Master Bible and its code registry were not found in the repository during P001. This document therefore records confirmed project constraints from the P002 prompt, `STAGE1_BRIEF.md`, historical handover text, and real source inspection. It does not invent missing canon.

## Active pipeline and scope

- **Active pipeline:** web TypeScript + HTML canvas, using the existing Next.js application.
- **Target presentation:** desktop landscape.
- **Input model:** keyboard + mouse.
- **Current vertical slice:** Bulwark + Toxic Causeway only.
- **Planning cap:** Mission 5. Do not plan or implement beyond Mission 5 without an explicit Director reopening.
- **Current stage rule:** Stage 1 remains the active foundation. Stage 2 and Stage 3 code that already exists in the repository must not be treated as permission to expand scope.
- **Configuration rule:** Tunables belong in `lib/game/config.ts`; values marked `PROPOSED / UNTESTED` are not locked balance canon.

## Three Fs

The historical handover explicitly names the Three Fs as **Flow, Soul, and Art**. They are the project’s creative quality anchors. No further scoring or weighting definition was found in the live repository, so detailed scoring remains `NEEDS_REVIEW` rather than inferred.

## Engineering guardrails

The following constraints are carried forward from the P002 task contract and are binding for autonomous implementation unless superseded by a verified Director decision:

1. Preserve the Three Fs: Flow, Soul, and Art.
2. Preserve the R1–R7 rule set. The full text of R1–R7 is not present in the live repository or the located handover excerpts; do not expand those labels into invented requirements. Their source document is `NEEDS_REVIEW`.
3. Prefer an event bus over polling for cross-system notifications.
4. Do not perform per-frame group scans or allocations in AI hot paths.
5. Use staggered, capped line-of-sight checks rather than unbounded per-frame LOS work.
6. Use a shared, data-configured FSM/behavior-tree runner when adding AI behaviors; do not create incompatible one-off behavior systems.
7. Keep Devour and Chew/Bite charge systems separate. They must never share, convert, or silently award each other’s charges.
8. Inspect real identifiers before coding. Never create or reference a guessed Master Bible filename, MenuFX filename, Godot file, Unity file, API, or dependency.
9. Keep uncertainty durable: record it in `Decisions and blockers` and add human checks to `Verification Queue`.
10. Do not claim human playtest or visual verification without recorded human evidence.
11. Build and lint are required evidence for implementation changes; a documentation-only change still receives a baseline build/lint smoke check before completion.
12. Use normal commits and pushes only. Never force-push or rewrite history.

## Confirmed current codebase observations

- `lib/game/config.ts` is the central tunables module and labels the current numeric tuning as proposed/untested.
- `lib/game/engine.ts`, `lib/game/types.ts`, and `lib/game/self-test.ts` contain Stage 2-labelled Devour/Bloodlust logic in addition to Stage 1 systems.
- `lib/game/arena.ts`, `lib/game/cover.ts`, `lib/game/engine.ts`, and `lib/game/renderer.ts` contain Stage 3-labelled Smart Cover/grapple/rubble paths.
- The current source comments and existing implementation are not sufficient evidence that Stage 2 or Stage 3 is approved for the current slice.
- The Stage 1 brief defines Bulwark, Toxic Causeway, five authored waves, Chew, Astral Blade, dash rules, HUD/debug/self-test requirements, and proposed/untested numeric values.

## Explicitly open Director decisions

These items must remain `NEEDS_REVIEW`; autonomous work may document or build reversible scaffolding around them, but must not silently decide them:

| Decision | Why it blocks or constrains implementation | Current treatment |
|---|---|---|
| Agent Orange speed | Existing decision log records conflicting medium/slow speed descriptions and it affects encounter pacing | `NEEDS_REVIEW`; do not choose a value |
| Toxic Causeway coordinate extent | Arena extent and occupied structure geometry are not fully recorded | `NEEDS_REVIEW`; existing 4000 × 3000 values remain proposed/untested |
| Structure sizes and exact geometry | Clearance and route validation need concrete dimensions | `NEEDS_REVIEW`; no guessed dimensions |
| Dash-through-rubble behavior | Affects movement, cover, and encounter design | `NEEDS_REVIEW`; do not change current behavior solely from this document |
| Devour failure handling | The source has a Devour system, but the approved failure/interruption rules are not established in the recovered canon | `NEEDS_REVIEW`; preserve separation from Chew |
| Master Bible document and code registry | No authoritative registry is present in the live repository | `NEEDS_REVIEW`; treat unknown identifiers as unknown |
| Full R1–R7 definitions | Labels are referenced by the chain but definitions were not found | `NEEDS_REVIEW`; do not infer |
| MenuFX harness identity | No live MenuFX harness was found | `NEEDS_REVIEW`; do not invent a path |
| Godot and Unity artifact identity | No live Godot or Unity project was found | `NEEDS_REVIEW`; do not treat archive contents as live targets |
| Stage 1 brief approval | Brief exists, but no Director approval record was found in the repository | `NEEDS_REVIEW`; numeric values remain proposed/untested |

## Implementation gate

No implementation may contradict locked canon or fill an open gap by guessing. Before a prompt expands gameplay scope, the agent must:

- read this file and the current Decisions/Verification Queue state;
- inspect the actual source identifiers involved;
- keep work inside the active vertical slice and Mission 5 cap;
- use the existing configuration and systems rather than introducing speculative dependencies;
- record any reversible assumption and add a human check; and
- stop only for a true hard stop, while marking canon questions `NEEDS_REVIEW` and continuing when safe.

## P002 verification evidence

- P001 produced `FILE_MAP.md`, which records the absence of the Master Bible registry, live MenuFX harness, Godot project, Unity project, and human playtest evidence.
- Existing repository baseline: `npm run build` passes; `npm run lint` passes with warnings only.
- No gameplay code was changed by P002; this document is a guardrail artifact pending Director review.
