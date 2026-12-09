// ============================================================
// Art helpers: sprite loading, tint cache, scorched-industrial floor.
// Client-only (called from render). Everything is cached after first use.
// ============================================================
import { CONFIG } from './config';

export const SPRITE_BULWARK = '/sprites/bulwark_malice_top_v1.png';
export const SPRITE_ENEMY = '/sprites/enemy_vertex_top_v1.png';

const images = new Map<string, HTMLImageElement>();
export function getImage(src: string): HTMLImageElement | null {
  let img = images.get(src);
  if (!img) {
    img = new Image();
    img.onerror = () => console.error(`[art] failed to load sprite ${src}`);
    img.src = src;
    images.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

// Tinted copy of a sprite (keeps the detail, washes it toward the faction colour)
const tintCache = new Map<string, HTMLCanvasElement>();
export function getTinted(src: string, color: string, strength: number): HTMLCanvasElement | null {
  const key = `${src}|${color}|${strength}`;
  const cached = tintCache.get(key);
  if (cached) return cached;
  const img = getImage(src);
  if (!img) return null;
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const x = c.getContext('2d');
  if (!x) return null;
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  x.globalAlpha = strength;
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  tintCache.set(key, c);
  return c;
}

// Deterministic RNG so the arena looks identical every run
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 512px repeating floor tile: cold gunmetal deck plates, seams, rivets, rust bloom, oil
let floorTile: HTMLCanvasElement | null = null;
function buildFloorTile(): HTMLCanvasElement {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const x = c.getContext('2d')!;
  const rnd = mulberry32(7331);
  x.fillStyle = '#20262e';
  x.fillRect(0, 0, S, S);
  // per-plate tone variation
  const P = 128;
  for (let py = 0; py < S; py += P) {
    for (let px = 0; px < S; px += P) {
      const v = Math.floor(rnd() * 10);
      x.fillStyle = `rgb(${31 + v},${37 + v},${45 + v})`;
      x.fillRect(px + 1, py + 1, P - 2, P - 2);
    }
  }
  // rust / grime blooms
  for (let i = 0; i < 70; i++) {
    const cx = rnd() * S, cy = rnd() * S, r = 10 + rnd() * 50;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    const rust = rnd() < 0.5;
    g.addColorStop(0, rust ? 'rgba(177,105,35,0.12)' : 'rgba(0,0,0,0.24)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  // fine scratches
  x.strokeStyle = 'rgba(185,210,235,0.045)';
  x.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const sx = rnd() * S, sy = rnd() * S, a = rnd() * Math.PI, l = 6 + rnd() * 26;
    x.beginPath();
    x.moveTo(sx, sy);
    x.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l);
    x.stroke();
  }
  // plate seams (dark groove + light lip)
  for (let i = 0; i <= S; i += P) {
    x.fillStyle = 'rgba(0,0,0,0.55)';
    x.fillRect(i - 1, 0, 2, S);
    x.fillRect(0, i - 1, S, 2);
    x.fillStyle = 'rgba(255,255,255,0.05)';
    x.fillRect(i + 1, 0, 1, S);
    x.fillRect(0, i + 1, S, 1);
  }
  // rivets at plate corners
  for (let py = 0; py < S; py += P) {
    for (let px = 0; px < S; px += P) {
      for (const [ox, oy] of [[8, 8], [P - 8, 8], [8, P - 8], [P - 8, P - 8]]) {
        x.fillStyle = 'rgba(0,0,0,0.5)';
        x.beginPath(); x.arc(px + ox + 0.6, py + oy + 0.6, 2.2, 0, Math.PI * 2); x.fill();
        x.fillStyle = 'rgba(165,185,205,0.25)';
        x.beginPath(); x.arc(px + ox, py + oy, 1.6, 0, Math.PI * 2); x.fill();
      }
    }
  }
  return c;
}

const patternCache = new WeakMap<CanvasRenderingContext2D, CanvasPattern>();
export function getFloorPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const cached = patternCache.get(ctx);
  if (cached) return cached;
  if (!floorTile) floorTile = buildFloorTile();
  const pat = ctx.createPattern(floorTile, 'repeat');
  if (pat) patternCache.set(ctx, pat);
  return pat;
}

// Large scorch marks / blast craters scattered once over the arena
export interface Decal { x: number; y: number; r: number; kind: 'scorch' | 'crater' | 'stain'; rot: number; }
let decals: Decal[] | null = null;
export function getDecals(): Decal[] {
  if (decals) return decals;
  const rnd = mulberry32(2026);
  decals = [];
  for (let i = 0; i < 70; i++) {
    const roll = rnd();
    decals.push({
      x: 60 + rnd() * (CONFIG.ARENA_WIDTH - 120),
      y: 60 + rnd() * (CONFIG.ARENA_HEIGHT - 120),
      r: roll < 0.2 ? 40 + rnd() * 40 : 50 + rnd() * 110,
      kind: roll < 0.2 ? 'crater' : roll < 0.75 ? 'scorch' : 'stain',
      rot: rnd() * Math.PI * 2,
    });
  }
  return decals;
}
