# Wulf tutorial audit

**Prompt:** P018 — Wulf tutorial and audit  
**Date:** 2026-12-10  
**Repository:** `newlandrose1-ai/TET-2`  
**Status:** `NEEDS_REVIEW` — automated tutorial contract passes; runtime integration and human readability review remain open.

## Executive decision

The repository still has no verified Wulf rig-selection route, live Wulf HUD, or integrated player-loadout state. This pass therefore implements a pure tutorial progression contract tied to the provisional Wulf foundation from P017. It teaches exactly the requested six beats without introducing new mechanics or mutating the Bulwark runtime:

1. Silenced opening/snipe.
2. Pup detach and movement boost.
3. Close-quarters combat.
4. Four-piece territory deployment.
5. Magazine plus two-shell ammo management.
6. Grapple setup for Devour with zero charge generation.

The tutorial is sequential, skippable, deterministic, and auditable. It is not presented as a finished in-game UI tutorial until Wulf integration exists.

## Audit result

**Automated contract: PASS.** The tutorial exposes six ordered instructions, rejects out-of-order advancement, supports skip-to-complete, and verifies the Wulf four-zone and zero-charge invariants.

**Human/browser clarity: OPEN.** No browser, audio, or visual verification is claimed. The integrated Wulf package must run the checklist below before the tutorial is considered complete for player-facing use.

## Modified files

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `lib/game/wulfTutorial.ts` | Ordered Wulf tutorial state, instructions, skip behavior, completion, and audit helpers | Wulf tutorial contract; no current runtime HUD route | 2026-12-10 | Complete for pure contract | Create tutorial; advance six steps; reject out-of-order step; skip; audit against Wulf state |
| `lib/game/self-test.ts` | Deterministic P018 tutorial tests | Tutorial ordering, skip, Wulf safe-zone cap, zero-charge grapple invariant | 2026-12-10 | Complete | `npm test`; only documented browser checks skipped |
| `WULF_TUTORIAL_AUDIT.md` | Durable audit, limitations, and handoff | Tutorial acceptance and human review | 2026-12-10 | Complete; runtime review open | Inspect six-beat mapping; review checklist; compare later UI integration against this contract |

## Automated evidence

```bash
npm test
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run build
git diff --check
```

Expected/recorded results for this run:

- `npm test`: all deterministic regression tests pass; two existing browser-only checks remain skipped in Node.
- Core-loop smoke passes for 120 fixed ticks.
- Regular lint passes.
- SSR lint passes.
- Production build passes.
- `git diff --check` passes.

## Tutorial contract

| Step | Player lesson | Contract evidence |
|---|---|---|
| `snipe` | Open from range and relocate | Ordered first step; no new weapon or damage rule added |
| `pup` | Detach Pup for a brief boost | Uses `detachPup` and the provisional timer/multiplier constants |
| `close-quarters` | Finish at close range | Tutorial instruction only; existing combat remains authoritative |
| `territory` | Establish a safe position | Uses the four-zone cap from `lib/game/wulf.ts` |
| `ammo` | Track the magazine plus two shells | Uses the fixed shell-bonus contract from `lib/game/wulf.ts` |
| `grapple` | Set up Devour without earning a charge | Audit rejects any `grappleChargeAwarded` state |

## Human/browser playtest checklist

Record `PASS`, `FAIL`, or `NOT OBSERVED` for each item in a later integrated Wulf build:

- The tutorial opens only for Wulf and does not appear on the Bulwark default path.
- Each instruction is readable at normal canvas size and remains legible during camera motion.
- The silenced opening lesson demonstrates a distinct opening shot without implying unverified weapon stats.
- Pup detach is visually and audibly clear; the movement boost starts once and expires without a stuck state.
- Close-quarters guidance appears at the correct distance and does not override core combat input.
- Safe-zone placement visibly stops at four pieces and communicates the cap.
- Ammo HUD shows the active magazine size plus exactly two Wulf bonus shells.
- Grapple setup can lead into Devour targeting while the bite/Devour resource counters remain unchanged.
- Skip, restart, death, and victory do not leave tutorial state or input stuck.
- Audio, flashes, shake, and text remain comfortable with accessibility settings enabled.

## Deferred integration and tuning

The following are intentionally left for a later bounded Wulf integration prompt:

- rig selection/loadout entry;
- live tutorial HUD and prompt placement;
- actual silenced-shotgun firing path;
- Pup entity and movement application;
- close-quarters Wulf combat;
- deployable Smart Cover geometry and shared collision;
- shell HUD pip rendering;
- grapple momentum integration;
- audio/VFX and browser playtest evidence.

Gameplay feel and numerical tuning remain deferred under DEC-113. These omissions are recorded integration boundaries, not hidden failures or permission to invent canon.

## Handoff

P018 is `NEEDS_REVIEW` for runtime tutorial integration but passes its automated contract gate. Do not begin Ace work based on human-verification claims; continue with the next bounded workbook prompt while carrying this audit and its checklist forward.
