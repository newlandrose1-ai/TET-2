// ============================================================
// GREY FILTER / TANK EAT TANK — Game Engine
// Full game loop: update, render, input, AI, waves
// ============================================================
import { CONFIG } from './config';
import type { EnemyType } from './config';
import type {
  Player, Enemy, Projectile, AstralBlade, CoverBlock, AcidPool,
  Scrap, FloatingText, Particle, SpawnMarker, GameStats, GulletLandmark, Vec2,
  RubbleField, GrappleAnchor, GrappleState, CoverEvent,
} from './types';
import {
  createGullet, createAcidPools, createSolidCover, createDestructibleCover,
  getSpawnPoints, getPlayerStart, resetIdCounter,
} from './arena';
import * as SFX from './audio';
import { haptics } from './haptics';
import { isHeld, bindLabel } from './bindings';
import { shotgunCapacityForRig, type RuntimeRigId } from './rigs';
import { AI_LOS_INTERVAL, aiMoveDirection, chooseEnemyAiState, updateLastKnownPosition } from './ai';
import {
  liveSmartCover, chipCover, explodeAt, shotgunBlast, rubbleAt, rubbleSpeedMult,
  updateRubbleOccupancy, clearRubbleAt, forgetRubbleOccupant, findActiveCover,
  destroySmartCover, onCoverEvent, segmentRectT,
} from './cover';

// ============================================================
// Helpers
// ============================================================
let _eid = 0;
function eid() { return `e_${_eid++}`; }
function dist(a: Vec2, b: Vec2) { return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2); }
function norm(v: Vec2): Vec2 {
  const d = Math.sqrt(v.x * v.x + v.y * v.y) || 1;
  return { x: v.x / d, y: v.y / d };
}
function angleDiff(a: number, b: number): number {
  const d = ((b - a) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  return d;
}
function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
function clamp(v: number, min: number, max: number) { return Math.max(min, Math.min(max, v)); }
function pointInRect(px: number, py: number, rx: number, ry: number, rw: number, rh: number) {
  return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
}
function circleRectOverlap(cx: number, cy: number, cr: number, rx: number, ry: number, rw: number, rh: number): boolean {
  const closestX = clamp(cx, rx, rx + rw);
  const closestY = clamp(cy, ry, ry + rh);
  return (cx - closestX) ** 2 + (cy - closestY) ** 2 <= cr * cr;
}

// ============================================================
// Game State
// ============================================================
export interface GameState {
  rigId: RuntimeRigId;
  player: Player;
  enemies: Enemy[];
  projectiles: Projectile[];
  blade: AstralBlade | null;
  solidCover: CoverBlock[];
  destructibleCover: CoverBlock[];
  acidPools: AcidPool[];
  scraps: Scrap[];
  floatingTexts: FloatingText[];
  particles: Particle[];
  spawnMarkers: SpawnMarker[];
  gullet: GulletLandmark;
  // wave / game state
  currentWave: number;
  waveState: 'entry' | 'breather' | 'spawning' | 'active' | 'victory' | 'death';
  waveTimer: number;
  entryTimer: number;
  gameTime: number;
  // Short aggressive-play chain; expires quickly so it rewards momentum, not waiting.
  killChain: number;
  killChainTimer: number;
  // camera
  camX: number;
  camY: number;
  // screen shake
  shakeAmount: number;
  // hitstop
  hitstopTimer: number;
  // tutorial prompts
  activePrompt: string;
  promptTimer: number;
  promptsShown: Set<string>;
  // stats
  stats: GameStats;
  // debug
  debugOverlay: boolean;
  // input state (keys = KeyboardEvent.code values, e.g. 'KeyW', 'Space')
  keys: Set<string>;
  // buffered presses: seconds remaining before the press expires
  buffer: InputBuffer;
  // previous tick positions for render interpolation
  prevCamX: number;
  prevCamY: number;
  prevPX: number;
  prevPY: number;
  dpr: number;
  mouseX: number;
  mouseY: number;
  mouseWorldX: number;
  mouseWorldY: number;
  lmbDown: boolean;
  rmbDown: boolean;
  // canvas dimensions
  canvasW: number;
  canvasH: number;
  // self-test mode
  selfTest: boolean;
  // Stage 2: Devour state machine, accessibility settings, camera zoom
  devour: DevourState;
  settings: FeedbackSettings;
  camZoom: number;
  prevCamZoom: number;
  // Stage 3: rubble fields, grapple points, live grapple, cover event log (capped)
  rubble: RubbleField[];
  anchors: GrappleAnchor[];
  grapple: GrappleState | null;
  coverEvents: CoverEvent[];
}

export type DevourPhase = 'idle' | 'painting' | 'lunge' | 'biting';
export interface DevourState {
  phase: DevourPhase;
  targetId: string | null;
  lockTimer: number;   // painting progress (s)
  biteIndex: number;   // bites completed
  biteTimer: number;   // time since last bite (s)
  elapsed: number;     // time since lock committed (s)
  biteFlash: number;   // visual pulse after each bite (s)
  cycleRequests: number; // wheel notches queued by input layer
  hoverId: string | null; // eligible target under the cursor last tick (point-to-switch fires only on change)
}
export interface FeedbackSettings {
  shakeScale: number;  // 1 / 0.5 / 0 (F2)
  flashes: boolean;    // F3
}

export function createDevourState(): DevourState {
  return { phase: 'idle', targetId: null, lockTimer: 0, biteIndex: 0, biteTimer: 0, elapsed: 0, biteFlash: 0, cycleRequests: 0, hoverId: null };
}

export interface InputBuffer {
  dash: number;
  longDash: number;
  blade: number;
  chew: number;
  fire: number;
  melee: number;
  shotgun: number;
  chomp: number;
  grapple: number;
}

export function emptyBuffer(): InputBuffer {
  return { dash: 0, longDash: 0, blade: 0, chew: 0, fire: 0, melee: 0, shotgun: 0, chomp: 0, grapple: 0 };
}

// ============================================================
// Create initial state
// ============================================================
export function createInitialState(canvasW: number, canvasH: number, selfTest: boolean = false, rigId: RuntimeRigId = 'bulwark'): GameState {
  _eid = 0;
  resetIdCounter();
  const start = getPlayerStart();
  const shotgunCapacity = shotgunCapacityForRig(rigId, CONFIG.SHOTGUN_SHELLS);
  return {
    rigId,
    player: {
      rigId,
      x: start.x, y: CONFIG.ARENA_HEIGHT + 100, // starts off-screen for entry
      hullAngle: -Math.PI / 2, // facing up
      turretAngle: -Math.PI / 2,
      vx: 0, vy: 0,
      health: CONFIG.PLAYER_HEALTH,
      maxHealth: CONFIG.PLAYER_HEALTH,
      armour: 0,
      biteCharges: 0,
      dashActive: false, dashTimer: 0, dashCooldown: 0,
      dashDir: { x: 0, y: -1 }, dashDistance: 0, dashSpeed: 0, dashDamage: 0,
      dashDistanceTravelled: 0, isLongDash: false, longDashCooldown: 0,
      meleeActive: false, meleeTimer: 0, meleeCooldown: 0,
      cannonCooldown: 0, weaponRecoil: 0, weaponRecoilKind: null,
      bladeCooldown: 0, bladeActive: false,
      chewActive: false, chewTimer: 0, chewTarget: null, chewChargesSpent: 0,
      devourCharges: 0, bloodlust: 0,
      shells: shotgunCapacity, shotgunCapacity, shotgunCooldown: 0, shotgunReload: 0,
      stunTimer: 0, lastFireTime: -999, grappleCooldown: 0, dashRubbleHit: false,
      invulnerable: false, alive: true, score: 0,
      radius: CONFIG.PLAYER_RADIUS, flashTimer: 0,
    },
    enemies: [],
    projectiles: [],
    blade: null,
    solidCover: createSolidCover(),
    destructibleCover: createDestructibleCover(),
    acidPools: createAcidPools(),
    scraps: [],
    floatingTexts: [],
    particles: [],
    spawnMarkers: [],
    gullet: createGullet(),
    currentWave: 0,
    waveState: 'entry',
    waveTimer: 0,
    entryTimer: CONFIG.ENTRY_DURATION,
    gameTime: 0,
    killChain: 0,
    killChainTimer: 0,
    camX: start.x, camY: start.y,
    shakeAmount: 0,
    hitstopTimer: 0,
    activePrompt: 'TOXIC CAUSEWAY',
    promptTimer: 2.0,
    promptsShown: new Set<string>(),
    stats: {
      dashKills: 0, totalKills: 0, chargesEarned: 0, chargesSpent: 0,
      chewsPerformed: 0, armourGained: 0, damageDealt: 0, damageTaken: 0,
      scrapCollected: 0, timeElapsed: 0, waveReached: 1,
      devours: 0, devourChargesEarned: 0, crits: 0, shotgunKills: 0,
    },
    debugOverlay: false,
    keys: new Set(),
    buffer: emptyBuffer(),
    prevCamX: start.x, prevCamY: start.y,
    prevPX: start.x, prevPY: CONFIG.ARENA_HEIGHT + 100,
    dpr: 1,
    mouseX: canvasW / 2, mouseY: canvasH / 2,
    mouseWorldX: start.x, mouseWorldY: start.y,
    lmbDown: false, rmbDown: false,
    canvasW, canvasH,
    selfTest,
    devour: createDevourState(),
    settings: { shakeScale: 1, flashes: true },
    camZoom: CONFIG.CAMERA_ZOOM,
    prevCamZoom: CONFIG.CAMERA_ZOOM,
    rubble: [],
    anchors: [],
    grapple: null,
    coverEvents: [],
  };
}

// ============================================================
// Show prompt helper
// ============================================================
function showPrompt(gs: GameState, key: string, text: string, duration: number = 3.0) {
  if (gs.promptsShown.has(key)) return;
  gs.promptsShown.add(key);
  gs.activePrompt = text;
  gs.promptTimer = duration;
}

// ============================================================
// Spawn enemies for a wave
// ============================================================
function spawnWave(gs: GameState) {
  const waveDef = CONFIG.WAVES[gs.currentWave];
  if (!waveDef) return;
  const spawns = getSpawnPoints();
  let spawnIdx = 0;
  for (const group of waveDef.enemies) {
    for (let i = 0; i < group.count; i++) {
      const sp = spawns[spawnIdx % spawns.length];
      spawnIdx++;
      gs.spawnMarkers.push({
        x: sp.x, y: sp.y,
        timer: CONFIG.SPAWN_WARNING_TIME,
        type: group.type,
      });
    }
  }
}

export function createEnemy(type: EnemyType, x: number, y: number): Enemy {
  const cfgMap: Record<EnemyType, any> = {
    grunt: CONFIG.GRUNT,
    swarmer: CONFIG.SWARMER,
    lancer: CONFIG.LANCER,
    bastion: CONFIG.BASTION,
  };
  const cfg = cfgMap[type];
  const enemy: Enemy = {
    id: eid(),
    type,
    tier: cfg.tier,
    x, y,
    angle: Math.random() * Math.PI * 2,
    health: cfg.health,
    maxHealth: cfg.health,
    radius: cfg.radius,
    speed: cfg.speed,
    alive: true,
    hasAwardedCharge: false,
    fireCooldown: Math.random() * (cfg.fireRate ?? 2),
    stuckTimer: 0,
    lastPos: { x, y },
    flashTimer: 0,
  };
  if (type === 'swarmer') enemy.ramming = false;
  if (type === 'lancer') {
    enemy.dashState = 'idle';
    enemy.dashTimer = 0;
    enemy.dashDir = { x: 0, y: 0 };
    enemy.dashDistanceTravelled = 0;
  }
  return enemy;
}

// ============================================================
// Add floating text
// ============================================================
function addFloatingText(gs: GameState, x: number, y: number, text: string, color: string) {
  gs.floatingTexts.push({ x, y, text, color, timer: 1.0, vy: -40 });
}

// ============================================================
// Add particles
// ============================================================
function addParticles(gs: GameState, x: number, y: number, count: number, color: string, speed: number = 100) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = speed * (0.5 + Math.random() * 0.5);
    gs.particles.push({
      x, y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      life: 0.3 + Math.random() * 0.3,
      maxLife: 0.5,
      color,
      radius: 2 + Math.random() * 3,
    });
  }
}

