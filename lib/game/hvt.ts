// ============================================================
// Mission 2–5 HVT foundation — concepts only, not bosses
// Pure encounter contracts until HVT runtime seams are verified.
// ============================================================
import type { EnemyAiState } from './ai';

export type HvtId = 'auger' | 'airship' | 'vertex-hvt' | 'achron';
export type HvtWeapon = 'shotgun-and-dash' | 'rockets' | 'crescent-laser' | 'laser-saw';
export type HvtIntent = 'advance' | 'take-cover' | 'peek-fire' | 'flank' | 'retreat' | 'stunned' | 'dash-dodge' | 'fire-weapon';

export interface HvtDefinition {
  id: HvtId;
  displayName: string;
  armorProfile: 'low' | 'medium' | 'high';
  speedProfile: 'low' | 'medium' | 'high';
  firepowerProfile: 'low' | 'medium' | 'high';
  weapon: HvtWeapon;
  encounterCount: number;
  role: string;
}

/** HVTs consume these existing services; they do not own parallel implementations. */
export const HVT_SHARED_SYSTEMS = {
  aiDecision: 'chooseEnemyAiState',
  coverQueries: 'liveSmartCover / blocksCannonLine / isRigActivelyUsingCover',
} as const;

export const HVT_DEFINITIONS: readonly HvtDefinition[] = [
  {
    id: 'auger', displayName: 'Auger', armorProfile: 'low', speedProfile: 'high', firepowerProfile: 'high',
    weapon: 'shotgun-and-dash', encounterCount: 1, role: 'glass cannon that dodges with a dash',
  },
  {
    id: 'airship', displayName: 'Airship', armorProfile: 'high', speedProfile: 'low', firepowerProfile: 'high',
    weapon: 'rockets', encounterCount: 1, role: 'slow armored rocket-firing blimp',
  },
  {
    id: 'vertex-hvt', displayName: 'Vertex HVT', armorProfile: 'medium', speedProfile: 'high', firepowerProfile: 'high',
    weapon: 'crescent-laser', encounterCount: 1, role: 'upgraded Crescent-Laser Tank',
  },
  {
    id: 'achron', displayName: 'Achron', armorProfile: 'low', speedProfile: 'high', firepowerProfile: 'high',
    weapon: 'laser-saw', encounterCount: 3, role: 'trio of Vertex laser-saw units',
  },
];

export interface HvtEncounterUnit {
  id: string;
  hvtId: HvtId;
  index: number;
  alive: boolean;
  aiState: EnemyAiState;
}

function definitionFor(id: HvtId): HvtDefinition {
  const definition = HVT_DEFINITIONS.find(item => item.id === id);
  if (!definition) throw new Error(`Unknown HVT: ${id}`);
  return definition;
}

export function getHvtDefinition(id: HvtId): HvtDefinition {
  return definitionFor(id);
}

export function createHvtEncounter(id: HvtId): HvtEncounterUnit[] {
  const definition = definitionFor(id);
  return Array.from({ length: definition.encounterCount }, (_, index) => ({
    id: `hvt-${id}-${index + 1}`,
    hvtId: id,
    index,
    alive: true,
    aiState: 'advance' as EnemyAiState,
  }));
}

/**
 * Maps the shared AI result to the HVT's encounter role. Cover, LOS, movement,
 * and firing execution remain owned by the existing engine/cover services.
 */
export function resolveHvtIntent(id: HvtId, sharedAiState: EnemyAiState): HvtIntent {
  const definition = definitionFor(id);
  if (sharedAiState === 'stunned') return 'stunned';
  if (sharedAiState === 'take-cover' || sharedAiState === 'retreat' || sharedAiState === 'flank') return sharedAiState;
  if (id === 'auger' && sharedAiState === 'advance') return 'dash-dodge';
  if (definition.weapon === 'rockets' || definition.weapon === 'crescent-laser' || definition.weapon === 'laser-saw') return 'fire-weapon';
  return 'advance';
}

export function markHvtUnitDefeated(units: HvtEncounterUnit[], unitId: string): boolean {
  const unit = units.find(item => item.id === unitId && item.alive);
  if (!unit) return false;
  unit.alive = false;
  return true;
}

export function hvtEncounterComplete(units: HvtEncounterUnit[]): boolean {
  return units.length > 0 && units.every(unit => !unit.alive);
}

export function hvtRegistryIssues(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const definition of HVT_DEFINITIONS) {
    if (ids.has(definition.id)) issues.push(`duplicate HVT id: ${definition.id}`);
    ids.add(definition.id);
    if (definition.encounterCount < 1) issues.push(`${definition.id} has no encounter units`);
  }
  if (HVT_DEFINITIONS.length !== 4) issues.push('HVT registry must contain exactly four non-boss concepts');
  if (getHvtDefinition('achron').encounterCount !== 3) issues.push('Achron must deploy as a trio');
  return issues;
}
