# Wulf implementation registry

**Prompt:** P017 — Wulf: stealth, momentum, and territory  
**Date:** 2026-12-10  
**Repository:** `newlandrose1-ai/TET-2`  
**Status:** `NEEDS_REVIEW` — provisional contract foundation is implemented and tested; full rig integration and human playtest remain later bounded work.

## Executive decision

Wulf is not present in the verified live `EnemyType` union and the repository has no existing rig-selection state. To keep the chain moving without fabricating a complete canon implementation, this pass adds a **pure, reversible Wulf foundation contract** rather than changing the current Bulwark runtime or inventing Wulf combat stats, sprite identity, or mission placement.

The foundation records the locked behavior requested by P017:

- a one-time Pup detach with a short movement-boost window;
- a fixed `+2` shotgun-shell bonus calculated from the active magazine size;
- four bounded deployable safe-zone records;
- grapple setup may enable a future Devour target opportunity but never awards a charge.

The requested long-range silenced-shotgun opening and close-quarters combat remain integration work. They are not silently mapped onto Bulwark's current cannon/shotgun loop.

## Assumptions recorded for later tuning

1. **Pup boost duration:** provisional `0.8s`.
2. **Pup boost multiplier:** provisional `1.35×`; this changes no current Bulwark movement.
3. **Safe-zone representation:** four bounded records with coordinates and active state; cover geometry, collision, shelter rules, and rendering await the rig integration package.
4. **Shell bonus:** `magazineSize + 2`, with the bonus tracked separately as `2`; no current global shotgun magazine is changed.
5. **Grapple/Devour interaction:** setup is a boolean handoff marker only; it cannot award bite or Devour charges.
6. **Canon boundary:** no Wulf enemy type, health, tier, AI row, sprite, mission spawn, or player-selection route was invented.

These choices are reversible and are intentionally suitable for later gameplay tuning under DEC-113.

## Modified files

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `lib/game/wulf.ts` | Pure Wulf state and contract helpers for Pup, shells, safe zones, and grapple setup | Wulf foundation; no current runtime player/enemy state | 2026-12-10 | Complete for provisional foundation | Create state; detach Pup twice; tick boost expiry; grant shell bonus; fill four safe zones; reject fifth; verify grapple setup has no charge |
| `lib/game/self-test.ts` | Three deterministic P017 regression tests | Wulf contract invariants and existing self-test harness | 2026-12-10 | Complete | `npm test`; only documented browser checks skipped |
| `WULF_IMPLEMENTATION_REGISTRY.md` | Durable scope, assumptions, and handoff | Canon boundary, later integration planning, human review | 2026-12-10 | Complete; review open | Inspect assumption list; follow playtest checklist; compare later integration against locked loop |

## Automated evidence

Commands run from the repository root:

```bash
npm test
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run build
git diff --check
```

Results:

- `npm test`: **65/65** deterministic regression tests passed.
- Browser-only self-tests: **2 skipped** in Node; no browser verification claimed.
- Core-loop smoke: **PASS**, 120 fixed ticks.
- Regular lint: **PASS**.
- SSR lint: **PASS**.
- Production build: **PASS**.
- `git diff --check`: **PASS**.

## Deferred integration package

A later bounded Wulf integration prompt should use this registry and real repository seams to add, only after the canon contract is approved:

1. rig-selection or loadout entry without breaking Bulwark's default path;
2. silenced opening-shot state and distinct audio/visual feedback;
3. Pup entity/sidecar detach and actual movement momentum application;
4. deployable four-piece Smart Cover safe zone using shared cover queries;
5. shell HUD pips that scale from the active magazine size;
6. close-quarters combat and grapple momentum integration;
7. Devour targeting setup with an explicit zero-charge path;
8. renderer/audio coverage and browser playtest checklist.

## Human/browser playtest checklist

This pass does not claim any of the following. A later integrated build should record `PASS`, `FAIL`, or `NOT OBSERVED` for each item:

- Wulf can be selected or entered without changing Bulwark's default controls.
- The silenced opening shot is audibly and visually distinct from cannon and shotgun fire.
- Pup detach happens once, communicates its boost, and the boost expires comfortably.
- Close-quarters combat has readable range and feedback.
- Four safe-zone pieces are visible, bounded, and interact with shared cover rules.
- Shell HUD pips scale correctly for the magazine size plus two bonus shells.
- Grapple momentum can set up Devour targeting without generating a charge.
- Wulf's movement, audio, VFX, and accessibility settings are comfortable at normal zoom.

## Handoff

P017 is recorded as `NEEDS_REVIEW`, not complete. The safe foundation is pushed and tested; the next prompt may continue with another independent MVP package or a bounded Wulf integration package. No human/browser verification, final Wulf canon approval, or Bulwark gameplay change is claimed.