function addDevourBurst(gs: GameState, x: number, y: number, biteIndex: number, final = false) {
  const count = final ? 18 : 8;
  const speed = final ? 180 : 120 + biteIndex * 8;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + biteIndex * 0.31;
    const spd = speed * (0.75 + (i % 3) * 0.12);
    gs.particles.push({
      x, y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      life: final ? 0.5 : 0.24,
      maxLife: final ? 0.5 : 0.24,
      color: i % 3 === 0 ? '#FFF4F6' : CONFIG.DEVOUR_COLOR,
      radius: final ? 4 : 2.5,
      kind: 'devour',
    });
  }
}

function addMuzzleBurst(gs: GameState, x: number, y: number, angle: number, color: string, spread: number, speed: number, count: number) {
  for (let i = 0; i < count; i++) {
    const a = angle + (Math.random() - 0.5) * spread;
    const spd = speed * (0.65 + Math.random() * 0.35);
    gs.particles.push({
      x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
      life: 0.08 + Math.random() * 0.08, maxLife: 0.16,
      color, radius: 3 + Math.random() * 3, kind: 'muzzle',
    });
  }
}

function addEjection(gs: GameState, x: number, y: number, angle: number, kind: 'shell' | 'round') {
  const side = angle + (kind === 'shell' ? -Math.PI / 2 : Math.PI / 2);
  const forward = kind === 'shell' ? 18 : 12;
  const lateral = kind === 'shell' ? 105 : 78;
  gs.particles.push({
    x: x - Math.cos(angle) * 5,
    y: y - Math.sin(angle) * 5,
    vx: Math.cos(side) * lateral - Math.cos(angle) * forward,
    vy: Math.sin(side) * lateral - Math.sin(angle) * forward,
    life: kind === 'shell' ? 0.42 : 0.34,
    maxLife: kind === 'shell' ? 0.42 : 0.34,
    color: kind === 'shell' ? '#D99A3D' : '#D7E2E8',
    radius: kind === 'shell' ? 3.5 : 3,
    kind,
  });
}

// ============================================================
// Screen shake
// ============================================================
function shake(gs: GameState, amount: number) {
  // Stage 2: honours the reduced / disabled shake setting (F2)
  gs.shakeAmount = Math.max(gs.shakeAmount, amount * gs.settings.shakeScale);
}
/** Trauma 0..1 → px via SHAKE_MAX_PX (feedback pass). */
function trauma(gs: GameState, t: number) {
  shake(gs, clamp(t, 0, 1) * CONFIG.SHAKE_MAX_PX);
}

// ============================================================
// Hitstop
// ============================================================
function hitstop(gs: GameState, duration: number = CONFIG.HITSTOP_DURATION) {
  gs.hitstopTimer = Math.max(gs.hitstopTimer, duration);
}

// ============================================================
// Bloodlust → Devour charges (Stage 2). Separate pool from biteCharges.
// ============================================================
export function addBloodlust(gs: GameState, amount: number) {
  const p = gs.player;
  if (p.devourCharges >= CONFIG.DEVOUR_CAP) { p.bloodlust = 0; return; }
  p.bloodlust += amount;
  while (p.bloodlust >= CONFIG.BLOODLUST_PER_CHARGE && p.devourCharges < CONFIG.DEVOUR_CAP) {
    p.bloodlust -= CONFIG.BLOODLUST_PER_CHARGE;
    p.devourCharges++;
    gs.stats.devourChargesEarned++;
    addFloatingText(gs, p.x, p.y - 55, '+1 DEVOUR', CONFIG.DEVOUR_COLOR);
    SFX.playBiteChomp(1);
    showPrompt(gs, 'devourready', `DEVOUR ready! HOLD ${bindLabel('devourLock')} near a LANCER to lock`, 3);
  }
  if (p.devourCharges >= CONFIG.DEVOUR_CAP) p.bloodlust = 0;
}

export function isDevourEligible(e: Enemy): boolean {
  return e.alive && e.tier === CONFIG.DEVOUR_ELIGIBLE_TIER;
}

// ============================================================
// Damage player (armour first)
// ============================================================
function damagePlayer(gs: GameState, amount: number, source: string = '') {
  if (gs.player.invulnerable || !gs.player.alive) return;
  const incoming = amount;
  gs.stats.damageTaken += amount;
  if (gs.player.armour > 0) {
    const armourDmg = Math.min(gs.player.armour, amount);
    gs.player.armour -= armourDmg;
    amount -= armourDmg;
  }
  gs.player.health -= amount;
  gs.player.flashTimer = Math.max(gs.player.flashTimer, 0.14);
  if (incoming >= 1) {
    addParticles(gs, gs.player.x, gs.player.y, 6, '#FF5252', 95);
    addFloatingText(gs, gs.player.x, gs.player.y - 42, `-${Math.ceil(incoming)} ${source === 'acid' ? 'ACID' : 'HULL'}`, '#FF8A80');
    if (source !== 'acid') hitstop(gs, 0.035);
  }
  shake(gs, CONFIG.SCREEN_SHAKE_HIT);
  haptics.medium();
  if (gs.player.health <= 0) {
    gs.player.health = 0;
    gs.player.alive = false;
    gs.waveState = 'death';
    gs.player.biteCharges = 0;
    gs.player.devourCharges = 0;
    gs.player.bloodlust = 0;
    gs.devour = createDevourState();
    SFX.playDeathThud();
    haptics.failure();
  }
}

// ============================================================
// Damage enemy
// ============================================================
function damageEnemy(
  gs: GameState, enemy: Enemy, amount: number, isDashKill: boolean,
  opts: { crit?: boolean; shotgun?: boolean } = {},
): boolean {
  if (!enemy.alive) return false;
  if (opts.crit) {
    gs.stats.crits++;
    addBloodlust(gs, CONFIG.BLOODLUST_PER_CRIT);
    addFloatingText(gs, enemy.x + 18, enemy.y - enemy.radius - 24, 'CRIT', CONFIG.DEVOUR_COLOR);
  }
  enemy.health -= amount;
  enemy.flashTimer = 0.1;
  gs.stats.damageDealt += amount;
  addParticles(gs, enemy.x, enemy.y, opts.crit ? 8 : 5, opts.crit ? CONFIG.DEVOUR_COLOR : CONFIG.ENEMY_COLORS[enemy.type] ?? '#FF5252', opts.crit ? 170 : 105);
  addFloatingText(gs, enemy.x, enemy.y - enemy.radius - 10, `-${Math.round(amount)}`, '#FFEB3B');
  if (enemy.health <= 0) {
    enemy.health = 0;
    enemy.alive = false;
    gs.stats.totalKills++;
    gs.killChain = Math.min(gs.killChain + 1, 9);
    gs.killChainTimer = 2.35;
    gs.player.score += 100 + gs.killChain * 25;
    hitstop(gs, opts.crit ? 0.09 : 0.05);
    trauma(gs, opts.crit ? 0.55 : 0.25);
    addParticles(gs, enemy.x, enemy.y, 8, CONFIG.ENEMY_COLORS[enemy.type] ?? '#FF5252');
    addFloatingText(gs, gs.player.x, gs.player.y - 50, gs.killChain > 1 ? `CHAIN x${gs.killChain}` : 'KILL +1', gs.killChain > 1 ? '#FFD600' : '#39FF14');
    if (gs.killChain > 1) haptics.light();
    SFX.playEnemyDeath();
    // Drop scrap
    gs.scraps.push({ id: eid(), x: enemy.x, y: enemy.y, alive: true });
    // Stage 2: shotgun kills feed Bloodlust (never Chew charges)
    if (opts.shotgun) {
      gs.stats.shotgunKills++;
      addBloodlust(gs, CONFIG.BLOODLUST_PER_SHOTGUN_KILL);
    }
    // Dash kill charge award
    if (isDashKill && !enemy.hasAwardedCharge) {
      enemy.hasAwardedCharge = true;
      gs.stats.dashKills++; // stat only; charge award below still respects the cap
      if (gs.player.biteCharges < CONFIG.CHARGE_CAP) {
        gs.player.biteCharges += CONFIG.CHARGE_PER_DASH_KILL;
        gs.player.biteCharges = Math.min(gs.player.biteCharges, CONFIG.CHARGE_CAP);
        gs.stats.chargesEarned++;
        addFloatingText(gs, gs.player.x, gs.player.y - 40, '+1 CHARGE', CONFIG.PLAYER_BITE_AURA_COLOR);
        SFX.playDashKillCrunch();
        haptics.heavy();
        shake(gs, CONFIG.SCREEN_SHAKE_DASH_KILL);
        hitstop(gs);
        // Tutorial prompt
        if (!gs.promptsShown.has('dashkill')) {
          showPrompt(gs, 'dashkill', `BITE CHARGE earned! ${bindLabel('chew')} to CHEW an enemy in range`, 3);
        }
      }
    }
    return true; // killed
  }
  return false;
}

// ============================================================
// Collision: circle vs Gullet ring
// ============================================================
function isInsideGulletWall(x: number, y: number, r: number, gullet: GulletLandmark): boolean {
  const d = dist({ x, y }, { x: gullet.cx, y: gullet.cy });
  if (d + r < gullet.innerRadius || d - r > gullet.outerRadius) return false;
  // Check if in a gap
  const angle = Math.atan2(y - gullet.cy, x - gullet.cx);
  for (const gapCenter of [gullet.gapAngle1, gullet.gapAngle2]) {
    if (Math.abs(angleDiff(angle, gapCenter)) < gullet.gapWidth) return false;
  }
  return d + r > gullet.innerRadius && d - r < gullet.outerRadius;
}

function pushOutOfGullet(x: number, y: number, r: number, gullet: GulletLandmark): Vec2 {
  const d = dist({ x, y }, { x: gullet.cx, y: gullet.cy });
  if (d === 0) return { x, y };
  const nx = (x - gullet.cx) / d;
  const ny = (y - gullet.cy) / d;
  // Push to nearest edge
  const toInner = gullet.innerRadius - r - d;
  const toOuter = d - gullet.outerRadius - r;
  if (Math.abs(toInner) < Math.abs(toOuter)) {
    return { x: gullet.cx + nx * (gullet.innerRadius - r - 1), y: gullet.cy + ny * (gullet.innerRadius - r - 1) };
  } else {
    return { x: gullet.cx + nx * (gullet.outerRadius + r + 1), y: gullet.cy + ny * (gullet.outerRadius + r + 1) };
  }
}

