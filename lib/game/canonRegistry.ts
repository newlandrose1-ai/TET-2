// ============================================================
// Tank Eat Tank 2: Hungry — Director canon registry
// Purpose: machine-check the supplied rig and enemy canon boundary.
// Systems touched: rig identity, enemy taxonomy, devour gates, staged audits.
// Date: 2026-12-10
// Status: IN PROGRESS / contract-only; not a runtime spawn or rig-selection route.
// Verification checklist:
// 1. npm test passes the registry checks.
// 2. LOCKED, PROPOSED, and OPEN statuses remain explicit.
// 3. Tier/devour rules reject invalid combinations.
// 4. No registry entry silently claims runtime integration or human playtest.
// ============================================================

export type CanonStatus = 'LOCKED' | 'PROPOSED' | 'OPEN';
export type BuildState = 'EMPTY' | 'IN_PROGRESS' | 'DONE' | 'BLOCKED' | 'VERIFIED';
export type EnemyFaction = 'FOUNDRY' | 'VERTEX';
export type EnemyTier = 1 | 2 | 3;
export type RigId = 'bulwark' | 'wulf' | 'ace';

export interface CanonRigDefinition {
  id: RigId;
  displayName: string;
  role: string;
  loop: string;
  rosterStatus: CanonStatus;
  detailStatus: CanonStatus;
  runtimeStatus: BuildState;
  playtestStatus: BuildState;
}

export interface CanonEnemyDefinition {
  id: string;
  displayName: string;
  faction: EnemyFaction;
  tier: EnemyTier;
  devourable: boolean;
  conceptStatus: CanonStatus;
  behaviorStatus: CanonStatus;
  verificationStatus: BuildState;
  lockedBehavior: readonly string[];
}

export const CANON_RIGS: readonly CanonRigDefinition[] = [
  {
    id: 'bulwark',
    displayName: 'Bulwark',
    role: 'Sword / Shield',
    loop: 'dance > dash > defence',
    rosterStatus: 'LOCKED',
    detailStatus: 'LOCKED',
    runtimeStatus: 'IN_PROGRESS',
    playtestStatus: 'EMPTY',
  },
  {
    id: 'wulf',
    displayName: 'Wulf',
    role: 'Stealth / Momentum',
    loop: 'snipe > detach > CQB',
    rosterStatus: 'LOCKED',
    detailStatus: 'LOCKED',
    runtimeStatus: 'EMPTY',
    playtestStatus: 'EMPTY',
  },
  {
    id: 'ace',
    displayName: 'Ace',
    role: 'Firepower / Control',
    loop: 'suppress > maintain > destroy',
    rosterStatus: 'LOCKED',
    detailStatus: 'LOCKED',
    runtimeStatus: 'EMPTY',
    playtestStatus: 'EMPTY',
  },
] as const;

