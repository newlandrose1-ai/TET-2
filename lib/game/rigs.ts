// ============================================================
// Tank Eat Tank 2: Hungry — live rig loadout boundary
// Purpose: provide a typed runtime rig identity and locked starting loadouts.
// Systems touched: game-state initialization, shotgun capacity, rig selection seam.
// Date: 2026-12-10
// Status: IN PROGRESS; Bulwark is live, Wulf/Ace remain partial runtime slices.
// Verification checklist:
// 1. Bulwark starts with the baseline shell capacity.
// 2. Wulf starts with exactly two additional shotgun shells.
// 3. Ace keeps the baseline capacity until its twin-armament pass is wired.
// 4. No rig is marked human-playtested by this module.
// ============================================================

export type RuntimeRigId = 'bulwark' | 'wulf' | 'ace';

export interface RigLoadout {
  id: RuntimeRigId;
  displayName: string;
  shellCapacityBonus: number;
  runtimeStatus: 'live' | 'partial' | 'not-wired';
}

export const RIG_LOADOUTS: readonly RigLoadout[] = [
  { id: 'bulwark', displayName: 'Bulwark', shellCapacityBonus: 0, runtimeStatus: 'live' },
  { id: 'wulf', displayName: 'Wulf', shellCapacityBonus: 2, runtimeStatus: 'partial' },
  { id: 'ace', displayName: 'Ace', shellCapacityBonus: 0, runtimeStatus: 'not-wired' },
] as const;

export function getRigLoadout(id: RuntimeRigId): RigLoadout {
  return RIG_LOADOUTS.find(rig => rig.id === id) ?? RIG_LOADOUTS[0];
}

export function shotgunCapacityForRig(id: RuntimeRigId, baseline: number): number {
  return Math.max(0, baseline) + getRigLoadout(id).shellCapacityBonus;
}

export function rigLoadoutIssues(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const rig of RIG_LOADOUTS) {
    if (ids.has(rig.id)) issues.push(`duplicate runtime rig id: ${rig.id}`);
    ids.add(rig.id);
    if (rig.shellCapacityBonus < 0) issues.push(`negative shell bonus: ${rig.id}`);
  }
  if (shotgunCapacityForRig('wulf', 4) !== 6) issues.push('Wulf shell capacity is not baseline +2');
  return issues;
}
