// ============================================================
// Stage 3 — Shared cover-query service.
// ONE service read by the player now and by enemy AI in Stage 4.
// Permanent cover: indestructible, blocks hulls + cannon.
// Smart Cover (one type, two heights): low blocks hulls, cannon passes over;
// tall blocks hulls + cannon. No armour/defence variants.
// Event-driven: the live Smart Cover set changes ONLY inside destroySmartCover,
// which emits exactly one CoverEvent. Queries read the live set; nothing here
// scans groups per frame to rebuild state, and the hot paths allocate nothing.
// ============================================================
import { CONFIG } from './config';
import type { GameState } from './engine';
import type { CoverBlock, CoverEvent, CoverDestroyCause, Enemy, Player, RubbleField } from './types';

export type Rig = Player | Enemy;
export type CoverListener = (gs: GameState, ev: CoverEvent) => void;

const COVER_EVENT_LOG = 32;

// ── Live Smart Cover registry (per GameState) ──
interface CoverIndex { src: CoverBlock[]; srcLen: number; live: CoverBlock[] }
const indexes = new WeakMap<GameState, CoverIndex>();
const listeners = new Set<CoverListener>();
let _rubbleId = 0;

function index(gs: GameState): CoverIndex {
  let ix = indexes.get(gs);
  // (Re)register when the cover array is replaced or grown (new run / test fixture).
  if (!ix || ix.src !== gs.destructibleCover || ix.srcLen !== gs.destructibleCover.length) {
    const live: CoverBlock[] = [];
    for (const c of gs.destructibleCover) if (c.alive) live.push(c);
    ix = { src: gs.destructibleCover, srcLen: gs.destructibleCover.length, live };
    indexes.set(gs, ix);
  }
  return ix;
}

/** Alive Smart Cover. Destroyed cover is removed from this set by destroySmartCover. */
export function liveSmartCover(gs: GameState): CoverBlock[] {
  return index(gs).live;
}

export function coverHeight(c: CoverBlock): 'permanent' | 'low' | 'tall' {
  if (!c.destructible) return 'permanent';
  return c.kind === 'low' ? 'low' : 'tall';
}

export function onCoverEvent(fn: CoverListener): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

// ── Geometry (no allocation) ──
function clampN(v: number, a: number, b: number) { return v < a ? a : v > b ? b : v; }
function circleRect(cx: number, cy: number, r: number, c: CoverBlock) {
  const dx = cx - clampN(cx, c.x, c.x + c.width);
  const dy = cy - clampN(cy, c.y, c.y + c.height);
  return dx * dx + dy * dy <= r * r;
}
/** Gap from a point to a rect (0 when inside). */
export function rectGap(x: number, y: number, c: CoverBlock): number {
  const dx = x - clampN(x, c.x, c.x + c.width);
  const dy = y - clampN(y, c.y, c.y + c.height);
  return Math.sqrt(dx * dx + dy * dy);
}
/** Segment vs rect expanded by pad (slab test). Returns entry t in [0,1] or -1. */
export function segmentRectT(x0: number, y0: number, x1: number, y1: number, c: CoverBlock, pad = 0): number {
  const dx = x1 - x0, dy = y1 - y0;
  let t0 = 0, t1 = 1;
  const minX = c.x - pad, maxX = c.x + c.width + pad, minY = c.y - pad, maxY = c.y + c.height + pad;
  if (Math.abs(dx) < 1e-9) { if (x0 < minX || x0 > maxX) return -1; }
  else {
    let a = (minX - x0) / dx, b = (maxX - x0) / dx;
    if (a > b) { const t = a; a = b; b = t; }
    if (a > t0) t0 = a; if (b < t1) t1 = b;
    if (t0 > t1) return -1;
  }
  if (Math.abs(dy) < 1e-9) { if (y0 < minY || y0 > maxY) return -1; }
  else {
    let a = (minY - y0) / dy, b = (maxY - y0) / dy;
    if (a > b) { const t = a; a = b; b = t; }
    if (a > t0) t0 = a; if (b < t1) t1 = b;
    if (t0 > t1) return -1;
  }
  return t0;
}

