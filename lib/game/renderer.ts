// ============================================================
// Canvas renderer — scorched-industrial look pass
// World drawn in world units under camera + zoom; HUD in CSS px.
// ============================================================
import { CONFIG } from './config';
import type { GameState } from './engine';
import { getChewCost, dist } from './engine';
import { drawPaintRing, drawLungeJaws, drawDevourImpact, drawSmartReticle } from './DevourLungeVfx';
import type { Enemy } from './types';
import { SPRITE_BULWARK, SPRITE_ENEMY, getImage, getTinted, getFloorPattern, getDecals } from './art';
import { bindLabel } from './bindings';

const TAU = Math.PI * 2;
const PLAYER_SPRITE_LEN = 3.4; // sprite length = radius × this
const ENEMY_SPRITE_LEN = 3.2;

function drawSprite(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource & { width: number; height: number },
  x: number, y: number, angle: number, length: number,
) {
  const w = length;
  const h = length * (img.height / img.width);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(x + 6, y + 9, r * 1.5, r * 1.05, 0, 0, TAU);
  ctx.fill();
}

// Visual-only silhouette details. These sit over the shared sprite so every
// verified tank type reads differently without changing collision or balance.
function drawEnemyModelDetails(ctx: CanvasRenderingContext2D, e: Enemy, r: number, color: string) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const plate = 'rgba(8,10,12,0.82)';
  const edge = 'rgba(225,235,240,0.7)';
  const barrel = Math.max(10, r * 0.95);

  if (e.type === 'swarmer') {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(r * 1.05, 0); ctx.lineTo(r * 0.25, -r * 0.42);
    ctx.lineTo(-r * 0.72, 0); ctx.lineTo(r * 0.25, r * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#FFF3E0';
    ctx.beginPath(); ctx.arc(r * 0.38, 0, Math.max(2, r * 0.12), 0, TAU); ctx.fill();
  } else if (e.type === 'lancer') {
    ctx.fillStyle = plate;
    ctx.beginPath();
    ctx.moveTo(r * 1.45, 0); ctx.lineTo(r * 0.45, -r * 0.62);
    ctx.lineTo(-r * 0.75, -r * 0.48); ctx.lineTo(-r * 0.95, 0);
    ctx.lineTo(-r * 0.75, r * 0.48); ctx.lineTo(r * 0.45, r * 0.62);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#FFEB3B'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(r * 0.18, 0); ctx.lineTo(r * 1.45, 0); ctx.stroke();
  } else if (e.type === 'bastion') {
    ctx.fillStyle = plate;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = edge; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.58, 0, TAU); ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.strokeStyle = color; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(r * 0.1, side * r * 0.42); ctx.lineTo(barrel, side * r * 0.42); ctx.stroke();
    }
  } else {
    // Grunt/default: a compact turret, cheek plates, and a faction light.
    ctx.fillStyle = plate;
    ctx.beginPath(); ctx.roundRect(-r * 0.72, -r * 0.52, r * 1.15, r * 1.04, r * 0.14); ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(r * 0.05, 0); ctx.lineTo(barrel, 0); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(-r * 0.28, 0, Math.max(2, r * 0.14), 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawPlayerModelDetails(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(0,229,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.8, -r * 0.58);
  ctx.lineTo(r * 0.15, -r * 0.72);
  ctx.lineTo(r * 0.7, -r * 0.32);
  ctx.moveTo(-r * 0.8, r * 0.58);
  ctx.lineTo(r * 0.15, r * 0.72);
  ctx.lineTo(r * 0.7, r * 0.32);
  ctx.stroke();
  ctx.fillStyle = 'rgba(210,250,255,0.85)';
  ctx.fillRect(-r * 0.1, -r * 0.72, r * 0.28, 2);
  ctx.fillRect(-r * 0.1, r * 0.72 - 2, r * 0.28, 2);
  ctx.restore();
}

function hazardStripes(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#1b1c1f';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,179,0,0.55)';
  const step = 28;
  for (let s = -h; s < w + h; s += step) {
    ctx.beginPath();
    ctx.moveTo(x + s, y);
    ctx.lineTo(x + s + step / 2, y);
    ctx.lineTo(x + s + step / 2 - h, y + h);
    ctx.lineTo(x + s - h, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Presentation-only deck markings. These use fixed spacing and do not create
// entities, alter collision, or encode new arena geometry.
function drawIndustrialWayfinding(ctx: CanvasRenderingContext2D, width: number, height: number, wall: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(wall + 2, wall + 2, width - wall * 2 - 4, height - wall * 2 - 4);
  ctx.clip();
  ctx.strokeStyle = 'rgba(139,178,214,0.11)';
  ctx.lineWidth = 2;
  for (let x = 256; x < width; x += 512) {
    ctx.beginPath(); ctx.moveTo(x, wall); ctx.lineTo(x, height - wall); ctx.stroke();
  }
  for (let y = 256; y < height; y += 512) {
    ctx.beginPath(); ctx.moveTo(wall, y); ctx.lineTo(width - wall, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220,160,55,0.22)';
  ctx.lineWidth = 5;
  ctx.setLineDash([44, 28]);
  ctx.beginPath(); ctx.moveTo(wall + 80, height * 0.25); ctx.lineTo(width - wall - 80, height * 0.25); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wall + 80, height * 0.75); ctx.lineTo(width - wall - 80, height * 0.75); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawPoolWarning(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x + r * 0.58, y - r * 0.58);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = 'rgba(15,24,12,0.82)';
  ctx.fillRect(-7, -7, 14, 14);
  ctx.strokeStyle = 'rgba(190,255,130,0.75)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-5, -5, 10, 10);
  ctx.restore();
}

function drawContactArrows(ctx: CanvasRenderingContext2D, gs: GameState, camX: number, camY: number, zoom: number) {
  const W = gs.canvasW;
  const H = gs.canvasH;
  const margin = 34;
  const alive = gs.enemies.filter((e: Enemy) => e.alive);
  const offscreen = alive
    .map((e) => ({ e, sx: W / 2 + (e.x - camX) * zoom, sy: H / 2 + (e.y - camY) * zoom }))
    .filter(({ sx, sy }) => sx < margin || sx > W - margin || sy < margin || sy > H - margin)
    .sort((a, b) => dist(a.e, gs.player) - dist(b.e, gs.player))
    .slice(0, 4);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 10px monospace';
  for (const { e, sx, sy } of offscreen) {
    const angle = Math.atan2(sy - H / 2, sx - W / 2);
    const edgeX = Math.max(margin, Math.min(W - margin, W / 2 + Math.cos(angle) * (W / 2 - margin)));
    const edgeY = Math.max(margin, Math.min(H - margin, H / 2 + Math.sin(angle) * (H / 2 - margin)));
    const color = CONFIG.ENEMY_COLORS[e.type] ?? '#FF5252';
    ctx.save();
    ctx.translate(edgeX, edgeY);
    ctx.rotate(angle);
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(12, 0); ctx.lineTo(-8, -8); ctx.lineTo(-4, 0); ctx.lineTo(-8, 8);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 3;
    ctx.fillText(`${Math.max(1, Math.round(dist(e, gs.player) / 100))}m`, edgeX, edgeY + 22);
  }
  ctx.restore();
}

export function render(ctx: CanvasRenderingContext2D, gs: GameState, alpha = 1) {
  const W = gs.canvasW;
  const H = gs.canvasH;
  const a = Math.max(0, Math.min(1, alpha));
  const zoom = gs.prevCamZoom + (gs.camZoom - gs.prevCamZoom) * a; // eases in during Devour

  ctx.setTransform(gs.dpr, 0, 0, gs.dpr, 0, 0);
  ctx.save();

  // Interpolated camera + player (render between fixed sim steps)
  const camX = gs.prevCamX + (gs.camX - gs.prevCamX) * a;
  const camY = gs.prevCamY + (gs.camY - gs.prevCamY) * a;
  const p = gs.player;
  const px = gs.prevPX + (p.x - gs.prevPX) * a;
  const py = gs.prevPY + (p.y - gs.prevPY) * a;

  // View-only shake (deterministic, never touches aim maths)
  const sk = gs.shakeAmount;
  const shakeX = sk > 0.05 ? Math.sin(gs.gameTime * 91.3) * sk : 0;
  const shakeY = sk > 0.05 ? Math.cos(gs.gameTime * 73.7) * sk : 0;

  ctx.fillStyle = '#0d0e10';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(W / 2 + shakeX, H / 2 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);

  // === FLOOR: graphite deck plate + scorch decals ===
  const AW = CONFIG.ARENA_WIDTH;
  const AH = CONFIG.ARENA_HEIGHT;
  const floor = getFloorPattern(ctx);
  ctx.fillStyle = floor ?? '#1f2023';
  ctx.fillRect(0, 0, AW, AH);
  for (const d of getDecals()) {
    if (d.kind === 'scorch') {
      const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
      g.addColorStop(0, 'rgba(5,5,5,0.7)');
      g.addColorStop(0.6, 'rgba(20,14,10,0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.fill();
    } else if (d.kind === 'crater') {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.45, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(120,110,95,0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(d.x - 1, d.y - 1, d.r * 0.5, d.rot, d.rot + Math.PI * 1.3); ctx.stroke();
    } else {
      const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
      g.addColorStop(0, 'rgba(90,50,20,0.28)');
      g.addColorStop(1, 'rgba(90,50,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.fill();
    }
  }

  // === ARENA WALLS: hazard-striped bulkheads ===
  const wt = CONFIG.ARENA_WALL_THICKNESS;
  hazardStripes(ctx, 0, 0, AW, wt);
  hazardStripes(ctx, 0, AH - wt, AW, wt);
  hazardStripes(ctx, 0, 0, wt, AH);
  hazardStripes(ctx, AW - wt, 0, wt, AH);
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 3;
  ctx.strokeRect(wt, wt, AW - wt * 2, AH - wt * 2);
  drawIndustrialWayfinding(ctx, AW, AH, wt);

  // === ACID POOLS: dark rim, glowing toxic core, bubbles ===
  const t = gs.gameTime;
  for (const pool of gs.acidPools) {
    const r = pool.radius;
    ctx.fillStyle = 'rgba(10,14,6,0.85)';
    ctx.beginPath(); ctx.arc(pool.x, pool.y, r + 6, 0, TAU); ctx.fill();
    const grd = ctx.createRadialGradient(pool.x, pool.y, 0, pool.x, pool.y, r);
    grd.addColorStop(0, 'rgba(120,255,60,0.85)');
    grd.addColorStop(0.55, 'rgba(57,200,20,0.6)');
    grd.addColorStop(1, 'rgba(20,70,10,0.75)');
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(pool.x, pool.y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(57,255,20,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawPoolWarning(ctx, pool.x, pool.y, r);
    const ripple = (t * 0.6 + pool.x * 0.001) % 1;
    ctx.strokeStyle = `rgba(180,255,120,${0.35 * (1 - ripple)})`;
    ctx.beginPath(); ctx.arc(pool.x, pool.y, r * ripple, 0, TAU); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const ph = (t * 0.9 + i * 0.37 + pool.y * 0.0013) % 1;
      const ang = i * 2.4 + pool.x;
      const rr = r * 0.65 * ((i * 0.29 + 0.2) % 1);
      ctx.fillStyle = `rgba(200,255,150,${0.5 * (1 - ph)})`;
      ctx.beginPath();
      ctx.arc(pool.x + Math.cos(ang) * rr, pool.y + Math.sin(ang) * rr, 2 + ph * 5, 0, TAU);
      ctx.fill();
    }
  }

  // === SOLID COVER: steel slabs ===
  for (const c of gs.solidCover) {
    if (!c.alive) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(c.x + 8, c.y + 10, c.width, c.height);
    const g = ctx.createLinearGradient(c.x, c.y, c.x, c.y + c.height);
    g.addColorStop(0, '#4a4f56');
    g.addColorStop(1, '#2c3036');
    ctx.fillStyle = g;
    ctx.fillRect(c.x, c.y, c.width, c.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x + 1, c.y + c.height - 1); ctx.lineTo(c.x + 1, c.y + 1); ctx.lineTo(c.x + c.width - 1, c.y + 1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.strokeRect(c.x, c.y, c.width, c.height);
    ctx.strokeStyle = 'rgba(161,193,220,0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x + 4, c.y + 4); ctx.lineTo(c.x + c.width - 4, c.y + 4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(160,165,170,0.5)';
    for (const [bx, by] of [[c.x + 7, c.y + 7], [c.x + c.width - 7, c.y + 7], [c.x + 7, c.y + c.height - 7], [c.x + c.width - 7, c.y + c.height - 7]]) {
      ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, TAU); ctx.fill();
    }
  }

  // === RUBBLE FIELDS (Stage 3): slow zones left by destroyed Smart Cover ===
  for (const f of gs.rubble) {
    if (!f.alive) continue;
    ctx.fillStyle = 'rgba(109,95,80,0.35)';
    ctx.beginPath(); ctx.arc(f.x, f.y, f.radius, 0, TAU); ctx.fill();
    ctx.fillStyle = CONFIG.RUBBLE_COLOR;
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4 + f.x * 0.01, rr = f.radius * (0.25 + ((k * 37) % 60) / 100);
      ctx.fillRect(f.x + Math.cos(a) * rr - 4, f.y + Math.sin(a) * rr - 3, 8, 6);
    }
  }

  // === SMART COVER (Stage 3): one type, two heights — low (fire over) / tall (blocks) ===
  for (const c of gs.destructibleCover) {
    if (!c.alive) continue;
    const ratio = c.health / c.maxHealth;
    const low = c.kind === 'low';
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(c.x + (low ? 3 : 6), c.y + (low ? 4 : 8), c.width, c.height);
    ctx.fillStyle = low ? CONFIG.LOW_COVER_COLOR : (ratio > 0.5 ? CONFIG.TALL_COVER_COLOR : '#5e4e3e');
    ctx.fillRect(c.x, c.y, c.width, c.height);
    ctx.strokeStyle = '#3a2412';
    ctx.lineWidth = 3;
    ctx.strokeRect(c.x + 1.5, c.y + 1.5, c.width - 3, c.height - 3);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x + 3, c.y + 3); ctx.lineTo(c.x + c.width - 3, c.y + c.height - 3);
    ctx.moveTo(c.x + c.width - 3, c.y + 3); ctx.lineTo(c.x + 3, c.y + c.height - 3);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,140,60,0.18)';
    ctx.fillRect(c.x + 3, c.y + 3, c.width - 6, 3);
    if (ratio < 1) {
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(c.x + c.width * 0.2, c.y);
      ctx.lineTo(c.x + c.width * 0.45, c.y + c.height * 0.4);
      ctx.lineTo(c.x + c.width * 0.35, c.y + c.height * 0.7);
      if (ratio < 0.5) {
        ctx.moveTo(c.x + c.width, c.y + c.height * 0.3);
        ctx.lineTo(c.x + c.width * 0.6, c.y + c.height * 0.55);
        ctx.lineTo(c.x + c.width * 0.7, c.y + c.height);
      }
      ctx.stroke();
    }
  }

  // === THE GULLET: toppled concrete cooling-tower ring ===
  const g = gs.gullet;
  const midR = (g.outerRadius + g.innerRadius) / 2;
  const ringW = g.outerRadius - g.innerRadius;
  const gap1Start = g.gapAngle1 - g.gapWidth;
  const gap1End = g.gapAngle1 + g.gapWidth;
  const gap2Start = g.gapAngle2 - g.gapWidth;
  const gap2End = g.gapAngle2 + g.gapWidth;
  const arcs: [number, number][] = [[gap1End, gap2Start], [gap2End, gap1Start + TAU]];
  // acid inside
  const ig = ctx.createRadialGradient(g.cx, g.cy, 0, g.cx, g.cy, g.innerRadius);
  ig.addColorStop(0, 'rgba(120,255,60,0.55)');
  ig.addColorStop(1, 'rgba(30,90,10,0.55)');
  ctx.fillStyle = ig;
  ctx.beginPath(); ctx.arc(g.cx, g.cy, g.innerRadius, 0, TAU); ctx.fill();
  ctx.lineCap = 'butt';
  // shadow
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = ringW;
  for (const [s, e] of arcs) { ctx.beginPath(); ctx.arc(g.cx + 10, g.cy + 12, midR, s, e); ctx.stroke(); }
  // concrete body
  ctx.strokeStyle = '#6b6862';
  for (const [s, e] of arcs) { ctx.beginPath(); ctx.arc(g.cx, g.cy, midR, s, e); ctx.stroke(); }
  ctx.strokeStyle = '#86827a';
  ctx.lineWidth = ringW * 0.35;
  for (const [s, e] of arcs) { ctx.beginPath(); ctx.arc(g.cx, g.cy, g.outerRadius - ringW * 0.2, s, e); ctx.stroke(); }
  // segment seams
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (const [s, e] of arcs) {
    for (let an = s + 0.18; an < e; an += 0.18) {
      ctx.beginPath();
      ctx.moveTo(g.cx + Math.cos(an) * g.innerRadius, g.cy + Math.sin(an) * g.innerRadius);
      ctx.lineTo(g.cx + Math.cos(an) * g.outerRadius, g.cy + Math.sin(an) * g.outerRadius);
      ctx.stroke();
    }
  }
  // hazard caps at the gap edges
  ctx.strokeStyle = '#FFB300';
  ctx.lineWidth = 5;
  for (const an of [gap1Start, gap1End, gap2Start, gap2End]) {
    ctx.beginPath();
    ctx.moveTo(g.cx + Math.cos(an) * g.innerRadius, g.cy + Math.sin(an) * g.innerRadius);
    ctx.lineTo(g.cx + Math.cos(an) * g.outerRadius, g.cy + Math.sin(an) * g.outerRadius);
    ctx.stroke();
  }
  ctx.fillStyle = CONFIG.GULLET_COLOR;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('THE GULLET', g.cx, g.cy - g.outerRadius - 15);

  // === SCRAPS ===
  for (const s of gs.scraps) {
    if (!s.alive) continue;
    const bob = Math.sin(t * 4 + s.x) * 1.5;
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    ctx.rotate(s.x * 0.37 + t * 0.8);
    ctx.fillStyle = CONFIG.SCRAP_COLOR;
    ctx.fillRect(-CONFIG.SCRAP_RADIUS, -CONFIG.SCRAP_RADIUS * 0.6, CONFIG.SCRAP_RADIUS * 2, CONFIG.SCRAP_RADIUS * 1.2);
    ctx.strokeStyle = 'rgba(255,220,180,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-CONFIG.SCRAP_RADIUS, -CONFIG.SCRAP_RADIUS * 0.6, CONFIG.SCRAP_RADIUS * 2, CONFIG.SCRAP_RADIUS * 1.2);
    ctx.restore();
  }

  // === SPAWN MARKERS ===
  for (const m of gs.spawnMarkers) {
    const pulse = Math.sin(t * 10) * 0.3 + 0.7;
    ctx.strokeStyle = `rgba(255,80,40,${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(m.x, m.y, 25, 0, TAU); ctx.stroke();
    ctx.fillStyle = `rgba(255,80,40,${pulse * 0.25})`;
    ctx.fill();
    ctx.fillStyle = '#FFD600';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('!', m.x, m.y + 4);
  }

  // === ASTRAL BLADE ===
  if (gs.blade && gs.blade.active) {
    const bl = gs.blade;
    ctx.strokeStyle = 'rgba(0,229,255,0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    for (const eid2 of bl.tetheredEnemies) {
      const e = gs.enemies.find((en: Enemy) => en.id === eid2);
      if (!e || !e.alive) continue;
      ctx.beginPath(); ctx.moveTo(bl.x, bl.y); ctx.lineTo(e.x, e.y); ctx.stroke();
    }
    ctx.setLineDash([]);
    if (bl.primed) {
      const pulse = Math.sin(t * 8) * 0.3 + 0.7;
      ctx.fillStyle = `rgba(255,179,0,${pulse * 0.6})`;
      ctx.beginPath(); ctx.arc(bl.x, bl.y, 20 + pulse * 10, 0, TAU); ctx.fill();
    }
    const sAngle = Math.atan2(bl.vy, bl.vx) || 0;
    ctx.save();
    ctx.translate(bl.x, bl.y);
    ctx.rotate(sAngle);
    ctx.shadowColor = '#00E5FF';
    ctx.shadowBlur = 14;
    ctx.fillStyle = CONFIG.BLADE_COLOR;
    ctx.beginPath();
    ctx.moveTo(22, 0); ctx.lineTo(-6, -6); ctx.lineTo(-14, 0); ctx.lineTo(-6, 6); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-18, -2, 8, 4);
    ctx.restore();
  }

  // === ENEMIES: shared sprite plus type-specific model details ===
  for (const e of gs.enemies) {
    if (!e.alive) continue;
    const color = CONFIG.ENEMY_COLORS[e.type] ?? '#FF5252';

    if (e.type === 'lancer' && e.dashState === 'telegraph') {
      ctx.strokeStyle = 'rgba(255,255,0,0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.radius + 10, 0, TAU); ctx.stroke();
      const dir = { x: gs.player.x - e.x, y: gs.player.y - e.y };
      const len = Math.sqrt(dir.x * dir.x + dir.y * dir.y) || 1;
      ctx.strokeStyle = 'rgba(255,0,0,0.45)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + (dir.x / len) * CONFIG.LANCER.dashDistance, e.y + (dir.y / len) * CONFIG.LANCER.dashDistance);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const ds = e.devourScale ?? 1; // shrinks with each Devour bite
    const er = e.radius * ds;
    const eFlash = e.flashTimer > 0 && gs.settings.flashes;
    shadow(ctx, e.x, e.y, er);
    const spr = getTinted(SPRITE_ENEMY, color, 0.35);
    if (spr) {
      drawSprite(ctx, spr, e.x, e.y, e.angle, er * ENEMY_SPRITE_LEN);
      drawEnemyModelDetails(ctx, e, er, color);
      if (eFlash) {
        const white = getTinted(SPRITE_ENEMY, '#FFFFFF', 0.85);
        if (white) drawSprite(ctx, white, e.x, e.y, e.angle, er * ENEMY_SPRITE_LEN);
      }
    } else {
      ctx.fillStyle = eFlash ? '#FFFFFF' : color;
      ctx.beginPath(); ctx.arc(e.x, e.y, er, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + Math.cos(e.angle) * (e.radius + 8), e.y + Math.sin(e.angle) * (e.radius + 8));
      ctx.stroke();
    }

    // Devour paint ring (lock progress) on the current target
    if (gs.devour.phase === 'painting' && gs.devour.targetId === e.id) {
      drawPaintRing(ctx, e.x, e.y, e.radius, gs.devour.lockTimer / CONFIG.DEVOUR_LOCK_TIME, t);
    }
    if (ds < 1) continue; // being devoured: skip bars/badges

    if (e.health < e.maxHealth) {
      const bw = e.radius * 2;
      const bx = e.x - bw / 2;
      const by = e.y - e.radius - 12;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 6);
      ctx.fillStyle = '#FF7043';
      ctx.fillRect(bx, by, bw * (e.health / e.maxHealth), 4);
    }

    // Tier badge
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.beginPath(); ctx.arc(e.x, e.y, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`T${e.tier}`, e.x, e.y + 4);

    const dToPlayer = dist(e, gs.player);
    if (dToPlayer < CONFIG.CHEW_RANGE + e.radius + 30) {
      const cost = getChewCost(e.tier);
      const canChew = gs.player.biteCharges >= cost;
      ctx.strokeStyle = canChew ? '#4CAF50' : '#F44336';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.arc(e.x, e.y, e.radius + 6, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = canChew ? '#4CAF50' : '#F44336';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(canChew ? 'E: CHEW' : `Need ${cost}`, e.x, e.y + e.radius + 16);
    }
  }

  // === PROJECTILES: glowing tracers ===
  ctx.lineCap = 'round';
  for (const proj of gs.projectiles) {
    const sp = Math.hypot(proj.vx, proj.vy) || 1;
    const tl = Math.min(18, proj.radius * 4);
    ctx.strokeStyle = proj.color;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = proj.radius * 1.6;
    ctx.beginPath();
    ctx.moveTo(proj.x - (proj.vx / sp) * tl, proj.y - (proj.vy / sp) * tl);
    ctx.lineTo(proj.x, proj.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = proj.color;
    ctx.beginPath(); ctx.arc(proj.x, proj.y, proj.radius, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(proj.x, proj.y, Math.max(1, proj.radius * 0.35), 0, TAU); ctx.fill();
  }
  ctx.lineCap = 'butt';

  // === PARTICLES (additive) ===
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of gs.particles) {
    const k = pt.life / pt.maxLife;
    ctx.globalAlpha = k;
    if (pt.kind === 'shell' || pt.kind === 'round') {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(Math.atan2(pt.vy, pt.vx) + Math.PI / 2);
      ctx.fillStyle = pt.color;
      const w = pt.kind === 'shell' ? pt.radius * 0.9 : pt.radius * 0.75;
      const h = pt.kind === 'shell' ? pt.radius * 2.4 : pt.radius * 2.8;
      ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      ctx.strokeStyle = 'rgba(255,245,210,0.85)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
      ctx.restore();
    } else if (pt.kind === 'shrapnel') {
      const speed = Math.hypot(pt.vx, pt.vy) || 1;
      const nx = pt.vx / speed;
      const ny = pt.vy / speed;
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(Math.atan2(ny, nx));
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(pt.radius * 2.8 * k, 0);
      ctx.lineTo(-pt.radius * 0.8 * k, pt.radius * 0.7 * k);
      ctx.lineTo(-pt.radius * 0.8 * k, -pt.radius * 0.7 * k);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (pt.kind === 'shockwave') {
      const pulse = 1 - k;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1, 4 * k);
      ctx.globalAlpha = k * 0.9;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius + pulse * 34, 0, TAU);
      ctx.stroke();
    } else if (pt.kind === 'devour') {
      const speed = Math.hypot(pt.vx, pt.vy) || 1;
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(Math.atan2(pt.vy / speed, pt.vx / speed));
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(pt.radius * 2.8, 0);
      ctx.lineTo(-pt.radius, pt.radius * 0.55);
      ctx.lineTo(-pt.radius, -pt.radius * 0.55);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (pt.kind === 'muzzle') {
      const speed = Math.hypot(pt.vx, pt.vy) || 1;
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(Math.atan2(pt.vy / speed, pt.vx / speed));
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(pt.radius * 2.8 * k, 0);
      ctx.lineTo(-pt.radius * 0.8 * k, pt.radius * 1.1 * k);
      ctx.lineTo(-pt.radius * 0.8 * k, -pt.radius * 1.1 * k);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.radius * k, 0, TAU); ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  // === GRAPPLE LINE (Stage 3) ===
  if (gs.grapple && p.alive) {
    ctx.strokeStyle = CONFIG.GRAPPLE_COLOR;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 5]);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(gs.grapple.x, gs.grapple.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = CONFIG.GRAPPLE_COLOR;
    ctx.beginPath(); ctx.arc(gs.grapple.x, gs.grapple.y, 5, 0, TAU); ctx.fill();
  }
  // === BREACH STUN RINGS (Stage 3) ===
  ctx.strokeStyle = '#FFB300';
  ctx.lineWidth = 2;
  if (p.alive && p.stunTimer > 0) {
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 10 + Math.sin(gs.gameTime * 20) * 3, 0, TAU); ctx.stroke();
  }
  for (const e of gs.enemies) {
    if (e.alive && (e.stunTimer ?? 0) > 0) {
      ctx.beginPath(); ctx.arc(e.x, e.y, e.radius + 8 + Math.sin(gs.gameTime * 20) * 3, 0, TAU); ctx.stroke();
    }
  }

  // === PLAYER: Bulwark (Malice II base) ===
  if (p.alive) {
    const len = p.radius * PLAYER_SPRITE_LEN;
    const hull = getImage(SPRITE_BULWARK);

    if (p.biteCharges > 0) {
      const intensity = p.biteCharges / CONFIG.CHARGE_CAP;
      const ag = ctx.createRadialGradient(px, py, p.radius * 0.5, px, py, p.radius + 14 + intensity * 16);
      ag.addColorStop(0, `rgba(187,134,252,${0.1 + intensity * 0.2})`);
      ag.addColorStop(1, 'rgba(187,134,252,0)');
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(px, py, p.radius + 14 + intensity * 16, 0, TAU); ctx.fill();
    }

    // Dash afterimages
    if (p.dashActive && hull) {
      for (let i = 3; i >= 1; i--) {
        ctx.globalAlpha = 0.12 * (4 - i);
        drawSprite(ctx, hull, px - p.dashDir.x * i * 22, py - p.dashDir.y * i * 22, p.hullAngle, len);
      }
      ctx.globalAlpha = 1;
    }

    shadow(ctx, px, py, p.radius);

    if (hull) {
      drawSprite(ctx, hull, px, py, p.hullAngle, len);
      drawPlayerModelDetails(ctx, px, py, p.hullAngle, p.radius);
      if (p.flashTimer > 0 && gs.settings.flashes) {
        const white = getTinted(SPRITE_BULWARK, '#FFFFFF', 0.85);
        if (white) drawSprite(ctx, white, px, py, p.hullAngle, len);
      }
      // Maw glow pulse at the front of the hull
      const mx = px + Math.cos(p.hullAngle) * len * 0.44;
      const my = py + Math.sin(p.hullAngle) * len * 0.44;
      const mp = 0.45 + Math.sin(t * 6) * 0.15 + (p.dashActive ? 0.35 : 0);
      const mg = ctx.createRadialGradient(mx, my, 0, mx, my, p.radius * 0.9);
      mg.addColorStop(0, `rgba(0,229,255,${mp})`);
      mg.addColorStop(1, 'rgba(0,229,255,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(mx, my, p.radius * 0.9, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    } else {
      ctx.fillStyle = p.flashTimer > 0 && gs.settings.flashes ? '#FFFFFF' : CONFIG.PLAYER_COLOR;
      ctx.beginPath(); ctx.arc(px, py, p.radius, 0, TAU); ctx.fill();
    }

    // Turret barrel (independent of hull, aims at cursor)
    const bc = Math.cos(p.turretAngle);
    const bs = Math.sin(p.turretAngle);
    const recoil = Math.max(0, Math.min(1, p.weaponRecoil));
    const kick = recoil * (p.weaponRecoilKind === 'shotgun' ? 13 : 7);
    const turretX = px - bc * kick;
    const turretY = py - bs * kick;
    const bLen = p.radius + 16 + (p.weaponRecoilKind === 'shotgun' ? recoil * 3 : 0);
    const weaponColor = p.weaponRecoilKind === 'shotgun' ? CONFIG.SHOTGUN_COLOR : CONFIG.CANNON_COLOR;
    if (recoil > 0) {
      ctx.globalCompositeOperation = 'lighter';
      const tipX = turretX + bc * bLen;
      const tipY = turretY + bs * bLen;
      const glow = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, 18 + recoil * 12);
      const glowColor = p.weaponRecoilKind === 'shotgun' ? 'rgba(255,138,101,' : 'rgba(255,235,59,';
      glow.addColorStop(0, `${glowColor}${0.28 + recoil * 0.38})`);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(tipX, tipY, 18 + recoil * 12, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0b0c0e';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(turretX, turretY); ctx.lineTo(turretX + bc * bLen, turretY + bs * bLen); ctx.stroke();
    ctx.strokeStyle = '#3a3f46';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(turretX, turretY); ctx.lineTo(turretX + bc * bLen, turretY + bs * bLen); ctx.stroke();
    ctx.strokeStyle = weaponColor;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(turretX + bc * (bLen - 4), turretY + bs * (bLen - 4)); ctx.lineTo(turretX + bc * bLen, turretY + bs * bLen); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#25292e';
    ctx.beginPath(); ctx.arc(px, py, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,229,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (p.armour > 0) {
      ctx.strokeStyle = `rgba(255,179,0,${0.3 + (p.armour / CONFIG.PLAYER_ARMOUR_CAP) * 0.5})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, py, p.radius + 8, 0, TAU); ctx.stroke();
    }

    if (p.chewActive) {
      const chewProgress = 1 - p.chewTimer / CONFIG.CHEW_DURATION;
      for (let i = 0; i < p.chewChargesSpent; i++) {
        const jawAngle = p.turretAngle + Math.sin(chewProgress * Math.PI * 4 + i) * 0.3;
        const jawDist = p.radius + 15;
        ctx.fillStyle = CONFIG.CHEW_COLOR;
        ctx.beginPath();
        ctx.arc(px + Math.cos(jawAngle) * jawDist, py + Math.sin(jawAngle) * jawDist, 6, 0, TAU);
        ctx.fill();
      }
    }

    // Devour lunge jaws
    if (gs.devour.phase === 'lunge' || gs.devour.phase === 'biting') {
      drawLungeJaws(ctx, px, py, p.turretAngle, p.radius, gs.devour.biteFlash / 0.15, gs.devour.biteIndex);
      const target = gs.enemies.find((enemy: Enemy) => enemy.id === gs.devour.targetId && enemy.alive);
      if (target) drawDevourImpact(ctx, target.x, target.y, target.radius * (target.devourScale ?? 1), gs.devour.biteFlash / 0.15, gs.devour.biteIndex, t);
    }

    if (p.meleeActive) {
      const halfArc = (CONFIG.MELEE_ARC / 2) * (Math.PI / 180);
      ctx.fillStyle = 'rgba(224,64,251,0.35)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, CONFIG.MELEE_RANGE, p.turretAngle - halfArc, p.turretAngle + halfArc);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,200,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, CONFIG.MELEE_RANGE, p.turretAngle - halfArc, p.turretAngle + halfArc);
      ctx.stroke();
    }
  }

  // === FLOATING TEXTS (above everything in world) ===
  for (const ft of gs.floatingTexts) {
    ctx.globalAlpha = Math.min(1, ft.timer * 2);
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  if (gs.debugOverlay) {
    drawDebugOverlay(ctx, gs);
  }

  ctx.restore(); // camera

  // Directional contacts stay visible even when enemies spawn outside the camera.
  drawContactArrows(ctx, gs, camX, camY, zoom);

  // === Vignette (screen space) ===
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  drawHUD(ctx, gs);

  // === Smart reticle (screen space): grows + pulses red when a Devour charge is ready ===
  // Drawn after the HUD so it stays on top (the OS cursor is hidden over the canvas)
  drawSmartReticle(ctx, gs.mouseX, gs.mouseY, {
    ready: p.devourCharges >= 1,
    painting: gs.devour.phase === 'painting',
    t: gs.gameTime,
    size: CONFIG.RETICLE_SIZE,
    readyScale: CONFIG.RETICLE_READY_SCALE,
  });

  ctx.restore();
}

// ============================================================
// Debug overlay
// ============================================================
function drawDebugOverlay(ctx: CanvasRenderingContext2D, gs: GameState) {
  ctx.globalAlpha = 0.4;

  // Player collision circle
  ctx.strokeStyle = '#00FF00';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(gs.player.x, gs.player.y, CONFIG.PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.stroke();

  // Dash range circle
  ctx.strokeStyle = '#00BFFF';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(gs.player.x, gs.player.y, CONFIG.DASH_DISTANCE, 0, Math.PI * 2);
  ctx.stroke();

  // Long dash range
  ctx.strokeStyle = '#FF00FF';
  ctx.beginPath();
  ctx.arc(gs.player.x, gs.player.y, CONFIG.LONG_DASH_DISTANCE, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Melee range
  const halfArc = (CONFIG.MELEE_ARC / 2) * (Math.PI / 180);
  ctx.strokeStyle = '#E040FB';
  ctx.beginPath();
  ctx.arc(gs.player.x, gs.player.y, CONFIG.MELEE_RANGE, gs.player.turretAngle - halfArc, gs.player.turretAngle + halfArc);
  ctx.stroke();

  // Enemy collision circles
  for (const e of gs.enemies) {
    if (!e.alive) continue;
    ctx.strokeStyle = '#FF4444';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cover collision boxes
  ctx.strokeStyle = '#AAAAAA';
  for (const c of [...gs.solidCover, ...gs.destructibleCover]) {
    if (!c.alive) continue;
    ctx.strokeRect(c.x, c.y, c.width, c.height);
  }

  // Acid pool circles
  ctx.strokeStyle = '#39FF14';
  for (const pool of gs.acidPools) {
    ctx.beginPath();
    ctx.arc(pool.x, pool.y, pool.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Blade tether radius
  if (gs.blade && gs.blade.active && !gs.blade.halted) {
    ctx.strokeStyle = '#00E5FF';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(gs.blade.x, gs.blade.y, CONFIG.BLADE_TETHER_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.globalAlpha = 1;
}

// ============================================================
// HUD
// ============================================================
function drawHUD(ctx: CanvasRenderingContext2D, gs: GameState) {
  const W = gs.canvasW;
  const H = gs.canvasH;
  const p = gs.player;

  // === TOP-LEFT: Health + Armour ===
  const hudX = 16;
  const hudY = 16;
  const barW = 200;
  const barH = 16;

  // Background
  ctx.fillStyle = CONFIG.HUD_BG;
  ctx.fillRect(hudX - 4, hudY - 4, barW + 8, 146);
  ctx.fillStyle = CONFIG.PLAYER_COLOR;
  ctx.fillRect(hudX - 4, hudY - 4, 2, 146);

  // Health bar
  ctx.fillStyle = '#333';
  ctx.fillRect(hudX, hudY, barW, barH);
  const healthRatio = p.health / p.maxHealth;
  ctx.fillStyle = healthRatio > 0.3 ? CONFIG.HUD_HEALTH_COLOR : CONFIG.HUD_HEALTH_LOW_COLOR;
  ctx.fillRect(hudX, hudY, barW * healthRatio, barH);
  ctx.fillStyle = CONFIG.HUD_TEXT_COLOR;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`HP: ${Math.ceil(p.health)}/${p.maxHealth}`, hudX + 4, hudY + 12);

  // Armour bar
  if (p.armour > 0 || true) { // always show slot
    const ay = hudY + barH + 4;
    ctx.fillStyle = '#333';
    ctx.fillRect(hudX, ay, barW, barH);
    const armourRatio = p.armour / CONFIG.PLAYER_ARMOUR_CAP;
    ctx.fillStyle = CONFIG.PLAYER_ARMOUR_COLOR;
    ctx.fillRect(hudX, ay, barW * armourRatio, barH);
    ctx.fillStyle = CONFIG.HUD_TEXT_COLOR;
    ctx.fillText(`ARMOUR: ${Math.round(p.armour)}/${CONFIG.PLAYER_ARMOUR_CAP}`, hudX + 4, ay + 12);
  }

  // Bite charges (4 pips)
  const chargeY = hudY + barH * 2 + 12;
  ctx.fillStyle = CONFIG.HUD_TEXT_COLOR;
  ctx.font = 'bold 11px monospace';
  ctx.fillText('BITE:', hudX, chargeY + 10);
  for (let i = 0; i < CONFIG.CHARGE_CAP; i++) {
    const cx = hudX + 50 + i * 22;
    const filled = i < p.biteCharges;
    ctx.fillStyle = filled ? CONFIG.PLAYER_BITE_AURA_COLOR : '#444';
    ctx.beginPath();
    ctx.arc(cx, chargeY + 6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Devour charges (separate pool from Chew/BITE) — red diamonds
  const devY = chargeY + 22;
  ctx.fillStyle = CONFIG.HUD_TEXT_COLOR;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DEVOUR:', hudX, devY + 10);
  for (let i = 0; i < CONFIG.DEVOUR_CAP; i++) {
    const cx = hudX + 66 + i * 22;
    const cy = devY + 6;
    ctx.fillStyle = i < p.devourCharges ? CONFIG.DEVOUR_COLOR : '#444';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8); ctx.lineTo(cx + 7, cy); ctx.lineTo(cx, cy + 8); ctx.lineTo(cx - 7, cy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // Bloodlust meter (fills toward the next Devour charge)
  const blY = devY + 20;
  ctx.fillStyle = '#333';
  ctx.fillRect(hudX, blY, barW, 8);
  ctx.fillStyle = '#B71C1C';
  const blRatio = p.devourCharges >= CONFIG.DEVOUR_CAP ? 1 : p.bloodlust / CONFIG.BLOODLUST_PER_CHARGE;
  ctx.fillRect(hudX, blY, barW * Math.max(0, Math.min(1, blRatio)), 8);
  ctx.fillStyle = '#FF8A80';
  ctx.font = '9px monospace';
  ctx.fillText('BLOODLUST', hudX + 2, blY + 18);
  // Shotgun shells
  const shY = blY + 24;
  ctx.fillStyle = CONFIG.HUD_TEXT_COLOR;
  ctx.font = 'bold 11px monospace';
  ctx.fillText('SHELLS:', hudX, shY + 10);
  for (let i = 0; i < CONFIG.SHOTGUN_SHELLS; i++) {
    ctx.fillStyle = i < p.shells ? CONFIG.SHOTGUN_COLOR : '#444';
    ctx.fillRect(hudX + 60 + i * 16, shY, 10, 14);
  }

  // === TOP-RIGHT: Cooldowns ===
  const crX = W - 200;
  const crY = 16;
  ctx.fillStyle = CONFIG.HUD_BG;
  ctx.fillRect(crX - 4, crY - 4, 188, 164);
  ctx.fillStyle = CONFIG.PLAYER_COLOR;
  ctx.fillRect(crX + 182, crY - 4, 2, 164);

  ctx.fillStyle = CONFIG.HUD_TEXT_COLOR;
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';

  // Dash ready
  const dashReady = p.dashCooldown <= 0;
  ctx.fillStyle = dashReady ? '#4CAF50' : '#F44336';
  ctx.fillText(`[${bindLabel('dash')}] DASH: ${dashReady ? 'READY' : p.dashCooldown.toFixed(1) + 's'}`, crX, crY + 14);

  // Long dash
  const ldReady = p.longDashCooldown <= 0;
  ctx.fillStyle = ldReady ? '#4CAF50' : '#FF9800';
  ctx.fillText(`[${bindLabel('longDash')}] LONG DASH: ${ldReady ? 'READY' : p.longDashCooldown.toFixed(1) + 's'}`, crX, crY + 30);

  // Astral Blade
  const bladeReady = p.bladeCooldown <= 0 && !gs.blade;
  const bladePrimed = gs.blade?.primed;
  if (bladePrimed) {
    ctx.fillStyle = '#FFB300';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`[${bindLabel('dash')}] TO DETONATE!`, crX, crY + 46);
  } else {
    ctx.fillStyle = bladeReady ? '#4CAF50' : '#F44336';
    ctx.font = '11px monospace';
    ctx.fillText(`[${bindLabel('blade')}] BLADE: ${bladeReady ? 'READY' : gs.blade?.active ? 'ACTIVE' : p.bladeCooldown.toFixed(1) + 's'}`, crX, crY + 46);
  }

  // Cannon
  ctx.fillStyle = p.cannonCooldown <= 0 ? '#4CAF50' : '#888';
  ctx.fillText(`[${bindLabel('cannon')}] CANNON: ${p.cannonCooldown <= 0 ? 'READY' : p.cannonCooldown.toFixed(1) + 's'}`, crX, crY + 62);

  // Melee
  ctx.fillStyle = p.meleeCooldown <= 0 ? '#4CAF50' : '#888';
  ctx.fillText(`[${bindLabel('melee')}] MELEE: ${p.meleeCooldown <= 0 ? 'READY' : p.meleeCooldown.toFixed(1) + 's'}`, crX, crY + 78);

  // Chew
  ctx.fillStyle = p.biteCharges > 0 ? '#BB86FC' : '#555';
  ctx.fillText(`[${bindLabel('chew')}] CHEW (${p.biteCharges} charges)`, crX, crY + 94);

  // Shotgun
  const sgReady = p.shells > 0 && p.shotgunCooldown <= 0;
  ctx.fillStyle = sgReady ? CONFIG.SHOTGUN_COLOR : '#888';
  ctx.fillText(`[${bindLabel('shotgun')}] SHOTGUN: ${p.shells <= 0 ? `RELOADING ${Math.max(0, p.shotgunReload).toFixed(1)}s` : p.shotgunCooldown > 0 ? p.shotgunCooldown.toFixed(1) + 's' : 'READY'}${p.shells > 0 && p.shotgunReload > 0 ? ' +LOAD' : ''}`, crX, crY + 110);

  // Devour
  ctx.fillStyle = p.devourCharges > 0 ? CONFIG.DEVOUR_COLOR : '#555';
  ctx.fillText(`[HOLD ${bindLabel('devourLock')}] DEVOUR (${p.devourCharges})`, crX, crY + 126);

  // Grapple (Stage 3) / breach-stun tick
  if (p.stunTimer > 0) {
    ctx.fillStyle = '#FFB300';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`STUNNED ${p.stunTimer.toFixed(1)}s`, crX, crY + 142);
    ctx.font = '11px monospace';
  } else {
    const gReady = p.grappleCooldown <= 0 && !gs.grapple;
    ctx.fillStyle = gReady ? CONFIG.GRAPPLE_COLOR : '#888';
    ctx.fillText(`[${bindLabel('grapple')}] GRAPPLE: ${gs.grapple ? 'PULLING' : gReady ? 'READY' : p.grappleCooldown.toFixed(1) + 's'}`, crX, crY + 142);
  }

  // Accessibility toggles
  ctx.fillStyle = '#9E9E9E';
  ctx.font = '10px monospace';
  ctx.fillText(`F2 SHAKE ${Math.round(gs.settings.shakeScale * 100)}%  F3 FLASH ${gs.settings.flashes ? 'ON' : 'OFF'}`, crX, crY + 157);

  // === TOP-CENTER: Wave ===
  ctx.fillStyle = CONFIG.HUD_TEXT_COLOR;
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  const waveText = gs.waveState === 'victory' ? 'VICTORY!' :
    gs.waveState === 'death' ? 'DESTROYED' :
    `WAVE ${gs.currentWave + 1} / ${CONFIG.WAVES.length}`;
  ctx.fillText(waveText, W / 2, 30);

  const contacts = gs.enemies.filter((e: Enemy) => e.alive).length;
  if (contacts > 0 && gs.waveState !== 'death' && gs.waveState !== 'victory') {
    ctx.fillStyle = '#FF8A80';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`CONTACTS ${contacts}`, W / 2, 64);
  }

  if (gs.killChain > 0 && gs.waveState !== 'death' && gs.waveState !== 'victory') {
    const chainW = 150;
    const chainX = W / 2 - chainW / 2;
    const chainY = 72;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(chainX, chainY, chainW, 18);
    ctx.fillStyle = '#FFD600';
    ctx.fillRect(chainX, chainY, chainW * Math.max(0, Math.min(1, gs.killChainTimer / 2.35)), 2);
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`KILL CHAIN x${gs.killChain}`, W / 2, chainY + 13);
  }

  // Time
  ctx.font = '11px monospace';
  ctx.fillText(`${gs.stats.timeElapsed.toFixed(1)}s`, W / 2, 48);

  // === TUTORIAL PROMPT ===
  if (gs.activePrompt && gs.promptTimer > 0) {
    const alpha = Math.min(1, gs.promptTimer);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    const tw = ctx.measureText(gs.activePrompt).width + 40;
    ctx.fillRect(W / 2 - tw / 2, H / 2 - 60, tw, 36);
    ctx.fillStyle = '#39FF14';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(gs.activePrompt, W / 2, H / 2 - 38);
    ctx.globalAlpha = 1;
  }

  // === MINIMAP (bottom-right) ===
  const mmSize = CONFIG.MINIMAP_SIZE;
  const mmMargin = CONFIG.MINIMAP_MARGIN;
  const mmX = W - mmSize - mmMargin;
  const mmY = H - mmSize - mmMargin;
  const mmScaleX = mmSize / CONFIG.ARENA_WIDTH;
  const mmScaleY = mmSize / CONFIG.ARENA_HEIGHT;

  ctx.fillStyle = 'rgba(10,10,20,0.8)';
  ctx.fillRect(mmX, mmY, mmSize, mmSize);
  ctx.strokeStyle = CONFIG.ARENA_WALL_COLOR;
  ctx.lineWidth = 1;
  ctx.strokeRect(mmX, mmY, mmSize, mmSize);

  // Acid on minimap
  ctx.fillStyle = 'rgba(57,255,20,0.3)';
  for (const pool of gs.acidPools) {
    ctx.beginPath();
    ctx.arc(mmX + pool.x * mmScaleX, mmY + pool.y * mmScaleY, pool.radius * mmScaleX, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gullet on minimap
  ctx.strokeStyle = CONFIG.GULLET_COLOR;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mmX + gs.gullet.cx * mmScaleX, mmY + gs.gullet.cy * mmScaleY, gs.gullet.outerRadius * mmScaleX, 0, Math.PI * 2);
  ctx.stroke();

  // Enemies on minimap
  for (const e of gs.enemies) {
    if (!e.alive) continue;
    ctx.fillStyle = CONFIG.ENEMY_COLORS[e.type] ?? '#FF5252';
    ctx.fillRect(mmX + e.x * mmScaleX - 2, mmY + e.y * mmScaleY - 2, 4, 4);
  }

  // Player on minimap
  ctx.fillStyle = CONFIG.PLAYER_COLOR;
  ctx.beginPath();
  ctx.arc(mmX + p.x * mmScaleX, mmY + p.y * mmScaleY, 3, 0, Math.PI * 2);
  ctx.fill();

  // === DEATH / VICTORY SCREEN ===
  if (gs.waveState === 'death' || gs.waveState === 'victory') {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = gs.waveState === 'victory' ? '#39FF14' : '#F44336';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(gs.waveState === 'victory' ? 'MISSION COMPLETE' : 'DESTROYED', W / 2, H / 2 - 100);

    // Stats
    ctx.fillStyle = CONFIG.HUD_TEXT_COLOR;
    ctx.font = '14px monospace';
    const s = gs.stats;
    const lines = [
      `Wave Reached: ${s.waveReached} / ${CONFIG.WAVES.length}`,
      `Time: ${s.timeElapsed.toFixed(1)}s`,
      `Dash Kills: ${s.dashKills}  |  Total Kills: ${s.totalKills}`,
      `Charges Earned: ${s.chargesEarned}  |  Charges Spent: ${s.chargesSpent}`,
      `Chews: ${s.chewsPerformed}  |  Armour Gained: ${Math.round(s.armourGained)}`,
      `Damage Dealt: ${Math.round(s.damageDealt)}  |  Damage Taken: ${Math.round(s.damageTaken)}`,
      `Scrap Collected: ${s.scrapCollected}`,
      `Devours: ${s.devours}  |  Devour Charges Earned: ${s.devourChargesEarned}  |  Crits: ${s.crits}`,
    ];
    lines.forEach((line, i) => {
      ctx.fillText(line, W / 2, H / 2 - 40 + i * 22);
    });

    ctx.fillStyle = '#FFD600';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('Press R to restart', W / 2, H / 2 + 150);
  }

  // === FPS (debug only) ===
  if (gs.debugOverlay) {
    ctx.fillStyle = '#00FF00';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Entities: ${gs.enemies.filter((e: Enemy) => e.alive).length} enemies, ${gs.projectiles.length} proj, ${gs.particles.length} ptcl`, 16, H - 16);
  }
}