// ============================================================
// Collision: circle vs all solid objects
// ============================================================
// Stage 3: `_isDashing` is kept for call-site compatibility; dashes no longer bypass Smart Cover.
function resolveCircleCollision(gs: GameState, x: number, y: number, r: number, _isDashing: boolean = false): Vec2 {
  void _isDashing;
  let px = x, py = y;
  // Arena walls
  const wt = CONFIG.ARENA_WALL_THICKNESS;
  px = clamp(px, wt + r, CONFIG.ARENA_WIDTH - wt - r);
  py = clamp(py, wt + r, CONFIG.ARENA_HEIGHT - wt - r);
  // Solid cover
  for (const c of gs.solidCover) {
    if (!c.alive) continue;
    if (circleRectOverlap(px, py, r, c.x, c.y, c.width, c.height)) {
      // Push out
      const cx = clamp(px, c.x, c.x + c.width);
      const cy = clamp(py, c.y, c.y + c.height);
      const d = dist({ x: px, y: py }, { x: cx, y: cy });
      if (d < r && d > 0) {
        const nx = (px - cx) / d;
        const ny = (py - cy) / d;
        px = cx + nx * (r + 1);
        py = cy + ny * (r + 1);
      }
    }
  }
  // Smart Cover (Stage 3): blocks every hull, dashing or not — read from the cover-query live set
  const live = liveSmartCover(gs);
  for (let i = 0; i < live.length; i++) {
    const c = live[i];
    if (circleRectOverlap(px, py, r, c.x, c.y, c.width, c.height)) {
      const cx = clamp(px, c.x, c.x + c.width);
      const cy = clamp(py, c.y, c.y + c.height);
      const d = dist({ x: px, y: py }, { x: cx, y: cy });
      if (d < r && d > 0) {
        const nx = (px - cx) / d;
        const ny = (py - cy) / d;
        px = cx + nx * (r + 1);
        py = cy + ny * (r + 1);
      }
    }
  }
  // Gullet walls (not inside gaps)
  if (isInsideGulletWall(px, py, r, gs.gullet)) {
    const pushed = pushOutOfGullet(px, py, r, gs.gullet);
    px = pushed.x;
    py = pushed.y;
  }
  return { x: px, y: py };
}
// ============================================================
// Stage 3 — cover feedback (registered once; cover.ts owns state, engine owns juice)
// ============================================================
let _coverFeedbackHooked = false;
function hookCoverFeedback() {
  if (_coverFeedbackHooked) return;
  _coverFeedbackHooked = true;
  onCoverEvent((gs, ev) => {
    addParticles(gs, ev.x, ev.y, 18, CONFIG.RUBBLE_COLOR, 180);
    SFX.playCoverBreak();
    trauma(gs, 0.25);
    for (const id of ev.stunnedIds) {
      if (id === 'player') {
        trauma(gs, 0.6);
        addFloatingText(gs, gs.player.x, gs.player.y - 46, 'STUNNED', '#FFB300');
        SFX.playStun();
      } else {
        const e = gs.enemies.find(en => en.id === id);
        if (e) addFloatingText(gs, e.x, e.y - 36, 'STUNNED', '#FFB300');
      }
    }
  });
}
hookCoverFeedback();

// ============================================================
// Stage 3 — Grapple hook (BINDINGS.grapple). Fires along the turret.
// Valid: permanent cover, live Smart Cover, anchors (fixtures), Gullet wall.
// Invalid: enemy tanks (an enemy in front of the target blocks the shot), destroyed cover.
// ============================================================
function rayCircleT(x0: number, y0: number, dx: number, dy: number, cx: number, cy: number, r: number): number {
  // dx,dy = full segment vector; returns entry t in [0,1] or -1
  const fx = x0 - cx, fy = y0 - cy;
  const a = dx * dx + dy * dy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  if (c <= 0) return 0;
  const disc = b * b - 4 * a * c;
  if (disc < 0 || a === 0) return -1;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t >= 0 && t <= 1 ? t : -1;
}

function tryStartGrapple(gs: GameState): boolean {
  const p = gs.player;
  if (p.grappleCooldown > 0) {
    addFloatingText(gs, p.x, p.y - 40, `GRAPPLE ${p.grappleCooldown.toFixed(1)}s`, '#9E9E9E');
    return false;
  }
  const dirX = Math.cos(p.turretAngle), dirY = Math.sin(p.turretAngle);
  const L = CONFIG.GRAPPLE_RANGE;
  const dx = dirX * L, dy = dirY * L;
  const x1 = p.x + dx, y1 = p.y + dy;
  let bestT = 2;
  let kind: GrappleState['targetKind'] | null = null;
  let targetId: string | null = null;
  for (const c of gs.solidCover) {
    if (!c.alive) continue;
    const t = segmentRectT(p.x, p.y, x1, y1, c);
    if (t > 0 && t < bestT) { bestT = t; kind = 'cover'; targetId = c.id; }
  }
  const live = liveSmartCover(gs);
  for (let i = 0; i < live.length; i++) {
    const t = segmentRectT(p.x, p.y, x1, y1, live[i]);
    if (t > 0 && t < bestT) { bestT = t; kind = 'cover'; targetId = live[i].id; }
  }
  for (const a of gs.anchors) {
    const t = rayCircleT(p.x, p.y, dx, dy, a.x, a.y, CONFIG.GRAPPLE_ANCHOR_RADIUS);
    if (t > 0 && t < bestT) { bestT = t; kind = 'anchor'; targetId = a.id; }
  }
  for (let s = 12; s <= L && s / L < bestT; s += 12) {
    if (isInsideGulletWall(p.x + dirX * s, p.y + dirY * s, 0, gs.gullet)) {
      bestT = s / L; kind = 'gullet'; targetId = 'gullet'; break;
    }
  }
  // Enemy tanks are never grapple targets — and one in the line blocks the hook
  for (const e of gs.enemies) {
    if (!e.alive) continue;
    const t = rayCircleT(p.x, p.y, dx, dy, e.x, e.y, e.radius);
    if (t >= 0 && t < bestT) {
      addFloatingText(gs, p.x, p.y - 40, 'INVALID TARGET', '#9E9E9E');
      return false;
    }
  }
  if (!kind || bestT > 1) {
    addFloatingText(gs, p.x, p.y - 40, 'NO ANCHOR', '#9E9E9E');
    return false;
  }
  const exitCover = findActiveCover(gs, p);
  gs.grapple = {
    targetKind: kind, targetId,
    x: p.x + dx * bestT, y: p.y + dy * bestT,
    exitCoverId: exitCover ? exitCover.id : null,
  };
  p.grappleCooldown = CONFIG.GRAPPLE_COOLDOWN;
  p.dashActive = false;
  SFX.playGrapple();
  // Sacrifice grapple: tearing out of your own cover destroys it — no stun for the grappler
  if (exitCover && exitCover.id !== targetId) destroySmartCover(gs, exitCover, 'grapple');
  return true;
}

function updateGrapplePull(gs: GameState, dt: number) {
  const p = gs.player;
  const g = gs.grapple;
  if (!g) return;
  // Target destroyed mid-pull: line cuts, momentum kept, no arrival
  if (g.targetKind === 'cover' && g.targetId) {
    const tgt = gs.destructibleCover.find(c => c.id === g.targetId);
    if (tgt && !tgt.alive) {
      gs.grapple = null;
      addFloatingText(gs, p.x, p.y - 40, 'LINE CUT', '#B0BEC5');
      return;
    }
  }
  const ddx = g.x - p.x, ddy = g.y - p.y;
  const d = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
  const nx = ddx / d, ny = ddy / d;
  p.vx = nx * CONFIG.GRAPPLE_PULL_SPEED;
  p.vy = ny * CONFIG.GRAPPLE_PULL_SPEED;
  const tx = p.x + p.vx * dt, ty = p.y + p.vy * dt;
  const r = resolveCircleCollision(gs, tx, ty, p.radius);
  const pushed = Math.abs(r.x - tx) + Math.abs(r.y - ty) > 0.01;
  p.x = r.x; p.y = r.y;
  p.hullAngle = Math.atan2(ny, nx);
  const nd = Math.sqrt((g.x - p.x) ** 2 + (g.y - p.y) ** 2);
  if (nd <= p.radius + CONFIG.GRAPPLE_ARRIVE_PAD || pushed || nd >= d) {
    p.vx = nx * CONFIG.GRAPPLE_EXIT_SPEED;
    p.vy = ny * CONFIG.GRAPPLE_EXIT_SPEED;
    gs.grapple = null;
  }
  updateRubbleOccupancy(gs, 'player', p.x, p.y, true);
}


// ============================================================
// Check if point is in acid
// ============================================================
function isInAcid(x: number, y: number, pools: AcidPool[]): boolean {
  for (const pool of pools) {
    if (dist({ x, y }, { x: pool.x, y: pool.y }) < pool.radius) return true;
  }
  return false;
}

// ============================================================
// Update
// ============================================================
export function update(gs: GameState, dt: number) {
  // Hitstop freeze
  if (gs.hitstopTimer > 0) {
    gs.hitstopTimer -= dt;
    // Still update UI stuff
    gs.shakeAmount *= Math.exp(-CONFIG.SCREEN_SHAKE_DECAY_RATE * dt);
    updateFloatingTexts(gs, dt);
    updateParticles(gs, dt);
    return;
  }

  gs.gameTime += dt;
  gs.stats.timeElapsed += dt;
  if (gs.killChainTimer > 0) {
    gs.killChainTimer -= dt;
    if (gs.killChainTimer <= 0) gs.killChain = 0;
  }
  refreshAim(gs);

  // Screen shake decay (time-based: identical at any refresh rate)
  gs.shakeAmount *= Math.exp(-CONFIG.SCREEN_SHAKE_DECAY_RATE * dt);
  if (gs.shakeAmount < 0.5) gs.shakeAmount = 0;

  // Prompt timer
  if (gs.promptTimer > 0) {
    gs.promptTimer -= dt;
    if (gs.promptTimer <= 0) gs.activePrompt = '';
  }

  // === ENTRY STATE ===
  if (gs.waveState === 'entry') {
    gs.entryTimer -= dt;
    const start = getPlayerStart();
    gs.player.y = lerp(CONFIG.ARENA_HEIGHT + 100, start.y, 1 - gs.entryTimer / CONFIG.ENTRY_DURATION);
    gs.player.x = start.x;
    if (gs.entryTimer <= 0) {
      gs.player.y = start.y;
      gs.waveState = 'breather';
      gs.waveTimer = 1.0;
      showPrompt(gs, 'controls', `WASD DRIVE • MOUSE AIM • ${bindLabel('cannon')} CANNON • ${bindLabel('shotgun')} SHOTGUN`, 4);
    }
    updateCamera(gs, dt);
    refreshAim(gs);
    return;
  }

  if (gs.waveState === 'death' || gs.waveState === 'victory') {
    updateFloatingTexts(gs, dt);
    updateParticles(gs, dt);
    return;
  }

  // === BREATHER ===
  if (gs.waveState === 'breather') {
    gs.waveTimer -= dt;
    if (gs.waveTimer <= 0) {
      gs.waveState = 'spawning';
      spawnWave(gs);
      SFX.playWaveHorn();
      gs.stats.waveReached = gs.currentWave + 1;
      // Wave-specific tutorial prompts
      if (gs.currentWave === 0) showPrompt(gs, 'dash', `${bindLabel('dash')} DASH THROUGH CONTACTS • RED ARROWS FIND ENEMIES`, 4);
      if (gs.currentWave === 1) showPrompt(gs, 'melee', `${bindLabel('shotgun')}: SHOTGUN • ${bindLabel('melee')}: sword-dance melee (crits + shotgun kills build BLOODLUST)`, 4);
      if (gs.currentWave === 2) showPrompt(gs, 'lancer', 'LANCER incoming! Time your dash to counter!', 4);
      if (gs.currentWave === 3) showPrompt(gs, 'blade', `${bindLabel('blade')}: ASTRAL BLADE — Dash to detonate for ARMOUR! • ${bindLabel('chew')}: CHEW`, 5);
      if (gs.currentWave === 3) showPrompt(gs, 'longdash', `${bindLabel('longDash')}: LONG DASH — Double distance, 8s cooldown`, 4);
    }
  }

  // === SPAWN MARKERS ===
  if (gs.waveState === 'spawning') {
    let allDone = true;
    for (let i = gs.spawnMarkers.length - 1; i >= 0; i--) {
      const m = gs.spawnMarkers[i];
      m.timer -= dt;
      if (m.timer <= 0) {
        gs.enemies.push(createEnemy(m.type, m.x, m.y));
        gs.spawnMarkers.splice(i, 1);
      } else {
        allDone = false;
      }
    }
    if (allDone && gs.spawnMarkers.length === 0) {
      gs.waveState = 'active';
    }
  }

  // === PLAYER UPDATE ===
  if (gs.player.alive) {
    updatePlayer(gs, dt);
  }

  // === ENEMIES ===
  updateEnemies(gs, dt);

  // === PROJECTILES ===
  updateProjectiles(gs, dt);

  // === ASTRAL BLADE ===
  updateBlade(gs, dt);

  // === SCRAPS ===
  updateScraps(gs);

  // === ACID DAMAGE (continuous) ===
  if (gs.player.alive && !gs.player.dashActive) {
    if (isInAcid(gs.player.x, gs.player.y, gs.acidPools)) {
      damagePlayer(gs, CONFIG.ACID_DOT * dt, 'acid');
    }
  }
  // Enemies in acid
  for (const e of gs.enemies) {
    if (e.alive && !isBeingDevoured(gs, e) && isInAcid(e.x, e.y, gs.acidPools)) {
      e.health -= CONFIG.ACID_DOT * dt;
      if (e.health <= 0) {
        e.health = 0;
        e.alive = false;
        gs.stats.totalKills++;
        addParticles(gs, e.x, e.y, 5, CONFIG.ACID_COLOR);
        // Acid kill does NOT award charges
      }
    }
  }

  // === FLOATING TEXTS & PARTICLES ===
  updateFloatingTexts(gs, dt);
  updateParticles(gs, dt);

  // === STUCK DETECTION ===
  for (const e of gs.enemies) {
    if (!e.alive || isBeingDevoured(gs, e)) continue;
    if (dist(e, e.lastPos) < CONFIG.STUCK_MOVE_THRESHOLD) {
      e.stuckTimer += dt;
    } else {
      e.stuckTimer = 0;
      e.lastPos = { x: e.x, y: e.y };
    }
    if (e.stuckTimer > CONFIG.STUCK_CHECK_TIME) {
      // Teleport to nearest spawn
      const spawns = getSpawnPoints();
      let nearest = spawns[0];
      let nd = Infinity;
      for (const sp of spawns) {
        const d2 = dist(e, sp);
        if (d2 < nd) { nd = d2; nearest = sp; }
      }
      e.x = nearest?.x ?? e.x;
      e.y = nearest?.y ?? e.y;
      e.stuckTimer = 0;
      e.lastPos = { x: e.x, y: e.y };
    }
  }

  // === WAVE COMPLETION CHECK ===
  if (gs.waveState === 'active') {
    const aliveEnemies = gs.enemies.filter((e: Enemy) => e.alive).length;
    if (aliveEnemies === 0 && gs.spawnMarkers.length === 0) {
      gs.currentWave++;
      if (gs.currentWave >= CONFIG.WAVES.length) {
        gs.waveState = 'victory';
        SFX.playVictoryFanfare();
      } else {
        gs.waveState = 'breather';
        gs.waveTimer = CONFIG.WAVE_BREATHER;
        showPrompt(gs, `waveclear-${gs.currentWave}`, 'WAVE CLEAR — FOLLOW RED CONTACT ARROWS', 2.5);
      }
    }
  }

  // === CAMERA ===
  updateCamera(gs, dt);
  refreshAim(gs);
}

