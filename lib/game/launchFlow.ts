// ============================================================
// P026 launch flow — reversible presentation and safe menu contract
// ============================================================

export type LaunchPhase = 'intro' | 'hungry' | 'ready' | 'menu';
export type LaunchMenuItem = 'start-mission' | 'gadgets' | 'tuning';

export interface LaunchFlowState {
  phase: LaunchPhase;
  elapsed: number;
  introComplete: boolean;
  hungryPulse: number;
  selectedItem: LaunchMenuItem;
}

export interface LaunchBeat {
  name: 'hum' | 'laser-sweep' | 'silence' | 'jaw-twitch' | 'hard-bite' | 'accelerating-bites' | 'final-reveal' | 'ready';
  normalizedTime: number;
}

// The prompt locks the full intro length. Exact beat timestamps were not present in the
// repository, so the normalized beat map remains an explicit review surface.
export const LAUNCH_SEQUENCE_SECONDS = 3;
export const LAUNCH_BEATS: readonly LaunchBeat[] = [
  { name: 'hum', normalizedTime: 0 },
  { name: 'laser-sweep', normalizedTime: 0.16 },
  { name: 'silence', normalizedTime: 0.32 },
  { name: 'jaw-twitch', normalizedTime: 0.48 },
  { name: 'hard-bite', normalizedTime: 0.62 },
  { name: 'accelerating-bites', normalizedTime: 0.76 },
  { name: 'final-reveal', normalizedTime: 0.93 },
  { name: 'ready', normalizedTime: 1 },
];

export const SAFE_MENU_ITEMS: readonly LaunchMenuItem[] = ['start-mission', 'gadgets', 'tuning'];

export function createLaunchFlow(): LaunchFlowState {
  return { phase: 'intro', elapsed: 0, introComplete: false, hungryPulse: 0, selectedItem: 'start-mission' };
}

export function tickLaunchFlow(state: LaunchFlowState, dt: number): void {
  const seconds = Math.max(0, dt);
  if (state.phase === 'intro') {
    state.elapsed = Math.min(LAUNCH_SEQUENCE_SECONDS, state.elapsed + seconds);
    if (state.elapsed >= LAUNCH_SEQUENCE_SECONDS) {
      state.phase = 'hungry';
      state.elapsed = 0;
      state.introComplete = true;
    }
    return;
  }
  if (state.phase === 'hungry') {
    state.elapsed += seconds;
    state.hungryPulse = (state.hungryPulse + seconds * 0.9) % 1;
    if (state.elapsed >= 1.2) state.phase = 'ready';
    return;
  }
  if (state.phase === 'ready') {
    state.elapsed += seconds;
  }
}

export function advanceLaunchMenu(state: LaunchFlowState, direction: -1 | 1): LaunchMenuItem {
  const index = SAFE_MENU_ITEMS.indexOf(state.selectedItem);
  const next = (index + direction + SAFE_MENU_ITEMS.length) % SAFE_MENU_ITEMS.length;
  state.selectedItem = SAFE_MENU_ITEMS[next];
  return state.selectedItem;
}

export function selectLaunchMenu(state: LaunchFlowState): 'start' | 'needs-review' {
  if (state.selectedItem === 'start-mission') {
    state.phase = 'ready';
    return 'start';
  }
  return 'needs-review';
}

export function launchFlowAudit(): string[] {
  const issues: string[] = [];
  if (LAUNCH_SEQUENCE_SECONDS !== 3) issues.push('launch duration must remain three seconds');
  if (LAUNCH_BEATS.length === 0 || LAUNCH_BEATS[LAUNCH_BEATS.length - 1].normalizedTime !== 1) issues.push('launch beat map must end at ready');
  if (SAFE_MENU_ITEMS.includes('start-mission') === false) issues.push('safe menu must expose start mission');
  return issues;
}
