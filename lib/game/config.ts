// ============================================================
// GREY FILTER / TANK EAT TANK — Stage 1 Config
// ALL tunables in ONE file. No magic numbers in game logic.
// ALL values are PROPOSED / UNTESTED unless stated otherwise.
// ============================================================

export const CONFIG = {
  // ── Arena ──────────────────────────────────────────────────
  ARENA_WIDTH: 4000,   // PROPOSED / UNTESTED
  ARENA_HEIGHT: 3000,  // PROPOSED / UNTESTED
  ARENA_BG: '#1a1a2e',
  ARENA_WALL_COLOR: '#4a4a5a',
  ARENA_WALL_THICKNESS: 20,

  // ── Simulation / Input ────────────────────────────────────
  FIXED_DT: 1 / 120,         // s, fixed simulation step (same result at 60 / 144 Hz)
  MAX_FRAME_DT: 0.1,         // s, clamp for long frames (tab switch, hitch)
  MAX_STEPS_PER_FRAME: 12,
  INPUT_BUFFER: 0.1,         // s, a dash/ability press stays live this long  PROPOSED / UNTESTED

  // ── Camera ─────────────────────────────────────────────────
  CAMERA_LEAD: 110,           // px ahead toward aim direction  PROPOSED / UNTESTED
  CAMERA_VELOCITY_LEAD: 0.18, // s of travel to look ahead       PROPOSED / UNTESTED
  CAMERA_FOLLOW_RATE: 7,      // 1/s, exponential follow (time-based) PROPOSED / UNTESTED
  CAMERA_ZOOM: 1,             // world px per CSS px

  // ── Player (Bulwark) ──────────────────────────────────────
  // Arcade top-down movement: WASD = screen up/left/down/right, no tank steering.
  PLAYER_SPEED: 280,           // px/s top speed  PROPOSED / UNTESTED
  PLAYER_ACCEL: 3000,          // px/s² (0→top in ~0.09s, snappy) PROPOSED / UNTESTED
  PLAYER_STOP_DECEL: 3600,     // px/s² on key release (near-instant stop) PROPOSED / UNTESTED
  PLAYER_OVERSPEED_DRAG: 4,    // 1/s bleed of dash carry above top speed PROPOSED / UNTESTED
  PLAYER_FACING_RATE: 18,      // 1/s, how fast the hull sprite swings to face travel PROPOSED / UNTESTED
  PLAYER_RADIUS: 24,           // px    PROPOSED / UNTESTED
  PLAYER_HEALTH: 100,          // PROPOSED / UNTESTED
  PLAYER_ARMOUR_CAP: 150,      // PROPOSED / UNTESTED
  PLAYER_COLOR: '#00E5FF',
  PLAYER_TURRET_COLOR: '#00BCD4',
  PLAYER_ARMOUR_COLOR: '#FFB300',
  PLAYER_BITE_AURA_COLOR: '#BB86FC',

  // ── Standard Dash ─────────────────────────────────────────
  DASH_DISTANCE: 200,    // px  PROPOSED / UNTESTED
  DASH_SPEED: 900,       // px/s PROPOSED / UNTESTED
  DASH_COOLDOWN: 1.2,    // s   PROPOSED / UNTESTED
  DASH_DAMAGE: 60,       // PROPOSED / UNTESTED
  DASH_EXIT_SPEED: 360,  // px/s momentum carried out of a dash PROPOSED / UNTESTED

  // ── Long Dash ─────────────────────────────────────────────
  LONG_DASH_DISTANCE: 400,  // 2× standard  PROPOSED / UNTESTED
  LONG_DASH_SPEED: 900,     // same speed    PROPOSED / UNTESTED
  LONG_DASH_COOLDOWN: 8.0,  // s             PROPOSED / UNTESTED
  LONG_DASH_DAMAGE: 60,     // PROPOSED / UNTESTED
  LONG_DASH_EXIT_SPEED: 400, // px/s PROPOSED / UNTESTED

  // ── Main Cannon (LMB) ─────────────────────────────────────
  CANNON_DAMAGE: 60,     // canon: kills Tier 2 specialists in 1–2 shots, never 3 PROPOSED / UNTESTED
  CANNON_SPEED: 600,     // px/s PROPOSED / UNTESTED
  CANNON_COOLDOWN: 1.5,  // s    canon: tap-to-fire, one shot every 1.5 s PROPOSED / UNTESTED
  CANNON_RANGE: 500,     // px   PROPOSED / UNTESTED
  CANNON_COLOR: '#FFEB3B',
  CANNON_RADIUS: 4,

  // ── Sword-Dance Melee (see BINDINGS.melee) ─────────────────
  MELEE_DAMAGE: 35,      // PROPOSED / UNTESTED
  MELEE_ARC: 120,        // degrees (±60° from turret) PROPOSED / UNTESTED
  MELEE_RANGE: 60,       // px   PROPOSED / UNTESTED
  MELEE_COOLDOWN: 0.8,   // s    PROPOSED / UNTESTED
  MELEE_DURATION: 0.2,   // s    PROPOSED / UNTESTED
  MELEE_COLOR: '#E040FB',

  // ── Astral Blade (Q) ──────────────────────────────────────
  BLADE_SPEED: 500,            // px/s PROPOSED / UNTESTED
  BLADE_MAX_RANGE: 400,        // px   PROPOSED / UNTESTED
  BLADE_TETHER_RADIUS: 120,    // px   PROPOSED / UNTESTED
  BLADE_PULL_SPEED: 300,       // px/s PROPOSED / UNTESTED
  BLADE_PULL_DURATION: 0.6,    // s    PROPOSED / UNTESTED
  BLADE_PRIME_DURATION: 3.0,   // s    PROPOSED / UNTESTED
  BLADE_EXPIRE_TIME: 4.0,      // s    PROPOSED / UNTESTED
  BLADE_DETONATE_RADIUS: 100,  // px   PROPOSED / UNTESTED
  BLADE_DETONATE_DAMAGE: 40,   // per enemy PROPOSED / UNTESTED
  BLADE_COOLDOWN: 10.0,        // s    PROPOSED / UNTESTED
  BLADE_COLOR: '#00E5FF',
  BLADE_DETONATE_COLOR: '#FFB300',

  // ── Bite Charges ──────────────────────────────────────────
  CHARGE_CAP: 4,
  CHARGE_PER_DASH_KILL: 1,

  // ── Chew ──────────────────────────────────────────────────
  CHEW_RANGE: 40,         // px  PROPOSED / UNTESTED
  CHEW_DURATION: 0.4,     // s   PROPOSED / UNTESTED
  CHEW_HEAL_PER_TIER: 10, // T1=10, T2=20, T3=30 PROPOSED / UNTESTED
  CHEW_COLOR: '#BB86FC',

  // ── Acid ──────────────────────────────────────────────────
  ACID_DASH_DAMAGE: 15,   // one-time when dashing through PROPOSED / UNTESTED
  ACID_DOT: 20,           // per second standing in it     PROPOSED / UNTESTED
  ACID_COLOR: '#39FF14',

  // ── Scrap ─────────────────────────────────────────────────
  SCRAP_HEAL: 5,          // health per pickup  PROPOSED / UNTESTED
  SCRAP_SCORE: 10,        // points per pickup  PROPOSED / UNTESTED
  SCRAP_COLOR: '#8D6E63',
  SCRAP_RADIUS: 8,

  // ── Enemies ───────────────────────────────────────────────
  ENEMY_COLORS: {
    grunt: '#FF5252',
    swarmer: '#FF9100',
    lancer: '#D50000',
    bastion: '#8B0000',
  },

  GRUNT: {
    health: 40, speed: 120, damage: 8, fireRate: 1.5,
    shotSpeed: 350, shotRange: 350, radius: 18, tier: 1,
  },
  SWARMER: {
    health: 20, speed: 150, ramDamage: 5, radius: 14, tier: 1,
    chargeDistance: 80, // px to start ramming
  },
  LANCER: {
    health: 120, speed: 100, damage: 10, fireRate: 2.0,
    shotSpeed: 300, shotRange: 300, radius: 22, tier: 2,
    dashDamage: 80, dashTelegraph: 1.0, dashSpeed: 700,
    dashDistance: 250, executionThreshold: 50,
  },
  BASTION: {
    health: 250, speed: 60, damage: 20, fireRate: 2.5,
    shotSpeed: 250, shotRange: 450, radius: 30, tier: 3,
  },

  // ── Waves ─────────────────────────────────────────────────
  WAVE_BREATHER: 3.0,      // s between waves PROPOSED / UNTESTED
  SPAWN_WARNING_TIME: 1.5,  // s spawn marker  PROPOSED / UNTESTED
  STUCK_CHECK_TIME: 10.0,   // s before teleporting stuck enemy
  STUCK_MOVE_THRESHOLD: 5,  // px

  WAVES: [
    // Wave 1: 4 Grunts
    { enemies: [{ type: 'grunt' as const, count: 4 }] },
    // Wave 2: 3 Grunts + 6 Swarmers
    { enemies: [{ type: 'grunt' as const, count: 3 }, { type: 'swarmer' as const, count: 6 }] },
    // Wave 3: 2 Grunts + 2 Lancers
    { enemies: [{ type: 'grunt' as const, count: 2 }, { type: 'lancer' as const, count: 2 }] },
    // Wave 4: 2 Grunts + 4 Swarmers + 1 Bastion
    { enemies: [{ type: 'grunt' as const, count: 2 }, { type: 'swarmer' as const, count: 4 }, { type: 'bastion' as const, count: 1 }] },
    // Wave 5: 2 Grunts + 4 Swarmers + 2 Lancers + 1 Bastion
    { enemies: [{ type: 'grunt' as const, count: 2 }, { type: 'swarmer' as const, count: 4 }, { type: 'lancer' as const, count: 2 }, { type: 'bastion' as const, count: 1 }] },
  ],

  // ── Cover / Environment ───────────────────────────────────
  SOLID_COVER_COLOR: '#607D8B',
  DESTRUCTIBLE_COVER_COLOR: '#8D6E63',
  DESTRUCTIBLE_COVER_HEALTH: 40,
  GULLET_COLOR: '#CFD8DC',
  GULLET_ACID_COLOR: '#39FF14',

  // ── HUD ───────────────────────────────────────────────────
  HUD_BG: 'rgba(18, 20, 24, 0.85)', // graphite panels, cyan edge drawn in renderer
  HUD_TEXT_COLOR: '#E0E0E0',
  HUD_HEALTH_COLOR: '#4CAF50',
  HUD_HEALTH_LOW_COLOR: '#F44336',

  // ── Dash Duel ─────────────────────────────────────────────
  DUEL_BOUNCE_DISTANCE: 60, // px apart on tie PROPOSED / UNTESTED

  // ── Minimap ───────────────────────────────────────────────
  MINIMAP_SIZE: 160,
  MINIMAP_MARGIN: 12,

  // ── Feedback ──────────────────────────────────────────────
  SCREEN_SHAKE_DASH_KILL: 6,
  SCREEN_SHAKE_CHEW: 10,
  SCREEN_SHAKE_DETONATE: 8,
  SCREEN_SHAKE_HIT: 3,
  SCREEN_SHAKE_DECAY_RATE: 9.75, // 1/s (≈ old 0.85/frame at 60 Hz, now refresh-independent)
  HITSTOP_DURATION: 0.08, // s

  // ── Entry ─────────────────────────────────────────────────
  ENTRY_DURATION: 2.0, // s

  // ══ STAGE 2: DEVOUR ECONOMY & FEEDBACK ══════════════════════
  // Devour charges are a SEPARATE pool from Chew/Bite charges. Never shared, never converted.
  // All values PROPOSED / UNTESTED — tune by playtest (target ~2 Devours per run).
  DEVOUR_CAP: 3,                    // initial cap PROPOSED / UNTESTED
  BLOODLUST_PER_CHARGE: 100,        // meter fills → +1 Devour charge PROPOSED / UNTESTED
  BLOODLUST_PER_CRIT: 8,            // per critical cannon hit PROPOSED / UNTESTED
  BLOODLUST_PER_SHOTGUN_KILL: 15,   // per shotgun kill PROPOSED / UNTESTED
  // Crit = cannon hit fired from point-blank range, OR on a Lancer caught exposed
  // (telegraphing / recovering from its dash). Enemies always face the player, so no rear-arc rule.
  CRIT_POINT_BLANK: 140,            // px from muzzle to target PROPOSED / UNTESTED
  CRIT_MULT: 1.5,                   // PROPOSED / UNTESTED
  DEVOUR_ELIGIBLE_TIER: 2,          // Tier 2 Specialists ONLY (fodder, HVT, bosses never)

  // Targeting (hold BINDINGS.devourLock)
  DEVOUR_RANGE: 420,          // px PROPOSED / UNTESTED
  DEVOUR_LOCK_TIME: 1.0,      // s of continuous paint to lock PROPOSED / UNTESTED
  DEVOUR_SWITCH_MARGIN: 60,   // px cursor hysteresis before paint jumps target PROPOSED / UNTESTED

  // Execution
  DEVOUR_LUNGE_TIME: 0.25,      // s PROPOSED / UNTESTED
  DEVOUR_BITES: 5,
  DEVOUR_BITE_INTERVAL: 0.8,    // s auto-advance per bite (0.25 + 5×0.8 = 4.25 s) PROPOSED / UNTESTED
  DEVOUR_MIN_BITE_GAP: 0.18,    // s minimum between Space chomps PROPOSED / UNTESTED
  DEVOUR_MAX_TIME: 5.0,         // s hard cap
  DEVOUR_ZOOM: 1.5,             // camera zoom while biting PROPOSED / UNTESTED
  DEVOUR_ZOOM_RATE: 8,          // 1/s exp approach PROPOSED / UNTESTED
  DEVOUR_BITE_ZOOM_PUNCH: 0.16, // transient visual punch on each bite; no timing/collision effect
  DEVOUR_SCALE_PER_BITE: 0.15,  // enemy shrinks 1 → 0.25 PROPOSED / UNTESTED
  DEVOUR_PULL_PER_BITE: 0.3,    // fraction of gap to maw closed per bite PROPOSED / UNTESTED
  DEVOUR_COLOR: '#FF1744',

  // Shotgun (BINDINGS.shotgun) — 4 shells
  SHOTGUN_SHELLS: 4,
  // Canon (Combat Systems): the cone itself is the consistent damage zone — pellets are visual only.
  SHOTGUN_RANGE: 300,          // px max reach PROPOSED / UNTESTED
  SHOTGUN_CLOSE_RANGE: 110,    // px full damage inside this (point blank / "full hit") PROPOSED / UNTESTED
  SHOTGUN_ARC: 50,             // deg total cone PROPOSED / UNTESTED
  SHOTGUN_DAMAGE: 130,         // point-blank: one-hits Tier 1/2 (Lancer 120), never a Tier 3 (250) PROPOSED / UNTESTED
  SHOTGUN_MIN_MULT: 0.35,      // damage multiplier at max range (significant falloff) PROPOSED / UNTESTED
  SHOTGUN_PELLETS: 7,          // visual tracers only PROPOSED / UNTESTED
  SHOTGUN_COOLDOWN: 1.5,       // s between shots (canon) PROPOSED / UNTESTED
  SHOTGUN_RELOAD_PER_SHELL: 1.5, // s per shell; auto shell-by-shell reload starts when empty (canon) PROPOSED / UNTESTED
  SCRAP_SHELLS_PER_PICKUP: 1,  // Scrap also tops up shells PROPOSED / UNTESTED
  SHOTGUN_COLOR: '#FF8A65',

  // Feedback pass (provisional)
  FEEDBACK_CANNON_HITSTOP: 0.06,   // s PROPOSED / UNTESTED
  FEEDBACK_CANNON_TRAUMA: 0.5,     // 0..1 PROPOSED / UNTESTED
  FEEDBACK_SHOTGUN_HITSTOP: 0.035, // s PROPOSED / UNTESTED
  FEEDBACK_SHOTGUN_TRAUMA: 0.32,   // 0..1 PROPOSED / UNTESTED
  SHAKE_MAX_PX: 20,                // trauma 1.0 = 20 px PROPOSED / UNTESTED
  SHAKE_SCALE_STEPS: [1, 0.5, 0] as readonly number[], // F2 cycles

  // Smart reticle
  RETICLE_SIZE: 12,
  RETICLE_READY_SCALE: 1.25,
  RETICLE_COLOR: '#E0F7FA',

  // Target Vertical HUD — one contract block; values are locked by P025 unless marked provisional.
  TARGET_VERTICAL: {
    RETICLE_HALF_WIDTH: 14,
    RETICLE_HALF_HEIGHT: 34,
    LOCK_RADIUS: 80,
    RELEASE_RADIUS: 110,
    TIGHTEN_SECONDS: 0.10,
    RELEASE_SECONDS: 0.18,
    HEALTH_WARNING_RATIO: 0.5,
    HEALTH_CRITICAL_RATIO: 0.25,
    GHOST_DRAIN_SECONDS: 0.22,
    MAX_HIT_MARKERS: 4,
    LOCK_COLOR: '#E0F7FA',
    TARGETED_COLOR: '#FF5252',
    HEALTH_COLOR: '#4CAF50',
    HEALTH_WARNING_COLOR: '#FFB300',
    HEALTH_CRITICAL_COLOR: '#F44336',
    ARMOUR_COLOR: '#FFB300',
    HIT_MARKER_COLOR: '#FFFFFF',
  },

  // ── Input bindings — ONE block; rebinding = one edit here ──
  // Keyboard = KeyboardEvent.code. Mouse = 'Mouse0' (left) / 'Mouse2' (right).
  BINDINGS: {
    cannon: ['Mouse0'],
    shotgun: ['Mouse2'],                 // press or hold; respects cooldown + shells
    melee: ['KeyF'],                     // sword-dance (moved off RMB, PROPOSED)
    devourLock: ['KeyE'],                // HOLD with a Devour charge + Tier 2 in range (PROPOSED)
    chew: ['KeyE'],                      // TAP; yields to devourLock whenever Devour can paint
    dash: ['Space'],                     // also CHOMP during a Devour execution
    longDash: ['ShiftLeft', 'ShiftRight'],
    blade: ['KeyQ'],
    grapple: ['KeyG'],                   // Stage 3 grapple hook, fires along the turret (PROPOSED)
  },

  // ══ STAGE 3: SMART COVER, RUBBLE & GRAPPLE ═════════════════
  // ONE Smart Cover type (two heights: low / tall). No reinforced or armour-value variants, ever.
  // All values PROPOSED / UNTESTED unless marked LOCKED.
  SMART_COVER_INTEGRITY: 100,       // cosmetic only — cannon chips it visually, never destroys PROPOSED / UNTESTED
  LOW_COVER_COLOR: '#9E8B6E',
  TALL_COVER_COLOR: '#7A6A58',
  SHOTGUN_COVER_RANGE: 180,         // px muzzle→cover edge at which the shotgun destroys Smart Cover PROPOSED / UNTESTED
  BREACH_STUN_PLAYER: 2,            // s LOCKED
  BREACH_STUN_ENEMY: 4,             // s LOCKED
  COVER_ACTIVE_WINDOW: 0.6,         // s since last cannon shot that counts as "firing over" cover PROPOSED / UNTESTED
  COVER_ACTIVE_DIST: 36,            // px hull-edge→cover gap that counts as hugging PROPOSED / UNTESTED
  RUBBLE_RADIUS_PAD: 30,            // px added around the destroyed block PROPOSED / UNTESTED
  RUBBLE_SLOW: 0.6,                 // speed multiplier while crossing PROPOSED / UNTESTED
  RUBBLE_DASH_SPEED_MULT: 0.85,     // dash through rubble: 15% slower LOCKED
  RUBBLE_DASH_RANGE_MULT: 0.85,     // dash through rubble: 15% less range LOCKED
  RUBBLE_DASH_CLEARS: false,        // OPEN CALL (playtest): does a dash clear the rubble it crosses?
  RUBBLE_COLOR: '#6D5F50',
  GRAPPLE_COOLDOWN: 7,              // s LOCKED
  GRAPPLE_RANGE: 460,               // px PROPOSED / UNTESTED
  GRAPPLE_PULL_SPEED: 760,          // px/s PROPOSED / UNTESTED
  GRAPPLE_ARRIVE_PAD: 10,           // px beyond hull radius at which the pull completes PROPOSED / UNTESTED
  GRAPPLE_EXIT_SPEED: 380,          // px/s momentum carried out of the pull (bleeds like dash carry) PROPOSED / UNTESTED
  GRAPPLE_ANCHOR_RADIUS: 16,        // px hit radius of anchor / wreckage / elevated points
  GRAPPLE_COLOR: '#B0BEC5',
} as const;

export type EnemyType = 'grunt' | 'swarmer' | 'lancer' | 'bastion';
export type Outcome = 'victory' | 'death' | 'restart';
