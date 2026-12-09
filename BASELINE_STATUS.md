# TET-2 baseline status

**Prompt:** P003 — Baseline verification harness  
**Date:** 2026-12-09  
**Repository commit under test:** `0179f2c` before this P003 change  

## Checks

| Check | Command/evidence | Result |
|---|---|---|
| Regression self-tests | `npm test` → `tsx scripts/baseline-smoke.ts` | PASS: 52/52 headless regression tests |
| Browser-only self-tests | Existing `runSelfTests()` results | 2 skipped in Node because they require a DOM; these remain available at `/?selftest` in a browser |
| Core-loop smoke | 120 calls to `update(state, 1/60)` from a real `createInitialState()` | PASS: finite player/game-time state; wave state remained `entry` during the short smoke window |
| Production build | `npm run build` | PASS, exit 0 |
| Lint | `npm run lint` | PASS, exit 0; 38 existing warnings, 0 errors |
| Production server homepage | `npm start -- -p 3100`; `curl http://127.0.0.1:3100/` | HTTP 200 |
| Production server stats route | `curl http://127.0.0.1:3100/api/stats` | HTTP 200 |

## Added baseline harness

- `scripts/baseline-smoke.ts` runs the existing self-test suite, treats only the two explicitly DOM-dependent tests as skipped in the Node environment, fails on any other regression, and advances a real engine state through 120 fixed ticks while checking core numeric state for finite values.
- `package.json` now exposes the project-native `npm test` command as `tsx scripts/baseline-smoke.ts`.

No new framework, engine, runtime dependency, gameplay mechanic, or canon decision was introduced.

## Verification limitations

The two skipped tests are input/DOM checks:

1. Canvas context-menu suppression.
2. Mouse release/window blur clearing held input state.

They remain covered by the existing browser self-test route and must not be described as headlessly verified. A human/browser verification entry remains appropriate for visual and input behavior.
