// ============================================================
// WebAudio synthesised SFX — no asset files needed
// ============================================================

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let audioVolume = 0.8;
let audioMuted = false;

export interface AudioSettings {
  volume: number;
  muted: boolean;
}

export function getAudioSettings(): AudioSettings {
  return { volume: audioVolume, muted: audioMuted };
}

export function setAudioSettings(settings: Partial<AudioSettings>) {
  if (typeof settings.volume === 'number' && Number.isFinite(settings.volume)) {
    audioVolume = Math.max(0, Math.min(1, settings.volume));
  }
  if (typeof settings.muted === 'boolean') audioMuted = settings.muted;
  if (masterGain) masterGain.gain.value = audioMuted ? 0 : audioVolume;
}

/** Unlock audio from a user gesture and apply the current mixer settings. */
export function unlockAudio() {
  try { getCtx().resume().catch(() => {}); } catch {}
}

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = audioMuted ? 0 : audioVolume;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getMaster(ctx: AudioContext): GainNode {
  getCtx();
  if (!masterGain) {
    masterGain = ctx.createGain();
    masterGain.connect(ctx.destination);
  }
  return masterGain;
}

function noise(ctx: AudioContext, duration: number, volume: number): AudioBufferSourceNode {
  const buf = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * volume;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  return src;
}

export function playCannonFire() {
  try {
    const ctx = getCtx();
    const now = ctx.currentTime;
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'sawtooth';
    body.frequency.setValueAtTime(150, now);
    body.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    bodyGain.gain.setValueAtTime(0.34, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
    body.connect(bodyGain).connect(getMaster(ctx));
    body.start(now); body.stop(now + 0.22);

    const crack = noise(ctx, 0.055, 0.9);
    const crackFilter = ctx.createBiquadFilter();
    const crackGain = ctx.createGain();
    crackFilter.type = 'bandpass';
    crackFilter.frequency.setValueAtTime(1800, now);
    crackFilter.Q.setValueAtTime(0.8, now);
    crackGain.gain.setValueAtTime(0.32, now);
    crackGain.gain.exponentialRampToValueAtTime(0.01, now + 0.055);
    crack.connect(crackFilter).connect(crackGain).connect(getMaster(ctx));
    crack.start(now); crack.stop(now + 0.055);
  } catch {}
}

/** Wide, close-range shotgun blast with a hard mechanical transient. */
export function playShotgunBlast() {
  try {
    const ctx = getCtx();
    const now = ctx.currentTime;
    // Sub-bass pressure: the physical thump that makes the blast feel larger than the cannon.
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(62, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.34);
    subGain.gain.setValueAtTime(0.42, now);
    subGain.gain.exponentialRampToValueAtTime(0.01, now + 0.34);
    sub.connect(subGain).connect(getMaster(ctx));
    sub.start(now); sub.stop(now + 0.34);

    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'triangle';
    boom.frequency.setValueAtTime(92, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + 0.28);
    boomGain.gain.setValueAtTime(0.5, now);
    boomGain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
    boom.connect(boomGain).connect(getMaster(ctx));
    boom.start(now); boom.stop(now + 0.28);

    const blast = noise(ctx, 0.16, 1);
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2600, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.16);
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.16);
    blast.connect(filter).connect(gain).connect(getMaster(ctx));
    blast.start(now); blast.stop(now + 0.16);

    // Short high-frequency muzzle snap keeps the blast articulate on small speakers.
    const snap = noise(ctx, 0.035, 0.8);
    const snapFilter = ctx.createBiquadFilter();
    const snapGain = ctx.createGain();
    snapFilter.type = 'highpass';
    snapFilter.frequency.setValueAtTime(3200, now);
    snapFilter.frequency.exponentialRampToValueAtTime(900, now + 0.035);
    snapGain.gain.setValueAtTime(0.28, now);
    snapGain.gain.exponentialRampToValueAtTime(0.01, now + 0.035);
    snap.connect(snapFilter).connect(snapGain).connect(getMaster(ctx));
    snap.start(now); snap.stop(now + 0.035);

    const action = ctx.createOscillator();
    const actionGain = ctx.createGain();
    action.type = 'square';
    action.frequency.setValueAtTime(720, now + 0.035);
    action.frequency.exponentialRampToValueAtTime(180, now + 0.09);
    actionGain.gain.setValueAtTime(0.0001, now);
    actionGain.gain.setValueAtTime(0.16, now + 0.035);
    actionGain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    action.connect(actionGain).connect(getMaster(ctx));
    action.start(now); action.stop(now + 0.1);
  } catch {}
}