export const CANON_ENEMIES: readonly CanonEnemyDefinition[] = [
  {
    id: 'aphids', displayName: 'Aphids', faction: 'FOUNDRY', tier: 1, devourable: false,
    conceptStatus: 'LOCKED', behaviorStatus: 'LOCKED', verificationStatus: 'EMPTY',
    lockedBehavior: ['swarm in groups of 3 or more', 'a well-timed dash can wipe a formation', 'do not use Smart Cover'],
  },
  {
    id: 'grunts', displayName: 'Grunts', faction: 'FOUNDRY', tier: 1, devourable: false,
    conceptStatus: 'LOCKED', behaviorStatus: 'LOCKED', verificationStatus: 'EMPTY',
    lockedBehavior: ['standard mini-tank', 'dash-killable', 'group thinking, pack spacing, and coordinated pushes'],
  },
  {
    id: 'brute', displayName: 'Brute', faction: 'FOUNDRY', tier: 2, devourable: true,
    conceptStatus: 'LOCKED', behaviorStatus: 'LOCKED', verificationStatus: 'EMPTY',
    lockedBehavior: ['player-tank size', 'cannon only', 'uses Smart Cover', 'alone or in scattered groups'],
  },
  {
    id: 'demolition-tank', displayName: 'Demolition Tank', faction: 'FOUNDRY', tier: 2, devourable: true,
    conceptStatus: 'LOCKED', behaviorStatus: 'LOCKED', verificationStatus: 'EMPTY',
    lockedBehavior: ['shotgun only', 'advances with cover use and evasive pauses', 'one well-placed cannon shot kills it'],
  },
  {
    id: 'artillery', displayName: 'Artillery', faction: 'FOUNDRY', tier: 2, devourable: true,
    conceptStatus: 'LOCKED', behaviorStatus: 'LOCKED', verificationStatus: 'EMPTY',
    lockedBehavior: ['move / stop / deploy / fire cycle', 'slow, avoidable, high-damage shot', 'after firing, choose to fire again or undeploy'],
  },
  {
    id: 'armoured-brute', displayName: 'Armoured Brute', faction: 'FOUNDRY', tier: 2, devourable: true,
    conceptStatus: 'LOCKED', behaviorStatus: 'LOCKED', verificationStatus: 'EMPTY',
    lockedBehavior: ['slow, heavy armour', 'pressures and destroys player cover', 'fast-firing weak cannon', 'one shotgun blast strips armour without killing', 'devourable at full armour'],
  },
  {
    id: 'drone', displayName: 'Drone', faction: 'VERTEX', tier: 1, devourable: false,
    conceptStatus: 'LOCKED', behaviorStatus: 'LOCKED', verificationStatus: 'EMPTY',
    lockedBehavior: ['flying', 'more sophisticated than Foundry fodder', 'individually weak', 'distracts and occupies', 'cannot be dash-killed'],
  },
  {
    id: 'saw-unit', displayName: 'Saw Unit', faction: 'VERTEX', tier: 1, devourable: false,
    conceptStatus: 'LOCKED', behaviorStatus: 'LOCKED', verificationStatus: 'EMPTY',
    lockedBehavior: ['ground unit with a suspended circular laser saw', 'advances in pairs', 'can split off', 'saw can cut the player'],
  },
  {
    id: 'crescent-laser-tank', displayName: 'Crescent-Laser Tank', faction: 'VERTEX', tier: 2, devourable: true,
    conceptStatus: 'LOCKED', behaviorStatus: 'LOCKED', verificationStatus: 'EMPTY',
    lockedBehavior: ['training-ground analogue of the Vertex boss', 'crescent red lasers', 'low damage to cover and decent damage to player', 'occasionally dodges; infrequent and unreliable'],
  },
  {
    id: 'split-tank', displayName: 'Split Tank', faction: 'VERTEX', tier: 2, devourable: true,
    conceptStatus: 'LOCKED', behaviorStatus: 'LOCKED', verificationStatus: 'EMPTY',
    lockedBehavior: ['chunky futuristic pursuit-vehicle silhouette', 'one large-cannon unit may split into two weaker pursuing halves when damaged', 'splitting is not guaranteed', 'can be destroyed before splitting'],
  },
  {
    id: 'hunter-assassin', displayName: 'Hunter / Assassin', faction: 'VERTEX', tier: 2, devourable: true,
    conceptStatus: 'LOCKED', behaviorStatus: 'LOCKED', verificationStatus: 'EMPTY',
    lockedBehavior: ['uses cover and shadows', 'cautious but may close', 'can grapple toward the player', 'one close-range shotgun blast kills it', 'camouflage is concealment, not true invisibility'],
  },
] as const;

export function canonRegistryIssues(): string[] {
  const issues: string[] = [];
  const rigIds = new Set<string>();
  const enemyIds = new Set<string>();

  for (const rig of CANON_RIGS) {
    if (rigIds.has(rig.id)) issues.push(`duplicate rig id: ${rig.id}`);
    rigIds.add(rig.id);
    if (!rig.displayName || !rig.role || !rig.loop) issues.push(`incomplete rig record: ${rig.id}`);
    if (rig.rosterStatus !== 'LOCKED') issues.push(`playable rig is not locked: ${rig.id}`);
  }

  for (const enemy of CANON_ENEMIES) {
    if (enemyIds.has(enemy.id)) issues.push(`duplicate enemy id: ${enemy.id}`);
    enemyIds.add(enemy.id);
    if (!enemy.displayName || enemy.lockedBehavior.length === 0) issues.push(`incomplete enemy record: ${enemy.id}`);
    if (enemy.tier === 1 && enemy.devourable) issues.push(`tier 1 enemy is devourable: ${enemy.id}`);
    if (enemy.tier === 2 && !enemy.devourable) issues.push(`tier 2 enemy is not devourable: ${enemy.id}`);
    if (enemy.tier === 3 && enemy.devourable) issues.push(`tier 3 enemy is devourable: ${enemy.id}`);
  }

  if (CANON_RIGS.length !== 3) issues.push('playable vertical-slice rig roster is not exactly three rigs');
  if (!CANON_ENEMIES.some(enemy => enemy.id === 'aphids' && enemy.tier === 1)) issues.push('Foundry Aphids are missing');
  if (!CANON_ENEMIES.some(enemy => enemy.id === 'hunter-assassin' && enemy.faction === 'VERTEX')) issues.push('Vertex Hunter / Assassin is missing');
  return issues;
}

export function canonRuntimeClaims(): string[] {
  return [
    'This registry is contract-only until each runtimeStatus changes through an approved implementation stage.',
    'EMPTY and IN_PROGRESS are not DONE or VERIFIED.',
    'Automated registry checks are not human playtest evidence.',
  ];
}
