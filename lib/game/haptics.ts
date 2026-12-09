// Small optional haptics adapter. The game remains fully playable when vibration is unavailable.

let enabled = true;

export function setHapticsEnabled(value: boolean) {
  enabled = value;
}

export function isHapticsEnabled() {
  return enabled;
}

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

export function pulse(pattern: number | number[]) {
  if (!enabled || reducedMotion() || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try { navigator.vibrate(pattern); } catch {}
}

export const haptics = {
  light: () => pulse(10),
  medium: () => pulse(24),
  heavy: () => pulse([35, 24, 55]),
  bite: (final = false) => pulse(final ? [30, 20, 70] : 18),
  success: () => pulse([18, 24, 36]),
  failure: () => pulse([70, 30, 70]),
};
