// ============================================================
// P027 balance lab — deterministic calculations from live config
// ============================================================
import { CONFIG, type EnemyType } from './config';

export interface RangeResult {
  distance: number;
  inRange: boolean;
  damage: number;
  shotsToKill: number | null;
}

export interface RoleResult {
  type: EnemyType;
  health: number;
  cannon: RangeResult[];
  shotgun: RangeResult[];
}

export interface BalanceLabReport {
  roles: RoleResult[];
  reload: { emptyToFirstShell: number; emptyToFull: number; magazineSize: number };
  devour: { bloodlustPerShotgunKill: number; killsPerCharge: number; chargesAtCap: number; killsToInitialCap: number };
  readability: { canvasWidth: number; canvasHeight: number; distinctProjectileColors: boolean; hazardColorsPresent: boolean };
}

const CANNON_DISTANCES = [200, 400, 700, 1000] as const;
const SHOTGUN_DISTANCES = [80, 150, 250, 330] as const;
const ROLE_HEALTH: Record<EnemyType, number> = {
  grunt: CONFIG.GRUNT.health,
  swarmer: CONFIG.SWARMER.health,
  lancer: CONFIG.LANCER.health,
  bastion: CONFIG.BASTION.health,
};

function cannonAt(distance: number, health: number): RangeResult {
  const inRange = distance <= CONFIG.CANNON_RANGE;
  const damage = inRange ? CONFIG.CANNON_DAMAGE : 0;
  return { distance, inRange, damage, shotsToKill: inRange ? Math.ceil(health / damage) : null };
}

function shotgunAt(distance: number, health: number): RangeResult {
  const inRange = distance <= CONFIG.SHOTGUN_RANGE;
  const t = inRange && distance > CONFIG.SHOTGUN_CLOSE_RANGE
    ? (distance - CONFIG.SHOTGUN_CLOSE_RANGE) / (CONFIG.SHOTGUN_RANGE - CONFIG.SHOTGUN_CLOSE_RANGE)
    : 0;
  const multiplier = inRange ? 1 - (1 - CONFIG.SHOTGUN_MIN_MULT) * Math.min(1, Math.max(0, t)) : 0;
  const damage = CONFIG.SHOTGUN_DAMAGE * multiplier;
  return { distance, inRange, damage, shotsToKill: inRange ? Math.ceil(health / damage) : null };
}

export function runBalanceLab(): BalanceLabReport {
  const types: EnemyType[] = ['grunt', 'swarmer', 'lancer', 'bastion'];
  const roles = types.map(type => ({
    type,
    health: ROLE_HEALTH[type],
    cannon: CANNON_DISTANCES.map(distance => cannonAt(distance, ROLE_HEALTH[type])),
    shotgun: SHOTGUN_DISTANCES.map(distance => shotgunAt(distance, ROLE_HEALTH[type])),
  }));
  return {
    roles,
    reload: {
      emptyToFirstShell: CONFIG.SHOTGUN_RELOAD_PER_SHELL,
      emptyToFull: CONFIG.SHOTGUN_RELOAD_PER_SHELL * CONFIG.SHOTGUN_SHELLS,
      magazineSize: CONFIG.SHOTGUN_SHELLS,
    },
    devour: {
      bloodlustPerShotgunKill: CONFIG.BLOODLUST_PER_SHOTGUN_KILL,
      killsPerCharge: Math.ceil(CONFIG.BLOODLUST_PER_CHARGE / CONFIG.BLOODLUST_PER_SHOTGUN_KILL),
      chargesAtCap: CONFIG.DEVOUR_CAP,
      killsToInitialCap: Math.ceil(CONFIG.BLOODLUST_PER_CHARGE * CONFIG.DEVOUR_CAP / CONFIG.BLOODLUST_PER_SHOTGUN_KILL),
    },
    readability: {
      canvasWidth: 1920,
      canvasHeight: 1080,
      distinctProjectileColors: CONFIG.CANNON_COLOR !== CONFIG.SHOTGUN_COLOR,
      hazardColorsPresent: CONFIG.ACID_COLOR !== CONFIG.CANNON_COLOR && CONFIG.GULLET_ACID_COLOR !== CONFIG.CANNON_COLOR,
    },
  };
}

export function balanceLabAudit(report = runBalanceLab()): string[] {
  const issues: string[] = [];
  if (report.roles.length !== 4) issues.push('all four verified enemy roles must be represented');
  if (report.reload.emptyToFirstShell <= 0 || report.reload.emptyToFull <= report.reload.emptyToFirstShell) issues.push('reload window must be positive and cumulative');
  if (!report.readability.distinctProjectileColors || !report.readability.hazardColorsPresent) issues.push('projectile and hazard colors must remain distinguishable');
  if (report.devour.chargesAtCap !== CONFIG.DEVOUR_CAP) issues.push('Devour cap must remain tied to config');
  return issues;
}
