# MVP integration audit

P028 audited the real repository as the source of truth before attempting a broad integration pass. The current project has a playable Bulwark canvas runtime in `components/game/game-canvas.tsx`, backed by the fixed-step engine, industrial renderer, synthesized audio, wave loop, victory/death flow, and restart handling. That is the verified local playable build anchor.

The repository does not contain a verified rig-selection route, mission-selection route, authored Mission 1–5 geometry handoff, MenuFX project, or runtime enemy union beyond `grunt`, `swarmer`, `lancer`, and `bastion`. Wulf, Ace, campaign missions, Vertex units, HVTs, core hazards, Target Vertical HUD, launch flow, and balance lab are therefore recorded as tested pure contracts or evidence modules. They are not silently wired into invented APIs, routes, spawns, or save schemas.

## Integration status

| System | Status | Evidence | Boundary |
| --- | --- | --- | --- |
| Bulwark | Runtime | `lib/game/engine.ts`, `components/game/game-canvas.tsx` | Current playable canvas loop. |
| Smart Cover, grapple, rubble | Runtime | `lib/game/cover.ts`, `lib/game/engine.ts` | Shared live interaction paths. |
| Devour and Chew separation | Runtime | `lib/game/engine.ts` | Separate pools remain intact. |
| Industrial renderer and audio | Runtime | `lib/game/renderer.ts`, `lib/game/audio.ts` | Existing presentation baseline. |
| Wulf and Ace foundations | Pure contract | `lib/game/wulf.ts`, `lib/game/ace.ts` | No verified runtime rig route. |
| Missions 1–5 | Pure contract | `lib/game/campaign.ts` | Five-mission cap preserved; no invented selection or geometry route. |
| Foundry and Vertex units | Pure contract | `lib/game/vertex.ts`, `lib/game/ai.ts` | No verified runtime enemy union/spawn route. |
| HVTs | Pure contract | `lib/game/hvt.ts` | Role and encounter contracts only. |
| Core hazards | Pure contract | `lib/game/hazards.ts` | No authored runtime mission route. |
| Target Vertical HUD | Pure contract | `lib/game/targetVerticalHud.ts` | Legacy smart-reticle conflict remains review-gated. |
| Launch/menu flow | Pure contract | `lib/game/launchFlow.ts` | No verified MenuFX or app route architecture. |
| Balance lab | Pure contract | `lib/game/balanceLab.ts`, `BALANCE_LAB.md` | Browser tuning remains open. |
| Save continuity | Deferred | Existing session-local architecture only | No save schema invented. |

`lib/game/mvpIntegrationAudit.ts` and the P028 self-tests make this boundary machine-checkable. The audit requires a live Bulwark anchor, preserves the Mission 5 cap, and rejects references to absent MenuFX, Godot, and Unity runtime routes.

## Build and review result

The local production build remains runnable through the existing Next.js scripts. Automated tests cover the integration audit, but they do not prove the pure contracts are reachable in the browser. A human/browser pass is still required for end-to-end launch, menu, rig, mission, HUD, hazard, and balance behavior. P028 therefore records `NEEDS_REVIEW` rather than claiming an internally complete five-mission build.