// ============================================================
// Player movement, dash, cannon, melee, chew
// ============================================================
function updatePlayer(gs: GameState, dt: number) {
  const p = gs.player;

  // Cooldowns
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.longDashCooldown > 0) p.longDashCooldown -= dt;
  if (p.cannonCooldown > 0) p.cannonCooldown -= dt;
  if (p.weaponRecoil > 0) {
    p.weaponRecoil = Math.max(0, p.weaponRecoil - dt * 8.5);
    if (p.weaponRecoil <= 0) p.weaponRecoilKind = null;
  }
  if (p.meleeCooldown > 0) p.meleeCooldown -= dt;
  if (p.bladeCooldown > 0) p.bladeCooldown -= dt;
  if (p.grappleCooldown > 0) p.grappleCooldown = Math.max(0, p.grappleCooldown - dt);

  // Input buffer expiry (a press stays live for CONFIG.INPUT_BUFFER seconds)
  const buf = gs.buffer;
  buf.dash = Math.max(0, buf.dash - dt);
  buf.longDash = Math.max(0, buf.longDash - dt);
  buf.blade = Math.max(0, buf.blade - dt);
  buf.chew = Math.max(0, buf.chew - dt);
  buf.fire = Math.max(0, buf.fire - dt);
  buf.melee = Math.max(0, buf.melee - dt);
  buf.shotgun = Math.max(0, buf.shotgun - dt);
  buf.chomp = Math.max(0, buf.chomp - dt);
  buf.grapple = Math.max(0, buf.grapple - dt);
  if (p.shotgunCooldown > 0) p.shotgunCooldown -= dt;
  // Shell-by-shell reload (canon): starts when the last shell is fired, loads one shell per
  // SHOTGUN_RELOAD_PER_SHELL until full; firing is available as soon as one shell is loaded.
  if (p.shells <= 0 && p.shotgunReload <= 0) p.shotgunReload = CONFIG.SHOTGUN_RELOAD_PER_SHELL;
  if (p.shotgunReload > 0) {
    if (p.shells >= p.shotgunCapacity) p.shotgunReload = 0;
    else {
      p.shotgunReload -= dt;
      if (p.shotgunReload <= 0) {
        p.shells++;
        SFX.playShellLoad();
        p.shotgunReload = p.shells < p.shotgunCapacity ? CONFIG.SHOTGUN_RELOAD_PER_SHELL : 0;
      }
    }
  }

  // === DEVOUR EXECUTION (Stage 2) — uninterruptible once locked ===
  if (gs.devour.phase === 'lunge' || gs.devour.phase === 'biting') {
    updateDevourExecution(gs, dt);
    return; // stationary + invulnerable; all other player input ignored
  }

  // Chew animation
  if (p.chewActive) {
    p.chewTimer -= dt;
    p.invulnerable = true;
    if (p.chewTimer <= 0) {
      p.chewActive = false;
      p.invulnerable = false;
    }
    return; // Can't do anything while chewing
  }

  // === BREACH STUN (Stage 3) — blocks movement, cannon, shotgun and abilities ===
  if (p.stunTimer > 0) {
    p.stunTimer = Math.max(0, p.stunTimer - dt);
    p.vx = 0; p.vy = 0;
    p.dashActive = false;
    gs.grapple = null;
    buf.dash = 0; buf.longDash = 0; buf.blade = 0; buf.chew = 0;
    buf.fire = 0; buf.melee = 0; buf.shotgun = 0; buf.grapple = 0;
    updateRubbleOccupancy(gs, 'player', p.x, p.y, true);
    return;
  }

  // === GRAPPLE PULL (Stage 3) — cannon + shotgun locked for the pull ===
  if (gs.grapple) {
    buf.fire = 0; buf.shotgun = 0;
    updateGrapplePull(gs, dt);
    return;
  }

  // Turret aim is set in refreshAim() (screen -> world each tick)

  // === DASHING ===
  if (p.dashActive) {
    // Stage 3 rubble: first contact this dash → 15% slower, remaining range −15% (applied once)
    if (!p.dashRubbleHit && rubbleAt(gs, p.x, p.y)) {
      p.dashRubbleHit = true;
      p.dashSpeed *= CONFIG.RUBBLE_DASH_SPEED_MULT;
      p.dashDistance = p.dashDistanceTravelled + (p.dashDistance - p.dashDistanceTravelled) * CONFIG.RUBBLE_DASH_RANGE_MULT;
    }
    if (CONFIG.RUBBLE_DASH_CLEARS) clearRubbleAt(gs, p.x, p.y); // OPEN CALL, default OFF
    const moveX = p.dashDir.x * p.dashSpeed * dt;
    const moveY = p.dashDir.y * p.dashSpeed * dt;
    p.x += moveX;
    p.y += moveY;
    p.dashDistanceTravelled += Math.sqrt(moveX * moveX + moveY * moveY);

    // Resolve collision — Stage 3: dashes no longer plow or pass through Smart Cover
    const resolved = resolveCircleCollision(gs, p.x, p.y, p.radius, true);
    p.x = resolved.x;
    p.y = resolved.y;
    updateRubbleOccupancy(gs, 'player', p.x, p.y, CONFIG.RUBBLE_DASH_CLEARS);

    // Acid dash damage (one-time)
    if (isInAcid(p.x, p.y, gs.acidPools)) {
      // We only apply once per dash, track with a flag on dashTimer
      if (p.dashTimer > 0) {
        // apply once at start
      }
    }

    // Hit enemies
    for (const e of gs.enemies) {
      if (!e.alive) continue;
      if (dist(p, e) < p.radius + e.radius) {
        // Check for Lancer duel
        if (e.type === 'lancer' && e.dashState === 'dashing') {
          // Duel resolution
          handleDuel(gs, e);
          continue;
        }
        // Normal dash hit
        const killed = damageEnemy(gs, e, p.dashDamage, true);
        if (!killed) {
          // Push enemy away
          const pushDir = norm({ x: e.x - p.x, y: e.y - p.y });
          e.x += pushDir.x * 30;
          e.y += pushDir.y * 30;
        }
      }
    }

    // Detonation check: if blade is primed, dashing detonates it
    if (gs.blade && gs.blade.primed) {
      detonateBlade(gs);
    }

    // End dash
    if (p.dashDistanceTravelled >= p.dashDistance) {
      p.dashActive = false;
      p.dashTimer = 0;
      // Momentum carry: exit the dash above top speed, bleeds off via PLAYER_OVERSPEED_DRAG
      const carry = p.isLongDash ? CONFIG.LONG_DASH_EXIT_SPEED : CONFIG.DASH_EXIT_SPEED;
      p.vx = p.dashDir.x * carry;
      p.vy = p.dashDir.y * carry;
    }

    // Dash trail particles
    addParticles(gs, p.x - p.dashDir.x * 10, p.y - p.dashDir.y * 10, 1, CONFIG.PLAYER_COLOR, 30);
    return;
  }

  // === NORMAL MOVEMENT (arcade, screen-relative WASD) ===
  // W=up, S=down, A=left, D=right. Velocity snaps toward the input direction;
  // the hull just turns to face where you're going (visual + dash direction).
  const k = gs.keys;
  const up = k.has('KeyW') || k.has('ArrowUp');
  const down = k.has('KeyS') || k.has('ArrowDown');
  const left = k.has('KeyA') || k.has('ArrowLeft');
  const right = k.has('KeyD') || k.has('ArrowRight');
  let ix = (right ? 1 : 0) - (left ? 1 : 0);
  let iy = (down ? 1 : 0) - (up ? 1 : 0);
  const ilen = Math.hypot(ix, iy);
  const hasInput = ilen > 0;
  if (hasInput) { ix /= ilen; iy /= ilen; }

  // Stage 3: rubble slows the target speed (strongest field, no stacking). Never immobilizes.
  const rubbleMult = rubbleSpeedMult(gs, p.x, p.y);
  const tvx = ix * CONFIG.PLAYER_SPEED * rubbleMult;
  const tvy = iy * CONFIG.PLAYER_SPEED * rubbleMult;
  const curSpeed = Math.hypot(p.vx, p.vy);
  if (hasInput && curSpeed > CONFIG.PLAYER_SPEED && p.vx * ix + p.vy * iy > 0) {
    // Dash carry above top speed bleeds off smoothly toward the input velocity
    const kk = Math.exp(-CONFIG.PLAYER_OVERSPEED_DRAG * dt);
    p.vx = tvx + (p.vx - tvx) * kk;
    p.vy = tvy + (p.vy - tvy) * kk;
  } else {
    const rate = hasInput ? CONFIG.PLAYER_ACCEL : CONFIG.PLAYER_STOP_DECEL;
    const dvx = tvx - p.vx;
    const dvy = tvy - p.vy;
    const dl = Math.hypot(dvx, dvy);
    const step = rate * dt;
    if (dl <= step) { p.vx = tvx; p.vy = tvy; }
    else { p.vx += (dvx / dl) * step; p.vy += (dvy / dl) * step; }
  }

  // Hull faces travel direction (fast visual turn)
  if (hasInput) {
    const targetAng = Math.atan2(iy, ix);
    let da = targetAng - p.hullAngle;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    p.hullAngle += da * (1 - Math.exp(-CONFIG.PLAYER_FACING_RATE * dt));
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;

  // Resolve collisions, then remove the velocity component driving into the obstacle
  const resolved = resolveCircleCollision(gs, p.x, p.y, p.radius);
  const pushX = resolved.x - p.x;
  const pushY = resolved.y - p.y;
  p.x = resolved.x;
  p.y = resolved.y;
  const pushLen = Math.hypot(pushX, pushY);
  if (pushLen > 0.001) {
    const nx = pushX / pushLen;
    const ny = pushY / pushLen;
    const vn = p.vx * nx + p.vy * ny;
    if (vn < 0) { p.vx -= nx * vn; p.vy -= ny * vn; }
  }
  updateRubbleOccupancy(gs, 'player', p.x, p.y, true);

  // Dash direction: the held WASD direction; if nothing held, the way the hull faces
  const hx = hasInput ? ix : Math.cos(p.hullAngle);
  const hy = hasInput ? iy : Math.sin(p.hullAngle);
  const dashSign = 1;

  // === DASH (SPACE, buffered) ===
  if (buf.dash > 0 && p.dashCooldown <= 0 && !p.dashActive) {
    buf.dash = 0;
    p.dashActive = true;
    p.dashRubbleHit = false;
    p.dashDir = norm({ x: hx * dashSign, y: hy * dashSign });
    p.dashDistance = CONFIG.DASH_DISTANCE;
    p.dashSpeed = CONFIG.DASH_SPEED;
    p.dashDamage = CONFIG.DASH_DAMAGE;
    p.dashDistanceTravelled = 0;
    p.isLongDash = false;
    p.dashCooldown = CONFIG.DASH_COOLDOWN;
    SFX.playDashWhoosh();
    // Check acid one-time damage
    if (isInAcid(p.x, p.y, gs.acidPools)) {
      damagePlayer(gs, CONFIG.ACID_DASH_DAMAGE);
    }
  }

  // === LONG DASH (SHIFT, buffered) ===
  if (buf.longDash > 0 && p.longDashCooldown <= 0 && !p.dashActive) {
    buf.longDash = 0;
    p.dashActive = true;
    p.dashRubbleHit = false;
    p.dashDir = norm({ x: hx * dashSign, y: hy * dashSign });
    p.dashDistance = CONFIG.LONG_DASH_DISTANCE;
    p.dashSpeed = CONFIG.LONG_DASH_SPEED;
    p.dashDamage = CONFIG.LONG_DASH_DAMAGE;
    p.dashDistanceTravelled = 0;
    p.isLongDash = true;
    p.longDashCooldown = CONFIG.LONG_DASH_COOLDOWN;
    p.dashCooldown = CONFIG.DASH_COOLDOWN; // also triggers standard cooldown
    SFX.playDashWhoosh();
    if (isInAcid(p.x, p.y, gs.acidPools)) {
      damagePlayer(gs, CONFIG.ACID_DASH_DAMAGE);
    }
  }

  // === CANNON (BINDINGS.cannon) ===
  if ((isHeld(gs, 'cannon') || buf.fire > 0) && p.cannonCooldown <= 0) {
    buf.fire = 0;
    p.cannonCooldown = CONFIG.CANNON_COOLDOWN;
    p.weaponRecoil = 0.68;
    p.weaponRecoilKind = 'cannon';
    p.lastFireTime = gs.gameTime; // Stage 3: cover-state window
    const bx = p.x + Math.cos(p.turretAngle) * (p.radius + 5);
    const by = p.y + Math.sin(p.turretAngle) * (p.radius + 5);
    gs.projectiles.push({
      id: eid(),
      x: bx, y: by,
      vx: Math.cos(p.turretAngle) * CONFIG.CANNON_SPEED,
      vy: Math.sin(p.turretAngle) * CONFIG.CANNON_SPEED,
      damage: CONFIG.CANNON_DAMAGE,
      speed: CONFIG.CANNON_SPEED,
      range: CONFIG.CANNON_RANGE,
      distanceTravelled: 0,
      owner: 'player',
      radius: CONFIG.CANNON_RADIUS,
      color: CONFIG.CANNON_COLOR,
      originX: bx, originY: by,
    });
    addMuzzleBurst(gs, bx, by, p.turretAngle, '#FFF3B0', 0.7, 360, 9);
    addEjection(gs, p.x, p.y, p.turretAngle, 'round');
    SFX.playCannonFire();
  }

  // === SHOTGUN (BINDINGS.shotgun = RMB) — press or hold; cooldown + shells gate it ===
  if ((buf.shotgun > 0 || isHeld(gs, 'shotgun')) && p.shotgunCooldown <= 0) {
    if (p.shells > 0) { buf.shotgun = 0; fireShotgun(gs); }
    else if (buf.shotgun > 0) { buf.shotgun = 0; addFloatingText(gs, p.x, p.y - 40, 'NO SHELLS', '#9E9E9E'); }
  }

  // === GRAPPLE (Stage 3, BINDINGS.grapple = G) — fires along the turret ===
  if (buf.grapple > 0) { buf.grapple = 0; tryStartGrapple(gs); }

  // === DEVOUR PAINT (hold BINDINGS.devourLock = E). Shares E with Chew: when a Devour
  // charge is banked AND a Tier 2 target is in range, E paints; otherwise an E tap chews.
  updateDevourPaint(gs, dt);
  const painting = gs.devour.phase !== 'idle';
  if (painting) { buf.melee = 0; buf.chew = 0; }

  // === MELEE (BINDINGS.melee = F) ===
  if (!painting && (isHeld(gs, 'melee') || buf.melee > 0) && p.meleeCooldown <= 0 && !p.meleeActive) {
    buf.melee = 0;
    p.meleeActive = true;
    p.meleeTimer = CONFIG.MELEE_DURATION;
    p.meleeCooldown = CONFIG.MELEE_COOLDOWN;
    // Hit enemies in arc
    const halfArc = (CONFIG.MELEE_ARC / 2) * (Math.PI / 180);
    for (const e of gs.enemies) {
      if (!e.alive) continue;
      const d = dist(p, e);
      if (d > CONFIG.MELEE_RANGE + e.radius) continue;
      const angle = Math.atan2(e.y - p.y, e.x - p.x);
      if (Math.abs(angleDiff(p.turretAngle, angle)) <= halfArc) {
        damageEnemy(gs, e, CONFIG.MELEE_DAMAGE, false); // NOT a dash kill
      }
    }
    addParticles(gs, p.x + Math.cos(p.turretAngle) * 30, p.y + Math.sin(p.turretAngle) * 30, 4, CONFIG.MELEE_COLOR, 60);
  }
  if (p.meleeActive) {
    p.meleeTimer -= dt;
    if (p.meleeTimer <= 0) p.meleeActive = false;
  }

  // === ASTRAL BLADE (Q) ===
  if (buf.blade > 0 && p.bladeCooldown <= 0 && !gs.blade) {
    buf.blade = 0;
    p.bladeCooldown = CONFIG.BLADE_COOLDOWN;
    gs.blade = {
      x: p.x + Math.cos(p.turretAngle) * (p.radius + 10),
      y: p.y + Math.sin(p.turretAngle) * (p.radius + 10),
      vx: Math.cos(p.turretAngle) * CONFIG.BLADE_SPEED,
      vy: Math.sin(p.turretAngle) * CONFIG.BLADE_SPEED,
      active: true, halted: false, primed: false,
      primeTimer: 0, expireTimer: CONFIG.BLADE_EXPIRE_TIME,
      pullTimer: 0, pulling: false,
      tetheredEnemies: [],
      distanceTravelled: 0,
      totalDamageDealt: 0,
    };
    SFX.playBladeLaunch();
  }

  // === CHEW (BINDINGS.chew = E tap) ===
  if (!painting && buf.chew > 0 && !p.chewActive) {
    // Find closest eligible enemy in range
    let bestEnemy: Enemy | null = null;
    let bestDist = Infinity;
    for (const e of gs.enemies) {
      if (!e.alive) continue;
      const d = dist(p, e);
      if (d > CONFIG.CHEW_RANGE + e.radius) continue;
      const cost = e.tier === 1 ? 1 : e.tier === 2 ? 2 : 4;
      if (p.biteCharges >= cost && d < bestDist) {
        bestDist = d;
        bestEnemy = e;
      }
    }
    if (bestEnemy) {
      buf.chew = 0; // consumed only on a successful chew; otherwise the press stays live for the buffer window
      const cost = bestEnemy.tier === 1 ? 1 : bestEnemy.tier === 2 ? 2 : 4;
      p.biteCharges -= cost;
      gs.stats.chargesSpent += cost;
      gs.stats.chewsPerformed++;
      p.chewActive = true;
      p.chewTimer = CONFIG.CHEW_DURATION;
      p.chewTarget = bestEnemy.id;
      p.chewChargesSpent = cost;
      p.invulnerable = true;
      // Kill the enemy
      bestEnemy.alive = false;
      bestEnemy.health = 0;
      gs.stats.totalKills++;
      // Health refund
      const heal = CONFIG.CHEW_HEAL_PER_TIER * bestEnemy.tier;
      p.health = Math.min(p.health + heal, p.maxHealth);
      // VFX & SFX
      SFX.playBiteChomp(cost);
      haptics.bite();
      shake(gs, CONFIG.SCREEN_SHAKE_CHEW);
      hitstop(gs);
      addFloatingText(gs, bestEnemy.x, bestEnemy.y - 20, 'CHEWED!', CONFIG.CHEW_COLOR);
      addParticles(gs, bestEnemy.x, bestEnemy.y, 12, CONFIG.CHEW_COLOR, 80);
    }
  }
}

