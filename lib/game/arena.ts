// ============================================================
// Arena layout: acid pools, cover, The Gullet, spawn points
// ============================================================
import { CONFIG } from './config';
import type { AcidPool, CoverBlock, GulletLandmark } from './types';

let _idCounter = 0;
function uid(prefix: string) { return `${prefix}_${_idCounter++}`; }
export function resetIdCounter() { _idCounter = 0; }

// The Gullet: off-centre top-right corner
export function createGullet(): GulletLandmark {
  return {
    cx: CONFIG.ARENA_WIDTH * 0.75,
    cy: CONFIG.ARENA_HEIGHT * 0.25,
    outerRadius: 160,
    innerRadius: 120,
    gapAngle1: 0,           // east opening
    gapAngle2: Math.PI,     // west opening
    gapWidth: 0.5,          // ~29° each side of gap center
  };
}

// Acid pools - positioned to never fully sever a lane
export function createAcidPools(): AcidPool[] {
  return [
    // Central acid band (broken, not continuous)
    { id: uid('acid'), x: 1200, y: 1500, radius: 140 },
    { id: uid('acid'), x: 1600, y: 1400, radius: 100 },
    // Left corridor hazard
    { id: uid('acid'), x: 400, y: 2200, radius: 110 },
    // Right corridor hazard
    { id: uid('acid'), x: 3200, y: 1800, radius: 120 },
    // Near Gullet (inside it)
    { id: uid('acid'), x: CONFIG.ARENA_WIDTH * 0.75, y: CONFIG.ARENA_HEIGHT * 0.25, radius: 70 },
    // Bottom area
    { id: uid('acid'), x: 2400, y: 2600, radius: 90 },
  ];
}

// Solid cover (indestructible, block shots + movement)
export function createSolidCover(): CoverBlock[] {
  return [
    // Central pillars
    { id: uid('solid'), x: 2000, y: 1200, width: 80, height: 80, destructible: false, health: Infinity, maxHealth: Infinity, alive: true },
    { id: uid('solid'), x: 2000, y: 1800, width: 80, height: 80, destructible: false, health: Infinity, maxHealth: Infinity, alive: true },
    // Left wall segment
    { id: uid('solid'), x: 800, y: 1000, width: 120, height: 40, destructible: false, health: Infinity, maxHealth: Infinity, alive: true },
    { id: uid('solid'), x: 800, y: 2000, width: 40, height: 120, destructible: false, health: Infinity, maxHealth: Infinity, alive: true },
    // Right area
    { id: uid('solid'), x: 3400, y: 1200, width: 60, height: 100, destructible: false, health: Infinity, maxHealth: Infinity, alive: true },
    // Bottom corridor narrowing
    { id: uid('solid'), x: 1400, y: 2400, width: 100, height: 50, destructible: false, health: Infinity, maxHealth: Infinity, alive: true },
    { id: uid('solid'), x: 2600, y: 2400, width: 100, height: 50, destructible: false, health: Infinity, maxHealth: Infinity, alive: true },
  ];
}

// Stage 3 Smart Cover — ONE type, two heights. Positions unchanged from Stage 1.
// Low (elongated blocks): blocks hulls, player + enemy cannon fire passes over.
// Tall (square blocks): blocks hulls and cannon. Cannon only chips it cosmetically;
// shotgun destroys both heights, explosives destroy tall.
function smart(x: number, y: number, width: number, height: number): CoverBlock {
  const hp = CONFIG.SMART_COVER_INTEGRITY;
  const kind: 'low' | 'tall' = Math.max(width, height) / Math.min(width, height) >= 1.3 ? 'low' : 'tall';
  return { id: uid('dest'), x, y, width, height, destructible: true, health: hp, maxHealth: hp, alive: true, kind };
}
export function createDestructibleCover(): CoverBlock[] {
  return [
    smart(1000, 1500, 60, 40),
    smart(1800, 800, 50, 50),
    smart(2800, 1600, 70, 35),
    smart(3000, 2200, 55, 55),
    smart(600, 600, 60, 40),
    smart(2200, 2000, 45, 60),
    smart(3600, 600, 50, 50),
    smart(1600, 2600, 60, 40),
  ];
}

// Spawn points (asymmetric edges)
export function getSpawnPoints(): { x: number; y: number }[] {
  const W = CONFIG.ARENA_WIDTH;
  const H = CONFIG.ARENA_HEIGHT;
  const m = 60; // margin from wall
  return [
    { x: m, y: m },           // top-left
    { x: W - m, y: m },       // top-right
    { x: m, y: H - m },       // bottom-left
    { x: W - m, y: H - m },   // bottom-right
    { x: W / 2, y: m },       // top-center
    { x: W / 2, y: H - m },   // bottom-center
    { x: m, y: H / 2 },       // mid-left
    { x: W - m, y: H / 2 },   // mid-right
  ];
}

// Player start position (bottom-centre, drives in from edge)
export function getPlayerStart(): { x: number; y: number } {
  return { x: CONFIG.ARENA_WIDTH / 2, y: CONFIG.ARENA_HEIGHT - 100 };
}
