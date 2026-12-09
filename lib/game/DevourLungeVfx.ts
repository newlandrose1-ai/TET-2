// ============================================================
// DevourLungeVfx — pure canvas draw helpers for the Devour system.
// No game state is mutated here; the renderer passes in what to draw.
// (The referenced scaffold was not present in the project, so this
// file was created fresh to hold the Devour visuals in one place.)
// ============================================================
import { CONFIG } from './config';

const RED = CONFIG.DEVOUR_COLOR;

/** Lock-on ring around a painted target. progress 0..1 fills the arc. */
export function drawPaintRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, progress: number, t: number) {
  const p = Math.max(0, Math.min(1, progress));
  const rr = r + 14 - p * 4;
  ctx.save();
  ctx.translate(x, y);
  // rotating corner brackets
  ctx.rotate(t * 1.5);
  ctx.strokeStyle = RED;
  ctx.globalAlpha = 0.55 + 0.45 * p;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(0, 0, rr + 6, a - 0.25, a + 0.25);
    ctx.stroke();
  }
  ctx.rotate(-t * 1.5);
  // fill arc = lock progress
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(0, 0, rr, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, rr, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Jaws drawn ahead of the player during lunge/bites. biteFlash 0..1 = jaws snapping shut. */
export function drawLungeJaws(ctx: CanvasRenderingContext2D, px: number, py: number, angle: number, radius: number, biteFlash: number, biteIndex: number) {
  const close = Math.max(0, Math.min(1, biteFlash));
  const open = 0.9 * (1 - close) + 0.08;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(angle);
  ctx.translate(radius * 0.9, 0);
  ctx.fillStyle = RED;
  ctx.strokeStyle = '#1a0006';
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * open * 0.6);
    ctx.beginPath();
    ctx.moveTo(0, side * 4);
    ctx.lineTo(radius * 0.9, side * 2);
    for (let k = 0; k < 4; k++) {
      const tx = radius * 0.9 - k * (radius * 0.22);
      ctx.lineTo(tx - radius * 0.11, side * -6);
      ctx.lineTo(tx - radius * 0.22, side * 2);
    }
    ctx.lineTo(0, side * 10);
    ctx.closePath();
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
    ctx.restore();
  }
  // bite counter pips behind the jaws
  for (let i = 0; i < CONFIG.DEVOUR_BITES; i++) {
    ctx.fillStyle = i < biteIndex ? RED : 'rgba(255,23,68,0.25)';
    ctx.fillRect(-radius * 1.4, -10 + i * 5, 4, 3);
  }
  ctx.restore();
}

/** Impact burst at the target. Purely visual; the engine owns bite timing. */
export function drawDevourImpact(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, biteFlash: number, biteIndex: number, t: number) {
  const flash = Math.max(0, Math.min(1, biteFlash));
  if (flash <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  const pulse = 1 - flash;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = flash * 0.8;
  ctx.fillStyle = '#FFF4F6';
  ctx.beginPath(); ctx.arc(0, 0, radius * (0.45 + flash * 0.75), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = RED;
  ctx.lineWidth = 3 + flash * 4;
  ctx.beginPath(); ctx.arc(0, 0, radius * (1.1 + pulse * 1.8), 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#FFB3C1';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = t * 3 + i * Math.PI / 4;
    const inner = radius * 0.7;
    const outer = radius * (1.5 + pulse * 1.8);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = RED;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`CHOMP ${biteIndex}/${CONFIG.DEVOUR_BITES}`, 0, -radius * 1.8);
  ctx.restore();
}

export interface ReticleOpts {
  ready: boolean;     // a Devour charge is banked
  painting: boolean;  // currently painting a target
  t: number;          // seconds, for pulse
  size: number;
  readyScale: number;
}

/** Smart reticle (screen space). Grows slightly + pulses red when a Devour charge is ready. */
export function drawSmartReticle(ctx: CanvasRenderingContext2D, x: number, y: number, o: ReticleOpts) {
  const pulse = o.ready ? 0.5 + 0.5 * Math.sin(o.t * 7) : 0;
  const s = o.size * (o.ready ? o.readyScale + pulse * 0.08 : 1);
  const col = o.ready ? RED : CONFIG.RETICLE_COLOR;
  ctx.save();
  ctx.translate(x, y);
  if (o.ready) {
    ctx.globalAlpha = 0.18 + 0.22 * pulse;
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(0, 0, s * 1.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 4;
  drawReticleShape(ctx, s, o.painting);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  drawReticleShape(ctx, s, o.painting);
  ctx.fillStyle = col;
  ctx.fillRect(-1.5, -1.5, 3, 3);
  ctx.restore();
}

function drawReticleShape(ctx: CanvasRenderingContext2D, s: number, painting: boolean) {
  const gap = painting ? s * 0.25 : s * 0.4;
  ctx.beginPath();
  ctx.moveTo(-s, 0); ctx.lineTo(-gap, 0);
  ctx.moveTo(gap, 0); ctx.lineTo(s, 0);
  ctx.moveTo(0, -s); ctx.lineTo(0, -gap);
  ctx.moveTo(0, gap); ctx.lineTo(0, s);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.75, 0, Math.PI * 2);
  ctx.stroke();
}