// ============================================================
// Stage 2: Shotgun (F) — cone damage zone, 4 shells, shell-by-shell reload + Scrap top-up
// ============================================================
function rayBlocked(gs: GameState, x0: number, y0: number, dx: number, dy: number, len: number): boolean {
  for (let s = 12; s < len; s += 12) {
    const x = x0 + dx * s, y = y0 + dy * s;
    for (const c of gs.solidCover) if (c.alive && pointInRect(x, y, c.x, c.y, c.width, c.height)) return true;
    const live = liveSmartCover(gs); // Stage 3: low Smart Cover is fired over
    for (let j = 0; j < live.length; j++) { const c = live[j]; if (c.kind !== 'low' && pointInRect(x, y, c.x, c.y, c.width, c.height)) return true; }
    if (isInsideGulletWall(x, y, 1, gs.gullet)) return true;
  }
  return false;
}

function fireShotgun(gs: GameState) {
  const p = gs.player;
  p.shells--;
  p.shotgunCooldown = CONFIG.SHOTGUN_COOLDOWN;
  p.weaponRecoil = 1;
  p.weaponRecoilKind = 'shotgun';
  const mx = p.x + Math.cos(p.turretAngle) * (p.radius + 4);
  const my = p.y + Math.sin(p.turretAngle) * (p.radius + 4);
  const half = (CONFIG.SHOTGUN_ARC * Math.PI / 180) / 2;
  // Stage 3: the blast destroys LOW and TALL Smart Cover in the cone (one cover event each)
  shotgunBlast(gs, mx, my, p.turretAngle, half, CONFIG.SHOTGUN_COVER_RANGE);
  // Cone = consistent damage zone (canon). Every eligible enemy inside the cone with line of
  // sight takes the same distance-based damage; no random per-pellet rolls.
  let fullHit = false;
  for (const e of gs.enemies) {
    if (!e.alive || isBeingDevoured(gs, e)) continue;
    const ex = e.x - mx, ey = e.y - my;
    const dist = Math.hypot(ex, ey);
    const edge = Math.max(0, dist - e.radius);
    if (edge > CONFIG.SHOTGUN_RANGE) continue;
    let da = Math.atan2(ey, ex) - p.turretAngle;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const angPad = dist > 0 ? Math.asin(Math.min(1, e.radius / Math.max(dist, e.radius))) : Math.PI;
    if (Math.abs(da) > half + angPad) continue;
    if (dist > 0 && rayBlocked(gs, mx, my, ex / dist, ey / dist, edge)) continue;
    let mult = 1;
    if (edge > CONFIG.SHOTGUN_CLOSE_RANGE) {
      const t = (edge - CONFIG.SHOTGUN_CLOSE_RANGE) / (CONFIG.SHOTGUN_RANGE - CONFIG.SHOTGUN_CLOSE_RANGE);
      mult = 1 - (1 - CONFIG.SHOTGUN_MIN_MULT) * Math.min(1, t);
    } else fullHit = true;
    const killed = damageEnemy(gs, e, CONFIG.SHOTGUN_DAMAGE * mult, false, { shotgun: true }); // NOT a dash kill → no Chew charge
    addParticles(gs, e.x, e.y, killed ? 14 : 4 + Math.round(6 * mult), CONFIG.SHOTGUN_COLOR, killed ? 180 : 90);
    gs.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.2, maxLife: 0.2, color: '#FFE0B2', radius: 8 + mult * 5, kind: 'shockwave' });
    if (killed) addFloatingText(gs, e.x, e.y - e.radius - 26, 'SHOTGUN KILL', '#FFE0B2');
  }
  // pellets are visual tracers only
  const n = CONFIG.SHOTGUN_PELLETS;
  for (let i = 0; i < n; i++) {
    const a = p.turretAngle - half + (half * 2 * i) / Math.max(1, n - 1);
    const dx = Math.cos(a), dy = Math.sin(a);
    gs.particles.push({ x: mx, y: my, vx: dx * CONFIG.SHOTGUN_RANGE / 0.12, vy: dy * CONFIG.SHOTGUN_RANGE / 0.12, life: 0.12, maxLife: 0.12, color: CONFIG.SHOTGUN_COLOR, radius: 2 });
  }
  // Directional pressure and fragments: visual only, damage remains the single cone contract above.
  for (let i = 0; i < 12; i++) {
    const a = p.turretAngle - half * 0.9 + Math.random() * half * 1.8;
    const speed = 260 + Math.random() * 260;
    gs.particles.push({ x: mx, y: my, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 0.22 + Math.random() * 0.08, maxLife: 0.3, color: i % 3 === 0 ? '#FFF8E1' : '#FFB74D', radius: 2 + Math.random() * 2, kind: 'shrapnel' });
  }
  if (fullHit) {
    hitstop(gs, CONFIG.FEEDBACK_SHOTGUN_HITSTOP);
    trauma(gs, CONFIG.FEEDBACK_SHOTGUN_TRAUMA);
  } else {
    shake(gs, 2);
  }
  addParticles(gs, mx, my, 5, '#FFE0B2', 120);
  addMuzzleBurst(gs, mx, my, p.turretAngle, '#FFF3B0', CONFIG.SHOTGUN_ARC * Math.PI / 180, 300, 16);
  gs.particles.push({ x: mx, y: my, vx: 0, vy: 0, life: 0.18, maxLife: 0.18, color: '#FFF3B0', radius: 18, kind: 'shockwave' });
  addEjection(gs, p.x, p.y, p.turretAngle, 'shell');
  SFX.playShotgunBlast();
  SFX.playShotgunPump();
  haptics.medium();
}

