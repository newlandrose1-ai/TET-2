'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject, type ReactNode } from 'react';
import { CONFIG } from '@/lib/game/config';
import { createInitialState, update, saveRunStats } from '@/lib/game/engine';
import type { GameState } from '@/lib/game/engine';
import { render } from '@/lib/game/renderer';
import { attachInput, virtualPress, virtualRelease } from '@/lib/game/input';
import { runSelfTests, type TestResult } from '@/lib/game/self-test';
import * as SFX from '@/lib/game/audio';
import { haptics, isHapticsEnabled, setHapticsEnabled } from '@/lib/game/haptics';

type Screen = 'menu' | 'playing' | 'paused' | 'results';

type RefProps = {
  getGs: () => GameState | null;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onPause?: () => void;
};

function TouchAimPad({ getGs, canvasRef }: RefProps) {
  const aim = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gs = getGs();
    const canvas = canvasRef.current;
    if (!gs || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    gs.mouseX = event.clientX - rect.left;
    gs.mouseY = event.clientY - rect.top;
  };
  return <div className="touch-aim-pad" onPointerMove={aim} onPointerDown={aim} aria-label="Touch aim pad" />;
}

function TouchButton({ label, code, getGs }: { label: string; code: string; getGs: () => GameState | null }) {
  const down = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const gs = getGs();
    if (code === 'Mouse0' && gs) gs.lmbDown = true;
    if (code === 'Mouse2' && gs) gs.rmbDown = true;
    if (gs) virtualPress(gs, code);
    haptics.light();
  };
  const up = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    const gs = getGs();
    if (code === 'Mouse0' && gs) gs.lmbDown = false;
    if (code === 'Mouse2' && gs) gs.rmbDown = false;
    if (gs) virtualRelease(gs, code);
  };
  return <button className="touch-action" onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}>{label}</button>;
}

function TouchControls({ getGs, canvasRef, onPause }: RefProps) {
  const move = (code: string) => ({
    onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      const gs = getGs();
      if (gs) virtualPress(gs, code);
      haptics.light();
    },
    onPointerUp: () => { const gs = getGs(); if (gs) virtualRelease(gs, code); },
    onPointerCancel: () => { const gs = getGs(); if (gs) virtualRelease(gs, code); },
  });
  return <div className="touch-controls" aria-label="Touch controls">
    <TouchAimPad getGs={getGs} canvasRef={canvasRef} />
    <div className="touch-dpad">
      <button className="touch-direction up" aria-label="Move up" {...move('KeyW')}>▲</button>
      <button className="touch-direction left" aria-label="Move left" {...move('KeyA')}>◀</button>
      <button className="touch-direction down" aria-label="Move down" {...move('KeyS')}>▼</button>
      <button className="touch-direction right" aria-label="Move right" {...move('KeyD')}>▶</button>
    </div>
    <div className="touch-actions">
      <TouchButton label="CANNON" code="Mouse0" getGs={getGs} />
      <TouchButton label="SHOTGUN" code="Mouse2" getGs={getGs} />
      <TouchButton label="DASH" code="Space" getGs={getGs} />
      <TouchButton label="LONG DASH" code="ShiftLeft" getGs={getGs} />
      <TouchButton label="DEVOUR / CHEW" code="KeyE" getGs={getGs} />
      <TouchButton label="BLADE" code="KeyQ" getGs={getGs} />
      <TouchButton label="MELEE" code="KeyF" getGs={getGs} />
      <TouchButton label="GRAPPLE" code="KeyG" getGs={getGs} />
    </div>
    <button className="touch-pause" onPointerDown={(event) => { event.preventDefault(); onPause?.(); }}>PAUSE</button>
  </div>;
}

