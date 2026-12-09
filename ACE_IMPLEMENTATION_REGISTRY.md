# Ace implementation registry

**Prompt:** P019 — Ace: firepower and control  
**Date:** 2026-12-10  
**Repository:** `newlandrose1-ai/TET-2`  
**Status:** `NEEDS_REVIEW` — provisional combat contract is implemented and tested; runtime rig integration and human playtest remain open.

## Executive decision

The live repository has no verified Ace rig-selection/loadout route. This pass therefore adds a pure, reversible Ace foundation rather than mutating Bulwark's current runtime or inventing an Ace sprite, health model, mission roster, or menu destination.

The contract preserves the requested weapon-role rules:

- **Cannon:** tactical mid-range precision; direct hits only; no cone/splash behavior.
- **Shotgun:** cone-based, range falloff, armour stripping, and Smart Cover destruction capability.
- **Molotov:** bounded active placement state with one active instance at a time until resolved.
- **Loop:** `suppress → maintain → destroy`, with explicit pressure/hold/break transitions.

No Echo, Tracker, Apex, bosses, later missions, or unverified hazards were added.

## Reversible assumptions

1. Shotgun cone is provisionally 50 degrees total, matching the existing verified shotgun role configuration.
2. Shotgun falloff uses the existing 0.35 minimum multiplier shape over the supplied range.
3. One active Molotov is used as a conservative bound until an approved Ace hazard contract exists.
4. `pressure` resets the loop to suppress, `hold` advances suppress to maintain, and `break` advances to destroy.
5. The module is a contract foundation; actual Ace switching, projectiles, armour damage, Smart Cover hooks, audio, VFX, and HUD integration remain later work.

These decisions are reversible and follow DEC-113's deferred gameplay-tuning policy.

## Modified files

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `lib/game/ace.ts` | Pure Ace armament, Molotov, and loop-state helpers | Ace combat foundation; no current Bulwark runtime mutation | 2026-12-10 | Complete for provisional contract | Switch armaments; reject indirect cannon hit; verify shotgun falloff/roles; enforce Molotov cap; advance loop |
| `lib/game/self-test.ts` | Deterministic P019 tests | Ace weapon-role invariants, Molotov bound, loop progression | 2026-12-10 | Complete | `npm test`; only documented browser checks skipped |
| `ACE_IMPLEMENTATION_REGISTRY.md` | Durable scope, assumptions, and playtest handoff | Ace canon boundary and later integration planning | 2026-12-10 | Complete; review open | Inspect role mapping; review checklist; compare later integration to current cannon/shotgun services |

## Automated evidence

```bash
npm test
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run build
git diff --check
```

The run must show all deterministic tests passing, the two existing browser-only tests skipped only in Node, core-loop smoke passing, lint/SSR lint/build passing, and no whitespace errors.

## Human/browser playtest checklist

Record `PASS`, `FAIL`, or `NOT OBSERVED` in a later integrated Ace build:

- Ace can be selected without changing Bulwark's default path or controls.
- Switching between twin armaments is immediate, readable, and never duplicates or loses ammo.
- Cannon reads as precise direct-hit fire and never behaves like a cone or splash weapon.
- Shotgun reads as a cone with falloff, strips armour consistently, and destroys Smart Cover through the shared cover service.
- Molotov placement is readable, bounded, and does not create an unbounded hazard stack.
- Suppress → maintain → destroy is understandable from audio, VFX, HUD, and enemy response.
- Existing Devour/Chew resources remain separate and unchanged.
- Accessibility settings make flashes, shake, and audio comfortable.
- Ace's loop is fun and balanced enough to record later tuning observations without changing locked weapon roles.

## Handoff

P019 is `NEEDS_REVIEW` for runtime integration and human playtest. The pure contract is safe to continue from; a later bounded package should connect it to real player/loadout seams only after inspecting those seams again. Gameplay tuning remains deferred under DEC-113.
