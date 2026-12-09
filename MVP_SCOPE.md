# TET-2 MVP scope lock and backlog

**Prompt:** P016 — MVP scope lock and backlog  
**Date:** 2026-12-10  
**Repository:** `newlandrose1-ai/TET-2`  
**Status:** Planning package complete; Director approval and later bounded implementation prompts remain required.

## Scope decision

This MVP is limited to the content required for **Missions 1–5** and their shared launch, tutorial, combat, encounter, presentation, and balance infrastructure. Gameplay feel and balance tuning are intentionally deferred to later bounded passes; that deferral does not authorize invented canon or silent changes to locked contracts.

### In scope

- **Player foundation:** Bulwark, arcade movement, standard/long dash, cannon, shotgun, melee, Astral Blade, armour, health, death, restart, and input handling.
- **Resource and execution loop:** dash-earned bite charges, Chew, separate Bloodlust/Devour charges, Tier-2-only Devour eligibility, lock/lunge/five-bite execution, rewards, HUD, and execution feedback.
- **Arena interaction:** Toxic Causeway foundation, acid pools, gullet boundary, permanent cover, Smart Cover, grapple, rubble, breach stun, line-of-sight queries, and enemy cover behavior.
- **Mission set:** Toxic Causeway, The Pit, No Man’s Land, Aircraft Carrier, and Super Collider. Each mission must be represented by an approved encounter/layout registry before implementation changes its geometry or roster.
- **Player-facing launch flow:** title/menu flow, mission selection, tutorials for the required systems, HUD, restart, victory/death presentation, and a lightweight balance-lab entry point.
- **Mission 1–5 enemy/content envelope:** Bulwark, Wulf, Ace, approved Foundry and Vertex units for these missions, Agent Orange, Auger, Airship, Vertex HVT, and Achron only when their identifiers and canon contracts are present in the source of truth.
- **Selected hazards and presentation:** only hazards explicitly approved for Missions 1–5; existing industrial presentation, tank silhouettes, weapon feedback, and Devour/Chew feedback remain the baseline.

### Explicitly out of scope

- Missions 6–10.
- Zone bosses unless explicitly part of the approved Missions 1–5 contract; no unverified boss mechanics may be invented.
- New Game+.
- Full campaign completion beyond the five-Mission MVP envelope.
- Unapproved Workshop concepts.
- New enemy archetypes, weapons, hazards, geometry, or menu destinations inferred only from names.
- Replacing the current verified implementation merely to satisfy an unverified visual or balance expectation.

## Source-of-truth rules

1. The live TET-2 repository and approved workbook decisions are authoritative.
2. A name in the MVP prompt is a content requirement, not permission to invent stats, geometry, AI, sprites, or a behavior contract.
3. When a required canon item is missing, create a registry entry and a reversible placeholder boundary; continue with independent work rather than blocking unrelated packages.
4. Gameplay feel, accessibility, and numerical balance are tunable defaults. Record the assumption, implement the smallest reversible version, and schedule later tuning.
5. Do not claim browser playtest, audio review, Director approval, or human verification unless it is recorded explicitly.
6. Preserve the Mission 5 cap, locked guardrails, separate Devour/Chew pools, normal push-only Git policy, and no per-frame hot-path allocation rule.

## Current verified baseline

The repository currently provides the following verified foundation:

- `lib/game/engine.ts`: fixed-step simulation, wave lifecycle, movement, combat, Devour/Chew state machines, damage, rewards, victory/death, camera, and feedback hooks.
- `lib/game/config.ts`: 4000 × 3000 arena configuration, five-wave current roster, input bindings, Stage 2 Devour/shotgun values, Stage 3 cover/rubble values, and explicit open-call flags.
- `lib/game/arena.ts`: current arena landmarks, acid pools, cover, gullet, and spawn data.
- `lib/game/cover.ts`: shared hull/cannon cover queries, Smart Cover destruction, rubble, breach stun, and occupancy rules.
- `lib/game/ai.ts`: shared decision layer for the currently verified enemy union (`grunt`, `swarmer`, `lancer`, `bastion`); absent Foundry/mission-specific archetypes remain unresolved.
- `lib/game/renderer.ts`, `lib/game/art.ts`, `lib/game/audio.ts`, and `lib/game/DevourLungeVfx.ts`: current industrial presentation, model differentiation, weapon feedback, and Devour execution feedback.
- `lib/game/self-test.ts` and `scripts/baseline-smoke.ts`: deterministic regression and core-loop smoke evidence.