// ── Query API ──
/** Hull query (point + hull radius): permanent cover or ANY live Smart Cover blocks. */
export function blocksHull(gs: GameState, x: number, y: number, r = 0): CoverBlock | null {
  for (const c of gs.solidCover) if (c.alive && circleRect(x, y, r, c)) return c;
  const live = index(gs).live;
  for (let i = 0; i < live.length; i++) if (circleRect(x, y, r, live[i])) return live[i];
  return null;
}

/** Hull query (swept segment): a hull of radius r moving x0,y0 → x1,y1. */
export function blocksHullSegment(gs: GameState, x0: number, y0: number, x1: number, y1: number, r = 0): CoverBlock | null {
  for (const c of gs.solidCover) if (c.alive && segmentRectT(x0, y0, x1, y1, c, r) >= 0) return c;
  const live = index(gs).live;
  for (let i = 0; i < live.length; i++) if (segmentRectT(x0, y0, x1, y1, live[i], r) >= 0) return live[i];
  return null;
}

/**
 * Cannon line query. Permanent + TALL Smart Cover block; LOW Smart Cover is fired over.
 * `shooter` is 'player' or an enemy id — Stage 3 rule is symmetric (low cover = shoot over
 * for everyone); the parameter is the Stage 4 hook for shooter-specific rules.
 * Returns the nearest blocking cover or null.
 */
export function blocksCannonLine(gs: GameState, x0: number, y0: number, x1: number, y1: number, _shooter: string): CoverBlock | null {
  void _shooter;
  let best: CoverBlock | null = null, bestT = 2;
  for (const c of gs.solidCover) {
    if (!c.alive) continue;
    const t = segmentRectT(x0, y0, x1, y1, c);
    if (t >= 0 && t < bestT) { bestT = t; best = c; }
  }
  const live = index(gs).live;
  for (let i = 0; i < live.length; i++) {
    const c = live[i];
    if (c.kind === 'low') continue;
    const t = segmentRectT(x0, y0, x1, y1, c);
    if (t >= 0 && t < bestT) { bestT = t; best = c; }
  }
  return best;
}

/** Integrity of a cover block. Permanent = Infinity, destroyed / unknown Smart Cover = 0. */
export function integrity(gs: GameState, coverId: string): number {
  for (const c of gs.solidCover) if (c.id === coverId) return Infinity;
  const live = index(gs).live;
  for (let i = 0; i < live.length; i++) if (live[i].id === coverId) return live[i].health;
  return 0;
}

/** Strongest rubble field containing the point (lowest slow multiplier). No stacking. */
export function rubbleAt(gs: GameState, x: number, y: number): RubbleField | null {
  let best: RubbleField | null = null;
  for (let i = 0; i < gs.rubble.length; i++) {
    const f = gs.rubble[i];
    if (!f.alive) continue;
    const dx = x - f.x, dy = y - f.y;
    if (dx * dx + dy * dy <= f.radius * f.radius && (!best || f.slow < best.slow)) best = f;
  }
  return best;
}

/** Speed multiplier at a point: 1 outside rubble, strongest field's slow inside. */
export function rubbleSpeedMult(gs: GameState, x: number, y: number): number {
  const f = rubbleAt(gs, x, y);
  return f ? f.slow : 1;
}

// ── "Actively using cover" ──
/**
 * Cover STATE: the rig is engaged from cover — it fired its cannon within
 * COVER_ACTIVE_WINDOW, and it is not dashing, grappling or already stunned.
 */
export function isRigInCoverState(gs: GameState, rig: Rig): boolean {
  if (!rig.alive) return false;
  if ('type' in rig) {
    if ((rig.stunTimer ?? 0) > 0) return false;
    if (rig.dashState === 'dashing') return false;
    return gs.gameTime - (rig.lastFireTime ?? -999) <= CONFIG.COVER_ACTIVE_WINDOW;
  }
  if (rig.stunTimer > 0 || rig.dashActive || gs.grapple) return false;
  return gs.gameTime - rig.lastFireTime <= CONFIG.COVER_ACTIVE_WINDOW;
}