/** Chunky pump cycle scheduled after the blast; presentation-only, never changes reload timing. */
export function playShotgunPump() {
  try {
    const ctx = getCtx();
    const now = ctx.currentTime + 0.18;
    const pull = noise(ctx, 0.11, 0.55);
    const pullFilter = ctx.createBiquadFilter();
    const pullGain = ctx.createGain();
    pullFilter.type = 'bandpass';
    pullFilter.frequency.setValueAtTime(380, now);
    pullFilter.frequency.exponentialRampToValueAtTime(110, now + 0.11);
    pullGain.gain.setValueAtTime(0.34, now);
    pullGain.gain.exponentialRampToValueAtTime(0.01, now + 0.11);
    pull.connect(pullFilter).connect(pullGain).connect(getMaster(ctx));
    pull.start(now); pull.stop(now + 0.11);

    const lock = ctx.createOscillator();
    const lockGain = ctx.createGain();
    lock.type = 'square';
    lock.frequency.setValueAtTime(145, now + 0.12);
    lock.frequency.exponentialRampToValueAtTime(62, now + 0.17);
    lockGain.gain.setValueAtTime(0.24, now + 0.12);
    lockGain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
    lock.connect(lockGain).connect(getMaster(ctx));
    lock.start(now + 0.12); lock.stop(now + 0.18);
  } catch {}
}

export function playDashWhoosh() {
  try {
    const ctx = getCtx();
    const n = noise(ctx, 0.15, 0.2);
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2000, ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(6000, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    n.connect(filter).connect(gain).connect(getMaster(ctx));
    n.start(); n.stop(ctx.currentTime + 0.15);
  } catch {}
}

export function playDashKillCrunch() {
  try {
    const ctx = getCtx();
    const n = noise(ctx, 0.12, 0.5);
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, ctx.currentTime);
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
    n.connect(filter).connect(gain).connect(getMaster(ctx));
    n.start(); n.stop(ctx.currentTime + 0.12);
  } catch {}
}

export function playBiteChomp(count: number) {
  try {
    const ctx = getCtx();
    for (let i = 0; i < Math.min(count, 4); i++) {
      const delay = i * 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300 - i * 30, ctx.currentTime + delay);
      osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + delay + 0.06);
      gain.gain.setValueAtTime(0.4, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + delay + 0.08);
      osc.connect(gain).connect(getMaster(ctx));
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.08);
    }
  } catch {}
}

/** Close, heavy execution chomp. Separate from the lighter Chew cue. */
export function playDevourChomp(biteIndex: number, final = false) {
  try {
    const ctx = getCtx();
    const now = ctx.currentTime;
    const intensity = Math.min(1, Math.max(0, biteIndex / 5));
    const duration = final ? 0.22 : 0.14;
    const crunch = noise(ctx, duration, 0.9);
    const crunchFilter = ctx.createBiquadFilter();
    const crunchGain = ctx.createGain();
    crunchFilter.type = 'lowpass';
    crunchFilter.frequency.setValueAtTime(900 + intensity * 600, now);
    crunchFilter.frequency.exponentialRampToValueAtTime(120, now + duration);
    crunchGain.gain.setValueAtTime(0.42 + intensity * 0.16, now);
    crunchGain.gain.exponentialRampToValueAtTime(0.01, now + duration);
    crunch.connect(crunchFilter).connect(crunchGain).connect(getMaster(ctx));
    crunch.start(now); crunch.stop(now + duration);

    const snap = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snap.type = 'square';
    snap.frequency.setValueAtTime(180 + intensity * 90, now);
    snap.frequency.exponentialRampToValueAtTime(48, now + 0.075);
    snapGain.gain.setValueAtTime(0.2 + intensity * 0.1, now);
    snapGain.gain.exponentialRampToValueAtTime(0.01, now + 0.09);
    snap.connect(snapGain).connect(getMaster(ctx));
    snap.start(now); snap.stop(now + 0.09);

    if (final) {
      const ring = ctx.createOscillator();
      const ringGain = ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(92, now + 0.025);
      ring.frequency.exponentialRampToValueAtTime(34, now + 0.38);
      ringGain.gain.setValueAtTime(0.28, now + 0.025);
      ringGain.gain.exponentialRampToValueAtTime(0.01, now + 0.38);
      ring.connect(ringGain).connect(getMaster(ctx));
      ring.start(now + 0.025); ring.stop(now + 0.38);
    }
  } catch {}
}

