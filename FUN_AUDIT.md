# TET-2 full game systems fun audit

**Audit date:** 2026-12-10  
**Repository:** `newlandrose1-ai/TET-2` at `3872cc1`  
**Scope:** menu, UI/UX, navigation, gameplay, performance, haptics, audio, visual effects, and the combined fun loop.

## Executive judgment

TET-2 has a promising combat toy with a strong short-run loop: drive, aim, shoot, dash, earn resources, Chew or Devour a dangerous target, and push through escalating waves. The best work is in the combat feedback layer. Hitstop, screen trauma, camera zoom, Devour bite staging, enemy silhouettes, shell ejection, round ejection, floating damage text, minimap information, and distinct enemy roles give the moment-to-moment play a clear arcade identity.

The weakest part is the product loop around combat. The live app is one full-screen canvas at `/`. The launch menu, five-mission campaign, rig selection, tuning, and several HUD contracts are present as tested modules but are not wired into a live route. Mobile input and haptics are also absent. The result is a game that can be fun once running, but currently has little reason to return, little onboarding beyond short prompts, and no practical Android interaction model beyond a WebView shell.

**Weighted fun score: 5.9/10.** This is an implementation score based on the repository and automated checks, not a human playtest score. The score should rise quickly if the team wires a real start/menu/pause/restart loop, adds touch controls and haptics, and tunes the combat economy through recorded playtests.

## Scorecard

| System | Score | What is fun now | Main drag on fun |
|---|---:|---|---|
| Menu and first launch | **2.5/10** | The app has a branded loading state and a tested three-second launch/menu contract. | The live page renders `GameCanvas` directly. The launch flow and menu are not rendered or selectable in the product route. |
| UI/UX and readability | **5.5/10** | The HUD exposes health, armour, Chew charges, Devour charges, Bloodlust, shells, cooldowns, wave, timer, minimap, prompts, and end-run stats. F2 shake and F3 flash toggles exist. | The HUD is dense, keyboard-centric, and canvas-only. There is no pause, settings panel, volume control, control remapping, touch affordance, or persistent tutorial layer. Small-screen layouts are unverified. |
| Navigation and progression | **2.0/10** | Restart after victory/death is simple. The campaign registry and safe menu items are explicit. | Only `/` is a live game route. Mission 1–5, gadgets, tuning, rig selection, and campaign handoff remain pure contracts. There is no meaningful return path, mission select, pause navigation, or New Game+ loop. |
| Core gameplay loop | **7.0/10** | Fixed-step movement, aiming, cannon, shotgun, melee, dash duels, Astral Blade, cover, grapple, rubble, acid, five escalating waves, Chew, and Devour create multiple decisions. Resources are deliberately separated. | Balance values are marked proposed/untested. The run has no live mission variation, meta-progression, score chase, or post-run choice. The opening and wave pacing need playtest evidence. |
| Performance and responsiveness | **7.5/10** | Fixed 120 Hz simulation, capped frame delta, max simulation steps, interpolated rendering, DPR capped at 2, visibility/blur input clearing, and deterministic smoke coverage are good foundations. | There is no recorded device FPS or memory profile. Canvas rendering redraws the full arena and HUD every frame, creates some transient visual/audio buffers, and has no adaptive quality or low-end mode. Android WebView performance is untested. |
| Haptics and mobile input | **0.5/10** | The canvas disables browser gesture defaults and keeps input state safe on blur/visibility changes. | No `navigator.vibrate`, pointer/touch controls, virtual sticks, mobile action buttons, gamepad route, or haptic settings were found. The Android wrapper loads the hosted web runtime and does not solve interaction. |
| Audio feel and mix | **6.5/10** | Synthesized cues cover cannon, shotgun, dash, kill, Chew, Devour, blade, tether, detonation, acid, enemy death, reload, wave, victory, and death. The Devour cue escalates by bite and has a separate final impact. | There is no user-facing mute/volume mix. Audio relies on browser `AudioContext` unlock behavior, catches errors silently, and has no mobile/browser QA evidence. Synth sounds can become fatiguing during repeated fire and reload events. |
| Visual effects and combat juice | **8.0/10** | Strongest area. Screen shake, hitstop, trauma, muzzle bursts, tracers, particles, shell/round ejection, floating combat text, afterimages, flash feedback, camera lead, Devour zoom, bite impacts, jaws, armour rings, stun rings, cover effects, and distinct enemy models are implemented. | Feedback is mostly additive and global. There is no layered hit-confirm priority system, no persistent damage-state readability for every enemy, and no device-tested flash/shake budget. Some effects may compete with the HUD during dense waves. |
| Overall fun and replay pull | **5.5/10** | A clean combat session can produce satisfying micro-rewards and a readable escalation from fodder to Lancer/Bastion pressure. | The surrounding loop ends after one fixed five-wave run. There is no live menu-to-mission-to-results-to-next-choice loop, no high-score or challenge framing, and no fast mobile restart/control path. |

