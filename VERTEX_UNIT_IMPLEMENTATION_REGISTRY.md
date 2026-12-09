# Vertex unit implementation registry

**Prompt:** P023 — Vertex faction units  
**Date:** 2026-12-10  
**Status:** `NEEDS_REVIEW` — pure locked-unit contracts are implemented and tested; runtime enemy integration and human combat review remain open.

## Executive decision

The verified repository does not contain a Vertex enemy union or a verified faction spawn route. This pass adds a pure, reversible registry for the five locked MVP unit concepts without inventing engine types, numeric stats, sprites, or an integration route.

The registry covers:

- **Drone:** support fire and explicitly non-dash-killable.
- **Saw Unit:** pair formation with one-shot split trigger state.
- **Crescent-Laser Tank:** laser can damage both cover and player.
- **Split Tank:** conditional split only after an explicit runtime condition; the condition itself is not canonized here.
- **Hunter/Assassin:** concealed, grapple-enabled, and intentionally weak to shotgun.

The OPEN mechanics “self-improves” and “copies enemy attack patterns” are not represented or implemented. They remain `NEEDS_REVIEW` and require Director approval before any future contract is added.

## Shared-system boundary

This module is a contract only. Later integration must use the existing `ai.ts`, `cover.ts`, and engine projectile/input paths. It must not create a second AI, cover-query, grapple, shotgun, or laser system.

## Reversible assumptions

- `Saw Unit` has a pair-size metadata value of two and a one-shot split marker; exact spawned-child geometry and timing remain open.
- `Split Tank` accepts only an explicit boolean condition from a later approved runtime rule; this pass does not guess whether the trigger is health, time, damage type, or encounter script.
- Crescent laser’s cover/player booleans preserve the locked damage profile without inventing damage numbers.
- Hunter concealment, grapple, and shotgun weakness are flags for later shared-system integration, not a new stealth or grapple implementation.
- Drone’s dash-kill immunity is a targeting/damage rule contract and does not mutate the current Bulwark dash code.

No boss mechanics, M6–M10 content, campaign modifiers, or new Devour/Chew resource behavior was added. Gameplay tuning remains deferred under DEC-113. No human or browser verification is claimed.

## Modified-file registry

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `lib/game/vertex.ts` | Five Vertex unit definitions, split state helpers, Drone dash immunity, and registry audit | Pure Vertex contract; no current runtime mutation | 2026-12-10 | Complete for bounded contract | Verify five IDs; verify Drone immunity; verify Saw one-shot split; verify Split Tank condition gate; verify Hunter flags |
| `lib/game/self-test.ts` | Deterministic P023 Vertex tests | Unit registry, split gates, damage/weakness profiles | 2026-12-10 | Complete | `npm test`; inspect all P023 assertions; browser-only checks remain separate |
| `VERTEX_UNIT_IMPLEMENTATION_REGISTRY.md` | Durable scope and handoff | Open-mechanic boundary, integration guardrails, human review | 2026-12-10 | Complete; runtime review open | Compare later runtime work to locked flags and shared-system APIs |

## Automated evidence plan

```bash
npm test
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run build
git diff --check
```

Expected P023 checks: five registry concepts pass; Drone cannot be dash-killed; Saw pair splitting is one-shot; Split Tank refuses an absent condition and accepts an explicit condition; Crescent and Hunter role flags pass.

## Later human/browser checklist

Record `PASS`, `FAIL`, or `NOT OBSERVED` only after a real Vertex-integrated build:

- Drone visibly survives a dash that would kill ordinary units and remains fair to counter.
- Saw Units read as a pair, split clearly, and do not duplicate indefinitely.
- Crescent-Laser Tank’s beam visibly communicates cover and player damage without hidden line-of-sight bypasses.
- Split Tank’s condition is communicated before splitting; no unexplained split occurs.
- Hunter/Assassin concealment is readable, grapple behavior is interruptible or telegraphed as designed, and shotgun weakness is consistent.
- All units use shared AI, cover, rubble, stun, grapple, and weapon feedback systems.
- No self-improvement or attack-copying behavior appears without a recorded Director decision.
- Vertex units remain within Missions 2–5 and the Mission 5 cap; no bosses are introduced.
- Devour and Chew remain separate and no unapproved charges are awarded.

## Handoff

P023 is `NEEDS_REVIEW` for runtime integration, encounter placement, VFX/SFX, balance, and human playtest. The safe locked contract is pushed and tested; the two OPEN adaptive mechanics remain deliberately unimplemented.
