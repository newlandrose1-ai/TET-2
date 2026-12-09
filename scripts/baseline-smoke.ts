import { createInitialState, update } from '../lib/game/engine';
import { runSelfTests } from '../lib/game/self-test';

const results = runSelfTests();
const domOnly = results.filter((result) => result.detail.includes('no DOM in this runtime'));
const failures = results.filter((result) => !result.passed && !result.detail.includes('no DOM in this runtime'));

const state = createInitialState(1280, 720, false);
for (let tick = 0; tick < 120; tick += 1) {
  update(state, 1 / 60);
}

const finiteCoreState = [
  state.player.x,
  state.player.y,
  state.player.health,
  state.player.armour,
  state.gameTime,
].every(Number.isFinite);

console.log(`Regression self-tests: ${results.length - domOnly.length - failures.length}/${results.length - domOnly.length} passed`);
console.log(`Browser-only self-tests skipped: ${domOnly.length}`);
console.log(`Core-loop smoke: ${finiteCoreState ? 'PASS' : 'FAIL'} (120 fixed ticks)`);
console.log(`Initial wave state after smoke: ${state.waveState}`);

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(`FAIL: ${failure.name} — ${failure.detail}`);
  }
  process.exitCode = 1;
}

if (!finiteCoreState) {
  console.error('FAIL: core state contains a non-finite value after 120 fixed ticks');
  process.exitCode = 1;
}
