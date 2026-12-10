# Tank Eat Tank 2: Hungry — staged build plan

**Status:** IN PROGRESS  
**Canon source:** Director-supplied Master Game Bible context, 2026-12-10  
**Scope cap:** Mission 5 for implementation planning; campaign material beyond that remains recorded but out of current build scope.  
**Current stage:** Stage 1 — canon contracts and registration

## Build rules

- LOCKED content is implemented as written.
- PROPOSED content is clearly marked and is not silently promoted to canon.
- OPEN content is recorded as a blocker or review gate; no guessed names, numbers, mechanics, or lore are added.
- Existing live runtime behavior is not called verified merely because a contract or automated test exists.
- Human playtest remains a separate gate from automated validation.
- Each completed stage records its files, systems touched, automated evidence, and remaining human verification.

## Stage 0 — Bible and source boundary

**State:** recorded; no new gameplay code.  

Capture the Director-supplied identity, pillars, campaign structure, roster boundaries, faction concepts, enemy tier rules, and status vocabulary. Preserve unresolved items as OPEN. Do not implement content outside the approved scope cap.

## Stage 1 — Canon contracts and registration

**State:** IN PROGRESS.  

- Register the three playable rig identities: Bulwark, Wulf, and Ace.
- Register the locked Foundry and Vertex enemy concepts and tier rules.
- Record which details are LOCKED, PROPOSED, or OPEN.
- Add deterministic registry checks for duplicate IDs, missing statuses, and invalid tier/devour combinations.
- Do not change the live enemy union or spawn route in this stage.

## Stage 2 — Bulwark canon alignment

**State:** READY AFTER STAGE 1.  

Align the live Bulwark runtime with the locked Astral Blade, Bite/Chew economy, Dash Duel, dash-set, movement, and Malice II visual requirements. Existing code may be reused only where behavior matches the registry. Human playtest gates remain EMPTY until performed.

## Stage 3 — Foundry runtime slice

**State:** BLOCKED BY DESIGN GATES.  

Implement Aphids, Grunts, Brute, Demolition Tank, Artillery, and Armoured Brute through the shared enemy/AI/cover/weapon systems. Runtime stats, exact spawn pacing, and any missing behavior must come from an approved locked source before integration. The live current roster is not silently renamed or replaced in Stage 1.

## Stage 4 — Wulf and Ace runtime slices

**State:** BLOCKED BY RUNTIME ROUTE AND PLAYTEST GATES.  

Wire rig selection, loadout state, rig-specific tutorials, Wulf's Pup and territory loop, and Ace's twin-armament/Molotov loop. The existing pure contracts are foundations, not proof of reachability.

## Stage 5 — Vertex runtime slice

**State:** BLOCKED BY OPEN DETAIL AND CAMPAIGN GATES.  

Implement Drone, Saw Unit, Crescent-Laser Tank, Split Tank, and Hunter/Assassin using the locked concepts. Preserve OPEN mechanics and do not invent Vertex doctrine details. Vertex campaign entry remains tied to M4 as supplied.

## Stage 6 — Mission routing through the approved cap

**State:** BLOCKED BY ARENA AND CAMPAIGN DATA GATES.  

Wire the approved fixed mission route and unique arenas only after the Director supplies or approves the missing arena names, modifiers, and New Game+ rules. No random mission deployment is introduced.

## Stage 7 — Verification and handover

**State:** NOT STARTED.  

Run automated checks, browser checks, and recorded human playtests separately. Mark each checklist item EMPTY, IN PROGRESS, DONE, BLOCKED, or VERIFIED according to the Bible rules. Prepare a release-ready handover only after Flow and Anchor Match reach 2 and the total vibe score reaches at least 10/12.

## Stage 1 exit gate

Stage 1 may advance when the canon registry tests pass and the registry audit clearly reports the remaining OPEN/PROPOSED implementation gates. This is an automated contract gate, not a human playtest pass.
