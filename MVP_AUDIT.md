# TET-2 MVP acceptance audit

**Prompt:** P029 — MVP audit — full acceptance review
**Date:** 2026-12-10
**Repository:** `newlandrose1-ai/TET-2`
**Audit mode:** Static source inspection and automated validation. No human or browser playtest is claimed.

## Acceptance decision

**MVP status: NOT COMPLETE / NEEDS_REVIEW.** The repository has a verified, playable Bulwark canvas runtime and a set of deterministic contracts for the wider MVP envelope. It does not have verified runtime routes for three rigs, mission selection, authored Missions 1–5, the expanded enemy roster, or save continuity. The acceptance gate therefore fails until Director decisions and human playtest evidence are recorded.

The audit preserves the current runtime rather than inventing missing APIs, routes, geometry, enemy spawns, MenuFX, or save schemas.

## Vibe Check score

| Dimension | Score | Finding |
| --- | ---: | --- |
| Flow | 2/2 | The live engine has entry, wave, breather, active, victory, death, restart, movement, combat, and fixed-step progression. The current Bulwark loop is covered by deterministic smoke and regression checks. Browser pacing is not observed. |
| Soul | 1/2 | Bulwark combat, Astral Blade, dash, shotgun, Chew, Devour, armour, audio hooks, impact feedback, and camera zoom are represented. Feel, comfort, and balance remain untested in a human session. |
| Art | 2/2 | The industrial renderer, tank differentiation, HUD, hazards, muzzle/projectile feedback, shell/round ejection, and Devour presentation are present in the live presentation code. Runtime readability at normal play speed remains a browser check. |
| Anchor Match | 0/2 | The repository lacks the verified authored encounter data needed to prove the full Master Bible match. Agent Orange, exact Toxic Causeway route/geometry, three runtime rigs, and expanded mission roster integration are not source-grounded. |
| Clarity | 1/2 | Input bindings, wave states, victory/death, separate Devour/Chew pools, and contract registries are explicit. End-to-end menu, mission, HUD, input, audio, and target readability have not been observed in a browser. |
| Handover State | 2/2 | Scope, integration boundaries, registries, test evidence, open decisions, and human verification items are durable in the repository and workbook. |

**Total: 8/12.** The required minimum is 10/12. Flow passes, but Anchor Match is 0, so the MVP gate resets to review.

## Findings by acceptance area

### Locked rules and guardrails

The Mission 5 planning cap is preserved in `MVP_SCOPE.md`, `lib/game/campaign.ts`, and the integration audit. Devour charges and Chew/Bite charges remain separate in the live engine and renderer. The existing fixed-step loop and normal push-only Git policy are preserved. No new dependency or speculative runtime route was added by this audit.

### Missions 1–5

`lib/game/campaign.ts` provides a five-entry mission contract for M1 through M5. The contract records objectives and progression rules, including Vertex entry for M4. There is no verified authored layout, spawn registry, mission-selection route, or cross-mission runtime shell in the current application. The five mission contracts are evidence modules, not proof of five playable missions.

### Rigs and tutorials

`lib/game/wulf.ts`, `lib/game/ace.ts`, `lib/game/wulfTutorial.ts`, and `lib/game/aceTutorial.ts` provide deterministic foundations. The live canvas entry remains the Bulwark runtime. No verified rig-selection route or separate Wulf/Ace playable runtime was found, so the three-rig acceptance requirement is open.

### HVTs, Foundry, and Vertex

`lib/game/hvt.ts` and `lib/game/vertex.ts` define role and capability contracts. The verified live enemy union remains `grunt`, `swarmer`, `lancer`, and `bastion`. No verified runtime spawn or enemy-union expansion exists for the contract-only units and HVTs. The audit does not promote those contracts into live encounters.

### Shared cover AI and hazards

