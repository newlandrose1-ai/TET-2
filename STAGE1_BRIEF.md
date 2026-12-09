# GREY FILTER / TANK EAT TANK — Stage 1: The Bite Foundation
## Implementation Brief v1.0

> **Status:** APPROVED — Ready for build  
> **All numeric tuning values are PROPOSED / UNTESTED.**  
> **User's Toxic Causeway reference photo was NOT available on disk.** Layout is designed from the approved description.

---

## 1. Purpose

Prove that driving, aiming, dashing, dash-killing, earning Bite charges and chewing feel rewarding in one memorable arena.

This is a **first playable greybox foundation**, not the full slice. Readable placeholder presentation (clean geometric shapes, strong colour coding, punchy feedback). No dependency on finished art.

## 2. Platform & Tech

| Item | Choice |
|------|--------|
| Engine | HTML5 Canvas (2D), rendered inside a web application |
| Input | Desktop keyboard + mouse (no gamepad this stage) |
| Orientation | Landscape, responsive canvas sizing |
| Framework | Web application with a single full-screen canvas client component |
| Audio | WebAudio API — synthesised SFX, no asset files needed |
| Persistence | Database for run stats (optional stretch) |

## 3. Stage 1 Exclusions

- Other rigs (Wulf, Ace, Echo, Tracker, Apex)
- Rig select screen
- Campaign / mission select
- Hangar / Workshop
- Bosses
- Vertex faction
- Faction-vs-faction combat
- Freak-of-nature events (acid rain, tornado, etc.)
- Full ordnance / gadget catalogue
- Cinematics / cutscenes
- Final art / sprites

---

## 4. Rig: BULWARK

### Identity
Fastest and furthest dash in the game. Rapid relocation and positioning.  
**Combat loop to teach:** dance → dash → defence (blade, dash, armour).

### Controls

| Key | Action |
|-----|--------|
| W/A/S/D | Drive (hull rotation + throttle, responsive tank feel) |
| Mouse | Aim turret (independent of hull) |
| LMB | Main cannon (single shot, cooldown) |
| RMB | Sword-dance melee arc (short range, proposed) |
| SPACE | Standard dash |
| SHIFT | Long dash (8 s cooldown, 2× standard distance, same speed) |
| Q | Astral Blade |
| E | Chew (Bite) |
| R | Restart (after death or victory) |
| F1 | Debug overlay toggle |

### Movement — PROPOSED / UNTESTED

| Parameter | Value | Notes |
|-----------|-------|-------|
| `PLAYER_SPEED` | 180 px/s | Base forward speed |
| `PLAYER_REVERSE_SPEED` | 100 px/s | Reverse |
| `PLAYER_HULL_TURN_SPEED` | 3.5 rad/s | Hull rotation |
| `PLAYER_TURRET_TURN_SPEED` | Instant (snap to mouse) | Turret follows cursor |
| `PLAYER_RADIUS` | 24 px | Collision radius |
| `PLAYER_HEALTH` | 100 | Base health |
| `PLAYER_ARMOUR_CAP` | 150 | Max armour from Astral Blade |

### Standard Dash — PROPOSED / UNTESTED

| Parameter | Value |
|-----------|-------|
| `DASH_DISTANCE` | 200 px |
| `DASH_SPEED` | 900 px/s |
| `DASH_COOLDOWN` | 1.2 s |
| `DASH_DAMAGE` | 60 |
| `DASH_DURATION` | ~0.22 s (distance / speed) |

### Long Dash — PROPOSED / UNTESTED

| Parameter | Value |
|-----------|-------|
| `LONG_DASH_DISTANCE` | 400 px (2× standard) |
| `LONG_DASH_SPEED` | 900 px/s (same as standard) |
| `LONG_DASH_COOLDOWN` | 8.0 s |
| `LONG_DASH_DAMAGE` | 60 (same as standard) |
| `LONG_DASH_DURATION` | ~0.44 s |

### Main Cannon (LMB) — PROPOSED / UNTESTED

| Parameter | Value |
|-----------|-------|
| `CANNON_DAMAGE` | 25 |
| `CANNON_SPEED` | 600 px/s |
| `CANNON_COOLDOWN` | 0.5 s |
| `CANNON_RANGE` | 500 px |