## Evidence behind the scores

### Menu and first launch

`app/page.tsx` returns `GameCanvas` directly. Its loading state shows the GREY FILTER title, TANK EAT TANK subtitle, and a spinner. `lib/game/launchFlow.ts` defines a three-second intro, Hungry and Ready phases, and menu items for Start Mission, Gadgets, and Tuning. `lib/game/mvpIntegrationAudit.ts` correctly records this as `pure-contract`, because there is no verified runtime menu route.

The fun impact is large. A player should get a deliberate first three seconds, a clear first action, and a reason to inspect the other menu items. At present, those beats are not part of the live player journey.

**Best update:** wire the launch flow as a real overlay state above the canvas. Make `START MISSION` the default and one input away. Keep Gadgets and Tuning visible as marked review surfaces until their runtime behavior exists. Add a visible `PAUSE` route and a one-button restart on the result screen.

### UI/UX

The renderer communicates a lot of state. It shows wave and time at the top, health and armour at the left, BITE, DEVOUR, BLOODLUST, and SHELLS resources, ability cooldowns at the right, a minimap, contextual prompts, and detailed victory/death stats. The input layer also prevents stuck inputs on window blur and document visibility changes. The canvas has an ARIA label.

The cost is information density. A new player receives several key prompts over the first waves, but the HUD still asks them to understand many systems at once. The controls are encoded in a desktop keyboard/mouse model. F2 and F3 are useful accessibility switches, but they are hidden in a debug-like line rather than presented as settings.

**Best updates:**

1. Add a first-run control card that can be dismissed and reopened from Pause.
2. Group the HUD into `survival`, `resources`, and `abilities`, with a compact mode for small screens.
3. Use one consistent readiness treatment for every ability: icon, fill, ready pulse, and one short verb.
4. Add a pause screen with Resume, Restart, Controls, Audio, Accessibility, and Exit to Menu.
5. Add a user-facing volume slider, mute toggle, flash toggle, shake slider, and text-size option.
6. Add a persistent `DEVOUR` target hint when a valid Tier 2 target is in range, not only a timed prompt.

### Navigation and progression

The live routing surface is only `/`, `/api/stats`, and the not-found route. The five campaign missions, launch menu, and integration registry are carefully explicit, but the repository does not claim them as runtime. This is the largest structural fun gap.

**Best update:** implement the smallest complete loop before adding more mechanics:

`Launch intro → Main menu → Mission 1 briefing → Run → Victory/Death → Results → Retry or Mission 2 preview → Main menu`.

The first version can keep Mission 2–5 locked and clearly labeled. That creates a real sense of destination without inventing unimplemented content. Do not expose Gadgets, Tuning, HVTs, or alternate missions as playable until their runtime integration is real.

### Gameplay

