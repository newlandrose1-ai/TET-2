# Stage 2 implementation registry

**Prompt:** P006 — Stage 2 Devour, resources, and feedback  
**Date:** 2026-12-09  
**Repository:** `newlandrose1-ai/TET-2`  
**Status:** Automated scope implemented and audited; human playtest remains open.

P006 was audited against the tracked repository. The Stage 2 feature foundation already existed in the real game modules. This pass added focused evidence for the missing point-blank cannon critical path and registered the Stage 2 implementation surface. No absent canon, filename, API, dependency, or human verification was introduced.

## Modified files

| File | Purpose | Systems touched | Date | Status |
|---|---|---|---|---|
| `lib/game/self-test.ts` | Adds a deterministic point-blank cannon critical-kill test | Cannon projectile collision, critical multiplier, Bloodlust conversion, separate Devour/Chew pools | 2026-12-09 | Complete |
| `STAGE2_IMPLEMENTATION_REGISTRY.md` | Records P006 source inventory and evidence contract | Chain auditability and handoff | 2026-12-09 | Complete |

## Existing Stage 2 source inventory

`lib/game/config.ts` owns the proposed Stage 2 tunables and bindings. `lib/game/types.ts` owns separate `devourCharges`, `bloodlust`, `biteCharges`, Devour state, target scale, shotgun shells, and Stage 2 statistics. `lib/game/engine.ts` owns Bloodlust conversion, critical and shotgun kill hooks, Tier 2 eligibility, target painting and cycling, lock timing, lunge, bite progression, invulnerability, rewards, camera zoom, and feedback. `lib/game/input.ts` owns hold-E targeting, cycling, focus clearing, and accessibility input. `lib/game/renderer.ts` owns the Bloodlust meter, separate charge displays, paint ring, bite visuals, ready tell, reticle, cooldowns, and feedback toggles. `lib/game/DevourLungeVfx.ts` owns the existing Devour canvas helpers.

## Verification checks

1. Run `npm test`; all headless self-tests must pass, including the point-blank cannon critical-kill Bloodlust test. Only the two existing DOM-dependent checks may be skipped in Node.
2. Run `npm run build`; the production build must exit 0.
3. Run `npm run lint`; lint must exit with zero warnings and zero errors.
4. Run the SSR lint command `npx eslint --no-config-lookup -c eslint.ssr.config.mjs .`; it must pass.
5. Start the app with `npm run start -- -p 3100` and check `/` plus `/api/stats` for HTTP 200 responses.

## Scope and human gate

The pass stays inside P006 and the Mission 5 planning cap. It does not add Wulf, Ace, bosses, hazards, later missions, or a new dependency. Devour charges remain separate from Chew charges. V-001, V-002, and V-003 remain open. A human/browser playtest is still required and is not claimed by this registry.

## Handoff

The next prompt is P007. P007 should inspect this registry and the current source before making any new Stage 2 or later-scope change.
