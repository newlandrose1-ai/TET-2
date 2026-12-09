// ============================================================
// Fixed campaign foundation — Missions 1–5 only
// Pure state contract until a verified campaign/runtime route exists.
// ============================================================

export type CampaignMissionId = 'M1' | 'M2' | 'M3' | 'M4' | 'M5';
export type CampaignMissionMode = 'wave' | 'hunted' | 'king-of-the-hill';
export type CampaignPhase = 'ready' | 'active' | 'complete' | 'failed';

export interface CampaignMissionDefinition {
  id: CampaignMissionId;
  name: string;
  mode: CampaignMissionMode;
  arenaId: string;
  deployment: 'fixed';
  objective: string;
  objectiveTarget: number;
  requiresVertexEntry: boolean;
}

/**
 * The five named deployments are deliberately explicit. Targets are contract
 * defaults for deterministic progression tests, not claimed canon balance.
 */
export const CAMPAIGN_MISSIONS: readonly CampaignMissionDefinition[] = [
  {
    id: 'M1', name: 'Toxic Causeway', mode: 'wave', arenaId: 'toxic-causeway', deployment: 'fixed',
    objective: 'Clear the fixed wave sequence', objectiveTarget: 5, requiresVertexEntry: false,
  },
  {
    id: 'M2', name: 'The Pit', mode: 'hunted', arenaId: 'the-pit', deployment: 'fixed',
    objective: 'Clear the fixed hunted count', objectiveTarget: 8, requiresVertexEntry: false,
  },
  {
    id: 'M3', name: "No Man's Land", mode: 'wave', arenaId: 'no-mans-land', deployment: 'fixed',
    objective: 'Clear the fixed wave sequence', objectiveTarget: 5, requiresVertexEntry: false,
  },
  {
    id: 'M4', name: 'Aircraft Carrier', mode: 'king-of-the-hill', arenaId: 'aircraft-carrier', deployment: 'fixed',
    objective: 'Enter Vertex and complete the fixed hold objective', objectiveTarget: 1, requiresVertexEntry: true,
  },
  {
    id: 'M5', name: 'Super Collider', mode: 'hunted', arenaId: 'super-collider', deployment: 'fixed',
    objective: 'Clear the fixed hunted count', objectiveTarget: 10, requiresVertexEntry: false,
  },
];

export interface CampaignState {
  missionId: CampaignMissionId;
  phase: CampaignPhase;
  progress: number;
  vertexEntered: boolean;
  failureReason: string | null;
}

function definitionFor(id: CampaignMissionId): CampaignMissionDefinition {
  const definition = CAMPAIGN_MISSIONS.find(mission => mission.id === id);
  if (!definition) throw new Error(`Unknown campaign mission: ${id}`);
  return definition;
}

export function getCampaignMission(id: CampaignMissionId): CampaignMissionDefinition {
  return definitionFor(id);
}

export function createCampaignState(missionId: CampaignMissionId = 'M1'): CampaignState {
  definitionFor(missionId);
  return { missionId, phase: 'ready', progress: 0, vertexEntered: false, failureReason: null };
}

export function startCampaignMission(state: CampaignState): CampaignPhase {
  if (state.phase === 'ready') state.phase = 'active';
  return state.phase;
}

/** Record one cleared wave or hunted enemy, depending on the mission mode. */
export function recordCampaignClear(state: CampaignState, count = 1): boolean {
  if (state.phase !== 'active' || count <= 0) return false;
  const mission = definitionFor(state.missionId);
  if (mission.mode === 'king-of-the-hill') return false;
  state.progress = Math.min(mission.objectiveTarget, state.progress + Math.floor(count));
  return true;
}

export function recordVertexEntry(state: CampaignState): boolean {
  if (state.phase !== 'active') return false;
  const mission = definitionFor(state.missionId);
  if (!mission.requiresVertexEntry) return false;
  state.vertexEntered = true;
  return true;
}

/** Complete one fixed hold/capture objective after Vertex entry. */
export function recordKingOfTheHillHold(state: CampaignState): boolean {
  if (state.phase !== 'active') return false;
  const mission = definitionFor(state.missionId);
  if (mission.mode !== 'king-of-the-hill' || !state.vertexEntered) return false;
  state.progress = Math.min(mission.objectiveTarget, state.progress + 1);
  return true;
}

export function failCampaignMission(state: CampaignState, reason: string): boolean {
  if (state.phase !== 'active' || reason.trim().length === 0) return false;
  state.phase = 'failed';
  state.failureReason = reason;
  return true;
}

export function isCampaignMissionComplete(state: CampaignState): boolean {
  const mission = definitionFor(state.missionId);
  return state.phase === 'active'
    && state.progress >= mission.objectiveTarget
    && (!mission.requiresVertexEntry || state.vertexEntered);
}

export function finalizeCampaignMission(state: CampaignState): CampaignPhase {
  if (isCampaignMissionComplete(state)) state.phase = 'complete';
  return state.phase;
}

export function nextCampaignMission(id: CampaignMissionId): CampaignMissionId | null {
  const index = CAMPAIGN_MISSIONS.findIndex(mission => mission.id === id);
  return index >= 0 && index < CAMPAIGN_MISSIONS.length - 1 ? CAMPAIGN_MISSIONS[index + 1].id : null;
}

export function campaignRegistryIssues(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  const arenas = new Set<string>();
  for (const mission of CAMPAIGN_MISSIONS) {
    if (ids.has(mission.id)) issues.push(`duplicate mission id: ${mission.id}`);
    if (arenas.has(mission.arenaId)) issues.push(`duplicate arena id: ${mission.arenaId}`);
    ids.add(mission.id);
    arenas.add(mission.arenaId);
    if (mission.deployment !== 'fixed') issues.push(`${mission.id} is not fixed deployment`);
  }
  if (CAMPAIGN_MISSIONS.length !== 5) issues.push('campaign exceeds or omits the Mission 5 cap');
  return issues;
}