## Work packages

Each package is deliberately small enough for one bounded autonomous prompt. A package may record `NEEDS_REVIEW` while the chain continues if its uncertainty is reversible and does not affect a locked contract.

### MVP-01 — Canon and mission registry

**Dependency:** none.  
**Purpose:** Create or extend a verified registry for Missions 1–5, required units, mission geometry, tutorial beats, selected hazards, and launch/menu destinations.  
**Acceptance:** Every identifier is labelled `VERIFIED`, `APPROVED`, `UNKNOWN`, or `OPEN`; no missing Agent Orange or Toxic Causeway data is fabricated; DEC-101/102/103 and other open items are linked; each mission has a bounded handoff record.

### MVP-02 — Launch and mission shell

**Dependency:** MVP-01 for approved destination names and mission metadata.  
**Purpose:** Implement or consolidate title, mission selection, tutorial entry, restart, victory/death, and balance-lab navigation using existing app identifiers.  
**Acceptance:** Route/menu states are reachable without breaking the canvas game; unknown destinations are represented as safe locked entries rather than invented content; browser-only checks are recorded separately.

### MVP-03 — Tutorial contracts

**Dependency:** MVP-02 and the verified input bindings.  
**Purpose:** Provide short, skippable tutorials for movement, dash, cannon/shotgun, Astral Blade, Chew, Devour, cover/grapple/rubble, and selected hazards.  
**Acceptance:** Each tutorial teaches one real control/system, can be exited or restarted, does not alter combat rules, and has deterministic completion criteria. Feel and timing remain tuneable later.

### MVP-04 — Mission 1 vertical slice hardening

**Dependency:** MVP-01, current Stage 1 foundation.  
**Purpose:** Package the existing Toxic Causeway loop into an approved Mission 1 encounter with spawn, wave, breather, completion, and failure states.  
**Acceptance:** Uses only registered geometry and enemy types; automated loop tests pass; no route-clock or Agent Orange behavior is added until approved; human playtest status remains explicit.

### MVP-05 — Shared combat and execution hardening

**Dependency:** current Stage 1–3 foundation; MVP-04 for end-to-end context.  
**Purpose:** Stabilize the shared loop across cannon, shotgun, melee, blade, cover, grapple, rubble, Chew, Devour, feedback, and accessibility settings.  
**Acceptance:** Separate Devour/Chew pools remain invariant; all changes are covered by deterministic tests; V-004 through V-007 are either recorded or carried forward; tuning changes are isolated to config or feedback helpers where possible.

### MVP-06 — Mission 2: The Pit

**Dependency:** MVP-01 and MVP-05.  
**Purpose:** Add the approved Mission 2 registry, encounter flow, tutorials/briefing hooks, and mission completion contract.  
**Acceptance:** Geometry, units, hazards, and route timing come from the registry; mission can start, progress, fail, restart, and complete; no Mission 3–5 content leaks into the package.

### MVP-07 — Mission 3: No Man’s Land

**Dependency:** MVP-06 and approved Mission 3 registry.  
**Purpose:** Add Mission 3 flow and its approved Foundry/Vertex subset.  
**Acceptance:** New behavior is gated by verified identifiers and capability rows; shared AI and cover services are reused; any absent archetype is logged rather than invented.

### MVP-08 — Mission 4: Aircraft Carrier

