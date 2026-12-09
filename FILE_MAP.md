# TET-2 repository file map

**Reconnaissance step:** P001  
**Repository:** `newlandrose1-ai/TET-2`  
**Branch:** `main`  
**Baseline commit:** `6665b3c` (`Restore game vertical slice structure`)  
**Reconnaissance date:** 2026-12-09  

This map records files that are actually present in the repository. Generated output under `.next/`, dependency directories, and Git internals are excluded from the map because they are build products or environment state rather than authored project sources.

## Project shape

The repository is a Next.js 16.4.5 / React 19.2.8 / TypeScript web game. The playable game is implemented as a client canvas with the engine and simulation separated into `lib/game/`. The current repository contains a Stage 1 brief and implementation that already includes comments and code paths labelled Stage 2 and Stage 3. No separate Godot or Unity project is present.

## Application entry points

| Path | Purpose | Status |
|---|---|---|
| `app/layout.tsx` | Root metadata, theme provider, toaster, and chunk-load handler | Present |
| `app/page.tsx` | Main page entry point; mounts the game experience | Present |
| `components/game/game-canvas.tsx` | Client-side canvas host and game-loop integration | Present |
| `app/api/stats/route.ts` | Optional run-stat API with graceful no-database fallback | Present |
| `instrumentation-client.js` | Client instrumentation setup | Present |

## Game source

| Path | Purpose | Status |
|---|---|---|
| `lib/game/engine.ts` | Core simulation, entities, combat, waves, player state, progression, and restart flow | Present; contains Stage 1 plus Stage 2-labelled paths |
| `lib/game/types.ts` | Shared game-state and entity types | Present; contains Stage 1 and Stage 2-labelled fields |
| `lib/game/config.ts` | Central tunables and Stage 1 configuration | Present |
| `lib/game/arena.ts` | Arena layout and spatial definitions | Present; includes Stage 3-labelled smart-cover comments |
| `lib/game/cover.ts` | Cover collision and cover interaction logic | Present |
| `lib/game/input.ts` | Keyboard and pointer input handling | Present |
| `lib/game/bindings.ts` | User-control bindings | Present |
| `lib/game/renderer.ts` | Canvas rendering, HUD, effects, debug overlay, and visual feedback | Present |
| `lib/game/art.ts` | Procedural/placeholder art helpers | Present |
| `lib/game/audio.ts` | Synthesised WebAudio effects | Present |
| `lib/game/DevourLungeVfx.ts` | Devour/lunge visual effect helper | Present; Stage 2-labelled feature |
| `lib/game/self-test.ts` | Headless game-logic self-test cases | Present; includes Stage 1 and Stage 2-labelled cases |

## UI and shared components

| Path group | Purpose | Status |
|---|---|---|
| `components/layouts/*` | App shell, auth layout, container, page header, section | Present |
| `components/ui/*` | Shared Radix/shadcn-style UI primitives, forms, overlays, navigation, feedback, and data display | Present |
| `components/client-only.tsx` | Hydration-safe client-only rendering helpers | Present |
| `components/safe-format.tsx` | SSR-safe date and number formatting | Present |
| `components/theme-provider.tsx` | Theme context/provider | Present |
| `components/theme-toggle.tsx` | Theme toggle control | Present |
| `components/chunk-load-error-handler.tsx` | Known chunk-load race recovery | Present |
| `hooks/use-toast.ts` | Toast hook | Present |
| `lib/utils.ts` | Shared utility helpers | Present |
| `lib/types.ts` | Non-game shared types | Present |

## Database and tooling

| Path | Purpose | Status |
|---|---|---|
| `prisma/schema.prisma` | Prisma schema for optional run statistics and application data | Present |
| `lib/db.ts` | Prisma/database access helper | Present |
| `scripts/safe-seed.ts` | Safe seed command | Present |
| `package.json` | Scripts, dependency versions, and Prisma seed configuration | Present |
| `package-lock.json` | npm lockfile | Present |
| `next.config.js` | Next.js configuration | Present |
| `tsconfig.json` | TypeScript configuration | Present |
| `eslint.config.mjs` | Main ESLint configuration | Present |
| `eslint.ssr.config.mjs` | SSR/hydration lint rules | Present |
| `postcss.config.js` | PostCSS configuration | Present |
| `tailwind.config.ts` | Tailwind configuration | Present |
| `components.json` | UI component generator configuration | Present |
| `.yarnrc.yml` | Yarn repository configuration | Present |
| `.gitignore` | Ignored generated/local files | Present |
| `cut.py` | Image/cutout utility script | Present; purpose should be confirmed before reuse |

