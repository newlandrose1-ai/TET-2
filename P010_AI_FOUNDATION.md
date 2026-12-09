# P010 AI foundation registry

P010 adds a shared enemy-AI decision layer for the enemy types currently defined in `lib/game/config.ts`.

## Verified repository scope

The registered enemy types are `grunt`, `swarmer`, `lancer`, and `bastion`. Their capability rows live in `lib/game/ai.ts` and are typed against the existing `EnemyType` union, so a new verified type cannot be added without an explicit capability row.

The shared layer provides six states: `advance`, `take-cover`, `peek-fire`, `flank`, `retreat`, and `stunned`. It updates last-known player position while line of sight is available, decays that memory for 2.5 seconds after sight is lost, and performs LOS decisions on a 0.2-second cadence per enemy. Movement uses flank and retreat vectors while existing type-specific firing, dash, and collision rules remain in `updateEnemies`.

Acid exposure selects retreat when the verified enemy supports retreat. Stun has precedence over every other state. Cover-loss events can select `take-cover` for enemies with cover capability when live cover remains available.

## Unresolved Foundry archetypes

The repository does not currently define canonical identifiers or configuration for Aphid, Brute, Demolition Tank, Artillery, or Armoured Brute. P010 does not invent those types, stats, silhouettes, weapons, or behaviors. They remain unresolved until their source canon is added to the repository and reviewed.

## Verification evidence

- `npm test`: 61/61 regression self-tests passed; 2 browser-only tests skipped by the headless runner.
- `npm run lint`: passed.
- `npx eslint --no-config-lookup -c eslint.ssr.config.mjs .`: passed.
- `npm run build`: passed with Next.js 16.4.5.
- Production HTTP smoke: `/` returned HTTP 200 and `/api/stats` returned HTTP 200 on the existing production server.
- `git diff --check`: passed.
- Added deterministic tests cover the capability registry, state precedence, acid retreat, cover-loss response, and last-known-position decay.

Human/browser visual verification and the open `RUBBLE_DASH_CLEARS` decision remain in the existing Stage 3 queue. This P010 implementation does not close those items.
