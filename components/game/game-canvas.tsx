'use client';

import { useEffect, useRef, useState } from 'react';
import { CONFIG } from '@/lib/game/config';
import { createInitialState, update, saveRunStats } from '@/lib/game/engine';
import type { GameState } from '@/lib/game/engine';
import { render } from '@/lib/game/renderer';
import { attachInput } from '@/lib/game/input';
import { runSelfTests, type TestResult } from '@/lib/game/self-test';

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selfTestResults, setSelfTestResults] = useState<TestResult[] | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (window.location.search.includes('selftest')) {
      setSelfTestResults(runSelfTests());
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gs: GameState = createInitialState(window.innerWidth, window.innerHeight, false);
    let statsSaved = false;

    // Backing store = CSS size × devicePixelRatio; the renderer draws in CSS px via setTransform.
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gs.canvasW = w;
      gs.canvasH = h;
      gs.dpr = dpr;
    };
    resize();
    window.addEventListener('resize', resize);

    const detachInput = attachInput(canvas, () => gs, {
      onRestart: () => {
        const { canvasW, canvasH, dpr, mouseX, mouseY, settings } = gs;
        Object.assign(gs, createInitialState(canvasW, canvasH, false));
        gs.settings = settings;
        gs.dpr = dpr;
        gs.mouseX = mouseX;
        gs.mouseY = mouseY;
        statsSaved = false;
      },
    });
    canvas.focus({ preventScroll: true });

    // Fixed-timestep loop: simulation always advances in CONFIG.FIXED_DT steps,
    // render interpolates player + camera between the last two steps.
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (time: number) => {
      let frame = (time - last) / 1000;
      last = time;
      if (frame < 0) frame = 0;
      if (frame > CONFIG.MAX_FRAME_DT) frame = CONFIG.MAX_FRAME_DT;
      acc += frame;
      let steps = 0;
      while (acc >= CONFIG.FIXED_DT && steps < CONFIG.MAX_STEPS_PER_FRAME) {
        gs.prevCamX = gs.camX;
        gs.prevCamY = gs.camY;
        gs.prevCamZoom = gs.camZoom;
        gs.prevPX = gs.player.x;
        gs.prevPY = gs.player.y;
        update(gs, CONFIG.FIXED_DT);
        acc -= CONFIG.FIXED_DT;
        steps++;
      }
      if (steps >= CONFIG.MAX_STEPS_PER_FRAME) acc = Math.min(acc, CONFIG.FIXED_DT);

      if ((gs.waveState === 'death' || gs.waveState === 'victory') && !statsSaved) {
        statsSaved = true;
        saveRunStats(gs, gs.waveState === 'victory' ? 'victory' : 'death');
      }

      render(ctx, gs, acc / CONFIG.FIXED_DT);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      detachInput();
    };
  }, []);

  // Self-test results display
  if (selfTestResults) {
    const passed = selfTestResults.filter((r: TestResult) => r.passed).length;
    const total = selfTestResults.length;
    return (
      <div className="min-h-screen bg-[#1a1a2e] text-white p-8 font-mono">
        <h1 className="text-2xl font-bold mb-4 text-[#39FF14]">
          GREY FILTER — Self-Test Results
        </h1>
        <p className={`text-lg mb-6 ${passed === total ? 'text-green-400' : 'text-red-400'}`}>
          {passed} / {total} tests passed
        </p>
        <div className="space-y-2">
          {selfTestResults.map((r: TestResult, i: number) => (
            <div
              key={i}
              className={`p-3 rounded border ${
                r.passed ? 'border-green-600 bg-green-900/20' : 'border-red-600 bg-red-900/20'
              }`}
            >
              <span className={r.passed ? 'text-green-400' : 'text-red-400'}>
                {r.passed ? '✓' : '✗'}
              </span>{' '}
              <span className="font-bold">{r.name}</span>
              <span className="text-gray-400 ml-4 text-sm">{r.detail}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      tabIndex={0}
      aria-label="Grey Filter game canvas"
      className="block w-full h-screen outline-none"
      style={{ cursor: 'none', touchAction: 'none' }}
    />
  );
}