The combat foundation has good choice density. The player can move freely, aim separately from the hull, use a fast dash, contest Lancer dashes, fire a cannon, fire a cone shotgun with shell-by-shell reload, use melee, launch and detonate Astral Blade, grapple, use cover, manage acid, Chew nearby enemies, and hold Devour lock on eligible Tier 2 targets. Chew and Devour are separate resource systems, which protects the decision space from collapsing into one universal meter.

The fixed wave sequence creates a clear teaching order: Grunts, Swarmers, Lancers, then Bastion pressure. Devour is especially promising because it turns a dangerous target into a staged execution with target painting, lunge, five bites, zoom, VFX, SFX, and resource consequences.

The open question is balance, not missing mechanics. Most tuning values are explicitly marked proposed or untested. The current data can support fun, but the repository cannot yet show that a first-time player understands the loop, that the five-wave run has a good length, or that the Devour economy arrives at a satisfying cadence.

**Best updates:** record ten short playtests with the same build and capture time-to-first-kill, time-to-first-dash-kill, first Chew, first Devour, death wave, shotgun empty moments, damage taken, and completion rate. Change one tuning family at a time. The first tuning pass should target readability and recovery windows before adding new enemy types.

### Performance

The implementation has good engineering choices for an arcade canvas game. The simulation uses a fixed step, caps frame delta, limits catch-up steps, interpolates camera and player rendering, caps device pixel ratio at 2, and clears input on focus loss and document visibility changes. The automated baseline reports 120 fixed ticks passing, lint passing, SSR lint passing, and a production build passing.

The missing evidence is device behavior. No FPS, frame-time, memory, battery, audio latency, or WebView measurements are recorded. The renderer redraws the large arena, particles, HUD, minimap, sprites, and effects every frame. Audio events allocate short procedural buffers. These may be fine on desktop and still be too expensive on lower-end Android hardware.

**Best updates:** add a release-only performance HUD with frame time, simulation steps, particle count, active entities, DPR, and canvas dimensions. Run a five-minute stress session on a low-end Android device. Add quality tiers that lower DPR, particle counts, shadow/decals, and minimap update frequency without changing simulation rules.

### Haptics and mobile input

The repository contains no haptic calls and no pointer/touch control layer. `touchAction: none` prevents browser gestures, but it does not create gameplay input. The Capacitor wrapper loads a configured hosted Next runtime. It does not make the game offline and does not add native controls.

This is a release-blocking fun gap for Android. A player cannot reasonably play the desktop control scheme on a phone without an interaction design.

**Best updates:**

1. Add a touch mode with a left virtual movement stick and a right aim/turn stick.
2. Add large action buttons for cannon, shotgun, dash, long dash, Devour/Chew, Blade, Melee, and Grapple.
3. Make buttons context-aware so the screen does not become an unreadable wall of controls.
4. Add short vibration events for dash impact, shotgun full hit, Devour bite, damage, victory, and death.
5. Gate vibration behind a settings toggle and respect reduced-motion preferences.
6. Use Pointer Events so mouse and touch share the same input abstraction.

### Audio feel

The audio layer has unusually good coverage for a no-asset implementation. Cannon combines a descending oscillator and crack. Shotgun combines low body, filtered blast, and mechanical action transient. Devour has bite-index intensity and a distinct final cue. Reload, blade, tether, detonation, acid, enemy death, wave, victory, and death cues are present.

The main fun risk is mix fatigue. Repeated procedural cues can compete with one another because there is no exposed volume hierarchy or event throttling. Browser audio can also start suspended until a user gesture, which makes the first cue dependent on runtime behavior.

**Best updates:** create a small mixer with master, weapons, impacts, UI, and ambience buses. Add a mute button and a one-time audio-unlock prompt only when needed. Give shotgun and Devour priority over low-value repeated cues. Add a short reload tick and a distinct low-health warning layer. Record a mobile audio test with cold launch, background/resume, mute, and repeated firing.

### Visual effects and combat juice

