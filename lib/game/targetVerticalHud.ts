// ============================================================
// Target Vertical HUD — P025 binding implementation contract
// Event-driven mutable state; renderer integration remains narrow.
// ============================================================
import { CONFIG } from './config';

export type TargetHealthBand = 'healthy' | 'warning' | 'critical';
export type TargetHudEvent =
  | { type: 'target-candidate'; id: string; distance: number }
  | { type: 'target-clear'; id: string }
  | { type: 'health'; id: string; current: number; max: number }
  | { type: 'armour'; id: string; current: number; max: number }
  | { type: 'magazine-size'; size: number }
  | { type: 'shell-count'; count: number }
  | { type: 'hit'; kind: 'cannon' | 'shotgun' | 'melee' | 'ability' };

export interface TargetVerticalHudState {
  visible: boolean;
  targetId: string | null;
  targeted: boolean;
  reticleTightness: number;
  health: number;
  maxHealth: number;
  ghostHealth: number;
  armour: number;
  maxArmour: number;
  magazineSize: number;
  shellCount: number;
  hitMarkerCount: number;
  lastHitKind: 'cannon' | 'shotgun' | 'melee' | 'ability' | null;
}

export interface TargetVerticalReticleGeometry {
  centerX: number;
  centerY: number;
  leftX: number;
  rightX: number;
  topY: number;
  bottomY: number;
}

const HUD = CONFIG.TARGET_VERTICAL;

export function createTargetVerticalHud(magazineSize = CONFIG.SHOTGUN_SHELLS): TargetVerticalHudState {
  const magazine = Math.max(0, Math.floor(magazineSize));
  return {
    visible: false,
    targetId: null,
    targeted: false,
    reticleTightness: 0,
    health: 0,
    maxHealth: 0,
    ghostHealth: 0,
    armour: 0,
    maxArmour: 0,
    magazineSize: magazine,
    shellCount: magazine,
    hitMarkerCount: 0,
    lastHitKind: null,
  };
}

function isCurrentTarget(state: TargetVerticalHudState, id: string): boolean {
  return state.targetId === id && state.targetId !== null;
}

export function handleTargetVerticalHudEvent(state: TargetVerticalHudState, event: TargetHudEvent): void {
  switch (event.type) {
    case 'target-candidate':
      if (!state.targeted && event.distance <= HUD.LOCK_RADIUS) {
        state.targetId = event.id;
        state.visible = true;
        state.targeted = true;
      } else if (state.targeted && isCurrentTarget(state, event.id) && event.distance > HUD.RELEASE_RADIUS) {
        state.targeted = false;
        state.targetId = null;
        state.visible = false;
      }
      break;
    case 'target-clear':
      if (isCurrentTarget(state, event.id)) {
        state.targeted = false;
        state.targetId = null;
        state.visible = false;
      }
      break;
    case 'health':
      if (isCurrentTarget(state, event.id)) {
        state.maxHealth = Math.max(0, event.max);
        state.health = Math.max(0, Math.min(state.maxHealth, event.current));
        state.ghostHealth = Math.max(state.ghostHealth, state.health);
      }
      break;
    case 'armour':
      if (isCurrentTarget(state, event.id)) {
        state.maxArmour = Math.max(0, event.max);
        state.armour = Math.max(0, Math.min(state.maxArmour, event.current));
      }
      break;
    case 'magazine-size':
      state.magazineSize = Math.max(0, Math.floor(event.size));
      state.shellCount = Math.min(state.shellCount, state.magazineSize);
      break;
    case 'shell-count':
      state.shellCount = Math.max(0, Math.min(state.magazineSize, Math.floor(event.count)));
      break;
    case 'hit':
      state.hitMarkerCount = Math.min(HUD.MAX_HIT_MARKERS, state.hitMarkerCount + 1);
      state.lastHitKind = event.kind;
      break;
  }
}

/** Time-based easing mutates existing state and allocates no per-frame objects. */
export function tickTargetVerticalHud(state: TargetVerticalHudState, dt: number): void {
  const seconds = Math.max(0, dt);
  const target = state.targeted ? 1 : 0;
  const duration = state.targeted ? HUD.TIGHTEN_SECONDS : HUD.RELEASE_SECONDS;
  state.reticleTightness = duration <= 0 ? target : Math.max(0, Math.min(1, state.reticleTightness + (target - state.reticleTightness) * Math.min(1, seconds / duration)));
  if (state.ghostHealth > state.health) {
    const drain = state.maxHealth > 0 ? (state.maxHealth / HUD.GHOST_DRAIN_SECONDS) * seconds : state.ghostHealth;
    state.ghostHealth = Math.max(state.health, state.ghostHealth - drain);
  }
  if (state.hitMarkerCount > 0) state.hitMarkerCount = Math.max(0, state.hitMarkerCount - (seconds > 0.25 ? 1 : 0));
}

export function targetHealthBand(state: TargetVerticalHudState): TargetHealthBand {
  const ratio = state.maxHealth > 0 ? state.health / state.maxHealth : 0;
  if (ratio <= HUD.HEALTH_CRITICAL_RATIO) return 'critical';
  if (ratio <= HUD.HEALTH_WARNING_RATIO) return 'warning';
  return 'healthy';
}

export function targetArmorPlateActive(state: TargetVerticalHudState): boolean {
  return state.maxArmour > 0 && state.armour > 0;
}

export function shotgunPipActive(state: TargetVerticalHudState, index: number): boolean {
  return index >= 0 && index < state.magazineSize && index < state.shellCount;
}

/** Writes the narrow vertical tuning-fork geometry into caller-owned state. */
export function writeTargetVerticalReticleGeometry(out: TargetVerticalReticleGeometry, centerX: number, centerY: number, tightness: number): void {
  const t = Math.max(0, Math.min(1, tightness));
  const halfWidth = HUD.RETICLE_HALF_WIDTH * (1 - t * 0.35);
  out.centerX = centerX;
  out.centerY = centerY;
  out.leftX = centerX - halfWidth;
  out.rightX = centerX + halfWidth;
  out.topY = centerY - HUD.RETICLE_HALF_HEIGHT;
  out.bottomY = centerY + HUD.RETICLE_HALF_HEIGHT;
}

export function targetVerticalHudAudit(): string[] {
  const issues: string[] = [];
  if (HUD.RELEASE_RADIUS <= HUD.LOCK_RADIUS) issues.push('release radius must exceed lock radius');
  if (HUD.TIGHTEN_SECONDS <= 0 || HUD.RELEASE_SECONDS <= 0) issues.push('easing durations must be positive');
  if (HUD.MAX_HIT_MARKERS < 1) issues.push('hit marker capacity must be positive');
  return issues;
}
