// ============================================================
// Shared enemy AI decision layer — Stage 4 foundation
// ============================================================
import type { EnemyType } from './config';
import type { Enemy, Vec2 } from './types';

export type EnemyAiState = 'advance' | 'take-cover' | 'peek-fire' | 'flank' | 'retreat' | 'stunned';

export interface EnemyAiCapabilities {
  canTakeCover: boolean;
  canPeekFire: boolean;
  canFlank: boolean;
  canRetreat: boolean;
}

// Only verified repository enemy types are registered here. Foundry archetype
// names absent from config.ts are intentionally not invented in this pass.
export const ENEMY_AI_CAPABILITIES: Record<EnemyType, EnemyAiCapabilities> = {
  grunt: { canTakeCover: true, canPeekFire: true, canFlank: false, canRetreat: true },
  swarmer: { canTakeCover: false, canPeekFire: false, canFlank: true, canRetreat: false },
  lancer: { canTakeCover: false, canPeekFire: true, canFlank: true, canRetreat: true },
  bastion: { canTakeCover: true, canPeekFire: true, canFlank: false, canRetreat: true },
};

export const AI_LOS_INTERVAL = 0.2;
export const AI_LAST_KNOWN_DURATION = 2.5;

export interface EnemyAiContext {
  distanceToPlayer: number;
  playerVisible: boolean;
  coverAvailable: boolean;
  coverDestroyed: boolean;
  inAcid: boolean;
  playerHealthRatio: number;
  fireRange: number;
}

export function updateLastKnownPosition(enemy: Enemy, player: Vec2, visible: boolean, dt: number) {
  if (visible) {
    enemy.lastKnownPosition = { x: player.x, y: player.y };
    enemy.lastKnownTimer = AI_LAST_KNOWN_DURATION;
  } else {
    enemy.lastKnownTimer = Math.max(0, (enemy.lastKnownTimer ?? 0) - dt);
  }
}

export function chooseEnemyAiState(enemy: Enemy, context: EnemyAiContext): EnemyAiState {
  if ((enemy.stunTimer ?? 0) > 0) return 'stunned';

  const caps = ENEMY_AI_CAPABILITIES[enemy.type];
  if (context.inAcid && caps.canRetreat) return 'retreat';
  if (context.coverDestroyed && caps.canTakeCover && context.coverAvailable) return 'take-cover';
  if (context.playerHealthRatio < 0.2 && caps.canRetreat) return 'retreat';
  if (caps.canTakeCover && !context.playerVisible && context.coverAvailable) return 'take-cover';
  if (caps.canPeekFire && context.playerVisible && context.distanceToPlayer <= context.fireRange) return 'peek-fire';
  if (caps.canFlank && context.playerVisible) return 'flank';
  return 'advance';
}

export function aiMoveDirection(enemy: Enemy, player: Vec2): Vec2 {
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const length = Math.hypot(dx, dy) || 1;
  const toward = { x: dx / length, y: dy / length };
  if (enemy.aiState === 'retreat') return { x: -toward.x, y: -toward.y };
  if (enemy.aiState === 'flank') return { x: -toward.y, y: toward.x };
  return toward;
}