This is the strongest part of the build. The renderer uses visual tank silhouettes and type-specific details for Grunt, Swarmer, Lancer, Bastion, and the player. Combat has muzzle bursts, tracers, shell and round ejection, particles, floating numbers, flashes, screen shake, hitstop, camera lead, Devour zoom, jaw animation, impact particles, armour rings, grapple lines, stun rings, and afterimages.

The feedback is deliberate enough to support a strong arcade feel. The next step is prioritization. When several effects happen at once, the player needs to know which event mattered. A Devour bite, Lancer counter, shotgun full hit, death, and wave clear should not all have the same visual weight.

**Best updates:** define impact tiers. Tier 1 is a normal hit. Tier 2 is a kill or full shotgun hit. Tier 3 is a dash duel win, Devour bite, Bastion break, or wave clear. Give each tier a distinct combination of sound, hitstop, shake, flash, text, and camera treatment. Add a short enemy damage-state flash or armour break state so the player reads progress without relying on floating numbers.

## Highest-value update order

### P0: make the real player loop navigable

Wire the launch flow, menu, pause, result screen, and restart path. Keep the first live route small. Do not expose unimplemented systems as if they work. This should improve first-session clarity more than adding another combat mechanic.

### P0: add touch controls and mobile haptics

Do this before treating the Android wrapper as fun-ready. The wrapper is technically present, but the current input model is not a mobile game model.

### P1: run a balance playtest batch

Use the existing deterministic harness for regression, then run human sessions for fun evidence. Tune movement, wave breather timing, shotgun reload, Devour charge cadence, and death recovery in that order.

### P1: add settings and an audio mix

Expose volume, mute, shake, flash, and touch-control options. Make audio and accessibility settings persistent for the session.

### P1: finish the juice hierarchy

Keep the current VFX set. Add event priority and reduce competition between effects. This is cheaper and safer than replacing the current art direction.

### P2: add replay pull

After the basic route works, add score, fastest clear, damage-taken summary, optional challenge modifiers, and a clear preview of the next mission. Keep New Game+ outside the Mission 5 cap unless the workbook explicitly reopens that scope.

## Human verification gates

These are not claimed as completed by this audit.

1. **First-session gate:** a new player reaches first shot, first dash, first kill, first resource gain, and first wave clear without reading external documentation.
2. **Fun cadence gate:** the player reports at least one intentional choice among dash, shotgun, Chew, Devour, Blade, cover, or grapple in each wave.
3. **Failure gate:** after death, the player understands why they died and can restart within two seconds.
4. **Navigation gate:** the player can enter a mission, pause, resume, restart, return to menu, and reach the results screen without a dead end.
5. **Mobile gate:** touch controls work on a real Android device in portrait and landscape decisions approved by the Director. No action is hidden under browser UI.
6. **Haptics gate:** vibration is noticeable but not constant, can be disabled, and does not fire when reduced motion or haptics are disabled.
7. **Audio gate:** first-launch audio unlock, mute, volume, background/resume, shotgun repetition, and Devour mix all behave as intended.
8. **Performance gate:** a five-minute maximum-pressure run records acceptable frame time and no runaway particle, audio, or memory growth on the target Android device.

## Automated verification recorded for this audit

- `npm test`: **96/96 deterministic tests passed**; **2 browser-only checks skipped**; **120 fixed ticks passed**.
- `npm run lint`: **passed**.
- SSR lint using `eslint.ssr.config.mjs`: **passed**.
- `npm run build`: **passed**.
- Android APK build and device testing: **not claimed**. The repository documents that the sandbox lacks the full `javac` toolchain, Android SDK/ADB, and an approved reachable `TET2_ANDROID_URL`.

## Recommended next decision

Stop expanding combat systems for the next bounded work item. Implement the smallest live menu-to-run-to-results loop, then add touch controls and haptics. Keep the current combat VFX and audio pass as the base. Tune only after a recorded human playtest batch, because the repository already has enough mechanics for a fun first slice and the current uncertainty is in pacing, readability, and access rather than feature count.
