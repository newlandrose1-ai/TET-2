// ============================================================
// Vertex faction units — locked MVP behavior contracts
// Pure descriptors until verified enemy/runtime seams exist.
// ============================================================

export type VertexUnitId = 'drone' | 'saw-unit' | 'crescent-laser' | 'split-tank' | 'hunter-assassin';
export type VertexWeapon = 'drone-fire' | 'laser-saw' | 'crescent-laser' | 'cannon' | 'shotgun';
export type SplitTrigger = 'paired-contact' | 'conditional-threshold' | 'none';

export interface VertexUnitDefinition {
  id: VertexUnitId;
  displayName: string;
  weapon: VertexWeapon;
  canBeDashKilled: boolean;
  concealed: boolean;
  grappleEnabled: boolean;
  shotgunWeakness: boolean;
  splitTrigger: SplitTrigger;
  pairSize: number;
  coverDamage: boolean;
  playerDamage: boolean;
  notes: string;
}

/**
 * The two OPEN Vertex concepts are intentionally absent: no self-improvement
 * state and no enemy-attack-copying state is represented here.
 */
export const VERTEX_UNITS: readonly VertexUnitDefinition[] = [
  {
    id: 'drone', displayName: 'Drone', weapon: 'drone-fire', canBeDashKilled: false,
    concealed: false, grappleEnabled: false, shotgunWeakness: false, splitTrigger: 'none', pairSize: 1,
    coverDamage: false, playerDamage: true, notes: 'Non-dash-killable support unit',
  },
  {
    id: 'saw-unit', displayName: 'Saw Unit', weapon: 'laser-saw', canBeDashKilled: true,
    concealed: false, grappleEnabled: false, shotgunWeakness: false, splitTrigger: 'paired-contact', pairSize: 2,
    coverDamage: false, playerDamage: true, notes: 'Pair formation with split behavior',
  },
  {
    id: 'crescent-laser', displayName: 'Crescent-Laser Tank', weapon: 'crescent-laser', canBeDashKilled: true,
    concealed: false, grappleEnabled: false, shotgunWeakness: false, splitTrigger: 'none', pairSize: 1,
    coverDamage: true, playerDamage: true, notes: 'Laser profile can damage cover and player',
  },
  {
    id: 'split-tank', displayName: 'Split Tank', weapon: 'cannon', canBeDashKilled: true,
    concealed: false, grappleEnabled: false, shotgunWeakness: false, splitTrigger: 'conditional-threshold', pairSize: 1,
    coverDamage: false, playerDamage: true, notes: 'Splitting is conditional; trigger is not canonized here',
  },
  {
    id: 'hunter-assassin', displayName: 'Hunter/Assassin', weapon: 'shotgun', canBeDashKilled: true,
    concealed: true, grappleEnabled: true, shotgunWeakness: true, splitTrigger: 'none', pairSize: 1,
    coverDamage: false, playerDamage: true, notes: 'Concealment and grapple; intentionally weak to shotgun',
  },
];

export interface VertexUnitState {
  id: string;
  unitType: VertexUnitId;
  alive: boolean;
  splitTriggered: boolean;
  concealed: boolean;
}

function definitionFor(id: VertexUnitId): VertexUnitDefinition {
  const definition = VERTEX_UNITS.find(unit => unit.id === id);
  if (!definition) throw new Error(`Unknown Vertex unit: ${id}`);
  return definition;
}

export function getVertexUnitDefinition(id: VertexUnitId): VertexUnitDefinition {
  return definitionFor(id);
}

export function createVertexUnitState(unitType: VertexUnitId, instance = 1): VertexUnitState {
  const definition = definitionFor(unitType);
  return { id: `vertex-${unitType}-${instance}`, unitType, alive: true, splitTriggered: false, concealed: definition.concealed };
}

export function canVertexUnitBeDashKilled(unitType: VertexUnitId): boolean {
  return definitionFor(unitType).canBeDashKilled;
}

export function triggerSawPairSplit(state: VertexUnitState): boolean {
  if (!state.alive || state.unitType !== 'saw-unit' || state.splitTriggered) return false;
  state.splitTriggered = true;
  return true;
}

/** Split Tank only splits after an explicit approved runtime condition is supplied. */
export function triggerConditionalSplit(state: VertexUnitState, conditionMet: boolean): boolean {
  if (!state.alive || state.unitType !== 'split-tank' || state.splitTriggered || !conditionMet) return false;
  state.splitTriggered = true;
  return true;
}

export function vertexRegistryIssues(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const unit of VERTEX_UNITS) {
    if (ids.has(unit.id)) issues.push(`duplicate Vertex unit: ${unit.id}`);
    ids.add(unit.id);
    if (unit.pairSize < 1) issues.push(`${unit.id} has invalid pair size`);
  }
  if (VERTEX_UNITS.length !== 5) issues.push('Vertex MVP registry must contain exactly five unit concepts');
  if (getVertexUnitDefinition('drone').canBeDashKilled) issues.push('Drone must not be dash-killable');
  if (getVertexUnitDefinition('hunter-assassin').shotgunWeakness !== true) issues.push('Hunter/Assassin shotgun weakness missing');
  return issues;
}
