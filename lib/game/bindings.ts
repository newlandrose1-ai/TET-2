// ============================================================
// Binding helpers. The bindings themselves live in ONE block: CONFIG.BINDINGS.
// Pure helpers only (type-only engine import → no runtime import cycle).
// ============================================================
import { CONFIG } from './config';
import type { GameState } from './engine';

export type Action = keyof typeof CONFIG.BINDINGS;
export const ACTIONS = Object.keys(CONFIG.BINDINGS) as Action[];

export function codesFor(a: Action): readonly string[] {
  return CONFIG.BINDINGS[a] as readonly string[];
}

// code → actions, built once (no per-event allocation)
const BY_CODE = new Map<string, Action[]>();
for (const a of ACTIONS) {
  for (const c of codesFor(a)) {
    const list = BY_CODE.get(c) ?? [];
    list.push(a);
    BY_CODE.set(c, list);
  }
}
const NONE: Action[] = [];
export function actionsForCode(code: string): Action[] {
  return BY_CODE.get(code) ?? NONE;
}

export function mouseCode(button: number): string {
  return `Mouse${button}`;
}

/** True while any code bound to the action is physically held. */
export function isHeld(gs: GameState, a: Action): boolean {
  for (const c of codesFor(a)) {
    if (gs.keys.has(c)) return true;
    if (c === 'Mouse0' && gs.lmbDown) return true;
    if (c === 'Mouse2' && gs.rmbDown) return true;
  }
  return false;
}

const LABELS: Record<string, string> = {
  Mouse0: 'LMB', Mouse1: 'MMB', Mouse2: 'RMB', Space: 'SPACE',
  ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', Tab: 'TAB',
};
export function keyLabel(code: string): string {
  return LABELS[code] ?? code.replace(/^Key|^Digit/, '');
}
/** On-screen label for an action's primary binding (HUD, prompts). */
export function bindLabel(a: Action): string {
  return keyLabel(codesFor(a)[0]);
}
