# Stage 1 playtest package

**Prompt:** P005 — Stage 1 audit and human-playtest package  
**Date:** 2026-12-09  
**Repository:** `newlandrose1-ai/TET-2`  
**Status:** Automated audit passed. Director-approved human playtest is still required. Stage 2 is not opened by this package.

## What this package covers

The Stage 1 slice is the web TypeScript/canvas build using the real source modules under `lib/game/`. The audit covers Bulwark identity, arcade movement, the two dash actions, Astral Blade travel and detonation, armour behavior, the Toxic Causeway mission loop, and the existing combat event flow.

The repository contains additional Stage 2- and Stage 3-labelled code. This package does not treat that code as Stage 1 approval and does not change the Mission 5 cap.

## Automated audit evidence

Run from the repository root:

```text
npm test
npm run build
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run start -- -p 3100
curl -i http://127.0.0.1:3100/
curl -i http://127.0.0.1:3100/api/stats
```

Expected automated results:

- `npm test`: 57/57 headless self-tests pass.
- Two browser-only input tests are skipped in Node because they require a DOM. They remain in Verification Queue item V-002.
- The 120-tick core-loop smoke test reports finite state.
- `npm run build` exits 0.
- `npm run lint` exits 0 with 0 warnings and 0 errors after commit `1cd0490`.
- SSR lint exits 0.
- The homepage and `/api/stats` return HTTP 200.

The automated audit does not claim a human playtest.

## Manual playtest setup

1. From the repository root, run `npm run dev` or build and run the production server with `npm run build && npm run start -- -p 3100`.
2. Open the local game page in a desktop browser at the server URL.
3. Use a landscape window large enough to see the canvas and HUD.
4. Open the browser developer console before beginning. Keep the console visible if practical.
5. Record browser name, version, viewport size, operating system, commit under test, and the tester’s name or initials.
6. Start a fresh run. Do not mark a check as passed from source inspection alone.

## Manual checks and expected results

### Identity and controls

- Confirm the page shows the greybox top-down Bulwark game and the `TOXIC CAUSEWAY` entry prompt.
- Hold W, A, S, and D separately. Bulwark should move in screen-relative directions with arcade acceleration and no tank-steering turn requirement.
- Release movement keys. Bulwark should decelerate and stop rather than continue indefinitely.
- Move the pointer over the canvas. The turret should aim toward the pointer.
- Press Space while moving. A standard dash should travel a short fixed distance, damage enemies crossed by the dash, and observe its cooldown.
- Press Shift after the standard dash is available. A long dash should travel about twice the standard distance and show its separate cooldown. Do not treat a missing exact pixel measurement as a failure; record observed distance and timing.

### Astral Blade and armour

- Reach a safe line toward an enemy and press Q. The Astral Blade should launch in the turret direction.
- Observe the blade as it travels. It should stop at an enemy, cover, wall, arena edge, or maximum range.
- When an enemy is close enough during travel, observe the tether/pull behavior before detonation.
- After the blade is primed, press Space. The blade should detonate, damage enemies in its radius, and disappear.
- Confirm armour increases from detonation damage and appears as a distinct armour layer in the HUD.
- Take incoming damage after armour is gained. Armour should be consumed before health.
- Record whether the detonation grants a dash/Bite charge. It should not.

### Mission state and event flow

- Let entry finish and observe the first wave warning markers before enemies become active.
- Clear a wave using available combat actions. The mission should enter a breather and then advance to the next wave.
- Confirm the HUD wave counter changes and that the game remains responsive during combat.
- Confirm a qualifying dash kill grants one Bite charge and that the same enemy cannot grant it twice.
- Confirm cannon, melee, Astral Blade detonation, acid, and scrap do not grant a Bite charge.
- Deliberately allow the player to die. The death state and restart control should appear.
- Restart. Health, armour, charges, wave state, and transient combat state should return to a fresh run.
- If all authored waves are cleared, confirm victory state and run stats are displayed.

### Browser input gate

Open `/?selftest` in the browser and record the two tests that Node cannot run:

- Canvas `contextmenu` is prevented.
- RMB held state and shotgun buffer clear after mouseup outside the canvas and after window blur.

Do not mark these checks passed unless the browser self-test visibly reports them as passed or the tester records equivalent direct evidence.

## Failure capture instructions

For each failed check, capture the following before refreshing or restarting:

1. Check name and step number.
2. Commit under test and exact browser URL.
3. Browser, OS, viewport, and input device.
4. Reproduction sequence with the exact keys, mouse actions, target, and approximate timing.
5. Expected result and observed result.
6. Screenshot or screen recording showing the state, HUD, or console error.
7. Console error text and stack trace, if present.
8. Whether the issue reproduces after a fresh page load and after a fresh run.
9. Severity: blocker, major, minor, or visual-only.

Add the result to the Google Sheet Verification Queue or Decisions and blockers. Keep the chain moving when the issue is reversible and safe. Stop only for a true hard stop or a locked requirement that cannot be repaired within the current prompt.

## Pass/fail checklist

| Area | Automated status | Human status | Gate |
|---|---|---|---|
| Bulwark identity and arcade movement | PASS | OPEN | Director review required |
| Standard Space dash | PASS | OPEN | Director review required |
| Shift long dash and cooldown | PASS | OPEN | Director review required |
| Astral Blade launch, stop, tether/pull, prime, and detonation | PASS | OPEN | Director review required |
| Armour conversion and armour-first damage | PASS | OPEN | Director review required |
| Toxic Causeway entry, warning markers, waves, breather, death, and victory flow | PASS | OPEN | Director review required |
| Charge/event rules | PASS | OPEN | Director review required |
| Browser context-menu suppression | SKIPPED in Node | OPEN | V-002 |
| Browser mouseup/blur clearing | SKIPPED in Node | OPEN | V-002 |
| Stage 1 overall gate | PASS for automated checks | NOT VERIFIED | Human playtest required |

## File registry

| File | Purpose | Systems touched | Date | Status | Full source | Verification checks |
|---|---|---|---|---|---|---|
| `PLAYTEST_STAGE1.md` | Manual audit and human-playtest package | Stage 1 acceptance gate, browser input verification, failure capture | 2026-12-09 | Complete; human execution open | This tracked file | Review exact setup; run automated commands; complete identity/control checks; complete Astral Blade/armour checks; complete mission/event checks |

## Handoff

P005 is complete for the audit package. Human verification remains open in V-002 and the Stage 1 gate remains unverified until Director-approved playtest evidence is recorded. The next durable prompt is P006. Stage 2 implementation must wait for the chain’s explicit gate and should not be inferred from this report alone.
