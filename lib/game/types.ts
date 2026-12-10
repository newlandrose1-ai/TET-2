// ============================================================
// Game entity types
// ============================================================
import type { EnemyType } from './config';
import type { RuntimeRigId } from './rigs';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Player {
  rigId: RuntimeRigId;
  x: number;
  y: number;
  hullAngle: number;
  turretAngle: number;
  // velocity (momentum model, px/s)
  vx: number;
  vy: number;
  health: number;
  maxHealth: number;
  armour: number;
  biteCharges: number;
  // dash
  dashActive: boolean;
  dashTimer: number;
  dashCooldown: number;
  dashDir: Vec2;
  dashDistance: number;
  dashSpeed: number;
  dashDamage: number;
  dashDistanceTravelled: number;
  isLongDash: boolean;
  longDashCooldown: number;
  // melee
  meleeActive: boolean;
  meleeTimer: number;
  meleeCooldown: number;
  // cannon
  cannonCooldown: number;
  // presentation-only turret kick; does not affect aim, damage, or collision
  weaponRecoil: number;
  weaponRecoilKind: 'cannon' | 'shotgun' | null;
  // astral blade
  bladeCooldown: number;
  bladeActive: boolean;
  // chew
  chewActive: boolean;
  chewTimer: number;
  chewTarget: string | null;
  chewChargesSpent: number;
  // devour (Stage 2) — separate pool from biteCharges
  devourCharges: number;
  bloodlust: number;
  // shotgun (Stage 2)
  shells: number;
  shotgunCapacity: number;
  shotgunCooldown: number;
  shotgunReload: number; // >0 = shell-by-shell reload in progress (s until next shell)
  // Stage 3: cover / grapple
  stunTimer: number;      // breach stun remaining (s)
  lastFireTime: number;   // gameTime of last cannon shot (cover "active use" window)
  grappleCooldown: number;
  dashRubbleHit: boolean; // rubble dash penalty already applied this dash
  // state
  invulnerable: boolean;
  alive: boolean;
  score: number;
  radius: number;
  flashTimer: number;
}

export interface Enemy {
  id: string;
  type: EnemyType;
  tier: number;
  x: number;
  y: number;
  angle: number;
  health: number;
  maxHealth: number;
  radius: number;
  speed: number;
  alive: boolean;
  hasAwardedCharge: boolean;
  fireCooldown: number;
  // swarmer
  ramming?: boolean;
  // lancer
  dashState?: 'idle' | 'telegraph' | 'dashing' | 'cooldown';
  dashTimer?: number;
  dashDir?: Vec2;
  dashDistanceTravelled?: number;
  // stuck detection
  stuckTimer: number;
  lastPos: Vec2;
  // flash
  flashTimer: number;
  // devour (Stage 2) — visual shrink while being devoured
  devourScale?: number;
  // Stage 3: breach stun + cover "active use" window (same rules as the player)
  stunTimer?: number;
  lastFireTime?: number;
  // Stage 4: shared AI decision state and decaying last-known-position memory
  aiState?: 'advance' | 'take-cover' | 'peek-fire' | 'flank' | 'retreat' | 'stunned';
  lastKnownPosition?: Vec2;
  lastKnownTimer?: number;
  losTimer?: number;
  hasLineOfSight?: boolean;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  speed: number;
  range: number;
  distanceTravelled: number;
  owner: 'player' | string; // 'player' or enemy id
  radius: number;
  color: string;
  // Stage 2: player cannon shells remember where they were fired (point-blank crit)
  originX?: number;
  originY?: number;
}

export interface AstralBlade {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
  halted: boolean;
  primed: boolean;
  primeTimer: number;
  expireTimer: number;
  pullTimer: number;
  pulling: boolean;
  tetheredEnemies: string[];
  distanceTravelled: number;
  totalDamageDealt: number;
}

export interface CoverBlock {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  destructible: boolean;
  health: number;
  maxHealth: number;
  alive: boolean;
  // Stage 3: Smart Cover height. Only meaningful when destructible (one Smart Cover type, two heights).
  // destructible:false = Permanent Cover (indestructible, blocks movement + cannon).
  kind?: 'low' | 'tall';
}

// Stage 3: rubble left by destroyed Smart Cover. Slows tanks crossing it, clears behind them.
export interface RubbleField {
  id: string;
  x: number;
  y: number;
  radius: number;
  slow: number;          // speed multiplier while inside (lower = stronger field)
  alive: boolean;
  insideIds: string[];   // tanks currently crossing ('player' or enemy id)
}

// Stage 3: one record per Smart Cover destruction (the cover event stream)
export type CoverDestroyCause = 'shotgun' | 'explosive' | 'grapple';
export interface CoverEvent {
  type: 'cover_destroyed';
  coverId: string;
  kind: 'low' | 'tall';
  cause: CoverDestroyCause;
  rubbleId: string;
  x: number;            // cover centre (world)
  y: number;
  stunnedIds: string[];
  time: number;
}

// Stage 3: live grapple pull (null on GameState when not pulling)
export interface GrappleState {
  targetKind: 'cover' | 'anchor' | 'gullet';
  targetId: string | null;   // cover / anchor id (null for the Gullet wall)
  x: number;                 // hook point (world)
  y: number;
  exitCoverId: string | null; // cover the player was actively using at launch (sacrifice grapple)
}

// Stage 3: non-cover grapple points
export interface GrappleAnchor {
  id: string;
  x: number;
  y: number;
  kind: 'anchor' | 'wreckage' | 'elevated';
}

export interface AcidPool {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface Scrap {
  id: string;
  x: number;
  y: number;
  alive: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  timer: number;
  vy: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  radius: number;
  /** Optional render cue for authored weapon feedback; simulation remains particle-based. */
  kind?: 'spark' | 'muzzle' | 'shell' | 'round' | 'devour' | 'shockwave' | 'shrapnel';
}

export interface SpawnMarker {
  x: number;
  y: number;
  timer: number;
  type: EnemyType;
}

export interface GameStats {
  dashKills: number;
  totalKills: number;
  chargesEarned: number;
  chargesSpent: number;
  chewsPerformed: number;
  armourGained: number;
  damageDealt: number;
  damageTaken: number;
  scrapCollected: number;
  timeElapsed: number;
  waveReached: number;
  // Stage 2
  devours: number;
  devourChargesEarned: number;
  crits: number;
  shotgunKills: number;
}

export interface GulletLandmark {
  cx: number;
  cy: number;
  outerRadius: number;
  innerRadius: number;
  gapAngle1: number; // radians, center of gap 1
  gapAngle2: number; // radians, center of gap 2
  gapWidth: number;  // radians, angular width of each gap
}