/** Cover FOOTPRINT: the hull edge is within COVER_ACTIVE_DIST of the block. */
export function isRigInCoverFootprint(rig: Rig, c: CoverBlock): boolean {
  return rectGap(rig.x, rig.y, c) - rig.radius <= CONFIG.COVER_ACTIVE_DIST;
}

/**
 * ACTIVE USE = inside the cover footprint AND in cover state. Proximity alone never counts.
 * Destroyed cover is never in use.
 */
export function isRigActivelyUsingCover(gs: GameState, rig: Rig, coverId: string): boolean {
  const live = index(gs).live;
  for (let i = 0; i < live.length; i++) {
    const c = live[i];
    if (c.id !== coverId) continue;
    return isRigInCoverFootprint(rig, c) && isRigInCoverState(gs, rig);
  }
  return false;
}

/** The Smart Cover this rig is actively using (nearest), or null. */
export function findActiveCover(gs: GameState, rig: Rig): CoverBlock | null {
  if (!isRigInCoverState(gs, rig)) return null;
  let best: CoverBlock | null = null, bestGap = Infinity;
  const live = index(gs).live;
  for (let i = 0; i < live.length; i++) {
    const c = live[i];
    const gap = rectGap(rig.x, rig.y, c) - rig.radius;
    if (gap <= CONFIG.COVER_ACTIVE_DIST && gap < bestGap) { bestGap = gap; best = c; }
  }
  return best;
}

// ── Damage / destruction ──
/** Cannon on Smart Cover: cosmetic chip only. Integrity floors at 1 — the cannon never destroys it. */
export function chipCover(c: CoverBlock, dmg: number) {
  if (!c.destructible || !c.alive) return;
  c.health = Math.max(1, c.health - dmg);
}

/** Rubble radius — the ONE place it is clamped. */
function rubbleRadius(c: CoverBlock): number {
  return clampN(Math.max(c.width, c.height) / 2 + CONFIG.RUBBLE_RADIUS_PAD, 24, 160);
}

function clearRubble(gs: GameState, f: RubbleField) {
  f.alive = false;
  f.insideIds.length = 0;
  const i = gs.rubble.indexOf(f);
  if (i >= 0) gs.rubble.splice(i, 1);
}

/**
 * Destroy a Smart Cover block: ONE event, removed from the query set, rubble spawned,
 * breach stun applied to rigs ACTIVELY using it. The player is exempt when this is the
 * cover they are grappling out of (sacrifice grapple).
 */
export function destroySmartCover(gs: GameState, c: CoverBlock, cause: CoverDestroyCause): CoverEvent | null {
  if (!c.destructible || !c.alive) return null;
  const ix = index(gs);
  // 1) Resolve breach stuns while the cover still counts as live
  const stunnedIds: string[] = [];
  const p = gs.player;
  const sacrifice = gs.grapple !== null && gs.grapple.exitCoverId === c.id;
  if (!sacrifice && isRigActivelyUsingCover(gs, p, c.id)) {
    p.stunTimer = Math.max(p.stunTimer, CONFIG.BREACH_STUN_PLAYER);
    p.vx = 0; p.vy = 0;
    stunnedIds.push('player');
  }
  for (const e of gs.enemies) {
    if (e.alive && isRigActivelyUsingCover(gs, e, c.id)) {
      e.stunTimer = Math.max(e.stunTimer ?? 0, CONFIG.BREACH_STUN_ENEMY);
      stunnedIds.push(e.id);
    }
  }
  // 2) Remove from the query system
  c.alive = false;
  c.health = 0;
  const li = ix.live.indexOf(c);
  if (li >= 0) ix.live.splice(li, 1);
  // 3) Rubble — strength + radius set BEFORE it is visible to any query
  const field: RubbleField = {
    id: `rubble_${_rubbleId++}`,
    x: c.x + c.width / 2, y: c.y + c.height / 2,
    radius: rubbleRadius(c), slow: CONFIG.RUBBLE_SLOW, alive: true, insideIds: [],
  };
  gs.rubble.push(field);
  // 4) One event
  const ev: CoverEvent = {
    type: 'cover_destroyed', coverId: c.id, kind: c.kind === 'low' ? 'low' : 'tall',
    cause, rubbleId: field.id, x: field.x, y: field.y, stunnedIds, time: gs.gameTime,
  };
  gs.coverEvents.push(ev);
  if (gs.coverEvents.length > COVER_EVENT_LOG) gs.coverEvents.shift();
  listeners.forEach(fn => fn(gs, ev));
  return ev;
}

