# Target Vertical HUD implementation registry

P025 adds the Target Vertical binding contract without changing combat targeting or the legacy smart reticle.

## Implemented scope

- `lib/game/config.ts` contains the single `TARGET_VERTICAL` block.
- `lib/game/targetVerticalHud.ts` owns the mutable event-driven HUD contract.
- Target lock acquires at 80 px and releases beyond 110 px. The wider release radius is hysteresis only.
- Reticle tightening eases over 0.10 seconds. Release eases over 0.18 seconds.
- The contract exposes a narrow tuning-fork reticle geometry through the configured half-width and half-height values.
- `targeted` is a red-center-dot state. It does not move the aim point or apply aim assist.
- Health updates preserve a draining ghost value. Health bands are healthy, warning, and critical.
- Armor plates are active only when the target has positive current and maximum armor.
- Shotgun pips use an explicit magazine size. This supports Wulf's six-shell result when the caller supplies the +2 bonus.
- Hit markers retain the latest weapon kind and a bounded count. They are separate from the target state.
- The tick path mutates existing state and creates no arrays or event objects.

## Modified-file registry

| File | Purpose |
| --- | --- |
| `lib/game/config.ts` | One isolated Target Vertical tuning block. |
| `lib/game/targetVerticalHud.ts` | Allocation-free state, event handling, easing, health, armor, pip, and hit-marker helpers. |
| `lib/game/self-test.ts` | Deterministic P025 regression coverage. |
| `TARGET_VERTICAL_IMPLEMENTATION_REGISTRY.md` | Scope and review record. |

## ADAPT marker audit

No `// ADAPT:` markers were present in the touched files or the existing renderer and engine seams inspected for P025. No legacy marker was silently resolved.

## Renderer boundary and legacy conflict

The existing renderer still owns the legacy smart-reticle drawing and its Devour-readiness behavior. P025 does not remove, rename, or reinterpret that system. The new module is renderer-neutral so it can be wired to a future target event seam without inventing a new `GameState` field or changing Devour/Chew behavior. A later renderer pass can draw the fork, health bands, armor plates, pips, and separate markers from this state.

## Automated evidence

- P025 tests cover 80/110 hysteresis, no aim assist, 0.10/0.18 easing, health ghost drain, health bands, armor plates, explicit magazine sizing including Wulf +2, and separate hit kinds.
- Full repository test, lint, SSR lint, build, and `git diff --check` results are recorded in the P025 workbook run log.

## Human review checklist

- Confirm the fork remains readable against the industrial arena at normal and zoomed camera scales.
- Confirm the red targeted dot communicates lock without implying aim correction.
- Confirm ghost health drain and armor plates remain legible during live combat.
- Confirm the six-shell Wulf layout does not collide with existing HUD chrome.
- Decide later whether to wire this state into `GameState` and renderer event producers. That decision must preserve the legacy smart reticle until a Director ruling changes it.