**Dependency:** MVP-07 and approved Mission 4 registry.  
**Purpose:** Add Mission 4 flow, approved hazards, and encounter transitions.  
**Acceptance:** Hazard contracts are explicit; damage and telegraph behavior are bounded; no undefined hazard chain is introduced; automated mission-state checks pass.

### MVP-09 — Mission 5: Super Collider

**Dependency:** MVP-08 and approved Mission 5 registry.  
**Purpose:** Add the final in-cap Mission 5 flow and approved Achron/Vertex HVT/other required content.  
**Acceptance:** Mission 5 remains the planning cap; final-wave, victory, failure, restart, and handoff state are explicit; post-Mission-5 content is not added.

### MVP-10 — Cross-mission balance lab and tuning

**Dependency:** MVP-04 through MVP-09 playable; Director decision DEC-113.  
**Purpose:** Tune movement, damage, cooldowns, resource cadence, feedback intensity, accessibility settings, and mission pacing using recorded playtest observations.  
**Acceptance:** Every tuning change states the observation it addresses, remains config-driven where practical, passes regression/build checks, and records unresolved feel questions without blocking unrelated work.

### MVP-11 — Release readiness and evidence

**Dependency:** MVP-10 and human/Director review.  
**Purpose:** Run the five-Mission acceptance checklist, close or carry forward verification items, confirm source registries, and prepare the MVP handoff.  
**Acceptance:** No false human-verification claims; all open canon decisions have owners; production build and tests pass; the Mission 5 cap and locked guardrails are unchanged.

## Dependency graph

```text
MVP-01
  ├── MVP-02 ── MVP-03
  ├── MVP-04 ── MVP-05
  │               ├── MVP-06 ── MVP-07 ── MVP-08 ── MVP-09
  │               └──────────────────────────────────────┐
  └───────────────────────────────────────────────────────┴── MVP-10 ── MVP-11
```

Independent documentation, registry, test, and presentation cleanup can proceed in parallel with later mission packages when it does not invent missing canon or change a locked contract.

## Deferred tuning policy

Per DEC-113, gameplay feel and balance are intentionally deferred rather than treated as a repeated hard stop. Autonomous work should use these defaults:

- Prefer the smallest reversible configuration or presentation change.
- Record the assumption and the later observation needed to tune it.
- Keep mechanics, resource separation, mission cap, and canon boundaries stable.
- Add a verification item when browser/audio/playtest evidence is useful, but continue safe repository work.
- Stop only for a true hard stop: destructive/irreversible operation, secret exposure, repository corruption, dependency failure that prevents validation, or a direct conflict with an approved locked decision.

## Director approval checklist

- [ ] Approve the Missions 1–5 boundary and exclusions.
- [ ] Confirm MVP-01 registry work must precede mission-specific geometry or roster implementation.
- [ ] Provide or approve missing Agent Orange, Toxic Causeway, Wulf, Ace, Auger, Airship, Vertex HVT, and Achron contracts before their implementation packages.
- [ ] Confirm deferred tuning under DEC-113; tune later from recorded playtest observations.
- [ ] Confirm human/browser/audio review remains a later evidence task, not a reason to block safe documentation and automated work.

## Modified-file registry

| File | Purpose | Systems touched | Date | Status | Full source | Verification checks |
|---|---|---|---|---|---|---|
| `MVP_SCOPE.md` | Locks the Missions 1–5 MVP boundary and defines small implementation packages, dependencies, acceptance criteria, exclusions, and deferred-tuning policy | MVP planning, canon/source-of-truth handoff, autonomous chain control | 2026-12-10 | Complete for planning scope; Director/canon review remains open | This tracked file | Inspect scope/exclusions; verify dependency graph; compare package names to live identifiers; run `npm test`; run build/lint; run `git diff --check` |

## Handoff

P016 is a planning-only scope lock. No gameplay implementation begins in this prompt. The next bounded prompt is P017, which must read this file and choose only the next explicitly scoped package. Gameplay tuning is deferred to MVP-10 or an earlier bounded tuning prompt if later evidence justifies it.
