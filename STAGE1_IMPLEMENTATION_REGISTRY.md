# Stage 1 implementation registry

**Prompt:** P004 — Stage 1 Bulwark combat and mission loop  
**Date:** 2026-12-09  
**Repository:** `newlandrose1-ai/TET-2`  
**Status:** Complete for automated scope; human playtest remains open.

P004 verified the existing implementation against the repository’s real identifiers and added focused automated coverage. No absent Master Bible, MenuFX, Godot, Unity, or external API identifier was introduced.

## Modified files

| File | Purpose | Systems touched | Source of truth | Status |
|---|---|---|---|---|
| `lib/game/self-test.ts` | Adds deterministic Stage 1 regression checks | Arcade WASD movement, standard dash, long dash, Astral Blade tether/prime/detonation, Toxic Causeway wave transition | Full source is the tracked file at `lib/game/self-test.ts`; tests call exported `createInitialState`, `createEnemy`, and `update` | Complete |
| `STAGE1_IMPLEMENTATION_REGISTRY.md` | Records the P004 file registry and verification evidence | Chain auditability and handoff | This tracked document | Complete |

## Existing Stage 1 source verified

The implementation remains in the project’s existing modules. `lib/game/config.ts` owns tunables and bindings. `lib/game/engine.ts` owns movement, combat, damage, blade state, armour conversion, wave state, spawn markers, victory/death, and restart behavior. `lib/game/arena.ts` owns Toxic Causeway spatial data. `lib/game/input.ts` owns browser input. `lib/game/renderer.ts` owns HUD and feedback. `lib/game/self-test.ts` is the automated evidence entry point. `scripts/baseline-smoke.ts` is the project-native command wrapper.

## Verification checks

1. Run `npm test`; all headless self-tests must pass and only DOM-dependent checks may be skipped in Node.
2. Run `npm run build`; the production build must exit 0.
3. Run `npm run lint`; lint must exit 0, with existing warnings recorded rather than promoted to a hard stop.
4. Run `npm run start -- -p 3100` and check `/` plus `/api/stats` for HTTP 200 responses.
5. Open `/?selftest` in a real browser and record the existing DOM-dependent context-menu and mouseup/blur checks; this remains in Verification Queue item V-002 and is not claimed here.

## Scope and handoff

The implementation stays within the Stage 1 brief and the Mission 5 planning cap. Existing Stage 2/Stage 3-labelled code was not expanded by this prompt. The next prompt is P005.