// ============================================================
// Stage 2: DEVOUR — paint (hold BINDINGS.devourLock = E) → lock (~1 s) → uninterruptible lunge + 5 bites
// ============================================================
export function isBeingDevoured(gs: GameState, e: Enemy): boolean {
  return (gs.devour.phase === 'lunge' || gs.devour.phase === 'biting') && gs.devour.targetId === e.id;
}

/** Eligible Tier 2 targets within range, ordered clockwise around the player (cycle order). */
export function getDevourCandidates(gs: GameState): Enemy[] {
  const p = gs.player;
  return gs.enemies
    .filter(e => isDevourEligible(e) && dist(p, e) <= CONFIG.DEVOUR_RANGE + e.radius)
    .sort((a, b) => Math.atan2(a.y - p.y, a.x - p.x) - Math.atan2(b.y - p.y, b.x - p.x));
}

function nearestToCursor(gs: GameState, list: Enemy[]): Enemy | null {
  let best: Enemy | null = null; let bd = Infinity;
  for (const e of list) {
    const d = Math.hypot(e.x - gs.mouseWorldX, e.y - gs.mouseWorldY);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

function updateDevourPaint(gs: GameState, dt: number) {
  const p = gs.player;
  const d = gs.devour;
  const canPaint = isHeld(gs, 'devourLock') && p.devourCharges >= 1 && !p.dashActive && !p.chewActive;
  const list = canPaint ? getDevourCandidates(gs) : [];
  if (!canPaint || list.length === 0) {
    if (d.phase === 'painting') { d.phase = 'idle'; d.targetId = null; d.lockTimer = 0; }
    d.cycleRequests = 0;
    d.hoverId = null;
    return;
  }
  let cur = list.find(e => e.id === d.targetId) ?? null;
  if (d.phase !== 'painting' || !cur) {
    // fresh paint (or target lost): start on the eligible target nearest the cursor
    cur = nearestToCursor(gs, list);
    d.phase = 'painting';
    d.targetId = cur?.id ?? null;
    d.lockTimer = 0;
    d.hoverId = cur?.id ?? null;
  }
  // cycle: mouse wheel / Tab steps through eligible targets (resets the lock)
  if (d.cycleRequests !== 0 && list.length > 1 && cur) {
    const idx = list.indexOf(cur);
    const next = list[((idx + d.cycleRequests) % list.length + list.length) % list.length];
    if (next !== cur) { cur = next; d.targetId = next.id; d.lockTimer = 0; SFX.playLancerTelegraph(); }
  }
  d.cycleRequests = 0;
  // point-to-switch: cursor MOVES onto a different eligible target (never overrides a wheel/Tab cycle)
  const near = nearestToCursor(gs, list);
  const hover = near && Math.hypot(near.x - gs.mouseWorldX, near.y - gs.mouseWorldY) <= near.radius + 30 ? near : null;
  if (hover && cur && hover !== cur && hover.id !== d.hoverId) {
    const dh = Math.hypot(hover.x - gs.mouseWorldX, hover.y - gs.mouseWorldY);
    const dc = Math.hypot(cur.x - gs.mouseWorldX, cur.y - gs.mouseWorldY);
    if (dc - dh > CONFIG.DEVOUR_SWITCH_MARGIN) {
      cur = hover; d.targetId = hover.id; d.lockTimer = 0;
    }
  }
  d.hoverId = hover?.id ?? null;
  d.lockTimer += dt;
  if (cur && d.lockTimer >= CONFIG.DEVOUR_LOCK_TIME) commitDevour(gs, cur);
}

function commitDevour(gs: GameState, target: Enemy) {
  const p = gs.player;
  const d = gs.devour;
  p.devourCharges -= 1; // consumed at lock; execution can no longer be interrupted
  d.phase = 'lunge';
  d.targetId = target.id;
  d.elapsed = 0;
  d.biteIndex = 0;
  d.biteTimer = 0;
  d.biteFlash = 0;
  p.vx = 0; p.vy = 0;
  p.invulnerable = true;
  p.meleeActive = false;
  target.devourScale = 1;
  gs.buffer = emptyBuffer();
  SFX.playDashWhoosh();
  addFloatingText(gs, target.x, target.y - target.radius - 20, 'LOCKED', CONFIG.DEVOUR_COLOR);
  showPrompt(gs, 'devourchomp', `${bindLabel('dash')} to CHOMP faster`, 2.5);
}

function devourMaw(gs: GameState, t: Enemy) {
  const p = gs.player;
  const a = Math.atan2(t.y - p.y, t.x - p.x);
  const reach = p.radius + t.radius * (t.devourScale ?? 1) * 0.7;
  return { x: p.x + Math.cos(a) * reach, y: p.y + Math.sin(a) * reach, a };
}

function devourBite(gs: GameState, t: Enemy | undefined) {
  const d = gs.devour;
  d.biteIndex++;
  d.biteTimer = 0;
  d.biteFlash = 0.15;
  if (t) {
    t.devourScale = Math.max(0.1, 1 - CONFIG.DEVOUR_SCALE_PER_BITE * d.biteIndex);
    const m = devourMaw(gs, t);
    t.x = lerp(t.x, m.x, CONFIG.DEVOUR_PULL_PER_BITE);
    t.y = lerp(t.y, m.y, CONFIG.DEVOUR_PULL_PER_BITE);
    t.flashTimer = 0.1;
    addParticles(gs, m.x, m.y, 8, CONFIG.ENEMY_COLORS[t.type] ?? '#FF5252', 110);
    addParticles(gs, m.x, m.y, 4, CONFIG.DEVOUR_COLOR, 70);
    addDevourBurst(gs, m.x, m.y, d.biteIndex);
  }
  SFX.playDevourChomp(d.biteIndex);
  haptics.bite();
  trauma(gs, 0.2 + 0.04 * d.biteIndex);
}

function finishDevour(gs: GameState, t: Enemy | undefined) {
  const p = gs.player;
  const d = gs.devour;
  if (t && t.alive) {
    t.alive = false;
    t.health = 0;
    t.hasAwardedCharge = true; // a Devour never awards a Chew charge
    gs.stats.totalKills++;
    addParticles(gs, p.x, p.y, 18, CONFIG.DEVOUR_COLOR, 140);
    addDevourBurst(gs, p.x, p.y, d.biteIndex, true);
  }
  // Reward: full health + enough Scrap to refill the 4-shell shotgun
  p.health = p.maxHealth;
  p.shells = p.shotgunCapacity;
  gs.stats.devours++;
  p.invulnerable = false;
  addFloatingText(gs, p.x, p.y - 50, 'DEVOURED! FULL HEALTH', CONFIG.DEVOUR_COLOR);
  addFloatingText(gs, p.x, p.y - 30, '+SCRAP: SHELLS FULL', CONFIG.SHOTGUN_COLOR);
  SFX.playDevourChomp(d.biteIndex, true);
  haptics.bite(true);
  trauma(gs, 0.6);
  gs.devour = createDevourState();
  gs.buffer = emptyBuffer(); // no stale Space press turns into a dash
}

function updateDevourExecution(gs: GameState, dt: number) {
  const p = gs.player;
  const d = gs.devour;
  p.vx = 0; p.vy = 0;
  p.invulnerable = true;
  p.dashActive = false;
  d.elapsed += dt;
  d.biteFlash = Math.max(0, d.biteFlash - dt);
  const t = gs.enemies.find(e => e.id === d.targetId);
  if (t) {
    const a = Math.atan2(t.y - p.y, t.x - p.x);
    p.turretAngle = a;
    p.hullAngle = a;
  }
  if (d.phase === 'lunge') {
    // the maw lunges: target yanked toward the jaws
    if (t) {
      const m = devourMaw(gs, t);
      const k = 1 - Math.exp(-6 * dt);
      t.x = lerp(t.x, m.x, k);
      t.y = lerp(t.y, m.y, k);
    }
    if (d.elapsed >= CONFIG.DEVOUR_LUNGE_TIME) {
      d.phase = 'biting';
      devourBite(gs, t); // first bite lands on contact
      gs.buffer.chomp = 0;
    }
  } else {
    d.biteTimer += dt;
    const chomp = gs.buffer.chomp > 0 && d.biteTimer >= CONFIG.DEVOUR_MIN_BITE_GAP;
    if (chomp || d.biteTimer >= CONFIG.DEVOUR_BITE_INTERVAL) {
      gs.buffer.chomp = 0;
      devourBite(gs, t);
    }
  }
  if (d.biteIndex >= CONFIG.DEVOUR_BITES || d.elapsed >= CONFIG.DEVOUR_MAX_TIME) finishDevour(gs, t);
}

// ============================================================
// Dash Duel resolution
// ============================================================
function handleDuel(gs: GameState, lancer: Enemy) {
  const p = gs.player;
  // Both are dashing; check angle between them
  const playerDashAngle = Math.atan2(p.dashDir.y, p.dashDir.x);
  const lancerDashAngle = Math.atan2(lancer.dashDir?.y ?? 0, lancer.dashDir?.x ?? 0);

  // Head-on: angles roughly opposite (within 30°)
  const angleBetween = Math.abs(angleDiff(playerDashAngle, lancerDashAngle));
  if (angleBetween > Math.PI * 0.83) {
    // Head-on tie: bounce both apart
    const pushDir = norm({ x: p.x - lancer.x, y: p.y - lancer.y });
    p.x += pushDir.x * CONFIG.DUEL_BOUNCE_DISTANCE;
    p.y += pushDir.y * CONFIG.DUEL_BOUNCE_DISTANCE;
    lancer.x -= pushDir.x * CONFIG.DUEL_BOUNCE_DISTANCE;
    lancer.y -= pushDir.y * CONFIG.DUEL_BOUNCE_DISTANCE;
    p.dashActive = false;
    lancer.dashState = 'cooldown';
    lancer.dashTimer = 1.0;
    addFloatingText(gs, (p.x + lancer.x) / 2, (p.y + lancer.y) / 2, 'CLASH!', '#FFFFFF');
    shake(gs, 8);
  } else {
    // Flank or timing: player wins (since player initiated)
    const killed = damageEnemy(gs, lancer, p.dashDamage, true);
    if (!killed) {
      lancer.dashState = 'cooldown';
      lancer.dashTimer = 1.5;
    }
  }
}

// ============================================================
// Enemy AI
// ============================================================
function updateEnemies(gs: GameState, dt: number) {
  const p = gs.player;
  const coverAvailable = gs.solidCover.some(c => c.alive) || liveSmartCover(gs).length > 0;
  for (const e of gs.enemies) {
    if (!e.alive) { if (gs.rubble.length) forgetRubbleOccupant(gs, e.id); continue; }
    if (isBeingDevoured(gs, e)) continue; // held in the jaws: frozen (no AI change for anyone else)
    e.flashTimer = Math.max(0, e.flashTimer - dt);
    // Breach stun (Stage 3): no movement, no fire for its duration
    if ((e.stunTimer ?? 0) > 0) { e.stunTimer = Math.max(0, (e.stunTimer ?? 0) - dt); continue; }
    const ex0 = e.x, ey0 = e.y;

    const toPlayer = norm({ x: p.x - e.x, y: p.y - e.y });
    const distToPlayer = dist(e, p);
    e.angle = Math.atan2(toPlayer.y, toPlayer.x);

    // Shared AI decision layer: LOS is staggered and capped by the existing
    // ray helper rather than rebuilt every simulation tick for every enemy.
    e.losTimer = (e.losTimer ?? 0) - dt;
    if (e.losTimer <= 0) {
      e.losTimer = AI_LOS_INTERVAL;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const sightLength = Math.hypot(dx, dy);
      const playerVisible = sightLength <= 0 || !rayBlocked(gs, e.x, e.y, dx / sightLength, dy / sightLength, sightLength);
      const fireRange = e.type === 'grunt' ? CONFIG.GRUNT.shotRange
        : e.type === 'lancer' ? CONFIG.LANCER.shotRange
          : e.type === 'bastion' ? CONFIG.BASTION.shotRange : CONFIG.SWARMER.chargeDistance;
      const coverDestroyed = gs.coverEvents.length > 0
        && gs.coverEvents[gs.coverEvents.length - 1].stunnedIds.includes(e.id);
      e.hasLineOfSight = playerVisible;
      updateLastKnownPosition(e, p, playerVisible, dt);
      e.aiState = chooseEnemyAiState(e, {
        distanceToPlayer: distToPlayer,
        playerVisible,
        coverAvailable,
        coverDestroyed,
        inAcid: isInAcid(e.x, e.y, gs.acidPools),
        playerHealthRatio: p.maxHealth > 0 ? (p.health + p.armour) / (p.maxHealth + CONFIG.PLAYER_ARMOUR_CAP) : 1,
        fireRange,
      });
    }
    const moveDir = aiMoveDirection(e, p);

    switch (e.type) {
      case 'grunt': {
        // Move toward player, stop at shot range
        if (distToPlayer > CONFIG.GRUNT.shotRange * 0.7) {
          e.x += moveDir.x * e.speed * dt;
          e.y += moveDir.y * e.speed * dt;
        }
        // Fire
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0 && distToPlayer < CONFIG.GRUNT.shotRange && p.alive && e.hasLineOfSight !== false) {
          e.fireCooldown = CONFIG.GRUNT.fireRate;
          e.lastFireTime = gs.gameTime;
          gs.projectiles.push({
            id: eid(), x: e.x, y: e.y,
            vx: toPlayer.x * CONFIG.GRUNT.shotSpeed,
            vy: toPlayer.y * CONFIG.GRUNT.shotSpeed,
            damage: CONFIG.GRUNT.damage, speed: CONFIG.GRUNT.shotSpeed,
            range: CONFIG.GRUNT.shotRange, distanceTravelled: 0,
            owner: e.id, radius: 3, color: '#FF8A80',
          });
          SFX.playEnemyShot();
        }
        break;
      }
      case 'swarmer': {
        // Rush or flank according to the shared AI decision layer.
        e.x += moveDir.x * e.speed * dt;
        e.y += moveDir.y * e.speed * dt;
        // Ram damage on contact
        if (distToPlayer < p.radius + e.radius && p.alive) {
      damagePlayer(gs, CONFIG.SWARMER.ramDamage * dt * 3, 'ram');
        }
        break;
      }
      case 'lancer': {
        const state = e.dashState ?? 'idle';
        switch (state) {
          case 'idle': {
            // Move toward player
            if (distToPlayer > CONFIG.LANCER.dashDistance * 0.8) {
              e.x += moveDir.x * e.speed * dt;
              e.y += moveDir.y * e.speed * dt;
            }
            // Fire
            e.fireCooldown -= dt;
            if (e.fireCooldown <= 0 && distToPlayer < CONFIG.LANCER.shotRange && p.alive && e.hasLineOfSight !== false) {
              e.fireCooldown = CONFIG.LANCER.fireRate;
              e.lastFireTime = gs.gameTime;
              gs.projectiles.push({
                id: eid(), x: e.x, y: e.y,
                vx: toPlayer.x * CONFIG.LANCER.shotSpeed,
                vy: toPlayer.y * CONFIG.LANCER.shotSpeed,
                damage: CONFIG.LANCER.damage, speed: CONFIG.LANCER.shotSpeed,
                range: CONFIG.LANCER.shotRange, distanceTravelled: 0,
                owner: e.id, radius: 3, color: '#FF1744',
              });
              SFX.playEnemyShot();
            }
            // Start telegraph when in range
            if (distToPlayer < CONFIG.LANCER.dashDistance * 1.5 && p.alive && e.hasLineOfSight !== false) {
              e.dashState = 'telegraph';
              e.dashTimer = CONFIG.LANCER.dashTelegraph;
              SFX.playLancerTelegraph();
            }
            break;
          }
          case 'telegraph': {
            e.dashTimer = (e.dashTimer ?? 0) - dt;
            if ((e.dashTimer ?? 0) <= 0) {
              e.dashState = 'dashing';
              e.dashDir = { ...toPlayer };
              e.dashDistanceTravelled = 0;
            }
            break;
          }
          case 'dashing': {
            const dir = e.dashDir ?? toPlayer;
            e.x += dir.x * CONFIG.LANCER.dashSpeed * dt;
            e.y += dir.y * CONFIG.LANCER.dashSpeed * dt;
            e.dashDistanceTravelled = (e.dashDistanceTravelled ?? 0) + CONFIG.LANCER.dashSpeed * dt;
            // Hit player
            if (distToPlayer < p.radius + e.radius && p.alive && !p.dashActive) {
              // Execution check
              if (p.health + p.armour < CONFIG.LANCER.executionThreshold) {
                damagePlayer(gs, p.health + p.armour + 1, 'execution'); // lethal
                addFloatingText(gs, p.x, p.y - 30, 'EXECUTED!', '#FF1744');
              } else {
                damagePlayer(gs, CONFIG.LANCER.dashDamage, 'lance');
                addFloatingText(gs, p.x, p.y - 30, 'DASH HIT!', '#FF1744');
              }
              e.dashState = 'cooldown';
              e.dashTimer = 2.0;
            }
            if ((e.dashDistanceTravelled ?? 0) >= CONFIG.LANCER.dashDistance) {
              e.dashState = 'cooldown';
              e.dashTimer = 2.0;
            }
            break;
          }
          case 'cooldown': {
            e.dashTimer = (e.dashTimer ?? 0) - dt;
            if ((e.dashTimer ?? 0) <= 0) {
              e.dashState = 'idle';
            }
            break;
          }
        }
        break;
      }
      case 'bastion': {
        // Slow approach
        if (distToPlayer > CONFIG.BASTION.shotRange * 0.6) {
          e.x += moveDir.x * e.speed * dt;
          e.y += moveDir.y * e.speed * dt;
        }
        // Fire
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0 && distToPlayer < CONFIG.BASTION.shotRange && p.alive && e.hasLineOfSight !== false) {
          e.fireCooldown = CONFIG.BASTION.fireRate;
          e.lastFireTime = gs.gameTime;
          gs.projectiles.push({
            id: eid(), x: e.x, y: e.y,
            vx: toPlayer.x * CONFIG.BASTION.shotSpeed,
            vy: toPlayer.y * CONFIG.BASTION.shotSpeed,
            damage: CONFIG.BASTION.damage, speed: CONFIG.BASTION.shotSpeed,
            range: CONFIG.BASTION.shotRange, distanceTravelled: 0,
            owner: e.id, radius: 5, color: '#B71C1C',
          });
          SFX.playEnemyShot();
        }
        break;
      }
    }

    // Rubble (Stage 3): strongest field at the start position scales this tick's displacement
    const rm = rubbleSpeedMult(gs, ex0, ey0);
    if (rm < 1) { e.x = ex0 + (e.x - ex0) * rm; e.y = ey0 + (e.y - ey0) * rm; }
    // Resolve enemy collision with walls/cover
    const resolved = resolveCircleCollision(gs, e.x, e.y, e.radius);
    e.x = resolved.x;
    e.y = resolved.y;
    updateRubbleOccupancy(gs, e.id, e.x, e.y, e.dashState !== 'dashing');
  }
}

