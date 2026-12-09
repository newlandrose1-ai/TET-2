// ============================================================
// Wulf foundation contract — provisional, source-grounded MVP slice
// Pure state helpers only: integration, tuning, and presentation are
// intentionally deferred to later bounded prompts.
// ============================================================

export const WULF_SAFE_ZONE_CAP = 4;
export const WULF_SHELL_BONUS = 2;
export const WULF_PUP_BOOST_DURATION = 0.8;
export const WULF_PUP_BOOST_MULTIPLIER = 1.35;

export interface WulfSafeZone {
  id: string;
  x: number;
  y: number;
  active: boolean;
}

export interface WulfState {
  silencedOpeningReady: boolean;
  pupDetached: boolean;
  pupBoostTimer: number;
  shellsGranted: number;
  safeZones: WulfSafeZone[];
  grappleSetUpDevour: boolean;
  grappleChargeAwarded: boolean;
}

export function createWulfState(): WulfState {
  return {
    silencedOpeningReady: true,
    pupDetached: false,
    pupBoostTimer: 0,
    shellsGranted: 0,
    safeZones: [],
    grappleSetUpDevour: false,
    grappleChargeAwarded: false,
  };
}

/** Detach the Pup once; the short boost is momentum support, not a new attack. */
export function detachPup(state: WulfState): boolean {
  if (state.pupDetached) return false;
  state.pupDetached = true;
  state.pupBoostTimer = WULF_PUP_BOOST_DURATION;
  return true;
}

export function tickPupBoost(state: WulfState, dt: number): number {
  state.pupBoostTimer = Math.max(0, state.pupBoostTimer - Math.max(0, dt));
  return state.pupBoostTimer > 0 ? WULF_PUP_BOOST_MULTIPLIER : 1;
}

/** The Wulf loadout grants a fixed +2 shell bonus, never an unbounded magazine. */
export function grantShellBonus(state: WulfState, magazineSize: number): number {
  const target = Math.max(0, magazineSize) + WULF_SHELL_BONUS;
  state.shellsGranted = WULF_SHELL_BONUS;
  return target;
}

/** Safe zones are bounded to four active deployables. */
export function deploySafeZone(state: WulfState, x: number, y: number): WulfSafeZone | null {
  if (state.safeZones.length >= WULF_SAFE_ZONE_CAP) return null;
  const zone: WulfSafeZone = { id: `wulf-zone-${state.safeZones.length + 1}`, x, y, active: true };
  state.safeZones.push(zone);
  return zone;
}

/** Grapple may create a Devour setup, but this interaction never awards charges. */
export function markGrappleSetup(state: WulfState): void {
  state.grappleSetUpDevour = true;
  state.grappleChargeAwarded = false;
}
