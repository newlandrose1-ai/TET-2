# Core hazard implementation registry

**Prompt:** P024 — Core hazards  
**Date:** 2026-12-10  
**Status:** `NEEDS_REVIEW` — pure barrel and acid-rain contracts are implemented and tested; runtime authored-mission integration and human feel review remain open.

## Executive decision

The verified repository already has acid pools and shared explosive cover behavior, but no verified authored barrel or acid-rain runtime route. This pass adds only the MVP hazard contracts needed by the Toxic Causeway/Missions 1–5 scope:

- explosive barrels with bounded blast and neighbor chaining;
- acid-rain cells that travel/drift and expire;
- isolated tuning constants so open damage, duration, area, chain, and drift questions can be tuned later.

The presentation rule is intentionally unstable: acid rain uses phase-varying drift rather than a neat straight path, and barrel chaining can cascade through nearby armed barrels. No tornado, meteors, or lightning were added.

## Open tuning boundary

`CORE_HAZARD_TUNING` is the sole location for provisional numeric values. The values are implementation defaults for deterministic tests, not canon or human-verified balance. A later pass may tune them without changing the contract surface.

No new Director decision was required because the prompt explicitly permits isolated `NEEDS_REVIEW` constants and directs the agent to continue without inventing out-of-scope hazards.

## Modified-file registry

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `lib/game/hazards.ts` | Barrel chain state, acid-rain drift/expiry, isolated tuning, and registry audit | Pure hazard contract; no current engine route mutation | 2026-12-10 | Complete for bounded contract | Validate tuning; detonate barrel once; chain armed nearby barrel only; drift acid cell; expire cell; confirm no out-of-scope hazards |
| `lib/game/self-test.ts` | Deterministic P024 hazard tests | Barrel chain, acid drift, expiry, scope guard | 2026-12-10 | Complete | `npm test`; inspect all P024 assertions; browser-only checks remain separate |
| `HAZARD_IMPLEMENTATION_REGISTRY.md` | Durable scope and integration handoff | Hazard guardrails, open tuning, human review | 2026-12-10 | Complete; runtime review open | Compare later authored integration to shared cover/AI/acid seams and this scope |

## Automated evidence plan

```bash
npm test
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run build
git diff --check
```

Expected P024 checks: one-shot barrel detonation with bounded chaining; deterministic but irregular acid drift; duration expiry; valid isolated tuning; no tornado, meteor, or lightning keys.

## Later human/browser checklist

Record `PASS`, `FAIL`, or `NOT OBSERVED` only after a real authored-mission build:

- Barrel blasts feel dangerous without making chaining perfectly predictable.
- Chain propagation is readable enough to understand after the event without becoming a neat puzzle.
- Acid rain drifts across travel routes with wild but fair presentation and does not form an accidental permanent wall.
- Acid-rain damage, area, duration, and telegraph timing are comfortable and tunable from the isolated constants.
- Toxic Causeway uses hazards without exceeding the Mission 5 cap or adding random mission deployment.
- Existing acid pools, rubble, cover destruction, and shared AI retreat behavior remain coherent.
- Devour and Chew remain separate; hazards award no unapproved charges.
- No tornado, meteor, or lightning behavior appears unless a later Director decision explicitly reopens scope.
- VFX, SFX, screen shake, and accessibility behavior remain readable and comfortable.

## Handoff

P024 is `NEEDS_REVIEW` for authored mission placement, runtime integration, damage feel, and human playtest. The pure hazard contract is safe to continue from; later integration must use real engine seams and retain the isolated tuning boundary.
