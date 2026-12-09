// ============================================================
// Ace firepower/control foundation — provisional MVP slice
// Pure contract helpers until the repository has a rig-selection/runtime route.
// ============================================================

export type AceArmament = 'cannon' | 'shotgun';
export type AceLoopPhase = 'suppress' | 'maintain' | 'destroy';

export const ACE_SHOTGUN_ARC_DEGREES = 50;
export const ACE_SHOTGUN_MIN_MULTIPLIER = 0.35;
export const ACE_MOLOTOV_MAX_ACTIVE = 1;

export interface AceMolotov {
  id: string;
  x: number;
  y: number;
  active: boolean;
}

export interface AceState {
  armament: AceArmament;
  loopPhase: AceLoopPhase;
  molotovs: AceMolotov[];
  cannonShots: number;
  shotgunBlasts: number;
  coverDestroyed: number;
}

export interface AceCannonResult {
  weapon: 'cannon';
  directHitOnly: true;
  damage: number;
}

export interface AceShotgunResult {
  weapon: 'shotgun';
  coneDegrees: number;
  damageMultiplier: number;
  stripsArmour: true;
  canDestroySmartCover: true;
}

export function createAceState(): AceState {
  return { armament: 'cannon', loopPhase: 'suppress', molotovs: [], cannonShots: 0, shotgunBlasts: 0, coverDestroyed: 0 };
}

export function switchAceArmament(state: AceState): AceArmament {
  state.armament = state.armament === 'cannon' ? 'shotgun' : 'cannon';
  return state.armament;
}

/** Cannon is tactical precision: a direct hit, never a cone or splash. */
export function fireAceCannon(state: AceState, directHit: boolean, damage: number): AceCannonResult | null {
  if (state.armament !== 'cannon' || !directHit || damage <= 0) return null;
  state.cannonShots++;
  return { weapon: 'cannon', directHitOnly: true, damage };
}

/** Shotgun owns the cone, falloff, armour stripping, and Smart Cover destruction roles. */
export function fireAceShotgun(state: AceState, distance: number, range: number): AceShotgunResult | null {
  if (state.armament !== 'shotgun' || range <= 0 || distance < 0 || distance > range) return null;
  state.shotgunBlasts++;
  const t = Math.min(1, distance / range);
  return {
    weapon: 'shotgun',
    coneDegrees: ACE_SHOTGUN_ARC_DEGREES,
    damageMultiplier: 1 - t * (1 - ACE_SHOTGUN_MIN_MULTIPLIER),
    stripsArmour: true,
    canDestroySmartCover: true,
  };
}

export function throwAceMolotov(state: AceState, x: number, y: number): AceMolotov | null {
  if (state.molotovs.filter(item => item.active).length >= ACE_MOLOTOV_MAX_ACTIVE) return null;
  const molotov: AceMolotov = { id: `ace-molotov-${state.molotovs.length + 1}`, x, y, active: true };
  state.molotovs.push(molotov);
  return molotov;
}

export function resolveAceMolotov(state: AceState, id: string): boolean {
  const molotov = state.molotovs.find(item => item.id === id && item.active);
  if (!molotov) return false;
  molotov.active = false;
  return true;
}

export function advanceAceLoop(state: AceState, event: 'pressure' | 'hold' | 'break'): AceLoopPhase {
  if (event === 'pressure') state.loopPhase = 'suppress';
  else if (event === 'hold') state.loopPhase = state.loopPhase === 'suppress' ? 'maintain' : state.loopPhase;
  else if (event === 'break') state.loopPhase = 'destroy';
  return state.loopPhase;
}