// ============================================================
// Projectiles
// ============================================================
function updateProjectiles(gs: GameState, dt: number) {
  for (let i = gs.projectiles.length - 1; i >= 0; i--) {
    const proj = gs.projectiles[i];
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    proj.distanceTravelled += proj.speed * dt;

    // Remove if out of range
    if (proj.distanceTravelled > proj.range) {
      gs.projectiles.splice(i, 1);
      continue;
    }

    // Out of arena
    if (proj.x < 0 || proj.x > CONFIG.ARENA_WIDTH || proj.y < 0 || proj.y > CONFIG.ARENA_HEIGHT) {
      gs.projectiles.splice(i, 1);
      continue;
    }

    // Hit solid cover
    let hitCover = false;
    for (const c of gs.solidCover) {
      if (c.alive && pointInRect(proj.x, proj.y, c.x, c.y, c.width, c.height)) {
        hitCover = true;
        break;
      }
    }
    // Smart Cover (Stage 3): LOW is fired over; TALL stops the shell and takes a cosmetic chip only
    if (!hitCover) {
      const live = liveSmartCover(gs);
      for (let j = 0; j < live.length; j++) {
        const c = live[j];
        if (c.kind !== 'low' && pointInRect(proj.x, proj.y, c.x, c.y, c.width, c.height)) {
          chipCover(c, proj.damage);
          addParticles(gs, proj.x, proj.y, 3, CONFIG.TALL_COVER_COLOR, 60);
          hitCover = true;
          break;
        }
      }
    }
    // Hit Gullet walls
    if (!hitCover && isInsideGulletWall(proj.x, proj.y, proj.radius, gs.gullet)) {
      hitCover = true;
    }
    if (hitCover) {
      gs.projectiles.splice(i, 1);
      continue;
    }

    // Hit entities
    if (proj.owner === 'player') {
      for (const e of gs.enemies) {
        if (!e.alive || isBeingDevoured(gs, e)) continue;
        if (dist(proj, e) < proj.radius + e.radius) {
          // Stage 2: crit = point-blank shot or a Lancer caught exposed (feeds Bloodlust)
          const fromX = proj.originX ?? proj.x;
          const fromY = proj.originY ?? proj.y;
          const pointBlank = dist({ x: fromX, y: fromY }, e) <= CONFIG.CRIT_POINT_BLANK + e.radius;
          const exposed = e.type === 'lancer' && (e.dashState === 'telegraph' || e.dashState === 'cooldown');
          const crit = pointBlank || exposed;
          damageEnemy(gs, e, proj.damage * (crit ? CONFIG.CRIT_MULT : 1), false, { crit }); // NOT a dash kill
          // Feedback pass: cannon direct hit
          hitstop(gs, CONFIG.FEEDBACK_CANNON_HITSTOP);
          trauma(gs, CONFIG.FEEDBACK_CANNON_TRAUMA);
          gs.projectiles.splice(i, 1);
          break;
        }
      }
    } else {
      // Enemy projectile hits player
      if (gs.player.alive && dist(proj, gs.player) < proj.radius + gs.player.radius) {
        damagePlayer(gs, proj.damage, 'projectile');
        gs.projectiles.splice(i, 1);
      }
    }
  }
}

