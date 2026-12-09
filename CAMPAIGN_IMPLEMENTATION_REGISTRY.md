# Campaign implementation registry

**Prompt:** P021 — Campaign foundation — Missions 1–5  
**Date:** 2026-12-10  
**Status:** `NEEDS_REVIEW` — pure campaign progression contract is implemented and tested; runtime mission routing and human playtest remain open.

## Executive decision

The repository has a verified Bulwark wave loop but no verified campaign-selection, mission-loading, or multi-arena runtime route. This pass adds a pure, reversible campaign foundation rather than mutating the current route or inventing absent scene APIs.

The contract is fixed to five named deployments:

1. M1 **Toxic Causeway** — wave-based.
2. M2 **The Pit** — hunted, fixed-count clear.
3. M3 **No Man's Land** — wave-based.
4. M4 **Aircraft Carrier** — King of the Hill with Vertex entry.
5. M5 **Super Collider** — hunted.

No M6–M10, zone bosses, New Game+, random deployment, or campaign modifiers were added.

## Reversible assumptions

- Each mission has a stable arena identifier, but arena geometry is not claimed to exist until a later runtime integration pass.
- Wave defaults use the current five-wave verified loop as the deterministic contract target for M1 and M3.
- Hunted defaults are fixed contract targets for automated state tests, not canon balance claims: M2 uses 8 and M5 uses 10.
- M4 requires explicit Vertex entry before its fixed hold objective can complete. The pure contract models the gate; it does not invent Vertex geometry or HUD behavior.
- `recordCampaignClear` represents one completed wave or hunted target depending on mission mode; actual enemy accounting remains a later seam integration task.

These are reversible implementation defaults and remain subject to later gameplay tuning under DEC-113.

## Modified-file registry

| File | Purpose | Systems touched | Date | Status | Verification checks |
|---|---|---|---|---|---|
| `lib/game/campaign.ts` | Fixed Missions 1–5 definitions, state machine, objective progression, failure, completion, handoff, and registry audit | Pure campaign contract; no runtime route mutation | 2026-12-10 | Complete for bounded contract | Verify five IDs/order; verify unique arenas; progress wave/hunted objectives; enforce Vertex gate; preserve failure; enforce Mission 5 cap |
| `lib/game/self-test.ts` | Deterministic P021 campaign tests | Mission registry, progression, M4 Vertex gate, terminal failure | 2026-12-10 | Complete | `npm test`; inspect all P021 assertions; browser-only checks remain separate |
| `CAMPAIGN_IMPLEMENTATION_REGISTRY.md` | Durable scope and integration handoff | Campaign guardrails, assumptions, and human review | 2026-12-10 | Complete; runtime review open | Compare later route/arena integration to named definitions and cap |

## Automated evidence plan

```bash
npm test
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run build
git diff --check
```

The expected evidence is the existing deterministic suite plus four P021 checks: registry integrity, wave/hunted progression, M4 Vertex gating, and terminal failure. No human verification is claimed by this document.

## Later integration checklist

Record `PASS`, `FAIL`, or `NOT OBSERVED` only after a real integrated build is available:

- Fixed mission selection always resolves to the named deployment and never randomizes mission identity.
- Each mission loads its own authored arena geometry and does not silently reuse another mission's arena.
- M1 and M3 show readable wave warnings, active-wave state, and completion.
- M2 and M5 clear exactly the authored fixed hunted count and do not end early from an unrelated wave counter.
- M4 communicates Vertex entry and King-of-the-Hill progress clearly.
- Player destruction enters a recoverable mission-failure state; completion cannot occur after failure.
- Restart resets mission state, progress, Vertex gate, and failure reason.
- The route contains no M6–M10, zone boss, New Game+, or campaign modifier entry.
- Existing Devour/Chew resource separation and current Bulwark combat behavior remain unchanged.

## Handoff

P021 is `NEEDS_REVIEW` for runtime route, authored arenas, HUD clarity, and human playtest. The pure state contract is safe to continue from; later work must integrate real seams before claiming the campaign is playable. Mission 5 remains the implementation cap.
