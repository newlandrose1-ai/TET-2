// ============================================================
// P028 MVP integration audit — source-of-truth boundary map
// ============================================================

export type IntegrationStatus = 'runtime' | 'pure-contract' | 'deferred';

export interface MvpSystemIntegration {
  id: string;
  status: IntegrationStatus;
  source: string;
  note: string;
}

export const MVP_SYSTEM_INTEGRATIONS: readonly MvpSystemIntegration[] = [
  { id: 'bulwark', status: 'runtime', source: 'lib/game/engine.ts', note: 'Live canvas player, combat, wave, death, victory, and restart loop.' },
  { id: 'smart-cover-grapple-rubble', status: 'runtime', source: 'lib/game/cover.ts; lib/game/engine.ts', note: 'Shared collision, destruction, rubble, grapple, and breach-stun paths are live.' },
  { id: 'devour-chew-separation', status: 'runtime', source: 'lib/game/engine.ts', note: 'Devour and bite/Chew resources remain separate in the live state machine.' },
  { id: 'industrial-presentation', status: 'runtime', source: 'lib/game/renderer.ts; lib/game/audio.ts', note: 'Current renderer and synthesized audio are live canvas presentation systems.' },
  { id: 'wulf-ace-tutorials', status: 'pure-contract', source: 'lib/game/wulf.ts; lib/game/ace.ts; lib/game/*Tutorial.ts', note: 'Contracts and deterministic tutorial foundations exist; no verified runtime rig-selection route exists.' },
  { id: 'missions-1-5', status: 'pure-contract', source: 'lib/game/campaign.ts', note: 'Five fixed mission definitions and progression contract exist; no verified mission-selection route or authored geometry handoff exists.' },
  { id: 'foundry-vertex-units', status: 'pure-contract', source: 'lib/game/vertex.ts; lib/game/ai.ts', note: 'Verified MVP capability contracts exist, but no verified runtime enemy union/spawn route exists beyond the current four live types.' },
  { id: 'hvts', status: 'pure-contract', source: 'lib/game/hvt.ts', note: 'HVT role and encounter contracts are tested without inventing boss or spawn integration.' },
  { id: 'core-hazards', status: 'pure-contract', source: 'lib/game/hazards.ts', note: 'Barrel and acid-rain contracts are tested; no authored runtime mission route was found.' },
  { id: 'target-vertical-hud', status: 'pure-contract', source: 'lib/game/targetVerticalHud.ts', note: 'Event-driven HUD contract is tested; legacy smart-reticle renderer integration remains review-gated.' },
  { id: 'launch-menu', status: 'pure-contract', source: 'lib/game/launchFlow.ts', note: 'Three-second launch and safe menu contract is tested; no verified MenuFX or route architecture exists.' },
  { id: 'balance-lab', status: 'pure-contract', source: 'lib/game/balanceLab.ts; BALANCE_LAB.md', note: 'Config-driven calculations and evidence are available; live tuning awaits browser playtest.' },
  { id: 'save-continuity', status: 'deferred', source: 'app/page.tsx; components/game/game-canvas.tsx', note: 'Only the existing session-local game architecture is verified; no save schema is introduced.' },
] as const;

export function mvpIntegrationAudit(): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const system of MVP_SYSTEM_INTEGRATIONS) {
    if (ids.has(system.id)) issues.push(`duplicate integration id: ${system.id}`);
    ids.add(system.id);
    if (!system.source || !system.note) issues.push(`incomplete integration record: ${system.id}`);
  }
  if (!MVP_SYSTEM_INTEGRATIONS.some(system => system.id === 'bulwark' && system.status === 'runtime')) issues.push('live Bulwark runtime anchor is missing');
  if (!MVP_SYSTEM_INTEGRATIONS.some(system => system.id === 'missions-1-5')) issues.push('Mission 1–5 cap record is missing');
  return issues;
}

export function hasInventedRuntimeRoute(): boolean {
  return MVP_SYSTEM_INTEGRATIONS.some(system => system.source.includes('MenuFX') || system.source.includes('Godot') || system.source.includes('Unity'));
}