// ============================================================
// Astral Blade
// ============================================================
function updateBlade(gs: GameState, dt: number) {
  const blade = gs.blade;
  if (!blade || !blade.active) return;

  blade.expireTimer -= dt;
  if (blade.expireTimer <= 0) {
    gs.blade = null;
    return;
  }

  if (!blade.halted) {
    // Move
    blade.x += blade.vx * dt;
    blade.y += blade.vy * dt;
    blade.distanceTravelled += CONFIG.BLADE_SPEED * dt;

    // Tether nearby enemies
    for (const e of gs.enemies) {
      if (!e.alive) continue;
      if (blade.tetheredEnemies.includes(e.id)) continue;
      if (dist(blade, e) < CONFIG.BLADE_TETHER_RADIUS) {
        blade.tetheredEnemies.push(e.id);
        SFX.playTetherHum();
      }
    }

    // Check halt conditions
    let halted = false;
    // Hit enemy
    for (const e of gs.enemies) {
      if (!e.alive) continue;
      if (dist(blade, e) < e.radius + 15) {
        halted = true;
        break;
      }
    }
    // Hit solid cover
    for (const c of gs.solidCover) {
      if (c.alive && circleRectOverlap(blade.x, blade.y, 15, c.x, c.y, c.width, c.height)) {
        halted = true;
        break;
      }
    }
    // Hit destructible cover
    for (const c of gs.destructibleCover) {
      if (c.alive && circleRectOverlap(blade.x, blade.y, 15, c.x, c.y, c.width, c.height)) {
        halted = true;
        break;
      }
    }
    // Hit Gullet wall
    if (isInsideGulletWall(blade.x, blade.y, 15, gs.gullet)) halted = true;
    // Hit arena edge
    if (blade.x < 30 || blade.x > CONFIG.ARENA_WIDTH - 30 || blade.y < 30 || blade.y > CONFIG.ARENA_HEIGHT - 30) halted = true;
    // Max range
    if (blade.distanceTravelled >= CONFIG.BLADE_MAX_RANGE) halted = true;

    if (halted) {
      blade.halted = true;
      blade.vx = 0;
      blade.vy = 0;
      blade.pulling = true;
      blade.pullTimer = CONFIG.BLADE_PULL_DURATION;
    }
  } else if (blade.pulling) {
    // Pull tethered enemies toward blade
    blade.pullTimer -= dt;
    for (const eid2 of blade.tetheredEnemies) {
      const e = gs.enemies.find((en: Enemy) => en.id === eid2);
      if (!e || !e.alive) continue;
      const d = dist(e, blade);
      if (d > 10) {
        const dir = norm({ x: blade.x - e.x, y: blade.y - e.y });
        e.x += dir.x * CONFIG.BLADE_PULL_SPEED * dt;
        e.y += dir.y * CONFIG.BLADE_PULL_SPEED * dt;
      }
    }
    if (blade.pullTimer <= 0) {
      blade.pulling = false;
      blade.primed = true;
      blade.primeTimer = CONFIG.BLADE_PRIME_DURATION;
    }
  } else if (blade.primed) {
    blade.primeTimer -= dt;
    if (blade.primeTimer <= 0) {
      // Expired without detonation
      gs.blade = null;
    }
  }
}

function detonateBlade(gs: GameState) {
  const blade = gs.blade;
  if (!blade) return;

  let totalDamage = 0;
  // AoE damage
  for (const e of gs.enemies) {
    if (!e.alive) continue;
    if (dist(blade, e) < CONFIG.BLADE_DETONATE_RADIUS + e.radius) {
      const dmg = CONFIG.BLADE_DETONATE_DAMAGE;
      damageEnemy(gs, e, dmg, false); // Detonation kill = NOT a dash kill
      totalDamage += dmg;
    }
  }
  // Explosive (Stage 3): destroys TALL Smart Cover in radius via the cover service (one event each)
  explodeAt(gs, blade.x, blade.y, CONFIG.BLADE_DETONATE_RADIUS);

  // Convert damage to armour
  const armourGain = Math.min(totalDamage, CONFIG.PLAYER_ARMOUR_CAP - gs.player.armour);
  gs.player.armour += armourGain;
  gs.stats.armourGained += armourGain;
  if (armourGain > 0) {
    addFloatingText(gs, gs.player.x, gs.player.y - 50, `+${Math.round(armourGain)} ARMOUR`, CONFIG.PLAYER_ARMOUR_COLOR);
  }

  // VFX
  SFX.playDetonateBoom();
  shake(gs, CONFIG.SCREEN_SHAKE_DETONATE);
  addParticles(gs, blade.x, blade.y, 20, CONFIG.BLADE_DETONATE_COLOR, 150);

  gs.blade = null;
}

// ============================================================
// Scraps
// ============================================================
function updateScraps(gs: GameState) {
  for (let i = gs.scraps.length - 1; i >= 0; i--) {
    const s = gs.scraps[i];
    if (!s.alive) { gs.scraps.splice(i, 1); continue; }
    if (dist(s, gs.player) < CONFIG.PLAYER_RADIUS + CONFIG.SCRAP_RADIUS + 5) {
      s.alive = false;
      gs.player.health = Math.min(gs.player.health + CONFIG.SCRAP_HEAL, gs.player.maxHealth);
      gs.player.score += CONFIG.SCRAP_SCORE;
      gs.stats.scrapCollected++;
      // Stage 2: Scrap reloads shotgun shells (never Chew or Devour charges)
      gs.player.shells = Math.min(gs.player.shotgunCapacity, gs.player.shells + CONFIG.SCRAP_SHELLS_PER_PICKUP);
      // Scrap does NOT award charges - this is enforced by simply not calling awardDashKill
    }
  }
}

// ============================================================
// Floating texts & particles
// ============================================================
function updateFloatingTexts(gs: GameState, dt: number) {
  for (let i = gs.floatingTexts.length - 1; i >= 0; i--) {
    const ft = gs.floatingTexts[i];
    ft.y += ft.vy * dt;
    ft.timer -= dt;
    if (ft.timer <= 0) gs.floatingTexts.splice(i, 1);
  }
}

function updateParticles(gs: GameState, dt: number) {
  for (let i = gs.particles.length - 1; i >= 0; i--) {
    const pt = gs.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) gs.particles.splice(i, 1);
  }
}

// ============================================================
// Camera
// ============================================================
function updateCamera(gs: GameState, dt: number) {
  const p = gs.player;
  // Lead toward aim + toward travel. During a dash the travel lead is capped so the view doesn't lurch.
  const vx = p.dashActive ? p.dashDir.x * CONFIG.PLAYER_SPEED : p.vx;
  const vy = p.dashActive ? p.dashDir.y * CONFIG.PLAYER_SPEED : p.vy;
  const targetX = p.x + Math.cos(p.turretAngle) * CONFIG.CAMERA_LEAD + vx * CONFIG.CAMERA_VELOCITY_LEAD;
  const targetY = p.y + Math.sin(p.turretAngle) * CONFIG.CAMERA_LEAD + vy * CONFIG.CAMERA_VELOCITY_LEAD;
  const t = 1 - Math.exp(-CONFIG.CAMERA_FOLLOW_RATE * dt);
  gs.camX = lerp(gs.camX, targetX, t);
  gs.camY = lerp(gs.camY, targetY, t);
  // Stage 2: Devour zoom-in (time-based exp approach)
  const executing = gs.devour.phase === 'lunge' || gs.devour.phase === 'biting';
  const bitePunch = executing ? gs.devour.biteFlash / 0.15 * CONFIG.DEVOUR_BITE_ZOOM_PUNCH : 0;
  const zTarget = executing ? CONFIG.DEVOUR_ZOOM + bitePunch : CONFIG.CAMERA_ZOOM;
  gs.camZoom = lerp(gs.camZoom, zTarget, 1 - Math.exp(-CONFIG.DEVOUR_ZOOM_RATE * dt));
  if (executing) {
    // centre on the maw so the bite fills the frame
    gs.camX = lerp(gs.camX, p.x, t);
    gs.camY = lerp(gs.camY, p.y, t);
  }
}

// ============================================================
// Aim: screen (CSS px) -> world, using the unshaken camera + zoom
// ============================================================
export function screenToWorld(gs: GameState, sx: number, sy: number) {
  const z = gs.camZoom || CONFIG.CAMERA_ZOOM;
  return { x: (sx - gs.canvasW / 2) / z + gs.camX, y: (sy - gs.canvasH / 2) / z + gs.camY };
}

export function refreshAim(gs: GameState) {
  const w = screenToWorld(gs, gs.mouseX, gs.mouseY);
  gs.mouseWorldX = w.x;
  gs.mouseWorldY = w.y;
  const p = gs.player;
  if (p.alive && !p.chewActive && gs.devour.phase !== 'lunge' && gs.devour.phase !== 'biting') {
    p.turretAngle = Math.atan2(w.y - p.y, w.x - p.x);
  }
}

// ============================================================
// Getter: player field accessor for read-only from render
// ============================================================
export function getChewCost(tier: number): number {
  return tier === 1 ? 1 : tier === 2 ? 2 : 4;
}

// ============================================================
// Save run stats via API
// ============================================================
export async function saveRunStats(gs: GameState, outcome: string) {
  try {
    await fetch('/api/stats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        outcome,
        waveReached: gs.stats.waveReached,
        timeElapsed: gs.stats.timeElapsed,
        dashKills: gs.stats.dashKills,
        totalKills: gs.stats.totalKills,
        chargesEarned: gs.stats.chargesEarned,
        chargesSpent: gs.stats.chargesSpent,
        chewsPerformed: gs.stats.chewsPerformed,
        armourGained: Math.round(gs.stats.armourGained),
        damageDealt: Math.round(gs.stats.damageDealt),
        damageTaken: Math.round(gs.stats.damageTaken),
        scrapCollected: gs.stats.scrapCollected,
      }),
    });
  } catch {
    // Non-critical
  }
}

// Re-export useful accessors
export { dist, norm, angleDiff, clamp, isInAcid, addFloatingText, addParticles };