## Assets

| Path | Purpose | Status |
|---|---|---|
| `public/favicon.svg` | Browser favicon | Present |
| `public/og-image.png` | Social preview image | Present |
| `public/sprites/bulwark_malice_top_v1.png` | Bulwark placeholder sprite | Present |
| `public/sprites/enemy_vertex_top_v1.png` | Enemy placeholder sprite | Present |
| `m_top.png` | Root-level source/reference image | Present; purpose not formalized |
| `v_top.png` | Root-level source/reference image | Present; purpose not formalized |
| `chk_bulwark_malice_top_v1.png` | Checked/reference Bulwark image | Present; purpose not formalized |
| `chk_enemy_vertex_top_v1.png` | Checked/reference enemy image | Present; purpose not formalized |

## Documentation and planning artifacts

| Path | Purpose | Status |
|---|---|---|
| `STAGE1_BRIEF.md` | Stage 1 design brief: Bulwark, Bite Foundation, Toxic Causeway, waves, controls, HUD, self-test, and acceptance criteria | Present; authoritative project brief candidate, approval state not recorded in repo |
| `STAGE1_BRIEF.docx` | DOCX export of Stage 1 brief | Present |
| `STAGE1_BRIEF.pdf` | PDF export of Stage 1 brief | Present |
| `STYLE_GUIDE.md` | UI/layout/typography/design-system guidance | Present |
| `Stage_1_Game_Build_Plan.zip` | Archive containing the brief, source messages, a prior `grey_filter_stage1` Next.js workspace, and `work/` image artifacts | Present; archive/reference only, not a live build target |
| `user_message_2026-10-19_07-26-42.txt` | Historical Stage 1 handover message | Present |
| `user_message_2026-10-19_07-26-52.txt` | Duplicate/near-duplicate historical Stage 1 handover message | Present |

## Package and command inventory

| Command | Result / intended use |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Production build; passed during P001 |
| `npm run start` | Start the production server after build |
| `npm run lint` | ESLint; passed with warnings only during P001 |
| `npx prisma ...` | Prisma CLI available through the project dependency |
| `npx tsx ...` | TypeScript script runner available through the project dependency |

## Discrepancy report against the requested Master Bible code registry

The repository does **not** contain a file explicitly named `Master Bible`, `Bible`, `Canon`, or a code registry. Therefore the following items are recorded as `UNKNOWN`, not inferred from filenames or comments:

| Requested/mentioned artifact | Observed state | Disposition |
|---|---|---|
| Master Bible document | Not found in tracked repository files | `UNKNOWN`; requires Director/source document confirmation |
| Master Bible code registry | Not found | `UNKNOWN`; do not claim registry compliance until supplied or identified |
| MenuFX harness | Not found as a live source file or project | `UNKNOWN`; the UI primitives and game canvas are not treated as MenuFX |
| Godot project/snippets | No Godot project files or `.gd` sources found | `UNKNOWN`; archive does not establish a live Godot target |
| Unity project/artifacts | No Unity project structure or `.cs` sources found | `UNKNOWN`; archive does not establish a live Unity target |
| Prior Stage 1–2 gameplay implementation | Stage 1 game modules are present; Stage 2-labelled fields and logic are also present in `engine.ts`, `types.ts`, `self-test.ts`, and `DevourLungeVfx.ts` | Present, but exact canon approval and stage gating remain to be confirmed |
| Canon approval for `STAGE1_BRIEF.md` | Brief exists and contains proposed/untested values plus acceptance criteria; no approval record found | `UNKNOWN`; human verification required before treating all values as locked canon |
| Human playtest evidence | No playtest record or video/log is in the repository | Not claimed; add to Verification Queue |

## P001 gate and next action

P001 is complete as a reconnaissance/documentation step. The next safe action is to review this file map and resolve the `UNKNOWN` canon/registry gate before expanding gameplay scope. Build work should use the existing Stage 1 brief only where the Director has approved it, and should not silently promote Stage 2/Stage 3-labelled code into the current stage.

## Verification evidence

- `npm run build` — passed, exit code 0.
- `npm run lint` — passed, exit code 0; 38 existing warnings, 0 errors.
- `git status --short --branch` before this change — clean on `main`, tracking `origin/main`.
- No gameplay code was changed in P001.