### Sword-Dance Melee (RMB) — PROPOSED / UNTESTED

| Parameter | Value |
|-----------|-------|
| `MELEE_DAMAGE` | 35 |
| `MELEE_ARC` | 120° (±60° from turret facing) |
| `MELEE_RANGE` | 60 px |
| `MELEE_COOLDOWN` | 0.8 s |
| `MELEE_DURATION` | 0.2 s |

---

## 5. Astral Blade (Q)

**Cooldown:** 10 s — PROPOSED / UNTESTED

### Sequence
1. **Launch:** Player presses Q. A large sword projectile fires along the aim (turret) direction.
2. **Tether:** As it flies, enemies within a tether radius of its path are TETHERED (visible energy lines). Tethered enemies are pulled toward the blade's impact zone.
3. **Halt:** The blade STOPS when it:
   - Hits an enemy (embeds in it)
   - Hits any solid object (breakable wall, barricade, solid cover, arena edge)
   - Reaches max range
4. **Prime:** Once halted and tethered enemies are pulled in (brief pull duration), the blade enters PRIMED state:
   - Clear visual tell (pulsing glow, expanded aura)
   - Audio tell (rising hum)
   - HUD prompt: "DASH TO DETONATE"
5. **Detonate:** Player dashes (Space or Shift) while blade is primed → AoE explosion at blade position.
   - ALL damage dealt by the detonation is converted 1:1 into Bulwark ARMOUR (capped at `PLAYER_ARMOUR_CAP`).
   - Detonation damage does NOT award Bite charges (it's not a dash-body-impact kill).
6. **Expire:** If never detonated, blade fades after expiry time.

### Tunables — PROPOSED / UNTESTED

| Parameter | Value |
|-----------|-------|
| `BLADE_SPEED` | 500 px/s |
| `BLADE_MAX_RANGE` | 400 px |
| `BLADE_TETHER_RADIUS` | 120 px |
| `BLADE_PULL_SPEED` | 300 px/s |
| `BLADE_PULL_DURATION` | 0.6 s |
| `BLADE_PRIME_DURATION` | 3.0 s (window to detonate) |
| `BLADE_EXPIRE_TIME` | 4.0 s (total, if never detonated) |
| `BLADE_DETONATE_RADIUS` | 100 px |
| `BLADE_DETONATE_DAMAGE` | 40 (per enemy in radius) |
| `BLADE_COOLDOWN` | 10.0 s |

---

## 6. Armour

- Bulwark has a separate ARMOUR value (starts at 0).
- Armour absorbs ALL incoming damage before health is touched.
- Gained exclusively from Astral Blade detonation (1:1 damage dealt → armour gained).
- Capped at `PLAYER_ARMOUR_CAP` (150).
- Displayed as a distinct layer/bar over the health bar (different colour — proposed: gold/amber).
- Armour persists between waves; resets to 0 on death.

---

## 7. Bite Charges & Chew

### Bite Charges
- **Award:** ONLY dash kills. +1 per qualifying dash kill.
- **Dash kill definition:** The dash body impact itself deals the KILLING blow while the dash is active. The enemy's health reaches 0 from the dash damage.
- **Double-award guard:** Each enemy can award at most one charge (flag on entity).
- **Non-qualifying kills:** Cannon, RMB sword, Astral Blade detonation, acid, chain reactions, environmental — award ZERO charges.
- **Scrap:** Collectible for score/repair ONLY. NEVER awards charges.
- **Cap:** 4 charges maximum.
- **Persistence:** Charges persist until spent. Reset to 0 on death.
- **Visual:** Glowing aura under rig when holding ≥1 charge. Intensity scales with count (1=dim, 4=blazing). 4 pip display on HUD.

### Chew (E)
- **Range:** Contact distance (~40 px, proposed).
- **Tier gating:**

| Enemy Tier | Charges Required | Charges Spent |
|------------|-----------------|---------------|
| Tier 1 | 1 | 1 |
| Tier 2 | 2 | 2 |
| Tier 3 | 4 | 4 (all) |

- **Activation:** Press E when in range of an eligible enemy. Enemy must be alive.
- **VFX:** Bite animation with bite count matching charges spent (1 bite, 2 bites, or 3–4 bites). Brief screen shake + hitstop.
- **Effect:** Instantly devours (kills) the target. Small health refund (proposed: 10 per tier level, so T1=10, T2=20, T3=30).
- **Invulnerability:** Player is invulnerable during chew animation (~0.4 s, proposed).
- **Eligibility display:** Enemies in chew range show icon/outline: GREEN = eligible (sufficient charges), RED = insufficient (shows required count).
- **Only the player bites.** Enemies never bite.

---

## 8. Dash Duels (Limited Scope)

Stage 1 includes player vs ONE execution-capable enemy type: the **Tier 2 Lancer**.

- **Lancer telegraph:** Clear wind-up animation + audio (proposed: 1.0 s telegraph) before dashing at the player.
- **Enemy dash hit on player:** Dash-execution. If player health+armour < threshold (proposed: 50), instant kill. Otherwise, heavy damage (proposed: 80).
- **Player dash vs Lancer dash (collision):**
  - Whoever makes contact first or hits from flank → WINS (loser takes dash-kill damage).
  - Head-on simultaneous collision → BOUNCE: both rigs knocked apart, no damage.
- **Enemy dash kills are NOT bites.** They don't award charges to anyone.
- **No enemy-vs-enemy duels in Stage 1.**
- **No faction-vs-faction in Stage 1.**

---

## 9. Mission: TOXIC CAUSEWAY — Wave Based

### Arena Design

**Top-down industrial arena.** Larger than the screen; camera smoothly follows Bulwark with slight lead toward aim direction.

**Asymmetric layout, spacious.**

#### Clearance Standards — PROPOSED / UNTESTED

| Rule | Value |
|------|-------|
| Main lane width | ≥ 4× Bulwark width (≥ 192 px) |
| Dash lane clearance | ≥ 1.25× long-dash length + turning room (≥ 560 px clear) |
| No acid pool fully severs a lane | Always an alternate path |
| Arena long side | ≥ ~8 long-dash lengths (≥ 3200 px) |

#### Proposed Arena Dimensions — PROPOSED / UNTESTED

| Parameter | Value |
|-----------|-------|
| `ARENA_WIDTH` | 4000 px |
| `ARENA_HEIGHT` | 3000 px |

#### Contents

| Element | Behaviour |
|---------|----------|
| **Acid pools** (permanent) | Toxic green. Dashing across = small damage (proposed: 15). Stopping/driving in = heavy DoT (proposed: 20/s). Affects enemies too. |
| **Solid cover** (permanent) | Low wide plates. Block shots AND movement. Cannot be destroyed. |
| **Destructible cover** | Scrap stacks / barricades. Block shots. A dash plows through them. Cannon can destroy them. Astral Blade stops on them. Drop scrap when destroyed. |

#### Landmark: THE GULLET

A toppled cooling-tower ring placed **off-centre** in one corner of the arena.

- Two broken openings you can dash straight through.
- Acid pool inside the ring.
- Tall / high-contrast visual so it orients you from anywhere.
- Shown on minimap.
- Invites dashes but is NEVER a mandatory route.
- Ring walls are solid cover (block shots and movement); the two openings are dash-width gaps.

### Enemies: Siege Knights (Placeholder Faction)

| Name | Tier | Role | Behaviour |
|------|------|------|-----------|
| **Grunt** | 1 | Light shooter | Fast, fires at player, low HP. Teaches: shooting and dash kills. |
| **Swarmer** | 1 | Rusher | Charges in groups toward player. Very low HP. Teaches: crowd dash kills. |
| **Lancer** | 2 | Execution dasher | Telegraphs, then dashes at player. The duel enemy. Medium HP. |
| **Bastion** | 3 | Heavy tank | Slow, high armour, strong cannon. Only chewable at 4 charges. High HP. |

#### Enemy Tunables — PROPOSED / UNTESTED

| Parameter | Grunt | Swarmer | Lancer | Bastion |
|-----------|-------|---------|--------|---------|
| Health | 40 | 20 | 120 | 250 |
| Speed (px/s) | 120 | 150 | 100 | 60 |
| Damage (shot) | 8 | 5 (ram) | 10 | 20 |
| Fire rate (s) | 1.5 | N/A (melee) | 2.0 | 2.5 |
| Shot speed (px/s) | 350 | N/A | 300 | 250 |
| Shot range (px) | 350 | N/A | 300 | 450 |
| Dash damage | N/A | N/A | 80 | N/A |
| Dash telegraph (s) | N/A | N/A | 1.0 | N/A |
| Dash speed (px/s) | N/A | N/A | 700 | N/A |
| Dash distance (px) | N/A | N/A | 250 | N/A |

### Encounter: 5 Authored Waves

| Wave | Composition | Teaching Goal |
|------|-------------|---------------|
| 1 | 4 Grunts | Shooting, movement, first dash kill → first charge |
| 2 | 3 Grunts + 6 Swarmers | Crowd management, multi-dash-kills, earning charges |
| 3 | 2 Grunts + 2 Lancers | Duel introduction, timing dashes vs Lancer |
| 4 | 2 Grunts + 4 Swarmers + 1 Bastion | Using Astral Blade for armour, chewing the Bastion |
| 5 | 2 Grunts + 4 Swarmers + 2 Lancers + 1 Bastion | Full loop test |

- **Breather:** 3 s pause between waves (proposed).
- **Spawn:** From asymmetric edge entry points with brief warning markers (1.5 s, proposed).
- **Victory:** All waves cleared. Show victory screen.
- **Stuck detection:** If an enemy hasn't moved >5 px in 10 s and can't path to the player, teleport it to nearest valid spawn point. Prevents softlock.

---

## 10. Flow

1. **Entry:** Brief player entry — Bulwark drives in from an edge. Short title overlay: "TOXIC CAUSEWAY".
2. **Tutorial prompts:** In-play text prompts tied to wave context:
   - Wave 1: "WASD to drive, Mouse to aim, LMB to fire"
   - Wave 1 (first dash kill): "SPACE to DASH — Dash kills earn BITE charges!"
   - Wave 2: "RMB for sword-dance melee"
   - Wave 3: "Lancer incoming! Time your dash to counter!"
   - Wave 4: "Q: ASTRAL BLADE — Dash to detonate for ARMOUR! E: CHEW to devour!"
   - Wave 4: "SHIFT: LONG DASH — Double distance, 8s cooldown"
3. **Death:** Death screen with stats + "R to restart".
4. **Victory:** Victory screen with full stats + "R to restart".
5. **Restart (R):** Full state reset. No memory leaks. Clean slate.

---

## 11. HUD & Feedback

### HUD Elements
- **Health bar** (red/green gradient)
- **Armour layer** (gold/amber, overlaid or stacked above health)
- **Dash ready indicator** (icon, fills on cooldown)
- **Long-dash cooldown** (separate icon, 8 s timer)
- **Astral Blade cooldown / PRIMED state** (icon + "DASH TO DETONATE" prompt)
- **Bite charges** (4 pips, glow when filled)
- **Chew eligibility** (on enemies in range)
- **Wave counter** ("Wave 3/5")
- **Minimap** (corner, shows arena outline, Gullet landmark, player dot, enemy dots)

### Feedback
- Hit flashes (white flash on damaged entity)
- Floating damage numbers
- Screen shake (dash kills, chew, detonation, taking heavy damage)
- Dash trails (afterimage/streak)
- Tether lines (Astral Blade)
- Detonation flash
- Bite VFX (chomping jaws)
- Acid sizzle particles

### Audio (WebAudio Synthesised)
- Cannon fire (short burst)
- Dash whoosh
- Dash-kill crunch
- Bite chomps (1–4 depending on tier)
- Blade launch swoosh
- Tether hum
- Blade detonate boom
- Acid sizzle
- Enemy death pop
- Wave start horn
- Victory fanfare
- Death thud

---

## 12. Debug Overlay (F1)

Toggle overlay that draws:
- All collision boxes/circles (entities, cover, acid)
- Bulwark footprint circle
- Standard dash range circle (from current position)
- Long-dash range circle
- Astral Blade tether radius (when active)
- Melee arc
- Enemy aggro/detection ranges
- FPS counter
- Entity count

Purpose: validate clearance standards and dash routes against real collision.

---

## 13. Automated Self-Test

Accessible via `?selftest` query parameter. Runs headless logic tests and reports results on-screen:

| Test | Assertion |
|------|-----------|
| Dash kill awards +1 charge | Spawn enemy at 1 HP, execute dash kill → charges === 1 |
| No double award | Same enemy dash-killed twice check → still 1 |
| Cap at 4 | 5 consecutive dash kills → charges === 4 |
| Cannon kill awards 0 | Kill enemy with cannon → charges unchanged |
| Melee kill awards 0 | Kill enemy with RMB → charges unchanged |
| Blade detonation kill awards 0 | Kill enemy with detonation → charges unchanged |
| Scrap awards 0 charges | Collect scrap → charges unchanged |
| Chew T1 costs 1 | Chew T1 with 1 charge → charges === 0 |
| Chew T2 costs 2 | Chew T2 with 2 charges → charges === 0 |
| Chew T3 costs 4 | Chew T3 with 4 charges → charges === 0 |
| Chew T1 blocked at 0 | Attempt chew with 0 charges → rejected |
| Chew T2 blocked at 1 | Attempt chew with 1 charge → rejected |
| Chew T3 blocked at 3 | Attempt chew with 3 charges → rejected |
| Death resets charges | Die with charges → charges === 0 |
| Armour absorbs first | Take 30 damage with 20 armour, 100 HP → HP === 90, armour === 0 |
| Restart resets all | Restart → HP full, armour 0, charges 0, wave 1 |

---

## 14. Database (Run Stats)

Persist completed run stats for future reference:

```
RunStats {
  id, timestamp, outcome (victory/death/restart),
  wave_reached, time_elapsed,
  dash_kills, total_kills, charges_earned, charges_spent,
  chews_performed, armour_gained_total,
  damage_dealt, damage_taken, scrap_collected
}
```

---

## 15. Visual Style

**Greybox industrial.** Clean geometric shapes, no finished art.

| Element | Colour |
|---------|--------|
| Arena floor | Dark charcoal (#1a1a2e) |
| Arena walls | Steel grey (#4a4a5a) |
| Acid pools | Toxic green (#39FF14) with animated ripple |
| Bulwark | Cyan (#00E5FF) with brighter turret |
| Bulwark armour glow | Gold/Amber (#FFB300) |
| Bite aura | Electric purple (#BB86FC) scaling intensity |
| Grunt enemies | Warning red (#FF5252) |
| Swarmer enemies | Orange (#FF9100) |
| Lancer enemies | Deep red (#D50000) with dash telegraph yellow |
| Bastion enemies | Dark crimson (#8B0000) with heavy outline |
| Solid cover | Steel blue-grey (#607D8B) |
| Destructible cover | Rust brown (#8D6E63) |
| The Gullet | High-contrast white/light grey ring (#CFD8DC) |
| Astral Blade | Bright cyan trail + gold detonation |
| HUD | Semi-transparent dark panels |

---

## 16. Config Module

ALL tunables live in ONE file: `lib/game/config.ts`.

No magic numbers in game logic. Every tunable is imported from config.

All values labelled in code comments as `// PROPOSED / UNTESTED`.

---

## 17. Acceptance Criteria

From the handover, evidence required:

- [ ] Bulwark has a distinct, usable combat loop (drive → dash → blade → armour → chew)
- [ ] Dash routes remain spacious with actual collision enabled (verify via F1 debug overlay)
- [ ] Only qualifying dash kills award charges, exactly once per kill (self-test passes)
- [ ] Non-dash kills and scrap award no Bite charges (self-test passes)
- [ ] Charge thresholds, costs, and chew eligibility match approved rules (self-test passes)
- [ ] Enemy interactions cannot leave the mission impossible (stuck detection active)
- [ ] Mission supports completion, death, and clean restart
- [ ] The Gullet aids orientation without choking movement
- [ ] Essential combat states are readable during play (HUD, eligibility, cooldowns)

### Vibe Check (to be scored AFTER playtesting — not pre-awarded)
- Flow: 0–2
- Soul: 0–2
- Art: 0–2
- Anchor Match: 0–2
- Clarity: 0–2
- Handover State: 0–2

Pass requires ≥ 10/12. Flow and Anchor Match must both = 2. Zero in Flow, Anchor Match, or Clarity triggers reset.

**Scores will NOT be awarded until evidence from play exists.**