/** Explosive blast: destroys TALL Smart Cover overlapping the radius. Low cover survives. */
export function explodeAt(gs: GameState, x: number, y: number, r: number): number {
  const live = index(gs).live;
  let n = 0;
  for (let i = live.length - 1; i >= 0; i--) {
    const c = live[i];
    if (c.kind !== 'low' && circleRect(x, y, r, c) && destroySmartCover(gs, c, 'explosive')) n++;
  }
  return n;
}

/** Shotgun blast: destroys LOW and TALL Smart Cover whose nearest point is inside the cone and range. */
export function shotgunBlast(gs: GameState, mx: number, my: number, angle: number, halfAngle: number, range: number): number {
  const live = index(gs).live;
  let n = 0;
  for (let i = live.length - 1; i >= 0; i--) {
    const c = live[i];
    const nx = clampN(mx, c.x, c.x + c.width), ny = clampN(my, c.y, c.y + c.height);
    const dx = nx - mx, dy = ny - my;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > range) continue;
    if (d > 1) {
      let a = Math.atan2(dy, dx) - angle;
      a = ((a % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      // Accept if the nearest point OR the block centre sits inside the cone
      const cdx = c.x + c.width / 2 - mx, cdy = c.y + c.height / 2 - my;
      let ac = Math.atan2(cdy, cdx) - angle;
      ac = ((ac % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      if (Math.abs(a) > halfAngle && Math.abs(ac) > halfAngle) continue;
    }
    if (destroySmartCover(gs, c, 'shotgun')) n++;
  }
  return n;
}

// ── Rubble occupancy (trigger volume = field circle vs tank centre) ──
/**
 * Per-tank occupancy. Enter: id added. Exit: id removed, and if `canClear` the field is
 * cleared behind the tank (alive=false, occupants emptied, removed from gs.rubble).
 * Dashing tanks pass canClear=false (RUBBLE_DASH_CLEARS open call, default OFF).
 */
export function updateRubbleOccupancy(gs: GameState, id: string, x: number, y: number, canClear: boolean) {
  for (let i = gs.rubble.length - 1; i >= 0; i--) {
    const f = gs.rubble[i];
    if (!f.alive) { gs.rubble.splice(i, 1); continue; }
    const dx = x - f.x, dy = y - f.y;
    const inside = dx * dx + dy * dy <= f.radius * f.radius;
    const k = f.insideIds.indexOf(id);
    if (inside) {
      if (k < 0) f.insideIds.push(id);
    } else if (k >= 0) {
      f.insideIds.splice(k, 1);
      if (canClear) clearRubble(gs, f);
    }
  }
}

/** Dash clears rubble it touches — only used when CONFIG.RUBBLE_DASH_CLEARS is true. */
export function clearRubbleAt(gs: GameState, x: number, y: number): number {
  let n = 0;
  for (let i = gs.rubble.length - 1; i >= 0; i--) {
    const f = gs.rubble[i];
    const dx = x - f.x, dy = y - f.y;
    if (f.alive && dx * dx + dy * dy <= f.radius * f.radius) { clearRubble(gs, f); n++; }
  }
  return n;
}

/** Drop a tank from every field (death / despawn) so no phantom occupant survives. */
export function forgetRubbleOccupant(gs: GameState, id: string) {
  for (const f of gs.rubble) {
    const k = f.insideIds.indexOf(id);
    if (k >= 0) f.insideIds.splice(k, 1);
  }
}