function OverlayButton({ children, onClick, secondary = false, disabled = false }: { children: ReactNode; onClick: () => void; secondary?: boolean; disabled?: boolean }) {
  return <button className={`menu-button${secondary ? ' secondary' : ''}`} onClick={onClick} disabled={disabled}>{children}</button>;
}

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gsRef = useRef<GameState | null>(null);
  const screenRef = useRef<Screen>('menu');
  const statsSavedRef = useRef(false);
  const [screen, setScreen] = useState<Screen>('menu');
  const [selfTestResults, setSelfTestResults] = useState<TestResult[] | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [touchMode, setTouchMode] = useState(false);
  const [audioSettings, setAudioSettingsState] = useState(SFX.getAudioSettings());
  const [hapticsEnabled, setHapticsState] = useState(isHapticsEnabled());
  const [feedbackSettings, setFeedbackSettings] = useState({ shakeScale: 1, flashes: true });
  const [result, setResult] = useState({ outcome: 'death' as 'victory' | 'death', wave: 0, kills: 0, time: 0 });
  const [showPerf, setShowPerf] = useState(false);
  const [perf, setPerf] = useState({ frameMs: 0, fps: 0, steps: 0, particles: 0, entities: 0, dpr: 1 });

  const changeScreen = (next: Screen) => { screenRef.current = next; setScreen(next); };

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('tet2-feedback-settings') ?? '{}') as {
        audio?: Partial<typeof audioSettings>; haptics?: boolean; feedback?: Partial<typeof feedbackSettings>;
      };
      if (saved.audio) {
        setAudioSettingsState((current) => {
          const next = { ...current, ...saved.audio };
          SFX.setAudioSettings(next);
          return next;
        });
      }
      if (typeof saved.haptics === 'boolean') { setHapticsState(saved.haptics); setHapticsEnabled(saved.haptics); }
      if (saved.feedback) setFeedbackSettings((current) => ({ ...current, ...saved.feedback }));
    } catch {}
  }, []);

  useEffect(() => {
    try { localStorage.setItem('tet2-feedback-settings', JSON.stringify({ audio: audioSettings, haptics: hapticsEnabled, feedback: feedbackSettings })); } catch {}
  }, [audioSettings, hapticsEnabled, feedbackSettings]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const perfEnabled = new URLSearchParams(window.location.search).has('perf');
    setShowPerf(perfEnabled);
    if (window.location.search.includes('selftest')) { setSelfTestResults(runSelfTests()); return; }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const gs: GameState = createInitialState(window.innerWidth, window.innerHeight, false);
    gsRef.current = gs;
    statsSavedRef.current = false;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      gs.canvasW = w; gs.canvasH = h; gs.dpr = dpr;
    };
    const detectTouch = () => setTouchMode(window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
    resize(); detectTouch(); window.addEventListener('resize', resize);
    const restart = () => {
      const { canvasW, canvasH, dpr, mouseX, mouseY, settings } = gs;
      Object.assign(gs, createInitialState(canvasW, canvasH, false));
      gs.settings = settings; gs.dpr = dpr; gs.mouseX = mouseX; gs.mouseY = mouseY;
    statsSavedRef.current = false; setSettingsOpen(false); setHelpOpen(false); setFeedbackSettings(settings); changeScreen('playing'); SFX.unlockAudio();
    };
    const pause = () => {
      if (screenRef.current === 'playing') changeScreen('paused');
      else if (screenRef.current === 'paused') changeScreen('playing');
    };
    const detachInput = attachInput(canvas, () => gs, { onRestart: restart, onPause: pause });
    canvas.focus({ preventScroll: true });
    let raf = 0; let last = performance.now(); let acc = 0;
    let perfWindowStart = last; let perfFrames = 0; let perfFrameSum = 0; let perfStepSum = 0;
    const loop = (time: number) => {
      let frame = (time - last) / 1000; last = time;
      if (frame < 0) frame = 0; if (frame > CONFIG.MAX_FRAME_DT) frame = CONFIG.MAX_FRAME_DT;
      perfFrames++; perfFrameSum += frame * 1000;
      if (screenRef.current === 'playing') {
        acc += frame; let steps = 0;
        while (acc >= CONFIG.FIXED_DT && steps < CONFIG.MAX_STEPS_PER_FRAME) {
          gs.prevCamX = gs.camX; gs.prevCamY = gs.camY; gs.prevCamZoom = gs.camZoom;
          gs.prevPX = gs.player.x; gs.prevPY = gs.player.y;
          update(gs, CONFIG.FIXED_DT); acc -= CONFIG.FIXED_DT; steps++;
        }
        if (steps >= CONFIG.MAX_STEPS_PER_FRAME) acc = Math.min(acc, CONFIG.FIXED_DT);
        perfStepSum += steps;
        if ((gs.waveState === 'death' || gs.waveState === 'victory') && !statsSavedRef.current) {
          statsSavedRef.current = true;
          setResult({ outcome: gs.waveState, wave: gs.stats.waveReached, kills: gs.stats.totalKills, time: gs.stats.timeElapsed });
          saveRunStats(gs, gs.waveState === 'victory' ? 'victory' : 'death');
          changeScreen('results');
        }
      }
      if (perfEnabled && time - perfWindowStart >= 500) {
        const elapsed = time - perfWindowStart;
        setPerf({ frameMs: perfFrameSum / Math.max(1, perfFrames), fps: perfFrames * 1000 / elapsed, steps: perfStepSum * 1000 / elapsed, particles: gs.particles.length, entities: gs.enemies.filter((enemy) => enemy.alive).length, dpr: gs.dpr });
        perfWindowStart = time; perfFrames = 0; perfFrameSum = 0; perfStepSum = 0;
      }
      render(ctx, gs, acc / CONFIG.FIXED_DT); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); detachInput(); gsRef.current = null; };
  }, []);

  const startMission = () => {
    const current = gsRef.current;
    if (current) {
      Object.assign(current, createInitialState(current.canvasW, current.canvasH, false));
      current.settings = feedbackSettings;
    }
    statsSavedRef.current = false;
    SFX.unlockAudio(); haptics.light(); setHelpOpen(false); changeScreen('playing');
  };
  const goMenu = () => { changeScreen('menu'); setSettingsOpen(false); setHelpOpen(false); };
  const applyAudio = (next: Partial<typeof audioSettings>) => {
    const merged = { ...audioSettings, ...next }; setAudioSettingsState(merged); SFX.setAudioSettings(merged);
  };
  const applyHaptics = (value: boolean) => { setHapticsState(value); setHapticsEnabled(value); };
  const updateFeedback = (next: Partial<typeof feedbackSettings>) => {
    const merged = { ...feedbackSettings, ...next };
    setFeedbackSettings(merged);
    if (gsRef.current) gsRef.current.settings = merged;
  };
  const resetRun = () => {
    const current = gsRef.current;
    if (!current) return;
    Object.assign(current, createInitialState(current.canvasW, current.canvasH, false));
    current.settings = feedbackSettings;
    statsSavedRef.current = false;
    setHelpOpen(false); changeScreen('playing');
  };

  if (selfTestResults) {
    const passed = selfTestResults.filter((r) => r.passed).length;
    return <div className="min-h-screen bg-[#1a1a2e] text-white p-8 font-mono"><h1 className="text-2xl font-bold mb-4 text-[#39FF14]">GREY FILTER — Self-Test Results</h1><p className={`text-lg mb-6 ${passed === selfTestResults.length ? 'text-green-400' : 'text-red-400'}`}>{passed} / {selfTestResults.length} tests passed</p><div className="space-y-2">{selfTestResults.map((r, i) => <div key={i} className={`p-3 rounded border ${r.passed ? 'border-green-600 bg-green-900/20' : 'border-red-600 bg-red-900/20'}`}><span className={r.passed ? 'text-green-400' : 'text-red-400'}>{r.passed ? '✓' : '✗'}</span>{' '}<span className="font-bold">{r.name}</span><span className="text-gray-400 ml-4 text-sm">{r.detail}</span></div>)}</div></div>;
  }

  const showOverlay = screen !== 'playing' || settingsOpen;
  return <div className="game-shell">
    <canvas ref={canvasRef} tabIndex={0} aria-label="Grey Filter game canvas" className="block w-full h-screen outline-none" style={{ cursor: 'none', touchAction: 'none' }} />
    {touchMode && screen === 'playing' && !settingsOpen && <TouchControls getGs={() => gsRef.current} canvasRef={canvasRef} onPause={() => changeScreen('paused')} />}
    {showPerf && <div className="performance-readout" aria-label="Performance readout">{perf.fps.toFixed(0)} FPS · {perf.frameMs.toFixed(1)}ms · {perf.steps.toFixed(0)} SIM · {perf.entities} EN · {perf.particles} FX · DPR {perf.dpr}</div>}
    {showOverlay && <div className="game-overlay"><div className="menu-panel" role="dialog" aria-modal="true" aria-label="Tank Eat Tank menu">
      {settingsOpen ? <>
        <div className="eyebrow">SYSTEM SETTINGS</div><h1>CONTROL THE FEEL</h1>
        <label className="setting-row">MASTER VOLUME <input type="range" min="0" max="1" step="0.05" value={audioSettings.volume} onChange={(e) => applyAudio({ volume: Number(e.target.value) })} /></label>
        <label className="setting-row"><span>MUTE AUDIO</span><input type="checkbox" checked={audioSettings.muted} onChange={(e) => applyAudio({ muted: e.target.checked })} /></label>
        <label className="setting-row"><span>HAPTICS</span><input type="checkbox" checked={hapticsEnabled} onChange={(e) => applyHaptics(e.target.checked)} /></label>
        <label className="setting-row"><span>SCREEN SHAKE</span><select value={feedbackSettings.shakeScale} onChange={(e) => updateFeedback({ shakeScale: Number(e.target.value) })}><option value="1">FULL</option><option value="0.5">REDUCED</option><option value="0">OFF</option></select></label>
        <label className="setting-row"><span>FLASH EFFECTS</span><input type="checkbox" checked={feedbackSettings.flashes} onChange={(e) => updateFeedback({ flashes: e.target.checked })} /></label>
        <OverlayButton secondary onClick={() => setSettingsOpen(false)}>BACK</OverlayButton>
      </> : helpOpen ? <>
        <div className="eyebrow">FIELD BRIEFING</div><h1>HOW TO PLAY</h1>
        <div className="help-grid">
          <p><strong>DRIVE</strong><span>WASD or the direction pad</span></p>
          <p><strong>AIM</strong><span>Mouse or the right-side aim pad</span></p>
          <p><strong>WEAPONS</strong><span>Left click cannon · right click shotgun</span></p>
          <p><strong>ABILITIES</strong><span>Space dash · Shift long dash · Q blade · F melee · G grapple</span></p>
          <p><strong>BITE LOOP</strong><span>E Chew or Devour when a valid target is marked</span></p>
          <p><strong>RECOVER</strong><span>Pause with Escape or P. Retry after a hull loss.</span></p>
        </div>
        <OverlayButton secondary onClick={() => setHelpOpen(false)}>BACK</OverlayButton>
      </> : screen === 'menu' ? <>
        <div className="eyebrow">GREY FILTER // TANK EAT TANK</div><h1>HUNGRY</h1><p className="menu-copy">Drive the Bulwark through the Toxic Causeway. Earn the bite. Eat the specialist. Leave nothing moving.</p>
        <OverlayButton onClick={startMission}>START MISSION 01</OverlayButton><OverlayButton secondary onClick={() => setHelpOpen(true)}>HOW TO PLAY</OverlayButton><OverlayButton secondary onClick={() => setSettingsOpen(true)}>SETTINGS</OverlayButton><OverlayButton secondary disabled onClick={() => {}}>GADGETS <span>REVIEW GATE</span></OverlayButton><OverlayButton secondary disabled onClick={() => {}}>MISSIONS 02–05 <span>LOCKED</span></OverlayButton>
        <p className="menu-foot">WASD / touch to drive · mouse / aim pad to aim · R to restart · ESC to pause</p>
      </> : screen === 'paused' ? <>
        <div className="eyebrow">RUN SUSPENDED</div><h1>PAUSED</h1><OverlayButton onClick={() => changeScreen('playing')}>RESUME</OverlayButton><OverlayButton secondary onClick={() => setHelpOpen(true)}>HOW TO PLAY</OverlayButton><OverlayButton secondary onClick={() => setSettingsOpen(true)}>SETTINGS</OverlayButton><OverlayButton secondary onClick={resetRun}>RESTART RUN</OverlayButton><OverlayButton secondary onClick={goMenu}>EXIT TO MENU</OverlayButton>
      </> : <>
        <div className="eyebrow">{result.outcome === 'victory' ? 'RUN COMPLETE' : 'HULL LOST'}</div><h1>{result.outcome === 'victory' ? 'MISSION CLEAR' : 'DESTROYED'}</h1><p className="result-line">WAVE {result.wave} / {CONFIG.WAVES.length} · {result.kills} KILLS · {result.time.toFixed(1)}s</p><OverlayButton onClick={resetRun}>RETRY MISSION</OverlayButton><OverlayButton secondary onClick={goMenu}>RETURN TO MENU</OverlayButton><OverlayButton secondary onClick={() => setSettingsOpen(true)}>SETTINGS</OverlayButton>
      </>}
    </div></div>}
  </div>;
}
