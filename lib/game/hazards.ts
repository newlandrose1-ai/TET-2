// ============================================================
// Core hazards — MVP/Toxic Causeway contract
// Pure state helpers until authored mission runtime seams exist.
// ============================================================

export interface HazardTuning {
  barrelBlastRadius: number;
  barrelDamage: number;
  barrelChainRadius: number;
  acidRainRadius: number;
  acidRainDamagePerSecond: number;
  acidRainDuration: number;
  acidRainDriftSpeed: number;
  acidRainDriftJitter: number;
}

/** All OPEN hazard values are isolated here for later tuning/review. */
export const CORE_HAZARD_TUNING: HazardTuning = {
  barrelBlastRadius: 120,
  barrelDamage: 40,
  barrelChainRadius: 170,
  acidRainRadius: 90,
  acidRainDamagePerSecond: 12,
  acidRainDuration: 4,
  acidRainDriftSpeed: 35,
  acidRainDriftJitter: 0.65,
};

export const CORE_HAZARD_REVIEW_STATUS = 'NEEDS_REVIEW' as const;

export interface ExplosiveBarrel {
  id: string;
  x: number;
  y: number;
  armed: boolean;
  detonated: boolean;
}

export interface BarrelDetonation {
  barrelId: string;
  x: number;
  y: number;
  radius: number;
  damage: number;
  chainedBarrelIds: string[];
}

export interface AcidRainCell {
  id: string;
  x: number;
  y: number;
  age: number;
  active: boolean;
  phase: number;
}

export interface AcidRainDrift {
  x: number;
  y: number;
  age: number;
  active: boolean;
}

export function createExplosiveBarrel(id: string, x: number, y: number): ExplosiveBarrel {
  return { id, x, y, armed: true, detonated: false };
}

export function detonateBarrel(barrel: ExplosiveBarrel, nearby: readonly ExplosiveBarrel[], tuning = CORE_HAZARD_TUNING): BarrelDetonation | null {
  if (!barrel.armed || barrel.detonated) return null;
  barrel.detonated = true;
  const chainedBarrelIds = nearby
    .filter(other => other.id !== barrel.id && other.armed && !other.detonated)
    .filter(other => Math.hypot(other.x - barrel.x, other.y - barrel.y) <= tuning.barrelChainRadius)
    .map(other => other.id);
  return {
    barrelId: barrel.id,
    x: barrel.x,
    y: barrel.y,
    radius: tuning.barrelBlastRadius,
    damage: tuning.barrelDamage,
    chainedBarrelIds,
  };
}

export function createAcidRainCell(id: string, x: number, y: number, phase = 0): AcidRainCell {
  return { id, x, y, age: 0, active: true, phase };
}

/**
 * Acid rain deliberately drifts with a phase-varying offset rather than a neat
 * straight path. This is deterministic for tests but visually unstable in use.
 */
export function driftAcidRain(cell: AcidRainCell, dt: number, tuning = CORE_HAZARD_TUNING): AcidRainDrift {
  if (!cell.active || dt <= 0) return { x: cell.x, y: cell.y, age: cell.age, active: cell.active };
  cell.age += dt;
  const wobble = Math.sin(cell.phase + cell.age * 2.7) * tuning.acidRainDriftJitter;
  cell.x += (tuning.acidRainDriftSpeed * dt) * (1 + wobble);
  cell.y += (tuning.acidRainDriftSpeed * dt) * Math.cos(cell.phase + cell.age * 1.9) * tuning.acidRainDriftJitter;
  if (cell.age >= tuning.acidRainDuration) cell.active = false;
  return { x: cell.x, y: cell.y, age: cell.age, active: cell.active };
}

export function hazardRegistryIssues(): string[] {
  const issues: string[] = [];
  const values = Object.values(CORE_HAZARD_TUNING);
  if (values.some(value => !Number.isFinite(value) || value < 0)) issues.push('hazard tuning contains invalid values');
  if (CORE_HAZARD_TUNING.barrelChainRadius < CORE_HAZARD_TUNING.barrelBlastRadius) issues.push('barrel chain radius must cover blast radius');
  if (CORE_HAZARD_TUNING.acidRainDuration <= 0) issues.push('acid rain must have a positive duration');
  return issues;
}
