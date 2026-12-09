// ============================================================
// Ace tutorial contract — pure progression state
// Keeps the tutorial auditable until the Ace rig/HUD route exists.
// ============================================================

import type { AceState } from './ace';

export type AceTutorialStep = 'suppress' | 'maintain' | 'destroy' | 'switch' | 'molotov' | 'complete';

export interface AceTutorialState {
  step: AceTutorialStep;
  completed: Set<AceTutorialStep>;
  skipped: boolean;
}

export interface AceTutorialInstruction {
  step: AceTutorialStep;
  title: string;
  instruction: string;
}

const INSTRUCTIONS: readonly AceTutorialInstruction[] = [
  { step: 'suppress', title: 'SUPPRESS', instruction: 'Use the shotgun cone to control space and force the enemy to react.' },
  { step: 'maintain', title: 'MAINTAIN', instruction: 'Switch to the cannon and maintain precise mid-range pressure with direct hits.' },
  { step: 'destroy', title: 'DESTROY', instruction: 'Break the opening with the correct weapon role and finish the threat.' },
  { step: 'switch', title: 'SWITCH ARMAMENTS', instruction: 'Toggle between twin armaments deliberately; each weapon keeps its role.' },
  { step: 'molotov', title: 'MOLOTOV', instruction: 'Place one bounded Molotov to shape the fight without stacking hazards.' },
];

export function createAceTutorial(): AceTutorialState {
  return { step: 'suppress', completed: new Set<AceTutorialStep>(), skipped: false };
}

export function getAceTutorialInstructions(): readonly AceTutorialInstruction[] {
  return INSTRUCTIONS;
}

export function currentAceTutorialInstruction(state: AceTutorialState): AceTutorialInstruction | null {
  return INSTRUCTIONS.find(item => item.step === state.step) ?? null;
}

export function completeAceTutorialStep(state: AceTutorialState, step: AceTutorialStep): boolean {
  if (state.skipped || state.step !== step || step === 'complete') return false;
  state.completed.add(step);
  const index = INSTRUCTIONS.findIndex(item => item.step === step);
  state.step = index >= 0 && index + 1 < INSTRUCTIONS.length ? INSTRUCTIONS[index + 1].step : 'complete';
  return true;
}

export function skipAceTutorial(state: AceTutorialState): void {
  state.skipped = true;
  state.step = 'complete';
}

export function isAceTutorialComplete(state: AceTutorialState): boolean {
  return state.skipped || state.step === 'complete';
}

export function auditAceTutorial(state: AceTutorialState, ace: AceState): string[] {
  const issues: string[] = [];
  if (!state.skipped && !state.completed.has('suppress')) issues.push('suppression is not demonstrated');
  if (!state.skipped && !state.completed.has('maintain')) issues.push('maintenance is not demonstrated');
  if (!state.skipped && !state.completed.has('destroy')) issues.push('destroy step is not demonstrated');
  if (!state.skipped && !state.completed.has('switch')) issues.push('armament switching is not demonstrated');
  if (!state.skipped && !state.completed.has('molotov')) issues.push('Molotov use is not demonstrated');
  if (ace.molotovs.filter(item => item.active).length > 1) issues.push('Molotov active count exceeds the bounded contract');
  if (ace.armament !== 'cannon' && ace.armament !== 'shotgun') issues.push('armament state is invalid');
  return issues;
}
