# Ace tutorial audit

**Prompt:** P020 — Ace tutorial and audit  
**Date:** 2026-12-10  
**Repository:** `newlandrose1-ai/TET-2`  
**Status:** `NEEDS_REVIEW` — automated tutorial contract passes; runtime integration and human clarity review remain open.

## Executive decision

The repository has no verified Ace rig-selection or live loadout HUD route. This pass implements a pure, sequential, skippable tutorial contract tied to `lib/game/ace.ts`. It teaches Ace's requested loop without changing Bulwark behavior or introducing new mechanics:

1. Suppress with the shotgun role.
2. Maintain pressure with precise cannon hits.
3. Destroy the opening.
4. Switch armaments deliberately.
5. Use one bounded Molotov to shape territory.

The tutorial audit checks order, skip behavior, weapon-state validity, and the one-active-Molotov bound. It is not represented as a finished in-game UI tutorial until Ace runtime integration exists.

## Audit result

**Automated contract: PASS.** The tutorial exposes five ordered lessons, rejects out-of-order advancement, supports skip-to-complete, and validates the Ace combat foundation's bounded state.

**Human/browser clarity: OPEN.** No browser, audio, or visual verification is claimed. The integrated Ace package must run the checklist below before campaign work treats this tutorial as player-ready.

## Modified files

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `lib/game/aceTutorial.ts` | Ordered Ace tutorial state, instructions, skip behavior, completion, and audit helpers | Ace tutorial contract; no current runtime HUD route | 2026-12-10 | Complete for pure contract | Create tutorial; advance five steps; reject out-of-order step; skip; audit against Ace state |
| `lib/game/self-test.ts` | Deterministic P020 tutorial tests | Tutorial ordering, skip, armament validity, Molotov bound | 2026-12-10 | Complete | `npm test`; only documented browser checks skipped |
| `ACE_TUTORIAL_AUDIT.md` | Durable audit, limitations, and handoff | Tutorial acceptance and human review | 2026-12-10 | Complete; runtime review open | Inspect loop mapping; review checklist; compare later UI integration against this contract |

## Automated evidence

```bash
npm test
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run build
git diff --check
```

The run must show all deterministic tests passing, the two existing browser-only tests skipped only in Node, core-loop smoke passing, lint/SSR lint/build passing, and no whitespace errors.

## Tutorial contract

| Step | Player lesson | Contract evidence |
|---|---|---|
| `suppress` | Use shotgun space control | Ace shotgun remains cone-based with falloff, armour stripping, and Smart Cover capability |
| `maintain` | Use cannon precision | Ace cannon remains direct-hit-only tactical fire |
| `destroy` | Finish the opening | Tutorial sequencing only; no new damage or enemy rule is invented |
| `switch` | Change armament deliberately | Uses the explicit Ace armament state toggle |
| `molotov` | Shape territory | Uses the bounded one-active Molotov state |

## Human/browser playtest checklist

Record `PASS`, `FAIL`, or `NOT OBSERVED` in a later integrated Ace build:

- The tutorial opens only for Ace and does not appear on the Bulwark default path.
- Suppress, maintain, and destroy are visually and audibly distinct.
- Cannon instructions communicate precision/direct-hit behavior without suggesting splash damage.
- Shotgun instructions communicate cone/falloff behavior and its armour/Smart Cover roles.
- Armament switching is readable, immediate, and does not duplicate or lose ammunition.
- Molotov placement is clear, bounded, and does not stack beyond the intended limit.
- The tutorial explains controls without interrupting core combat or changing Devour/Chew resource separation.
- Skip, restart, death, and victory do not leave tutorial state or input stuck.
- Text, audio, flashes, and shake remain comfortable with accessibility settings enabled.
- The suppress → maintain → destroy loop is understandable and produces useful later tuning observations.

## Deferred integration and tuning

The following remain later bounded work:

- Ace rig selection/loadout entry;
- live tutorial HUD and prompt placement;
- real weapon switching and shared projectile/cover hooks;
- Molotov visual/audio/hazard integration;
- enemy response and mission placement;
- browser/audio playtest evidence.

Gameplay feel and numerical tuning remain deferred under DEC-113. These omissions are explicit integration boundaries, not hidden failures or permission to invent campaign canon.

## Handoff

P020 is `NEEDS_REVIEW` for runtime tutorial integration and human playtest. The pure tutorial contract is safe to continue from; campaign expansion remains a later bounded workbook package after this automated audit is recorded.