export function playBladeLaunch() {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
    osc.connect(gain).connect(getMaster(ctx));
    osc.start(); osc.stop(ctx.currentTime + 0.25);
  } catch {}
}

export function playTetherHum() {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
    osc.connect(gain).connect(getMaster(ctx));
    osc.start(); osc.stop(ctx.currentTime + 0.4);
  } catch {}
}

export function playDetonateBoom() {
  try {
    const ctx = getCtx();
    const n = noise(ctx, 0.3, 0.6);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const gain2 = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, ctx.currentTime);
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    n.connect(filter).connect(gain).connect(getMaster(ctx));
    n.start(); n.stop(ctx.currentTime + 0.3);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(100, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.2);
    gain2.gain.setValueAtTime(0.4, ctx.currentTime);
    gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
    osc.connect(gain2).connect(getMaster(ctx));
    osc.start(); osc.stop(ctx.currentTime + 0.25);
  } catch {}
}

export function playAcidSizzle() {
  try {
    const ctx = getCtx();
    const n = noise(ctx, 0.2, 0.1);
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(4000, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
    n.connect(filter).connect(gain).connect(getMaster(ctx));
    n.start(); n.stop(ctx.currentTime + 0.2);
  } catch {}
}

export function playEnemyDeath() {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(500, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    osc.connect(gain).connect(getMaster(ctx));
    osc.start(); osc.stop(ctx.currentTime + 0.15);
  } catch {}
}

export function playWaveHorn() {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, ctx.currentTime);
    osc.frequency.setValueAtTime(330, ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.setValueAtTime(0.2, ctx.currentTime + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    osc.connect(gain).connect(getMaster(ctx));
    osc.start(); osc.stop(ctx.currentTime + 0.5);
  } catch {}
}

export function playVictoryFanfare() {
  try {
    const ctx = getCtx();
    const notes = [440, 550, 660, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15);
      gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.15 + 0.3);
      osc.connect(gain).connect(getMaster(ctx));
      osc.start(ctx.currentTime + i * 0.15);
      osc.stop(ctx.currentTime + i * 0.15 + 0.3);
    });
  } catch {}
}

export function playDeathThud() {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(80, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(20, ctx.currentTime + 0.4);
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
    osc.connect(gain).connect(getMaster(ctx));
    osc.start(); osc.stop(ctx.currentTime + 0.4);
  } catch {}
}

export function playEnemyShot() {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.06);
    osc.connect(gain).connect(getMaster(ctx));
    osc.start(); osc.stop(ctx.currentTime + 0.06);
  } catch {}
}

export function playLancerTelegraph() {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(600, ctx.currentTime + 0.8);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.setValueAtTime(0.25, ctx.currentTime + 0.8);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.0);
    osc.connect(gain).connect(getMaster(ctx));
    osc.start(); osc.stop(ctx.currentTime + 1.0);
  } catch {}
}

/** Chunky single-shell load clack (shell-by-shell shotgun reload). */
export function playShellLoad() {
  try {
    const ctx = getCtx();
    const src = noise(ctx, 0.05, 0.5);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.35, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
    src.connect(filt).connect(gain).connect(getMaster(ctx));
    src.start();
    const osc = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, ctx.currentTime + 0.04);
    g2.gain.setValueAtTime(0.0001, ctx.currentTime);
    g2.gain.setValueAtTime(0.2, ctx.currentTime + 0.04);
    g2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    osc.connect(g2).connect(getMaster(ctx));
    osc.start(); osc.stop(ctx.currentTime + 0.1);
  } catch {}
}

// ── Stage 3: Smart Cover / stun / grapple (placeholder cues) ──
export function playCoverBreak() {
  try {
    const ctx = getCtx();
    const n = noise(ctx, 0.25, 0.6);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.25);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
    n.connect(filter).connect(gain).connect(getMaster(ctx));
    n.start(); n.stop(ctx.currentTime + 0.25);
  } catch {}
}

export function playStun() {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(900, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(700, ctx.currentTime + 0.12);
    osc.frequency.linearRampToValueAtTime(900, ctx.currentTime + 0.24);
    osc.frequency.linearRampToValueAtTime(600, ctx.currentTime + 0.4);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
    osc.connect(gain).connect(getMaster(ctx));
    osc.start(); osc.stop(ctx.currentTime + 0.4);
  } catch {}
}

export function playGrapple() {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.14);
    osc.connect(gain).connect(getMaster(ctx));
    osc.start(); osc.stop(ctx.currentTime + 0.14);
  } catch {}
}
