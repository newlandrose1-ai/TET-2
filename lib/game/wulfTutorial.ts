// ============================================================
// Wulf tutorial contract — pure progression state
// Keeps tutorial sequencing testable until the Wulf rig/HUD route exists.
// ============================================================

import type { WulfState } from './wulf';

export type WulfTutorialStep =
  | 'snipe'
  | 'pup'
  | 'close-quarters'
  | 'territory'
  | 'ammo'
  | 'grapple'
  | 'complete';

export interface WulfTutorialState {
  step: WulfTutorialStep;
  completed: Set<WulfTutorialStep>;
  skipped: boolean;
}

export interface WulfTutorialInstruction {
  step: WulfTutorialStep;
  title: string;
  instruction: string;
}

const INSTRUCTIONS: readonly WulfTutorialInstruction[] = [
  { step: 'snipe', title: 'SILENCED OPENING', instruction: 'Open from range, then relocate before the enemy closes.' },
  { step: 'pup', title: 'DETACH PUP', instruction: 'Detach Pup to create a brief movement boost.' },
  { step: 'close-quarters', title: 'CLOSE QUARTERS', instruction: 'Finish the encounter at close range without changing the core combat rules.' },
  { step: 'territory', title: 'DEPLOY TERRITORY', instruction: 'Place up to four safe-zone pieces to establish a temporary position.' },
  { step: 'ammo', title: 'MANAGE AMMO', instruction: 'Track the magazine plus Wulf’s fixed two-shell bonus.' },
  { step: 'grapple', title: 'GRAPPLE SETUP', instruction: 'Use grapple momentum to set up Devour; this never awards a charge.' },
];

export function createWulfTutorial(): WulfTutorialState {
  return { step: 'snipe', completed: new Set<WulfTutorialStep>(), skipped: false };
}

export function getWulfTutorialInstructions(): readonly WulfTutorialInstruction[] {
  return INSTRUCTIONS;
}

export function currentWulfTutorialInstruction(state: WulfTutorialState): WulfTutorialInstruction | null {
  return INSTRUCTIONS.find(item => item.step === state.step) ?? null;
}

/** Advance only when the current contract beat has been demonstrated. */
export function completeWulfTutorialStep(state: WulfTutorialState, step: WulfTutorialStep): boolean {
  if (state.skipped || state.step !== step || step === 'complete') return false;
  state.completed.add(step);
  const index = INSTRUCTIONS.findIndex(item => item.step === step);
  state.step = index >= 0 && index + 1 < INSTRUCTIONS.length ? INSTRUCTIONS[index + 1].step : 'complete';
  return true;
}

export function skipWulfTutorial(state: WulfTutorialState): void {
  state.skipped = true;
  state.step = 'complete';
}

export function isWulfTutorialComplete(state: WulfTutorialState): boolean {
  return state.skipped || state.step === 'complete';
}

/** Audit the tutorial against the provisional Wulf contract without mutating either state. */
export function auditWulfTutorial(state: WulfTutorialState, wulf: WulfState): string[] {
  const issues: string[] = [];
  if (!state.skipped && !state.completed.has('snipe')) issues.push('opening snipe is not demonstrated');
  if (!state.skipped && !state.completed.has('pup')) issues.push('Pup detach is not demonstrated');
  if (!state.skipped && !state.completed.has('close-quarters')) issues.push('close-quarters combat is not demonstrated');
  if (!state.skipped && !state.completed.has('territory')) issues.push('territory deployment is not demonstrated');
  if (!state.skipped && !state.completed.has('ammo')) issues.push('ammo management is not demonstrated');
  if (!state.skipped && !state.completed.has('grapple')) issues.push('grapple setup is not demonstrated');
  if (wulf.safeZones.length > 4) issues.push('safe-zone count exceeds the four-piece cap');
  if (wulf.grappleChargeAwarded) issues.push('grapple setup incorrectly awarded a charge');
  return issues;
}
