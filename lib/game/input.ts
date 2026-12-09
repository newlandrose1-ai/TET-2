// ============================================================
// Input layer: keyboard (KeyboardEvent.code), mouse, focus safety,
// press buffering. The engine reads gs.keys / gs.buffer once per tick.
// Every action routes through CONFIG.BINDINGS — no scattered key literals.
// ============================================================
import { CONFIG } from './config';
import { emptyBuffer, type GameState, type InputBuffer } from './engine';
import { ACTIONS, codesFor, actionsForCode, mouseCode, type Action } from './bindings';

// Which buffered press each action feeds (held-only actions like devourLock have none)
const BUFFER_FIELD: Partial<Record<Action, keyof InputBuffer>> = {
  cannon: 'fire', shotgun: 'shotgun', melee: 'melee', chew: 'chew',
  dash: 'dash', longDash: 'longDash', blade: 'blade', grapple: 'grapple',
};

// Keys whose browser default (scroll, focus move, help) must never fire
const GAME_CODES = new Set<string>([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'F1', 'F2', 'F3', 'Tab',
]);
for (const a of ACTIONS) for (const c of codesFor(a)) if (!c.startsWith('Mouse')) GAME_CODES.add(c);

export function clearInput(gs: GameState) {
  gs.keys.clear();
  gs.lmbDown = false;
  gs.rmbDown = false;
  gs.buffer = emptyBuffer();
}

/** Buffer every action bound to this code (keyboard or mouse). */
function press(gs: GameState, code: string) {
  const B = CONFIG.INPUT_BUFFER;
  for (const a of actionsForCode(code)) {
    const f = BUFFER_FIELD[a];
    if (f) gs.buffer[f] = B;
    // the dash key doubles as CHOMP during a Devour execution (engine decides which applies)
    if (a === 'dash') gs.buffer.chomp = B;
  }
}

interface InputHooks {
  onRestart: () => void;
  onPause?: () => void;
}

/** Feed a keyboard-style action from touch UI or a future gamepad adapter. */
export function virtualPress(gs: GameState, code: string) {
  gs.keys.add(code);
  press(gs, code);
}

/** Release a keyboard-style action from touch UI or a future gamepad adapter. */
export function virtualRelease(gs: GameState, code: string) {
  gs.keys.delete(code);
}

export function attachInput(canvas: HTMLCanvasElement, getGs: () => GameState, hooks: InputHooks): () => void {
  // CSS client coords -> canvas logical (CSS) px. Scale handles any CSS transform / non-1:1 sizing.
  const updateMouse = (e: MouseEvent) => {
    const gs = getGs();
    const r = canvas.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    gs.mouseX = (e.clientX - r.left) * (gs.canvasW / r.width);
    gs.mouseY = (e.clientY - r.top) * (gs.canvasH / r.height);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const gs = getGs();
    if (GAME_CODES.has(e.code)) e.preventDefault();
    gs.keys.add(e.code);
    if (e.repeat) return; // OS auto-repeat never re-triggers actions
    press(gs, e.code);
    switch (e.code) {
      case 'Tab': if (gs.devour.phase === 'painting') gs.devour.cycleRequests++; break;
      case 'F2': {
        const steps = CONFIG.SHAKE_SCALE_STEPS as readonly number[];
        const i = steps.indexOf(gs.settings.shakeScale);
        gs.settings.shakeScale = steps[(i + 1) % steps.length];
        if (gs.settings.shakeScale === 0) gs.shakeAmount = 0;
        break;
      }
      case 'F3': gs.settings.flashes = !gs.settings.flashes; break;
      case 'F1': gs.debugOverlay = !gs.debugOverlay; break;
      case 'KeyR':
        if (gs.waveState === 'death' || gs.waveState === 'victory') hooks.onRestart();
        break;
      case 'Escape':
      case 'KeyP':
        hooks.onPause?.();
        break;
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    getGs().keys.delete(e.code);
    if (GAME_CODES.has(e.code)) e.preventDefault();
  };
  const onMouseMove = (e: MouseEvent) => updateMouse(e);
  const onMouseDown = (e: MouseEvent) => {
    const gs = getGs();
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    updateMouse(e);
    const code = mouseCode(e.button);
    gs.keys.add(code);
    if (e.button === 0) gs.lmbDown = true;
    if (e.button === 2) gs.rmbDown = true;
    press(gs, code);
  };
  // window-level so releasing outside the canvas never leaves a button stuck
  const onMouseUp = (e: MouseEvent) => {
    const gs = getGs();
    gs.keys.delete(mouseCode(e.button));
    if (e.button === 0) gs.lmbDown = false;
    if (e.button === 2) gs.rmbDown = false;
  };
  // RMB is a weapon: the browser menu must never open over the game
  const onContextMenu = (e: MouseEvent) => e.preventDefault();
  // Mouse wheel cycles Devour targets while painting (Devour lock held)
  const onWheel = (e: WheelEvent) => {
    const gs = getGs();
    e.preventDefault();
    if (gs.devour.phase === 'painting' && e.deltaY !== 0) gs.devour.cycleRequests++;
  };
  const onBlur = () => clearInput(getGs());
  const onVisibility = () => { if (document.hidden) clearInput(getGs()); };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('contextmenu', onContextMenu);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.removeEventListener('mousedown', onMouseDown);
    canvas.removeEventListener('contextmenu', onContextMenu);
    canvas.removeEventListener('wheel', onWheel);
  };
}
