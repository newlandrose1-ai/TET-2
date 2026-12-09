# TET-2 release readiness

**Prompt:** P034 — New Game+ and release preparation
**Date:** 2026-12-10
**Repository:** `newlandrose1-ai/TET-2`
**Status:** `NEEDS_REVIEW`

## Release decision

The repository is not release-ready for public deployment. This document records the safe preparation work that can be completed without inventing New Game+ rules, changing credentials, deploying publicly, or reopening the Mission 5 cap.

New Game+ is **not implemented** because no Director-approved rules exist. Public deployment is **not authorized**. The current release candidate remains the verified Bulwark canvas runtime plus the documented contracts and review gates.

## Current automated baseline

Run from the repository root:

```bash
npm test
npm run lint
npx eslint --no-config-lookup -c eslint.ssr.config.mjs .
npm run build
npm run start -- -p 3108
curl -i http://127.0.0.1:3108/
curl -i http://127.0.0.1:3108/api/stats
git diff --check
git status --short
```

The current evidence baseline is:

- 96/96 deterministic regression tests pass.
- 2 browser-only self-tests remain skipped in Node.
- The fixed-step core-loop smoke passes for 120 ticks.
- Regular lint and SSR lint pass.
- The production build passes.
- The homepage and `/api/stats` return HTTP 200 in the production smoke.
- `git diff --check` passes after generated `next-env.d.ts` is restored.

## Known issues and gates

1. The MVP acceptance audit is 8/12 and remains `NEEDS_REVIEW`.
2. Director approval for reopening beyond Mission 5 is absent. `DEC-109` remains open.
3. New Game+ rules, campaign modifiers, post-Mission-5 content, and boss mechanics are not approved.
4. Three-rig runtime reachability, Missions 1–5 runtime integration, and expanded roster integration remain open review items.
5. Browser, audio, accessibility, performance-feel, and manual QA evidence is not recorded.
6. Save continuity is limited to the existing session-local architecture. No save schema was invented.
7. Public deployment, credentials, billing, and external release actions remain out of scope.

## Manual QA checklist

A human reviewer must record PASS, FAIL, or NOT OBSERVED in the workbook before release claims are made:

- [ ] Fresh production browser starts without console or runtime errors.
- [ ] Keyboard and mouse input, focus loss, mouse release, and context-menu suppression behave correctly.
- [ ] Movement, dash, cannon, shotgun, blade, melee, cover, grapple, rubble, and breach stun are readable and responsive.
- [ ] Wave entry, warning, active wave, breather, victory, death, and restart states are reachable and clear.
- [ ] Devour and Chew remain separate resources and actions.
- [ ] Devour lock, bite sequence, impact, audio, and camera zoom are readable and comfortable.
- [ ] Industrial palette, hazards, projectiles, muzzle feedback, shell/round ejection, cover, and target HUD read clearly at play speed.
- [ ] Browser-only self-tests pass or are recorded as NOT OBSERVED with an owner.
- [ ] Reduced-motion and accessibility behavior is reviewed only if a Director-approved requirement exists.
- [ ] The reviewer confirms that no unapproved post-Mission-5 content is reachable.

## Deployment plan

Deployment is a future Director-approved action, not an action of this run:

1. Record Director approval and any bounded repair list in `Decisions and blockers`.
2. Resolve or explicitly carry forward the MVP audit score, canon decisions, and human QA items.
3. Re-run the automated baseline on a clean `main` checkout.
4. Select the approved hosting target and environment configuration without exposing credentials.
5. Run a private/staging smoke test with the approved environment.
6. Obtain explicit approval for public deployment.
7. Deploy through the approved mechanism and record the resulting URL, commit, and rollback plan.

No deployment, credential change, billing change, or external release action was performed.

## Modified-file registry

| File | Purpose | Systems touched | Date | Status | Full source | Verification checks |
| --- | --- | --- | --- | --- | --- | --- |
| `RELEASE_READINESS.md` | Records release baseline, known issues, manual QA checklist, deployment plan, and explicit New Game+ and deployment gates | Release handoff, QA, deployment planning | 2026-12-10 | Complete for safe documentation; Director and human review open | This tracked file | Inspect gates; run `npm test`; run `npm run lint`; run SSR lint; run `npm run build`; run HTTP smoke; run `git diff --check` |

## Handoff

P034 is **NEEDS_REVIEW**. The safe release package is prepared, but New Game+ remains unimplemented and public deployment remains unauthorized until Director approval and human QA evidence are recorded. The explicit next prompt is P035.
