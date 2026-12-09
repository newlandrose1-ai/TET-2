# HVT implementation registry

**Prompt:** P022 — HVTs: Auger, Airship, Vertex HVT, Achron  
**Date:** 2026-12-10  
**Status:** `NEEDS_REVIEW` — pure HVT encounter contracts are implemented and tested; runtime enemy integration and human encounter review remain open.

## Executive decision

The verified repository has four ordinary enemy types and shared Stage 3/4 cover and AI services, but no approved HVT enemy union or runtime HVT spawn route. This pass adds pure HVT encounter contracts and role mapping without inventing a new engine enemy type or duplicating the shared behavior systems.

The locked concepts are represented as follows:

- **Auger:** low armour, high speed, high firepower; shotgun-and-dash glass-cannon role.
- **Airship:** high armour, low speed, high firepower; rocket-firing blimp role.
- **Vertex HVT:** medium armour, high speed, high firepower; upgraded Crescent-Laser Tank role.
- **Achron:** low armour, high speed, high firepower; exactly three Vertex laser-saw units.

These are HVTs, not bosses. No boss health model, boss phase, boss arena, or boss reward was added.

## Shared-system boundary

`lib/game/hvt.ts` records the existing services used by a later integration:

- AI decision: `chooseEnemyAiState` from `lib/game/ai.ts`.
- Cover queries: `liveSmartCover`, `blocksCannonLine`, and `isRigActivelyUsingCover` from `lib/game/cover.ts`.

`resolveHvtIntent` only maps an existing shared AI result to an encounter role. Movement, line-of-sight, cover destruction, projectile spawning, damage, and rendering remain owned by the existing engine, AI, cover, and renderer systems.

## Reversible assumptions

- HVT IDs and role metadata are contract identifiers; they are not added to the verified `EnemyType` union.
- Auger's dash-dodge, Airship rockets, Vertex Crescent-Laser, and Achron laser-saw are intent labels until real projectile and VFX seams are approved.
- Armour/speed/firepower profiles are relative locked concepts, not numeric balance values.
- Achron's trio count is fixed at three by the prompt.
- Encounter defeat state is a small pure list contract and does not award Devour/Chew charges or change mission progression by itself.

Gameplay tuning remains deferred under DEC-113. No human or browser verification is claimed.

## Modified-file registry

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `lib/game/hvt.ts` | Four HVT definitions, Achron trio creation, shared-AI intent mapping, defeat/completion helpers, registry audit | Pure HVT contract; shared-system metadata only | 2026-12-10 | Complete for bounded contract | Verify four profiles; verify Achron count three; map shared AI states; defeat all units; audit registry |
| `lib/game/self-test.ts` | Deterministic P022 HVT tests | HVT profiles, trio completion, shared intent mapping | 2026-12-10 | Complete | `npm test`; inspect all P022 assertions; browser-only checks remain separate |
| `HVT_IMPLEMENTATION_REGISTRY.md` | Durable scope and integration handoff | HVT guardrails, shared-system boundary, human review | 2026-12-10 | Complete; runtime review open | Compare future integration against role concepts and shared AI/cover APIs |

## Automated evidence plan

```bash
npm test
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run build
git diff --check
```

Expected P022 checks: four role profiles pass; Achron deploys three units and completes only after all are defeated; shared AI results map to HVT intent without a second AI/cover implementation.

## Later human/browser checklist

Record `PASS`, `FAIL`, or `NOT OBSERVED` only after a real HVT-integrated build:

- Auger reads as a fast, fragile shotgun threat and its dash-dodge is telegraphed and avoidable.
- Airship reads as slow and armoured while its rockets are high-impact, readable, and cover-aware.
- Vertex HVT reads as a fast upgraded Crescent-Laser Tank with medium survivability.
- Achron presents as exactly three coordinated laser-saw units, not a boss or one oversized health bar.
- All HVTs respect shared LOS, cover, rubble, stun, and AI state behavior.
- HVT weapons do not silently bypass Smart Cover or duplicate cover queries.
- HVT defeat does not merge Devour and Chew resources or award unapproved charges.
- Mission 2–5 encounters use fixed authored placement and remain within the Mission 5 cap.
- Audio, VFX, warning telegraphs, and accessibility settings make each HVT role distinguishable.

## Handoff

P022 is `NEEDS_REVIEW` for runtime enemy integration, authored placement, weapon feedback, and human encounter playtest. The pure contracts are safe to continue from; later work must add real engine seams only after re-inspecting the verified enemy and shared-system APIs.