Smart Cover, grapple, rubble, breach stun, line-of-sight queries, acid, and boundary behavior have live paths in the current engine and cover modules. The authored Mission 1–5 geometry and hazard routing remain incomplete. `RUBBLE_DASH_CLEARS` and other open decisions remain review items rather than silent tuning changes.

### HUD, launch, and balance evidence

The Target Vertical HUD, launch flow, and balance lab are deterministic contracts or evidence modules. The live renderer still owns the existing HUD and smart-reticle presentation. A browser session is required to establish that the intended HUD contract, launch sequence, audio/visual beats, and balance behavior are reachable and readable together.

## Defects and risks

1. The full Master Bible and its code registry are not present in the repository, so exact canonical comparison is unavailable.
2. Agent Orange and exact Toxic Causeway route/geometry data remain unresolved.
3. Wulf and Ace do not have verified runtime rig-selection and gameplay routes.
4. Missions 2–5 do not have verified playable authored geometry and encounter integration.
5. Contract-only Vertex units and HVTs are not connected to the live enemy spawn union.
6. Launch/menu, Target Vertical HUD, and balance-lab contracts are not proven reachable from the live app route.
7. Save continuity remains deferred and session-local behavior is the only verified persistence boundary.
8. Human/browser/audio evidence is open for V-004 through V-007 and the end-to-end MVP checklist.

These are acceptance gaps, not permission to invent missing canon. Independent safe work may continue while the gaps remain durable.

## Automated evidence

The bounded run must record the following commands and results:

```text
npm test
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run build
git diff --check
```

The deterministic test suite must pass. The documented browser-only checks may remain skipped in Node. Regular lint, SSR lint, production build, and whitespace checks must pass. A production HTTP smoke is recommended for the human handoff but does not close browser-only acceptance items.

## Human and Director playtest plan

A human reviewer should start a fresh production browser session with audio enabled and record PASS, FAIL, or NOT OBSERVED for each item:

1. Canvas startup has no console or runtime errors.
2. Bulwark movement, standard dash, long dash, cannon, shotgun, melee, and Astral Blade are responsive and distinct.
3. Entry, wave warning, active wave, breather, final wave, victory, death, and restart are readable.
4. Devour requires a valid Tier-2 target and a Devour charge. Chew remains a separate action and resource.
5. Devour lock, target impact, bite count, chomp mix, and zoom punch are readable and comfortable.
6. Cover, grapple, rubble, breach stun, acid, gullet boundary, enemy fire, LOS movement, and projectile feedback behave clearly.
7. Industrial palette, wayfinding, hazard warnings, cover highlights, muzzle feedback, shell/round ejection, and projectile cores remain readable at play speed.
8. The reviewer confirms which of the three rigs and Missions 1–5 are actually reachable, rather than inferring reachability from pure contracts.

Director review must also resolve or explicitly carry forward the open canon decisions and assign owners before the MVP can pass.

## Explicit out-of-scope items

This audit does not add Missions 6–10, New Game+, unapproved bosses, guessed enemy archetypes, guessed geometry, new menu destinations, a save schema, a Godot or Unity runtime, a MenuFX harness, or a replacement gameplay architecture. It does not claim Director approval, browser verification, audio verification, or playtest evidence.

## Modified-file registry

| File | Purpose | Systems touched | Date | Status | Full source | Verification checks |
| --- | --- | --- | --- | --- | --- | --- |
| `MVP_AUDIT.md` | Records the P029 acceptance score, findings, defects, risks, evidence commands, human-playtest plan, and out-of-scope boundary | MVP acceptance, release handoff, durable review state | 2026-12-10 | Complete for static and automated scope; Director and human review open | This tracked file | Inspect score against source; run `npm test`; run `npm run lint`; run SSR lint; run `npm run build`; run `git diff --check` |

## Handoff

P029 is **NEEDS_REVIEW**. The explicit next prompt is P030. The repository is not an accepted five-Mission MVP until the open canon decisions, runtime integration gaps, Director review, and human/browser evidence are resolved or explicitly carried forward by the Director.
