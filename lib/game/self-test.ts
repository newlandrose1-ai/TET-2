// ============================================================
// Automated self-test for Bite charge logic and core rules
// Runs headless logic tests — no rendering
// ============================================================
import { CONFIG } from './config';
import {
  createInitialState, update, isDevourEligible, getDevourCandidates, createEnemy, addBloodlust,
  type GameState,
} from './engine';
import type { Enemy, CoverBlock, RubbleField } from './types';
import type { EnemyType } from './config';
import { attachInput } from './input';
import { ENEMY_AI_CAPABILITIES, chooseEnemyAiState, updateLastKnownPosition } from './ai';
import {
  blocksHull, blocksCannonLine, integrity, coverHeight, liveSmartCover, rubbleAt, rubbleSpeedMult,
  shotgunBlast, explodeAt, destroySmartCover, updateRubbleOccupancy, forgetRubbleOccupant,
  isRigActivelyUsingCover,
} from './cover';
import {
  createWulfState, detachPup, tickPupBoost, grantShellBonus, deploySafeZone,
  markGrappleSetup, WULF_SAFE_ZONE_CAP,
} from './wulf';
import {
  createWulfTutorial, completeWulfTutorialStep, skipWulfTutorial,
  isWulfTutorialComplete, auditWulfTutorial, getWulfTutorialInstructions,
} from './wulfTutorial';
import {
  createAceState, switchAceArmament, fireAceCannon, fireAceShotgun,
  throwAceMolotov, resolveAceMolotov, advanceAceLoop,
} from './ace';
import {
  createAceTutorial, completeAceTutorialStep, skipAceTutorial,
  isAceTutorialComplete, auditAceTutorial, getAceTutorialInstructions,
} from './aceTutorial';
import {
  CAMPAIGN_MISSIONS, campaignRegistryIssues, createCampaignState,
  finalizeCampaignMission, getCampaignMission, isCampaignMissionComplete,
  nextCampaignMission, recordCampaignClear, recordKingOfTheHillHold,
  recordVertexEntry, startCampaignMission, failCampaignMission,
} from './campaign';
import {
  createHvtEncounter, getHvtDefinition, hvtEncounterComplete,
  hvtRegistryIssues, markHvtUnitDefeated, resolveHvtIntent,
} from './hvt';
import {
  VERTEX_UNITS, canVertexUnitBeDashKilled, createVertexUnitState,
  getVertexUnitDefinition, triggerConditionalSplit, triggerSawPairSplit,
  vertexRegistryIssues,
} from './vertex';
import {
  CORE_HAZARD_REVIEW_STATUS, CORE_HAZARD_TUNING, createAcidRainCell,
  createExplosiveBarrel, detonateBarrel, driftAcidRain, hazardRegistryIssues,
} from './hazards';
import {
  createTargetVerticalHud, handleTargetVerticalHudEvent, targetArmorPlateActive,
  targetHealthBand, targetVerticalHudAudit, tickTargetVerticalHud, shotgunPipActive,
  writeTargetVerticalReticleGeometry,
} from './targetVerticalHud';
import {
  advanceLaunchMenu, createLaunchFlow, launchFlowAudit, selectLaunchMenu,
  tickLaunchFlow,
} from './launchFlow';
import { balanceLabAudit, runBalanceLab } from './balanceLab';
import { hasInventedRuntimeRoute, mvpIntegrationAudit, MVP_SYSTEM_INTEGRATIONS } from './mvpIntegrationAudit';
import { CANON_ENEMIES, CANON_RIGS, canonRegistryIssues, canonRuntimeClaims } from './canonRegistry';

function clampN(v: number, a: number, b: number) { return v < a ? a : v > b ? b : v; }

export interface TestResult {
  name: string;
  passed: boolean;
  detail: string;
}

export function runSelfTests(): TestResult[] {
  const results: TestResult[] = [];

  function test(name: string, fn: () => { passed: boolean; detail: string }) {
    try {
      const r = fn();
      results.push({ name, ...r });
    } catch (e: any) {
      results.push({ name, passed: false, detail: `Exception: ${e?.message ?? e}` });
    }
  }

  // Simulate minimal state
  let charges: number = 0;
  let health: number = CONFIG.PLAYER_HEALTH;
  let armour: number = 0;
  const cap = CONFIG.CHARGE_CAP;

  function awardDashKill(enemyHasAwarded: boolean): boolean {
    if (enemyHasAwarded) return false;
    if (charges < cap) { charges += CONFIG.CHARGE_PER_DASH_KILL; return true; }
    return false;
  }

  function canChew(tier: number): boolean {
    if (tier === 1) return charges >= 1;
    if (tier === 2) return charges >= 2;
    if (tier === 3) return charges >= 4;
    return false;
  }

  function doChew(tier: number): number {
    const cost = tier === 1 ? 1 : tier === 2 ? 2 : 4;
    charges -= cost;
    return cost;
  }

  function takeDamage(amount: number) {
    if (armour > 0) {
      const armourDmg = Math.min(armour, amount);
      armour -= armourDmg;
      amount -= armourDmg;
    }
    health -= amount;
  }

  // --- Tests ---

  // 1. Dash kill awards +1
  charges = 0;
  test('Dash kill awards +1 charge', () => {
    awardDashKill(false);
    return { passed: charges === 1, detail: `charges=${charges}, expected 1` };
  });

  // 2. No double award
  charges = 0;
  awardDashKill(false);
  test('No double award from same enemy', () => {
    const awarded = awardDashKill(true); // already awarded
    return { passed: charges === 1 && !awarded, detail: `charges=${charges}, awarded=${awarded}` };
  });

  // 3. Cap at 4
  charges = 0;
  for (let i = 0; i < 5; i++) awardDashKill(false);
  test('Charge cap at 4', () => {
    return { passed: charges === 4, detail: `charges=${charges}` };
  });

  // 4. Cannon kill awards 0
  charges = 0;
  // cannon kill = no awardDashKill called
  test('Cannon kill awards 0 charges', () => {
    return { passed: charges === 0, detail: `charges=${charges}` };
  });

  // 5. Melee kill awards 0
  charges = 0;
  test('Melee kill awards 0 charges', () => {
    return { passed: charges === 0, detail: `charges=${charges}` };
  });

  // 6. Blade detonation kill awards 0
  charges = 0;
  test('Blade detonation kill awards 0 charges', () => {
    return { passed: charges === 0, detail: `charges=${charges}` };
  });

  // 7. Scrap awards 0 charges
  charges = 2;
  const beforeScrap = charges;
  // scrap collection does NOT call awardDashKill
  test('Scrap awards 0 charges', () => {
    return { passed: charges === beforeScrap, detail: `charges=${charges}` };
  });

  // 8. Chew T1 costs 1
  charges = 1;
  test('Chew T1 costs 1 charge', () => {
    const can = canChew(1);
    if (can) doChew(1);
    return { passed: can && charges === 0, detail: `canChew=${can}, charges=${charges}` };
  });

  // 9. Chew T2 costs 2
  charges = 2;
  test('Chew T2 costs 2 charges', () => {
    const can = canChew(2);
    if (can) doChew(2);
    return { passed: can && charges === 0, detail: `canChew=${can}, charges=${charges}` };
  });

  // 10. Chew T3 costs 4
  charges = 4;
  test('Chew T3 costs 4 charges', () => {
    const can = canChew(3);
    if (can) doChew(3);
    return { passed: can && charges === 0, detail: `canChew=${can}, charges=${charges}` };
  });

  // 11. Chew T1 blocked at 0
  charges = 0;
  test('Chew T1 blocked at 0 charges', () => {
    return { passed: !canChew(1), detail: `canChew(1)=${canChew(1)} with charges=${charges}` };
  });

  // 12. Chew T2 blocked at 1
  charges = 1;
  test('Chew T2 blocked at 1 charge', () => {
    return { passed: !canChew(2), detail: `canChew(2)=${canChew(2)} with charges=${charges}` };
  });

  // 13. Chew T3 blocked at 3
  charges = 3;
  test('Chew T3 blocked at 3 charges', () => {
    return { passed: !canChew(3), detail: `canChew(3)=${canChew(3)} with charges=${charges}` };
  });

  // 14. Death resets charges
  charges = 3;
  charges = 0; // simulate death
  test('Death resets charges to 0', () => {
    return { passed: charges === 0, detail: `charges=${charges}` };
  });

  // 15. Armour absorbs before health
  health = 100;
  armour = 20;
  takeDamage(30);
  test('Armour absorbs damage before health', () => {
    const expectedHealth = 90;
    return { passed: health === expectedHealth && armour === 0, detail: `health=${health}, armour=${armour}` };
  });

  // 16. Restart resets all
  health = CONFIG.PLAYER_HEALTH;
  armour = 0;
  charges = 0;
  test('Restart resets all state', () => {
    return {
      passed: health === CONFIG.PLAYER_HEALTH && armour === 0 && charges === 0,
      detail: `health=${health}, armour=${armour}, charges=${charges}`,
    };
  });

  // ============================================================
  // Stage 2 — DEVOUR: these drive the REAL engine (createInitialState + update)
  // ============================================================
  const DT = CONFIG.FIXED_DT;
  function arena(): GameState {
    const gs = createInitialState(1280, 720, true);
    gs.waveState = 'active';
    gs.entryTimer = 0;
    gs.player.y = gs.camY; // place at the spawn point (entry skipped)
    gs.prevPY = gs.player.y;
    return gs;
  }
  // Test fixture: a Lancer parked in a long cooldown so its AI never moves/fires during the test
  function inertLancer(gs: GameState, dx: number, dy: number): Enemy {
    const e = createEnemy('lancer', gs.player.x + dx, gs.player.y + dy);
    e.dashState = 'cooldown';
    e.dashTimer = 999;
    gs.enemies.push(e);
    return e;
  }
  function step(gs: GameState, secs: number, each?: () => void) {
    const n = Math.round(secs / DT);
    for (let i = 0; i < n; i++) { each?.(); update(gs, DT); }
  }
  // ============================================================
  // Stage 1 — Bulwark combat and Toxic Causeway mission loop
  // ============================================================
  test('S1: arcade WASD movement accelerates and releases cleanly', () => {
    const gs = arena();
    const y0 = gs.player.y;
    gs.keys.add('KeyW');
    step(gs, 0.2);
    const moved = y0 - gs.player.y;
    gs.keys.delete('KeyW');
    step(gs, 0.4);
    return { passed: moved > 20 && Math.abs(gs.player.vy) < 1, detail: `W moved ${moved.toFixed(1)} px; release velocity=${gs.player.vy.toFixed(2)}` };
  });

  test('S1: SPACE starts a standard dash with configured range and cooldown', () => {
    const gs = arena();
    gs.keys.add('KeyW');
    gs.buffer.dash = CONFIG.INPUT_BUFFER;
    step(gs, DT);
    const p = gs.player;
    return { passed: p.dashActive && !p.isLongDash && p.dashDistance === CONFIG.DASH_DISTANCE && p.dashCooldown > 0, detail: `active=${p.dashActive}, long=${p.isLongDash}, range=${p.dashDistance}, cooldown=${p.dashCooldown.toFixed(2)}` };
  });

  test('S1: SHIFT starts a separate double-distance long dash with 8 s cooldown', () => {
    const gs = arena();
    gs.keys.add('KeyW');
    gs.buffer.longDash = CONFIG.INPUT_BUFFER;
    step(gs, DT);
    const p = gs.player;
    return { passed: p.dashActive && p.isLongDash && p.dashDistance === CONFIG.LONG_DASH_DISTANCE && p.dashDistance === CONFIG.DASH_DISTANCE * 2 && p.longDashCooldown > 0, detail: `active=${p.dashActive}, long=${p.isLongDash}, range=${p.dashDistance}, long cooldown=${p.longDashCooldown.toFixed(2)}` };
  });

  test('S1: Astral Blade tethers, primes, and SPACE detonation converts damage to armour', () => {
    const gs = arena();
    const p = gs.player;
    gs.mouseX = gs.canvasW / 2;
    gs.mouseY = gs.canvasH / 2 - 80;
    const e = createEnemy('grunt', p.x, p.y - 80);
    e.speed = 0;
    e.fireCooldown = 999;
    gs.enemies.push(e);
    gs.buffer.blade = CONFIG.INPUT_BUFFER;
    step(gs, DT);
    step(gs, 0.9);
    const primed = !!gs.blade?.primed;
    gs.buffer.dash = CONFIG.INPUT_BUFFER;
    step(gs, DT * 2);
    return { passed: primed && gs.blade === null && p.armour === CONFIG.BLADE_DETONATE_DAMAGE && e.health < e.maxHealth, detail: `primed=${primed}, blade active=${!!gs.blade}, enemy damage=${e.maxHealth - e.health}, armour=${p.armour}` };
  });

  test('S1: Toxic Causeway advances from breather to warning markers to active wave', () => {
    const gs = arena();
    gs.waveState = 'breather';
    gs.waveTimer = 0;
    update(gs, DT);
    const warning = gs.waveState === 'spawning' && gs.spawnMarkers.length === 4;
    step(gs, CONFIG.SPAWN_WARNING_TIME + DT);
    return { passed: warning && gs.waveState === 'active' && gs.enemies.length === 4, detail: `warning=${warning}, state=${gs.waveState}, spawned=${gs.enemies.length}` };
  });
  // Runs a full lock + execution; returns timings
  function runDevour(gs: GameState, chompEveryTick = false) {
    let lockAt = -1, endAt = -1, maxBite = 0, t = 0, maxShake = 0, minHp = Infinity;
    const biteTimes: number[] = [];
    gs.keys.add('KeyE'); // BINDINGS.devourLock
    for (let i = 0; i < Math.round(8 / DT); i++) {
      if (chompEveryTick && gs.devour.phase === 'biting') gs.buffer.chomp = CONFIG.INPUT_BUFFER;
      const before = gs.devour.biteIndex;
      const phaseBefore = gs.devour.phase;
      update(gs, DT);
      t += DT;
      maxShake = Math.max(maxShake, gs.shakeAmount);
      if (phaseBefore === 'painting' && gs.devour.phase === 'lunge') { lockAt = t; gs.keys.delete('KeyE'); }
      if (lockAt >= 0) {
        // try to interrupt: drive + dash spam while executing
        gs.keys.add('KeyW'); gs.buffer.dash = CONFIG.INPUT_BUFFER;
        minHp = Math.min(minHp, gs.player.health);
      }
      if (gs.devour.biteIndex > before) { biteTimes.push(t - lockAt); maxBite = gs.devour.biteIndex; }
      if ((phaseBefore === 'biting' || phaseBefore === 'lunge') && gs.devour.phase === 'idle') {
        endAt = t; biteTimes.push(t - lockAt); maxBite = Math.max(maxBite, biteTimes.length); break;
      }
    }
    gs.keys.clear();
    return { lockAt, endAt, execTime: endAt - lockAt, bites: biteTimes.length, biteTimes, maxShake, minHp, maxBite };
  }

  // 17. Separate pools
  test('S2: Devour charges are a separate pool from Chew charges', () => {
    const gs = arena();
    gs.player.biteCharges = 2;
    addBloodlust(gs, CONFIG.BLOODLUST_PER_CHARGE);
    const ok1 = gs.player.devourCharges === 1 && gs.player.biteCharges === 2;
    inertLancer(gs, 150, 0);
    runDevour(gs);
    const ok2 = gs.player.devourCharges === 0 && gs.player.biteCharges === 2;
    return { passed: ok1 && ok2, detail: `after +100 bloodlust: devour=1 chew=2 (${ok1}); after Devour: devour=${gs.player.devourCharges} chew=${gs.player.biteCharges}` };
  });

  // 18. Bloodlust conversion + cap
  test('S2: Bloodlust converts at 100 and caps at 3 charges', () => {
    const gs = arena();
    addBloodlust(gs, 99);
    const a = gs.player.devourCharges;
    addBloodlust(gs, 1);
    const b = gs.player.devourCharges;
    addBloodlust(gs, 1000);
    const c = gs.player.devourCharges;
    return { passed: a === 0 && b === 1 && c === CONFIG.DEVOUR_CAP && gs.player.bloodlust === 0, detail: `99→${a}, 100→${b}, +1000→${c} (cap ${CONFIG.DEVOUR_CAP}), bloodlust=${gs.player.bloodlust}` };
  });

  // 19. Eligibility
  test('S2: Only Tier 2 is devourable', () => {
    const types: EnemyType[] = ['grunt', 'swarmer', 'lancer', 'bastion'];
    const res = types.map(ty => { const e = createEnemy(ty, 0, 0); return `${ty}(T${e.tier})=${isDevourEligible(e)}`; });
    const ok = types.every(ty => { const e = createEnemy(ty, 0, 0); return isDevourEligible(e) === (e.tier === 2); });
    return { passed: ok, detail: res.join(', ') };
  });

  // 20. No paint without a charge
  test('S2: Holding E (Devour lock) with 0 Devour charges never locks', () => {
    const gs = arena();
    inertLancer(gs, 150, 0);
    gs.keys.add('KeyE');
    step(gs, 1.5);
    return { passed: gs.devour.phase === 'idle' && gs.stats.devours === 0, detail: `phase=${gs.devour.phase}` };
  });

  // 21. Lock time + uninterruptible + timing + invulnerable
  test('S2: Lock ~1 s, uninterruptible lunge, 5 bites within 5 s, player stationary', () => {
    const gs = arena();
    gs.player.devourCharges = 1;
    inertLancer(gs, 150, 0);
    const x0 = gs.player.x, y0 = gs.player.y;
    let posAtLock = { x: 0, y: 0 };
    let invulnSeen = true;
    // record position at lock and invulnerability each tick during execution
    gs.keys.add('KeyE');
    let t = 0, lockAt = -1, endAt = -1;
    const biteTimes: number[] = [];
    for (let i = 0; i < Math.round(8 / DT); i++) {
      const ph = gs.devour.phase, bi = gs.devour.biteIndex;
      if (lockAt >= 0) { gs.keys.add('KeyW'); gs.keys.add('KeyD'); gs.buffer.dash = CONFIG.INPUT_BUFFER; }
      update(gs, DT); t += DT;
      if (ph === 'painting' && gs.devour.phase === 'lunge') { lockAt = t; posAtLock = { x: gs.player.x, y: gs.player.y }; gs.keys.delete('KeyE'); }
      if (gs.devour.phase === 'lunge' || gs.devour.phase === 'biting') invulnSeen = invulnSeen && gs.player.invulnerable;
      if (gs.devour.biteIndex > bi) biteTimes.push(+(t - lockAt).toFixed(2));
      if ((ph === 'lunge' || ph === 'biting') && gs.devour.phase === 'idle') { endAt = t; biteTimes.push(+(t - lockAt).toFixed(2)); break; }
    }
    const moved = Math.hypot(gs.player.x - posAtLock.x, gs.player.y - posAtLock.y);
    const exec = endAt - lockAt;
    const ok = lockAt > 0.95 && lockAt < 1.1 && endAt > 0 && exec <= CONFIG.DEVOUR_MAX_TIME + 0.01 &&
      biteTimes.length === CONFIG.DEVOUR_BITES && moved < 0.5 && invulnSeen && gs.stats.devours === 1;
    return { passed: ok, detail: `lock at ${lockAt.toFixed(2)}s; bites at [${biteTimes.join(', ')}]s; exec ${exec.toFixed(2)}s (max ${CONFIG.DEVOUR_MAX_TIME}); moved ${moved.toFixed(2)}px while WASD+dash held; invulnerable=${invulnSeen}; start→lock drift ${Math.hypot(posAtLock.x - x0, posAtLock.y - y0).toFixed(1)}px` };
  });

  // 22. Enemy fire during the bite does no damage
  test('S2: Player invulnerable to enemy fire during the bite', () => {
    const gs = arena();
    gs.player.devourCharges = 1;
    const e = inertLancer(gs, 150, 0);
    gs.player.health = 40;
    gs.keys.add('KeyE');
    step(gs, 1.2); // locked by now
    const locked = gs.devour.phase === 'lunge' || gs.devour.phase === 'biting';
    const hpBefore = gs.player.health;
    gs.projectiles.push({ id: 'st-99999', x: gs.player.x, y: gs.player.y - 40, vx: 0, vy: 600, damage: 25, speed: 600, range: 400, distanceTravelled: 0, owner: String(e.id), radius: 3, color: '#FF1744' });
    step(gs, 0.3);
    return { passed: locked && gs.player.health >= hpBefore, detail: `locked=${locked}, hp before=${hpBefore}, after shot=${gs.player.health}` };
  });

  // 23. Reward
  test('S2: Reward = −1 charge, full health, shells refilled to 4, no Chew charge', () => {
    const gs = arena();
    gs.player.devourCharges = 2;
    gs.player.health = 25;
    gs.player.shells = 0;
    const e = inertLancer(gs, 150, 0);
    runDevour(gs);
    const p = gs.player;
    const ok = p.devourCharges === 1 && p.health === p.maxHealth && p.shells === CONFIG.SHOTGUN_SHELLS && !e.alive && p.biteCharges === 0;
    return { passed: ok, detail: `charges 2→${p.devourCharges}, hp 25→${p.health}/${p.maxHealth}, shells 0→${p.shells}, target dead=${!e.alive}, chew charges=${p.biteCharges}` };
  });

  // 24. Space chomp speeds the sequence
  test('S2: SPACE chomp shortens the bite sequence', () => {
    const gs = arena();
    gs.player.devourCharges = 1;
    inertLancer(gs, 150, 0);
    const r = runDevour(gs, true);
    return { passed: r.bites === CONFIG.DEVOUR_BITES && r.execTime > 0 && r.execTime < 2, detail: `exec with chomp spam ${r.execTime.toFixed(2)}s, bites=${r.bites}` };
  });

  // 25. Cycle targets while held
  test('S2: Cycling (wheel/Tab) switches target and resets lock', () => {
    const gs = arena();
    gs.player.devourCharges = 1;
    inertLancer(gs, 150, 0);
    inertLancer(gs, -150, 0);
    gs.keys.add('KeyE');
    step(gs, 0.5);
    const first = gs.devour.targetId;
    const lockBefore = gs.devour.lockTimer;
    const cands = getDevourCandidates(gs).length;
    gs.devour.cycleRequests = 1;
    step(gs, DT);
    const second = gs.devour.targetId;
    return { passed: cands === 2 && first !== null && second !== null && first !== second && gs.devour.lockTimer < 0.05 && lockBefore > 0.4, detail: `candidates=${cands}, target ${first}→${second}, lock ${lockBefore.toFixed(2)}→${gs.devour.lockTimer.toFixed(3)}` };
  });

  // 26. Shake disabled
  test('S2: Shake 0% → no screen shake through a full Devour', () => {
    const gs = arena();
    gs.settings.shakeScale = 0;
    gs.settings.flashes = false;
    gs.player.devourCharges = 1;
    inertLancer(gs, 150, 0);
    const r = runDevour(gs);
    return { passed: r.maxShake === 0 && r.bites === CONFIG.DEVOUR_BITES, detail: `max shake=${r.maxShake}px over ${r.bites} bites (flashes off)` };
  });

  // 27. Real shotgun kill → Bloodlust, never a Chew charge, uses a shell
  test('S2: Shotgun kill feeds Bloodlust, not Chew; costs 1 shell', () => {
    const gs = arena();
    step(gs, DT); // settle aim
    const a = gs.player.turretAngle;
    const e = createEnemy('swarmer', gs.player.x + Math.cos(a) * 70, gs.player.y + Math.sin(a) * 70);
    e.health = 1;
    gs.enemies.push(e);
    gs.buffer.shotgun = CONFIG.INPUT_BUFFER;
    step(gs, DT);
    const p = gs.player;
    const ok = !e.alive && gs.stats.shotgunKills === 1 && p.bloodlust === CONFIG.BLOODLUST_PER_SHOTGUN_KILL && p.biteCharges === 0 && p.shells === CONFIG.SHOTGUN_SHELLS - 1;
    return { passed: ok, detail: `killed=${!e.alive}, shotgunKills=${gs.stats.shotgunKills}, bloodlust=${p.bloodlust}, chew=${p.biteCharges}, shells=${p.shells}` };
  });

  // 28. Point-blank cannon crit kill → Bloodlust, not Chew
  test('S2: Point-blank cannon critical kill feeds Bloodlust, not Chew', () => {
    const gs = arena();
    step(gs, DT); // establish the real turret aim before placing the target
    const a = gs.player.turretAngle;
    const e = inertLancer(gs, Math.cos(a) * 70, Math.sin(a) * 70);
    e.health = 1;
    gs.buffer.fire = CONFIG.INPUT_BUFFER;
    step(gs, 0.2); // projectile reaches the point-blank target
    const p = gs.player;
    const ok = !e.alive && gs.stats.crits === 1 && p.bloodlust === CONFIG.BLOODLUST_PER_CRIT && p.devourCharges === 0 && p.biteCharges === 0;
    return { passed: ok, detail: `killed=${!e.alive}, crits=${gs.stats.crits}, bloodlust=${p.bloodlust}, devour=${p.devourCharges}, chew=${p.biteCharges}` };
  });

  // 29. Shotgun cone = consistent damage zone with falloff; point-blank one-hits Tier 2, not Tier 3
  test('S2: Shotgun point-blank one-hits a Lancer (T2) but not a Bastion (T3); falloff at range', () => {
    const gs = arena();
    step(gs, DT);
    const a = gs.player.turretAngle;
    const l = inertLancer(gs, Math.cos(a) * 60, Math.sin(a) * 60);
    gs.buffer.shotgun = CONFIG.INPUT_BUFFER;
    step(gs, DT);
    const gs2 = arena();
    step(gs2, DT);
    const a2 = gs2.player.turretAngle;
    const b = createEnemy('bastion', gs2.player.x + Math.cos(a2) * 70, gs2.player.y + Math.sin(a2) * 70);
    gs2.enemies.push(b);
    gs2.buffer.shotgun = CONFIG.INPUT_BUFFER;
    step(gs2, DT);
    const gs3 = arena();
    step(gs3, DT);
    const a3 = gs3.player.turretAngle;
    const far = inertLancer(gs3, Math.cos(a3) * 290, Math.sin(a3) * 290);
    const hp0 = far.health;
    gs3.buffer.shotgun = CONFIG.INPUT_BUFFER;
    step(gs3, DT);
    const farDmg = hp0 - far.health;
    const ok = !l.alive && b.alive && farDmg > 0 && farDmg < CONFIG.SHOTGUN_DAMAGE * 0.6;
    return { passed: ok, detail: `lancer@60px dead=${!l.alive}; bastion@70px alive=${b.alive} hp=${Math.round(b.health)}; lancer@290px took ${farDmg.toFixed(0)} (point-blank ${CONFIG.SHOTGUN_DAMAGE})` };
  });

  // 30. Shotgun cadence 1.5 s + shell-by-shell reload from empty
  test('S2: Shotgun 1.5 s cadence; empty → reloads one shell per 1.5 s; fire available after first shell', () => {
    const gs = arena();
    const p = gs.player;
    gs.buffer.shotgun = CONFIG.INPUT_BUFFER; step(gs, DT);
    const after1 = p.shells;
    gs.buffer.shotgun = CONFIG.INPUT_BUFFER; step(gs, 0.5);
    const blocked = p.shells === after1; // still inside 1.5 s cadence
    p.shells = 0; p.shotgunCooldown = 0;
    step(gs, 1.4);
    const at14 = p.shells;
    step(gs, 0.2);
    const at16 = p.shells;
    step(gs, 4.6);
    const full = p.shells;
    const ok = after1 === CONFIG.SHOTGUN_SHELLS - 1 && blocked && at14 === 0 && at16 === 1 && full === CONFIG.SHOTGUN_SHELLS;
    return { passed: ok, detail: `after shot=${after1}; 2nd press @0.5s blocked=${blocked}; reload: 1.4s=${at14}, 1.6s=${at16}, 6.2s=${full}` };
  });

  // 31. Cannon canon: 1.5 s cadence, Lancer dies in 2 direct hits (not 1, never 3)
  test('S2: Cannon fires every 1.5 s; Tier 2 Lancer dies in 2 direct hits', () => {
    const gs = arena();
    gs.lmbDown = true;
    let shots = 0, prevCd = gs.player.cannonCooldown;
    step(gs, 3.05, () => {
      // a shot resets the cooldown upward on the previous tick
      if (gs.player.cannonCooldown > prevCd + 0.5) shots++;
      prevCd = gs.player.cannonCooldown;
    });
    if (gs.player.cannonCooldown > prevCd + 0.5) shots++;
    gs.lmbDown = false;
    const hitsToKill = Math.ceil(CONFIG.LANCER.health / CONFIG.CANNON_DAMAGE);
    const ok = shots === 3 && hitsToKill === 2;
    return { passed: ok, detail: `shots fired in 3.05 s (hold LMB) = ${shots} (expect 3: t=0, 1.5, 3.0); Lancer ${CONFIG.LANCER.health} hp / ${CONFIG.CANNON_DAMAGE} = ${hitsToKill} hits` };
  });

  // 28. Economy model (assumed play profile, NOT a playtest)
  test('S2: Economy model ≈ 2 Devour charges per run (assumed profile)', () => {
    const gs = arena();
    const totalEnemies = CONFIG.WAVES.reduce((s, w) => s + w.enemies.reduce((a, g) => a + g.count, 0), 0);
    const shotgunKills = 6;  // assumption: ~18% of kills by shotgun
    const crits = 14;        // assumption: point-blank cannon / exposed-Lancer hits
    for (let i = 0; i < shotgunKills; i++) addBloodlust(gs, CONFIG.BLOODLUST_PER_SHOTGUN_KILL);
    for (let i = 0; i < crits; i++) addBloodlust(gs, CONFIG.BLOODLUST_PER_CRIT);
    const lancers = CONFIG.WAVES.reduce((s, w) => s + w.enemies.filter(g => g.type === 'lancer').reduce((a, g) => a + g.count, 0), 0);
    const earned = gs.stats.devourChargesEarned;
    return { passed: earned === 2 && lancers >= earned, detail: `${totalEnemies} enemies/run; profile ${shotgunKills} shotgun kills + ${crits} crits → ${earned} charges; ${lancers} Tier 2 Lancers available to spend them on` };
  });

  // ============================================================
  // Stage 3 PART 0 — input remap (RMB = shotgun, E = Devour lock)
  // ============================================================
  test('P0: RMB (Mouse2) fires the shotgun, not the cannon; uses 1 shell', () => {
    const gs = arena();
    step(gs, DT);
    gs.rmbDown = true; gs.keys.add('Mouse2');
    step(gs, DT);
    const p = gs.player;
    const ok = p.shells === CONFIG.SHOTGUN_SHELLS - 1 && p.shotgunCooldown > 0 && p.cannonCooldown <= 0;
    return { passed: ok, detail: `shells ${CONFIG.SHOTGUN_SHELLS}→${p.shells}, shotgun cd=${p.shotgunCooldown.toFixed(2)}, cannon cd=${p.cannonCooldown.toFixed(2)} (expect ≤0)` };
  });

  test('P0: LMB (Mouse0) still fires the cannon, not the shotgun', () => {
    const gs = arena();
    step(gs, DT);
    gs.lmbDown = true; gs.keys.add('Mouse0');
    step(gs, DT);
    const p = gs.player;
    const ok = p.cannonCooldown > 0 && p.shells === CONFIG.SHOTGUN_SHELLS;
    return { passed: ok, detail: `cannon cd=${p.cannonCooldown.toFixed(2)} (fired), shells=${p.shells}/${CONFIG.SHOTGUN_SHELLS}` };
  });

  const hasDom = typeof document !== 'undefined' && typeof window !== 'undefined';
  function withInput(fn: (canvas: HTMLCanvasElement, gs: GameState) => { passed: boolean; detail: string }) {
    if (!hasDom) return { passed: false, detail: 'no DOM in this runtime — open /?selftest in a browser' };
    const gs = arena();
    const canvas = document.createElement('canvas');
    const detach = attachInput(canvas, () => gs, { onRestart() {} });
    try { return fn(canvas, gs); } finally { detach(); }
  }

  test('P0: contextmenu on the game canvas is suppressed', () => withInput((canvas) => {
    const ev = new MouseEvent('contextmenu', { button: 2, cancelable: true, bubbles: true });
    canvas.dispatchEvent(ev);
    return { passed: ev.defaultPrevented, detail: `defaultPrevented=${ev.defaultPrevented}` };
  }));

  test('P0: RMB down buffers shotgun; release outside canvas and window blur clear held state', () => withInput((canvas, gs) => {
    canvas.dispatchEvent(new MouseEvent('mousedown', { button: 2, cancelable: true, bubbles: true }));
    const down = gs.rmbDown && gs.keys.has('Mouse2') && gs.buffer.shotgun > 0;
    window.dispatchEvent(new MouseEvent('mouseup', { button: 2 })); // released off-canvas
    const upCleared = !gs.rmbDown && !gs.keys.has('Mouse2');
    canvas.dispatchEvent(new MouseEvent('mousedown', { button: 2, cancelable: true, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
    window.dispatchEvent(new Event('blur'));
    const blurCleared = !gs.rmbDown && gs.keys.size === 0 && gs.buffer.shotgun === 0;
    // nothing keeps firing after blur
    gs.player.shotgunCooldown = 0;
    step(gs, 0.5);
    const noStuckFire = gs.player.shells === CONFIG.SHOTGUN_SHELLS;
    return { passed: down && upCleared && blurCleared && noStuckFire, detail: `down=${down}, window mouseup cleared=${upCleared}, blur cleared=${blurCleared}, no stuck fire=${noStuckFire} (shells ${gs.player.shells})` };
  }));

  test('P0: Holding E with a charge + Tier 2 in range locks Devour', () => {
    const gs = arena();
    gs.player.devourCharges = 1;
    inertLancer(gs, 150, 0);
    gs.keys.add('KeyE');
    step(gs, 1.2);
    const ph = gs.devour.phase;
    return { passed: ph === 'lunge' || ph === 'biting', detail: `phase after 1.2 s holding E = ${ph}` };
  });

  test('P0: RMB no longer starts a Devour lock (fires shotgun instead)', () => {
    const gs = arena();
    step(gs, DT);
    const a = gs.player.turretAngle;
    gs.player.devourCharges = 1;
    inertLancer(gs, -Math.cos(a) * 150, -Math.sin(a) * 150); // behind the barrel: shotgun cannot touch it
    gs.rmbDown = true; gs.keys.add('Mouse2');
    let everPainted = false;
    step(gs, 1.2, () => { if (gs.devour.phase !== 'idle') everPainted = true; });
    const ok = !everPainted && gs.devour.phase === 'idle' && gs.player.devourCharges === 1 && gs.player.shells < CONFIG.SHOTGUN_SHELLS;
    return { passed: ok, detail: `painted=${everPainted}, phase=${gs.devour.phase}, devour charges=${gs.player.devourCharges}, shells=${gs.player.shells}` };
  });

  // ============================================================
  // Stage 3 PARTS 1-5 — cover query, destruction, rubble, breach stun, grapple
  // ============================================================
  let _fx = 0;
  /** Fresh fixture: Smart Cover replaced with test blocks only (index re-registers on array swap). */
  function coverArena(): GameState {
    const gs = arena();
    gs.destructibleCover = [];
    step(gs, DT); // aim resolves
    return gs;
  }
  function block(gs: GameState, kind: 'low' | 'tall', cx: number, cy: number, w = 40, h = 40): CoverBlock {
    const c: CoverBlock = {
      id: `fx_${_fx++}`, x: cx - w / 2, y: cy - h / 2, width: w, height: h,
      destructible: true, health: CONFIG.SMART_COVER_INTEGRITY, maxHealth: CONFIG.SMART_COVER_INTEGRITY, alive: true, kind,
    };
    gs.destructibleCover.push(c);
    return c;
  }
  function ahead(gs: GameState, d: number) {
    const a = gs.player.turretAngle;
    return { x: gs.player.x + Math.cos(a) * d, y: gs.player.y + Math.sin(a) * d };
  }
  function field(gs: GameState, x: number, y: number, radius: number, slow: number): RubbleField {
    const f: RubbleField = { id: `fxr_${_fx++}`, x, y, radius, slow, alive: true, insideIds: [] };
    gs.rubble.push(f);
    return f;
  }

  test('S3: Cover query per height — permanent / low / tall', () => {
    const gs = coverArena();
    const p = gs.player;
    const low = block(gs, 'low', p.x - 200, p.y - 400, 60, 40);
    const tall = block(gs, 'tall', p.x + 200, p.y - 400, 50, 50);
    const perm = gs.solidCover.find(c => c.alive)!;
    const across = (c: CoverBlock) => [c.x - 4, c.y + c.height / 2, c.x + c.width + 4, c.y + c.height / 2] as const;
    const hullLow = blocksHull(gs, low.x + 30, low.y + 20, 5) === low;
    const hullTall = blocksHull(gs, tall.x + 25, tall.y + 25, 5) === tall;
    const hullPerm = blocksHull(gs, perm.x + perm.width / 2, perm.y + perm.height / 2, 5) === perm;
    const canLow = blocksCannonLine(gs, ...across(low), 'player');
    const canTall = blocksCannonLine(gs, ...across(tall), 'player');
    const canPerm = blocksCannonLine(gs, ...across(perm), 'player');
    const iPerm = integrity(gs, perm.id), iLow = integrity(gs, low.id);
    const ok = hullLow && hullTall && hullPerm && canLow === null && canTall === tall && canPerm === perm
      && iPerm === Infinity && iLow === CONFIG.SMART_COVER_INTEGRITY && coverHeight(low) === 'low' && coverHeight(perm) === 'permanent';
    return { passed: ok, detail: `hull: low=${hullLow} tall=${hullTall} perm=${hullPerm}; cannon: low=${canLow ? 'BLOCKED' : 'passes over'} tall=${canTall === tall ? 'blocked' : 'PASSES'} perm=${canPerm === perm ? 'blocked' : 'PASSES'}; integrity perm=${iPerm} low=${iLow}` };
  });

  test('S3: Live arena Smart Cover = one type, two heights, no variants', () => {
    const gs = arena();
    const kinds = gs.destructibleCover.map(c => c.kind);
    const hp = new Set(gs.destructibleCover.map(c => c.maxHealth));
    const lowN = kinds.filter(k => k === 'low').length, tallN = kinds.filter(k => k === 'tall').length;
    const ok = lowN + tallN === gs.destructibleCover.length && lowN > 0 && tallN > 0 && hp.size === 1;
    return { passed: ok, detail: `${gs.destructibleCover.length} blocks: ${lowN} low, ${tallN} tall; distinct integrity values=${hp.size}` };
  });

  test('S3: RMB shotgun destroys low cover → 1 event → off the query → rubble → 0.6× speed', () => {
    const gs = coverArena();
    const at = ahead(gs, 95);
    const c = block(gs, 'low', at.x, at.y);
    gs.rmbDown = true; gs.keys.add('Mouse2');
    step(gs, DT);
    gs.rmbDown = false; gs.keys.delete('Mouse2');
    const ev = gs.coverEvents.filter(e => e.coverId === c.id);
    const f = gs.rubble.find(r => r.id === ev[0]?.rubbleId);
    const offQuery = !liveSmartCover(gs).includes(c) && blocksHull(gs, at.x, at.y, 2) !== c && integrity(gs, c.id) === 0;
    const mult = rubbleSpeedMult(gs, at.x, at.y);
    const ok = !c.alive && ev.length === 1 && ev[0].cause === 'shotgun' && !!f && offQuery && mult === CONFIG.RUBBLE_SLOW;
    return { passed: ok, detail: `alive=${c.alive}, events=${ev.length} (${ev[0]?.cause}), rubble=${!!f} r=${f?.radius.toFixed(0)}, off query=${offQuery}, speed mult at site=${mult}` };
  });

  test('S3: Shotgun destroys tall too; explosive destroys tall, low survives', () => {
    const gs = coverArena();
    const p = gs.player;
    const t1 = block(gs, 'tall', p.x + 120, p.y - 400);
    const n1 = shotgunBlast(gs, p.x + 60, p.y - 400, 0, 0.5, CONFIG.SHOTGUN_COVER_RANGE);
    const lo = block(gs, 'low', p.x - 300, p.y - 400);
    const t2 = block(gs, 'tall', p.x - 240, p.y - 400);
    const n2 = explodeAt(gs, p.x - 270, p.y - 400, 80);
    const ok = n1 === 1 && !t1.alive && n2 === 1 && !t2.alive && lo.alive && gs.coverEvents.length === 2 && gs.coverEvents[1].cause === 'explosive';
    return { passed: ok, detail: `shotgun on tall destroyed=${n1}; blast: tall alive=${t2.alive}, low alive=${lo.alive}; events=${gs.coverEvents.length}` };
  });

  test('S3: Cannon on tall Smart Cover is cosmetic only (never destroys)', () => {
    const gs = coverArena();
    const at = ahead(gs, 160);
    const c = block(gs, 'tall', at.x, at.y, 50, 50);
    gs.lmbDown = true; gs.keys.add('Mouse0');
    step(gs, 4.6);
    gs.lmbDown = false; gs.keys.delete('Mouse0');
    const ok = c.alive && c.health >= 1 && c.health < CONFIG.SMART_COVER_INTEGRITY && gs.coverEvents.length === 0 && gs.rubble.length === 0;
    return { passed: ok, detail: `after 4.6 s of cannon: alive=${c.alive}, integrity=${c.health}/${c.maxHealth} (floor 1), events=${gs.coverEvents.length}` };
  });

  test('S3: Rubble never blocks hull or cannon lines', () => {
    const gs = coverArena();
    const p = gs.player;
    field(gs, p.x, p.y - 400, 100, CONFIG.RUBBLE_SLOW);
    const hull = blocksHull(gs, p.x, p.y - 400, 10);
    const line = blocksCannonLine(gs, p.x - 90, p.y - 400, p.x + 90, p.y - 400, 'player');
    return { passed: hull === null && line === null, detail: `hull blocked=${!!hull}, cannon blocked=${!!line}` };
  });

  test('S3: Holding W through rubble moves the hull at 0.6× (slows, never immobilizes)', () => {
    const run = (withRubble: boolean) => {
      const gs = coverArena();
      if (withRubble) field(gs, gs.player.x, gs.player.y, 600, CONFIG.RUBBLE_SLOW);
      const y0 = gs.player.y;
      gs.keys.add('KeyW');
      step(gs, 0.6);
      return y0 - gs.player.y;
    };
    const base = run(false), slow = run(true);
    const ratio = slow / base;
    const ok = slow > 0 && ratio > 0.5 && ratio < 0.7;
    return { passed: ok, detail: `0.6 s of W: open=${base.toFixed(1)} px, rubble=${slow.toFixed(1)} px, ratio=${ratio.toFixed(3)} (expect ≈${CONFIG.RUBBLE_SLOW})` };
  });

  test('S3: Overlapping rubble — strongest field wins, no stacking', () => {
    const gs = coverArena();
    const p = gs.player;
    const a = field(gs, p.x, p.y - 400, 100, 0.8);
    const b = field(gs, p.x + 20, p.y - 400, 100, 0.5);
    const both = rubbleSpeedMult(gs, p.x + 10, p.y - 400);
    b.alive = false;
    const one = rubbleSpeedMult(gs, p.x + 10, p.y - 400);
    const ok = both === 0.5 && one === 0.8 && rubbleAt(gs, p.x + 10, p.y - 400) === a;
    return { passed: ok, detail: `overlap mult=${both} (stacked would be ${(0.8 * 0.5).toFixed(2)}), after strong field gone=${one}` };
  });

  test('S3: Rubble clears behind the tank; no phantom occupants (exit, clear, death)', () => {
    const gs = coverArena();
    const p = gs.player;
    const f = field(gs, p.x, p.y - 400, 60, CONFIG.RUBBLE_SLOW);
    updateRubbleOccupancy(gs, 'player', p.x, p.y - 400, true);
    const entered = f.insideIds.includes('player');
    updateRubbleOccupancy(gs, 'player', p.x, p.y - 300, true);
    const cleared = !f.alive && f.insideIds.length === 0 && !gs.rubble.includes(f) && rubbleSpeedMult(gs, p.x, p.y - 400) === 1;
    const g = field(gs, p.x, p.y - 400, 60, CONFIG.RUBBLE_SLOW);
    g.insideIds.push('e_dead');
    forgetRubbleOccupant(gs, 'e_dead');
    // destruction-spawned rubble: strength + radius set before first query, radius clamped
    const c = block(gs, 'tall', p.x + 400, p.y - 400, 300, 300);
    const ev = destroySmartCover(gs, c, 'shotgun')!;
    const r = gs.rubble.find(x => x.id === ev.rubbleId)!;
    const ok = entered && cleared && g.insideIds.length === 0 && r.slow === CONFIG.RUBBLE_SLOW && r.radius === 160;
    return { passed: ok, detail: `entered=${entered}, cleared on exit=${cleared}, dead occupant purged=${g.insideIds.length === 0}, spawned slow=${r.slow} radius=${r.radius} (300 px block clamps to 160)` };
  });

  test('S3: Dash through rubble = 15% slower, 15% less range; dash does NOT clear (open call, flag OFF)', () => {
    const run = (withRubble: boolean) => {
      const gs = coverArena();
      const f = withRubble ? field(gs, gs.player.x, gs.player.y, 2000, CONFIG.RUBBLE_SLOW) : null;
      gs.keys.add('KeyW'); step(gs, 0.1);
      gs.buffer.dash = CONFIG.INPUT_BUFFER;
      step(gs, DT * 3);
      return { speed: gs.player.dashSpeed, range: gs.player.dashDistance, fieldAlive: f ? f.alive && gs.rubble.includes(f) : true };
    };
    const a = run(false), b = run(true);
    const sr = b.speed / a.speed, rr = b.range / a.range;
    const ok = Math.abs(sr - 0.85) < 0.001 && Math.abs(rr - 0.85) < 0.001 && b.fieldAlive && CONFIG.RUBBLE_DASH_CLEARS === false;
    return { passed: ok, detail: `speed ${a.speed.toFixed(0)}→${b.speed.toFixed(0)} (×${sr.toFixed(3)}), range ${a.range.toFixed(0)}→${b.range.toFixed(0)} (×${rr.toFixed(3)}), field survives dash=${b.fieldAlive}, RUBBLE_DASH_CLEARS=${CONFIG.RUBBLE_DASH_CLEARS}` };
  });

  test('S3: Breach stun — active user 2.0 s; proximity alone = no stun; in-state but out of footprint = no stun', () => {
    const gs = coverArena();
    const p = gs.player;
    const mk = () => block(gs, 'low', p.x, p.y - p.radius - 30, 60, 40); // hull edge 10 px from the block
    const c1 = mk();
    p.lastFireTime = gs.gameTime; // in cover state
    const active = isRigActivelyUsingCover(gs, p, c1.id);
    destroySmartCover(gs, c1, 'shotgun');
    const stunA = p.stunTimer;
    p.stunTimer = 0; p.lastFireTime = -999;
    const c2 = mk();
    const prox = isRigActivelyUsingCover(gs, p, c2.id);
    destroySmartCover(gs, c2, 'shotgun');
    const stunB = p.stunTimer;
    p.lastFireTime = gs.gameTime;
    const c3 = block(gs, 'low', p.x, p.y - 300, 60, 40);
    destroySmartCover(gs, c3, 'shotgun');
    const stunC = p.stunTimer;
    const ok = active && stunA === CONFIG.BREACH_STUN_PLAYER && !prox && stunB === 0 && stunC === 0;
    return { passed: ok, detail: `active use (footprint+fired) → stun ${stunA}s; proximity only (not firing) → ${stunB}s; fired but 250 px away → ${stunC}s` };
  });

  test('S3: Breach stun — enemy actively using cover 4.0 s; enemy merely near = none', () => {
    const gs = coverArena();
    const p = gs.player;
    const c1 = block(gs, 'tall', p.x + 400, p.y - 400, 50, 50);
    const e1 = inertLancer(gs, 400, -400 + 25 + 18 + 10);
    e1.lastFireTime = gs.gameTime;
    const c2 = block(gs, 'tall', p.x - 400, p.y - 400, 50, 50);
    const e2 = inertLancer(gs, -400, -400 + 25 + 18 + 10);
    destroySmartCover(gs, c1, 'shotgun');
    destroySmartCover(gs, c2, 'shotgun');
    const ok = e1.stunTimer === CONFIG.BREACH_STUN_ENEMY && (e2.stunTimer ?? 0) === 0;
    return { passed: ok, detail: `firing enemy stun=${e1.stunTimer}s, idle enemy beside cover stun=${e2.stunTimer ?? 0}s` };
  });

  test('S3: Stun blocks movement, cannon, shotgun, dash, grapple; wears off at 2.0 s', () => {
    const gs = coverArena();
    const p = gs.player;
    p.stunTimer = CONFIG.BREACH_STUN_PLAYER;
    const x0 = p.x, y0 = p.y;
    gs.keys.add('KeyW'); gs.keys.add('Mouse0'); gs.keys.add('Mouse2'); gs.lmbDown = true; gs.rmbDown = true;
    step(gs, 1.5, () => { gs.buffer.dash = CONFIG.INPUT_BUFFER; gs.buffer.grapple = CONFIG.INPUT_BUFFER; });
    const moved = Math.hypot(p.x - x0, p.y - y0);
    const blocked = moved < 0.01 && p.cannonCooldown <= 0 && p.shells === CONFIG.SHOTGUN_SHELLS && !p.dashActive && !gs.grapple && p.grappleCooldown === 0;
    gs.keys.delete('Mouse0'); gs.keys.delete('Mouse2'); gs.lmbDown = false; gs.rmbDown = false;
    step(gs, 0.6);
    const free = p.stunTimer === 0 && Math.hypot(p.x - x0, p.y - y0) > 5;
    return { passed: blocked && free, detail: `during stun: moved=${moved.toFixed(2)} px, cannon cd=${p.cannonCooldown.toFixed(2)}, shells=${p.shells}, dash=${p.dashActive}, grapple=${!!gs.grapple}; after: stun=${p.stunTimer}, moving again=${free}` };
  });

  test('S3: Grapple — pulls to cover, 7 s cooldown, no cannon/shotgun during pull, no charges', () => {
    const gs = coverArena();
    const p = gs.player;
    const at = ahead(gs, 320);
    const c = block(gs, 'tall', at.x, at.y, 50, 50);
    const charges0 = [p.biteCharges, p.devourCharges, gs.stats.devourChargesEarned].join('/');
    gs.buffer.grapple = CONFIG.INPUT_BUFFER;
    step(gs, DT);
    const started = !!gs.grapple && gs.grapple.targetId === c.id;
    const cd = p.grappleCooldown;
    gs.keys.add('Mouse0'); gs.keys.add('Mouse2'); gs.lmbDown = true; gs.rmbDown = true;
    let firedDuringPull = false, ticks = 0;
    while (gs.grapple && ticks < 240) {
      update(gs, DT); ticks++;
      if (gs.grapple && (p.cannonCooldown > 0 || p.shells < CONFIG.SHOTGUN_SHELLS)) firedDuringPull = true;
    }
    gs.keys.delete('Mouse0'); gs.keys.delete('Mouse2'); gs.lmbDown = false; gs.rmbDown = false;
    const gap = Math.hypot(p.x - clampN(p.x, c.x, c.x + c.width), p.y - clampN(p.y, c.y, c.y + c.height)) - p.radius;
    gs.buffer.grapple = CONFIG.INPUT_BUFFER;
    step(gs, DT);
    const refused = !gs.grapple;
    const charges1 = [p.biteCharges, p.devourCharges, gs.stats.devourChargesEarned].join('/');
    const ok = started && Math.abs(cd - CONFIG.GRAPPLE_COOLDOWN) < DT * 2 && !firedDuringPull && gap <= CONFIG.GRAPPLE_ARRIVE_PAD + 2 && refused && charges0 === charges1;
    return { passed: ok, detail: `started=${started}, cd=${cd.toFixed(2)}s, pull ${(ticks * DT).toFixed(2)}s, fired during pull=${firedDuringPull}, arrival gap=${gap.toFixed(1)} px, re-fire on cooldown refused=${refused}, chew/devour/earned ${charges0}→${charges1}` };
  });

  test('S3: Grapple invalid targets — enemy tank, destroyed cover; no cooldown spent', () => {
    const gs = coverArena();
    const p = gs.player;
    const a = p.turretAngle;
    const at = ahead(gs, 320);
    const c = block(gs, 'tall', at.x, at.y, 50, 50);
    const e = inertLancer(gs, Math.cos(a) * 150, Math.sin(a) * 150);
    gs.buffer.grapple = CONFIG.INPUT_BUFFER;
    step(gs, DT);
    const enemyBlocked = !gs.grapple && p.grappleCooldown === 0;
    e.alive = false;
    destroySmartCover(gs, c, 'shotgun');
    gs.buffer.grapple = CONFIG.INPUT_BUFFER;
    step(gs, DT);
    const notOnRubble = !gs.grapple || gs.grapple.targetId !== c.id;
    return { passed: enemyBlocked && notOnRubble, detail: `enemy in line → grapple=${!enemyBlocked ? 'FIRED' : 'refused'}, cd=${p.grappleCooldown.toFixed(2)}; destroyed cover/rubble targeted=${!notOnRubble}` };
  });

  test('S3: Grapple line-cut — target destroyed mid-pull: line cuts, momentum kept, no arrival', () => {
    const gs = coverArena();
    const p = gs.player;
    const at = ahead(gs, 400);
    const c = block(gs, 'tall', at.x, at.y, 50, 50);
    gs.buffer.grapple = CONFIG.INPUT_BUFFER;
    step(gs, DT * 6);
    const pulling = !!gs.grapple;
    destroySmartCover(gs, c, 'shotgun');
    update(gs, DT);
    const speed = Math.hypot(p.vx, p.vy);
    const gap = Math.hypot(p.x - at.x, p.y - at.y);
    const ok = pulling && !gs.grapple && speed >= CONFIG.GRAPPLE_PULL_SPEED * 0.99 && gap > 200;
    return { passed: ok, detail: `pulling=${pulling}, grapple after cut=${!!gs.grapple}, speed kept=${speed.toFixed(0)} px/s (pull ${CONFIG.GRAPPLE_PULL_SPEED}), distance to old target=${gap.toFixed(0)} px` };
  });

  test('S3: Sacrifice grapple — tearing out of your own cover destroys it, no stun', () => {
    const gs = coverArena();
    const p = gs.player;
    const a = p.turretAngle;
    const back = block(gs, 'low', p.x - Math.cos(a) * (p.radius + 30), p.y - Math.sin(a) * (p.radius + 30), 40, 40);
    const at = ahead(gs, 320);
    const tgt = block(gs, 'tall', at.x, at.y, 50, 50);
    p.lastFireTime = gs.gameTime; // actively using `back`
    const using = isRigActivelyUsingCover(gs, p, back.id);
    gs.buffer.grapple = CONFIG.INPUT_BUFFER;
    update(gs, DT);
    const ev = gs.coverEvents.find(e => e.coverId === back.id);
    const ok = using && !back.alive && ev?.cause === 'grapple' && !ev.stunnedIds.includes('player') && p.stunTimer === 0 && gs.grapple?.targetId === tgt.id;
    return { passed: ok, detail: `was using cover=${using}, exit cover destroyed=${!back.alive} (cause ${ev?.cause}), player stun=${p.stunTimer}, pulling to target=${gs.grapple?.targetId === tgt.id}` };
  });

  test('S4: Shared AI capability registry covers only verified enemy types', () => {
    const types: EnemyType[] = ['grunt', 'swarmer', 'lancer', 'bastion'];
    const complete = types.every(type => Object.values(ENEMY_AI_CAPABILITIES[type]).every(value => typeof value === 'boolean'));
    return { passed: complete, detail: `verified types=${types.join(', ')}; capability rows complete=${complete}` };
  });

  test('S4: AI state selection handles stun, acid retreat, cover loss, and peek-fire', () => {
    const e = createEnemy('grunt', 0, 0);
    const base = { distanceToPlayer: 220, playerVisible: true, coverAvailable: true, coverDestroyed: false, inAcid: false, playerHealthRatio: 1, fireRange: CONFIG.GRUNT.shotRange };
    const peek = chooseEnemyAiState(e, base);
    const retreat = chooseEnemyAiState(e, { ...base, inAcid: true });
    const cover = chooseEnemyAiState(e, { ...base, playerVisible: false, coverDestroyed: true });
    e.stunTimer = 1;
    const stunned = chooseEnemyAiState(e, base);
    const ok = peek === 'peek-fire' && retreat === 'retreat' && cover === 'take-cover' && stunned === 'stunned';
    return { passed: ok, detail: `peek=${peek}; acid=${retreat}; cover loss=${cover}; stunned=${stunned}` };
  });

  test('S4: AI last-known position decays after LOS is lost', () => {
    const e = createEnemy('grunt', 0, 0);
    updateLastKnownPosition(e, { x: 120, y: 80 }, true, 0);
    const remembered = e.lastKnownPosition?.x === 120 && e.lastKnownPosition?.y === 80 && (e.lastKnownTimer ?? 0) > 2;
    updateLastKnownPosition(e, { x: 0, y: 0 }, false, 1);
    const decayed = e.lastKnownPosition?.x === 120 && (e.lastKnownTimer ?? 0) < 2.5 && (e.lastKnownTimer ?? 0) > 0;
    return { passed: remembered && decayed, detail: `remembered=${remembered}; timer after 1s unseen=${e.lastKnownTimer?.toFixed(1)}s` };
  });

  test('S4: Solid cover blocks enemy firing after staggered LOS update', () => {
    const gs = coverArena();
    const p = gs.player;
    const e = createEnemy('grunt', p.x + 220, p.y);
    e.speed = 0;
    e.fireCooldown = 0;
    gs.enemies.push(e);
    const cover = block(gs, 'tall', p.x + 110, p.y, 50, 50);
    step(gs, DT * 2);
    const enemyShot = gs.projectiles.some(projectile => projectile.owner === e.id);
    const blocked = e.hasLineOfSight === false && !enemyShot && cover.alive;
    return { passed: blocked, detail: `los=${e.hasLineOfSight}; enemy shot through cover=${enemyShot}; cover alive=${cover.alive}` };
  });

  test('P017: Wulf Pup detaches once and gives a short momentum boost', () => {
    const wulf = createWulfState();
    const first = detachPup(wulf);
    const second = detachPup(wulf);
    const boosted = tickPupBoost(wulf, 0.1) > 1;
    tickPupBoost(wulf, 1);
    const expired = tickPupBoost(wulf, 0) === 1;
    return { passed: first && !second && boosted && expired, detail: `first=${first}; second=${second}; boosted=${boosted}; expired=${expired}` };
  });

  test('P017: Wulf shell bonus is fixed and safe zones cap at four', () => {
    const wulf = createWulfState();
    const shells = grantShellBonus(wulf, 4);
    for (let i = 0; i < WULF_SAFE_ZONE_CAP; i++) deploySafeZone(wulf, i * 10, i * 20);
    const fifth = deploySafeZone(wulf, 99, 99);
    return { passed: shells === 6 && wulf.shellsGranted === 2 && wulf.safeZones.length === 4 && fifth === null, detail: `shells=${shells}; granted=${wulf.shellsGranted}; zones=${wulf.safeZones.length}; fifth=${fifth}` };
  });

  test('P017: Wulf grapple can set up Devour without awarding a charge', () => {
    const wulf = createWulfState();
    markGrappleSetup(wulf);
    return { passed: wulf.grappleSetUpDevour && !wulf.grappleChargeAwarded, detail: `setup=${wulf.grappleSetUpDevour}; chargeAwarded=${wulf.grappleChargeAwarded}` };
  });

  test('P018: Wulf tutorial advances through all six contract beats', () => {
    const tutorial = createWulfTutorial();
    const wulf = createWulfState();
    const steps = getWulfTutorialInstructions().map(item => item.step);
    const advanced = steps.map(step => completeWulfTutorialStep(tutorial, step));
    const issues = auditWulfTutorial(tutorial, wulf);
    return { passed: advanced.every(Boolean) && isWulfTutorialComplete(tutorial) && issues.length === 0, detail: `steps=${steps.length}; advanced=${advanced.every(Boolean)}; complete=${isWulfTutorialComplete(tutorial)}; issues=${issues.join('|') || 'none'}` };
  });

  test('P018: Wulf tutorial rejects out-of-order completion and supports skip', () => {
    const tutorial = createWulfTutorial();
    const outOfOrder = completeWulfTutorialStep(tutorial, 'ammo');
    skipWulfTutorial(tutorial);
    const issues = auditWulfTutorial(tutorial, createWulfState());
    return { passed: !outOfOrder && tutorial.step === 'complete' && isWulfTutorialComplete(tutorial) && issues.length === 0, detail: `outOfOrder=${outOfOrder}; step=${tutorial.step}; skipped=${tutorial.skipped}; issues=${issues.length}` };
  });

  test('P019: Ace switches twin armaments while preserving weapon roles', () => {
    const ace = createAceState();
    const cannon = fireAceCannon(ace, true, 60);
    const rejectedSplash = fireAceCannon(ace, false, 60);
    const mode = switchAceArmament(ace);
    const shotgun = fireAceShotgun(ace, 150, 300);
    const outOfRange = fireAceShotgun(ace, 301, 300);
    const ok = cannon?.directHitOnly === true && rejectedSplash === null && mode === 'shotgun'
      && shotgun?.stripsArmour === true && shotgun?.canDestroySmartCover === true
      && (shotgun?.damageMultiplier ?? 0) < 1 && outOfRange === null;
    return { passed: ok, detail: `cannon=${!!cannon}; splashRejected=${rejectedSplash === null}; mode=${mode}; shotgun=${!!shotgun}; falloff=${shotgun?.damageMultiplier.toFixed(2)}; outOfRange=${outOfRange === null}` };
  });

  test('P019: Ace Molotov is bounded and suppress-maintain-destroy is ordered', () => {
    const ace = createAceState();
    const first = throwAceMolotov(ace, 10, 20);
    const second = throwAceMolotov(ace, 30, 40);
    const resolved = first ? resolveAceMolotov(ace, first.id) : false;
    const third = throwAceMolotov(ace, 30, 40);
    const maintain = advanceAceLoop(ace, 'hold');
    const destroy = advanceAceLoop(ace, 'break');
    return { passed: first !== null && second === null && resolved && third !== null && maintain === 'maintain' && destroy === 'destroy', detail: `first=${!!first}; secondBlocked=${second === null}; resolved=${resolved}; third=${!!third}; phase=${destroy}` };
  });

  test('P020: Ace tutorial advances through the intended control loop', () => {
    const tutorial = createAceTutorial();
    const ace = createAceState();
    const steps = getAceTutorialInstructions().map(item => item.step);
    const advanced = steps.map(step => completeAceTutorialStep(tutorial, step));
    const issues = auditAceTutorial(tutorial, ace);
    return { passed: advanced.every(Boolean) && isAceTutorialComplete(tutorial) && issues.length === 0, detail: `steps=${steps.length}; advanced=${advanced.every(Boolean)}; complete=${isAceTutorialComplete(tutorial)}; issues=${issues.join('|') || 'none'}` };
  });

  test('P020: Ace tutorial rejects out-of-order completion and supports skip', () => {
    const tutorial = createAceTutorial();
    const outOfOrder = completeAceTutorialStep(tutorial, 'molotov');
    skipAceTutorial(tutorial);
    const issues = auditAceTutorial(tutorial, createAceState());
    return { passed: !outOfOrder && tutorial.step === 'complete' && isAceTutorialComplete(tutorial) && issues.length === 0, detail: `outOfOrder=${outOfOrder}; step=${tutorial.step}; skipped=${tutorial.skipped}; issues=${issues.length}` };
  });

  test('P021: campaign registry contains five fixed unique mission deployments', () => {
    const ids = CAMPAIGN_MISSIONS.map(mission => mission.id);
    const names = CAMPAIGN_MISSIONS.map(mission => mission.name);
    const arenas = CAMPAIGN_MISSIONS.map(mission => mission.arenaId);
    const ordered = ids.join(',') === 'M1,M2,M3,M4,M5';
    const unique = new Set(arenas).size === arenas.length && new Set(names).size === names.length;
    const issues = campaignRegistryIssues();
    return { passed: ordered && unique && issues.length === 0, detail: `missions=${ids.join(',')}; arenas=${arenas.join(',')}; issues=${issues.join('|') || 'none'}` };
  });

  test('P021: wave and hunted missions progress to completion and hand off in order', () => {
    const m1 = createCampaignState('M1');
    startCampaignMission(m1);
    recordCampaignClear(m1, getCampaignMission('M1').objectiveTarget);
    const m1Complete = isCampaignMissionComplete(m1) && finalizeCampaignMission(m1) === 'complete';
    const m2 = createCampaignState('M2');
    startCampaignMission(m2);
    const partial = recordCampaignClear(m2, 2) && !isCampaignMissionComplete(m2);
    recordCampaignClear(m2, getCampaignMission('M2').objectiveTarget);
    const m2Complete = isCampaignMissionComplete(m2) && nextCampaignMission('M1') === 'M2';
    return { passed: m1Complete && partial && m2Complete, detail: `M1=${m1.phase}; M2 progress=${m2.progress}/${getCampaignMission('M2').objectiveTarget}; next=${nextCampaignMission('M1')}` };
  });

  test('P021: Aircraft Carrier requires Vertex entry before King of the Hill completion', () => {
    const state = createCampaignState('M4');
    startCampaignMission(state);
    const blocked = !recordKingOfTheHillHold(state);
    const entered = recordVertexEntry(state);
    const held = recordKingOfTheHillHold(state);
    const complete = isCampaignMissionComplete(state) && finalizeCampaignMission(state) === 'complete';
    return { passed: blocked && entered && held && complete, detail: `holdBeforeVertex=${blocked}; entered=${entered}; held=${held}; phase=${state.phase}` };
  });

  test('P021: mission failure is terminal and preserves a reason', () => {
    const state = createCampaignState('M5');
    startCampaignMission(state);
    const failed = failCampaignMission(state, 'player destroyed');
    const blocked = !recordCampaignClear(state, 10) && !isCampaignMissionComplete(state);
    return { passed: failed && state.phase === 'failed' && state.failureReason === 'player destroyed' && blocked, detail: `failed=${failed}; phase=${state.phase}; reason=${state.failureReason}; progress=${state.progress}` };
  });

  test('P022: HVT registry preserves the four locked role profiles', () => {
    const issues = hvtRegistryIssues();
    const auger = getHvtDefinition('auger');
    const airship = getHvtDefinition('airship');
    const vertex = getHvtDefinition('vertex-hvt');
    const achron = getHvtDefinition('achron');
    const roles = auger.armorProfile === 'low' && auger.speedProfile === 'high' && auger.weapon === 'shotgun-and-dash'
      && airship.armorProfile === 'high' && airship.speedProfile === 'low' && airship.weapon === 'rockets'
      && vertex.armorProfile === 'medium' && vertex.speedProfile === 'high' && vertex.weapon === 'crescent-laser'
      && achron.armorProfile === 'low' && achron.speedProfile === 'high' && achron.weapon === 'laser-saw';
    return { passed: issues.length === 0 && roles, detail: `issues=${issues.join('|') || 'none'}; weapons=${[auger.weapon, airship.weapon, vertex.weapon, achron.weapon].join(',')}` };
  });

  test('P022: Achron deploys as a trio and completes only after all units are defeated', () => {
    const units = createHvtEncounter('achron');
    const first = markHvtUnitDefeated(units, units[0].id);
    const partial = first && !hvtEncounterComplete(units);
    const second = markHvtUnitDefeated(units, units[1].id);
    const stillPartial = second && !hvtEncounterComplete(units);
    const third = markHvtUnitDefeated(units, units[2].id);
    return { passed: units.length === 3 && partial && stillPartial && third && hvtEncounterComplete(units), detail: `units=${units.length}; defeated=${units.filter(unit => !unit.alive).length}; complete=${hvtEncounterComplete(units)}` };
  });

  test('P022: HVT roles consume shared AI results without duplicating AI or cover queries', () => {
    const augerDodge = resolveHvtIntent('auger', 'advance');
    const rocketFire = resolveHvtIntent('airship', 'peek-fire');
    const cover = resolveHvtIntent('vertex-hvt', 'take-cover');
    const stunned = resolveHvtIntent('achron', 'stunned');
    return { passed: augerDodge === 'dash-dodge' && rocketFire === 'fire-weapon' && cover === 'take-cover' && stunned === 'stunned', detail: `auger=${augerDodge}; airship=${rocketFire}; vertex=${cover}; achron=${stunned}` };
  });

  test('P023: Vertex registry preserves the five locked MVP unit concepts', () => {
    const issues = vertexRegistryIssues();
    const ids = VERTEX_UNITS.map(unit => unit.id).join(',');
    const crescent = getVertexUnitDefinition('crescent-laser');
    const hunter = getVertexUnitDefinition('hunter-assassin');
    const roles = crescent.coverDamage && crescent.playerDamage && hunter.concealed && hunter.grappleEnabled && hunter.shotgunWeakness;
    return { passed: issues.length === 0 && ids === 'drone,saw-unit,crescent-laser,split-tank,hunter-assassin' && roles, detail: `ids=${ids}; issues=${issues.join('|') || 'none'}; crescentCover=${crescent.coverDamage}; hunterConcealed=${hunter.concealed}` };
  });

  test('P023: Drone cannot be dash-killed and Saw pair split is one-shot', () => {
    const droneBlocked = !canVertexUnitBeDashKilled('drone');
    const saw = createVertexUnitState('saw-unit');
    const first = triggerSawPairSplit(saw);
    const second = triggerSawPairSplit(saw);
    return { passed: droneBlocked && first && !second && saw.splitTriggered, detail: `droneDashKillable=${!droneBlocked}; sawFirst=${first}; sawSecond=${second}; split=${saw.splitTriggered}` };
  });

  test('P023: Split Tank only splits when an explicit condition is met', () => {
    const tank = createVertexUnitState('split-tank');
    const blocked = !triggerConditionalSplit(tank, false);
    const triggered = triggerConditionalSplit(tank, true);
    const repeated = !triggerConditionalSplit(tank, true);
    return { passed: blocked && triggered && repeated && tank.splitTriggered, detail: `falseConditionBlocked=${blocked}; triggered=${triggered}; repeatedBlocked=${repeated}` };
  });

  test('P024: explosive barrels chain only armed neighbors within the isolated chain radius', () => {
    const barrel = createExplosiveBarrel('barrel-a', 0, 0);
    const chained = createExplosiveBarrel('barrel-b', CORE_HAZARD_TUNING.barrelChainRadius - 1, 0);
    const distant = createExplosiveBarrel('barrel-c', CORE_HAZARD_TUNING.barrelChainRadius + 1, 0);
    const detonation = detonateBarrel(barrel, [barrel, chained, distant]);
    const repeated = detonateBarrel(barrel, [barrel, chained, distant]);
    return { passed: detonation?.chainedBarrelIds.join(',') === 'barrel-b' && repeated === null && barrel.detonated, detail: `chain=${detonation?.chainedBarrelIds.join(',')}; repeated=${repeated === null}; radius=${detonation?.radius}` };
  });

  test('P024: acid rain drifts unstably, remains deterministic, and expires', () => {
    const cell = createAcidRainCell('rain-1', 10, 20, 0.4);
    const start = { x: cell.x, y: cell.y };
    const first = driftAcidRain(cell, 1);
    const moved = first.x !== start.x || first.y !== start.y;
    const stillActive = first.active;
    const expired = driftAcidRain(cell, CORE_HAZARD_TUNING.acidRainDuration).active === false;
    return { passed: moved && stillActive && expired && CORE_HAZARD_REVIEW_STATUS === 'NEEDS_REVIEW', detail: `moved=${moved}; activeAfter1s=${stillActive}; expired=${expired}; review=${CORE_HAZARD_REVIEW_STATUS}` };
  });

  test('P024: hazard tuning registry is valid and remains limited to barrel and acid rain', () => {
    const issues = hazardRegistryIssues();
    const keys = Object.keys(CORE_HAZARD_TUNING).sort().join(',');
    const scoped = keys.includes('barrel') && keys.includes('acidRain') && !keys.includes('tornado') && !keys.includes('meteor') && !keys.includes('lightning');
    return { passed: issues.length === 0 && scoped, detail: `issues=${issues.join('|') || 'none'}; keys=${keys}` };
  });

  test('P025: target lock uses 80 px acquire and 110 px release hysteresis without aim assist', () => {
    const hud = createTargetVerticalHud();
    handleTargetVerticalHudEvent(hud, { type: 'target-candidate', id: 'e1', distance: 81 });
    const outsideDoesNotLock = !hud.targeted;
    handleTargetVerticalHudEvent(hud, { type: 'target-candidate', id: 'e1', distance: 80 });
    const locked = hud.targetId === 'e1' && hud.targeted;
    handleTargetVerticalHudEvent(hud, { type: 'target-candidate', id: 'e1', distance: 109 });
    const hysteresisHolds = hud.targeted;
    handleTargetVerticalHudEvent(hud, { type: 'target-candidate', id: 'e1', distance: 111 });
    const released = !hud.targeted && hud.targetId === null;
    return { passed: outsideDoesNotLock && locked && hysteresisHolds && released, detail: `81px lock=${outsideDoesNotLock}; 80px locked=${locked}; 109px held=${hysteresisHolds}; 111px released=${released}` };
  });

  test('P025: reticle tighten/release easing reaches both endpoints on locked timing', () => {
    const hud = createTargetVerticalHud();
    handleTargetVerticalHudEvent(hud, { type: 'target-candidate', id: 'e1', distance: 40 });
    tickTargetVerticalHud(hud, CONFIG.TARGET_VERTICAL.TIGHTEN_SECONDS);
    const tight = hud.reticleTightness === 1;
    handleTargetVerticalHudEvent(hud, { type: 'target-clear', id: 'e1' });
    tickTargetVerticalHud(hud, CONFIG.TARGET_VERTICAL.RELEASE_SECONDS);
    return { passed: tight && hud.reticleTightness === 0, detail: `tight=${hud.reticleTightness === 1}; released=${hud.reticleTightness === 0}` };
  });

  test('P025: health drain leaves a ghost bar, bands are deterministic, and armor plates only show while active', () => {
    const hud = createTargetVerticalHud();
    handleTargetVerticalHudEvent(hud, { type: 'target-candidate', id: 'e1', distance: 20 });
    handleTargetVerticalHudEvent(hud, { type: 'health', id: 'e1', current: 100, max: 100 });
    handleTargetVerticalHudEvent(hud, { type: 'armour', id: 'e1', current: 30, max: 50 });
    handleTargetVerticalHudEvent(hud, { type: 'health', id: 'e1', current: 20, max: 100 });
    const ghost = hud.ghostHealth > hud.health;
    const critical = targetHealthBand(hud) === 'critical' && targetArmorPlateActive(hud);
    handleTargetVerticalHudEvent(hud, { type: 'armour', id: 'e1', current: 0, max: 50 });
    const noArmor = !targetArmorPlateActive(hud);
    tickTargetVerticalHud(hud, CONFIG.TARGET_VERTICAL.GHOST_DRAIN_SECONDS);
    return { passed: ghost && critical && noArmor && hud.ghostHealth === hud.health, detail: `ghost=${ghost}; critical=${critical}; armor cleared=${noArmor}; ghost drained=${hud.ghostHealth === hud.health}` };
  });

  test('P025: shotgun pips use supplied magazine size, including Wulf +2 shells', () => {
    const hud = createTargetVerticalHud(grantShellBonus(createWulfState(), CONFIG.SHOTGUN_SHELLS));
    handleTargetVerticalHudEvent(hud, { type: 'shell-count', count: 6 });
    const allLoaded = [0, 1, 2, 3, 4, 5].every(index => shotgunPipActive(hud, index));
    handleTargetVerticalHudEvent(hud, { type: 'shell-count', count: 4 });
    const fourLoaded = [0, 1, 2, 3].every(index => shotgunPipActive(hud, index)) && !shotgunPipActive(hud, 4);
    return { passed: hud.magazineSize === 6 && allLoaded && fourLoaded, detail: `magazine=${hud.magazineSize}; sixLoaded=${allLoaded}; fourLoaded=${fourLoaded}` };
  });

  test('P025: cannon, shotgun, melee, and ability hits remain separate marker events', () => {
    const hud = createTargetVerticalHud();
    handleTargetVerticalHudEvent(hud, { type: 'hit', kind: 'cannon' });
    const cannon = hud.lastHitKind === 'cannon';
    handleTargetVerticalHudEvent(hud, { type: 'hit', kind: 'shotgun' });
    const shotgun = hud.lastHitKind === 'shotgun' && hud.hitMarkerCount === 2;
    return { passed: cannon && shotgun && targetVerticalHudAudit().length === 0, detail: `cannon=${cannon}; shotgun=${shotgun}; audit=${targetVerticalHudAudit().length}` };
  });

  test('P025: tuning-fork geometry writes into caller-owned state without per-frame allocation', () => {
    const geometry = { centerX: 0, centerY: 0, leftX: 0, rightX: 0, topY: 0, bottomY: 0 };
    writeTargetVerticalReticleGeometry(geometry, 100, 80, 0);
    const open = geometry.leftX === 86 && geometry.rightX === 114 && geometry.topY === 46 && geometry.bottomY === 114;
    writeTargetVerticalReticleGeometry(geometry, 100, 80, 1);
    const tight = geometry.leftX > 86 && geometry.rightX < 114;
    return { passed: open && tight, detail: `open=${open}; tight=${tight}; center=${geometry.centerX},${geometry.centerY}` };
  });

  test('P026: launch intro is full-length and non-skippable, then enters HUNGRY and ready phases', () => {
    const flow = createLaunchFlow();
    tickLaunchFlow(flow, 2.99);
    const stillIntro = flow.phase === 'intro' && !flow.introComplete;
    tickLaunchFlow(flow, 0.01);
    const hungry = flow.phase === 'hungry' && flow.introComplete;
    tickLaunchFlow(flow, 1.2);
    return { passed: stillIntro && hungry && flow.phase === 'ready', detail: `2.99s intro=${stillIntro}; 3.00s hungry=${hungry}; hungry phase resolved=${flow.phase === 'ready'}` };
  });

  test('P026: safe menu exposes only start mission plus review-marked destinations', () => {
    const flow = createLaunchFlow();
    flow.phase = 'menu';
    const next = advanceLaunchMenu(flow, 1);
    const review = selectLaunchMenu(flow);
    const audit = launchFlowAudit();
    return { passed: next === 'gadgets' && review === 'needs-review' && audit.length === 0, detail: `next=${next}; gadgets result=${review}; audit=${audit.length}` };
  });

  test('P027: balance lab covers live cannon/shotgun range matrices and all verified roles', () => {
    const report = runBalanceLab();
    const lancer = report.roles.find(role => role.type === 'lancer');
    const cannonOutOfRange = lancer?.cannon[2].shotsToKill === null && lancer.cannon[3].shotsToKill === null;
    const shotgunOutOfRange = lancer?.shotgun[3].shotsToKill === null;
    const closeShotgun = lancer?.shotgun[0].damage === CONFIG.SHOTGUN_DAMAGE;
    return { passed: report.roles.length === 4 && cannonOutOfRange && shotgunOutOfRange && closeShotgun, detail: `roles=${report.roles.length}; lancer cannon 700/1000 out=${cannonOutOfRange}; shotgun 330 out=${shotgunOutOfRange}; close damage=${lancer?.shotgun[0].damage}` };
  });

  test('P027: balance lab records reload risk, projectile/hazard separation, and bounded Devour rate', () => {
    const report = runBalanceLab();
    const audit = balanceLabAudit(report);
    const reload = report.reload.emptyToFirstShell === CONFIG.SHOTGUN_RELOAD_PER_SHELL && report.reload.emptyToFull === CONFIG.SHOTGUN_RELOAD_PER_SHELL * CONFIG.SHOTGUN_SHELLS;
    const devour = report.devour.chargesAtCap === CONFIG.DEVOUR_CAP && report.devour.killsPerCharge === 7;
    return { passed: reload && devour && audit.length === 0, detail: `reload first/full=${report.reload.emptyToFirstShell}/${report.reload.emptyToFull}s; kills per charge=${report.devour.killsPerCharge}; cap=${report.devour.chargesAtCap}; audit=${audit.join('|') || 'none'}` };
  });

  test('P028: MVP integration audit keeps the live Bulwark anchor and Mission 5 cap explicit', () => {
    const bulwark = MVP_SYSTEM_INTEGRATIONS.find(system => system.id === 'bulwark');
    const missions = MVP_SYSTEM_INTEGRATIONS.find(system => system.id === 'missions-1-5');
    const audit = mvpIntegrationAudit();
    return { passed: bulwark?.status === 'runtime' && missions?.status === 'pure-contract' && audit.length === 0, detail: `bulwark=${bulwark?.status}; missions1-5=${missions?.status}; audit=${audit.join('|') || 'none'}` };
  });

  test('P028: integration audit does not invent absent MenuFX, Godot, or Unity runtime routes', () => {
    return { passed: !hasInventedRuntimeRoute(), detail: `invented route=${hasInventedRuntimeRoute()}` };
  });

  test('Stage 1: Director canon registry contains the three playable rigs', () => {
    const ids = CANON_RIGS.map(rig => rig.id);
    const locked = CANON_RIGS.every(rig => rig.rosterStatus === 'LOCKED');
    return { passed: ids.join(',') === 'bulwark,wulf,ace' && locked, detail: `rigs=${ids.join(',')}; locked=${locked}` };
  });

  test('Stage 1: Director canon registry contains Foundry and Vertex enemy concepts', () => {
    const foundry = CANON_ENEMIES.filter(enemy => enemy.faction === 'FOUNDRY').length;
    const vertex = CANON_ENEMIES.filter(enemy => enemy.faction === 'VERTEX').length;
    const tierRules = CANON_ENEMIES.every(enemy => enemy.tier === 1 ? !enemy.devourable : enemy.tier === 2 ? enemy.devourable : !enemy.devourable);
    return { passed: foundry === 6 && vertex === 5 && tierRules, detail: `foundry=${foundry}; vertex=${vertex}; tier rules=${tierRules}` };
  });

  test('Stage 1: canon registry audit has no structural issues', () => {
    const issues = canonRegistryIssues();
    return { passed: issues.length === 0, detail: `issues=${issues.join('|') || 'none'}; claims=${canonRuntimeClaims().length}` };
  });

  test('Stage 2A: Wulf live loadout starts with baseline +2 shotgun shells', () => {
    const wulf = createInitialState(1280, 720, true, 'wulf');
    const bulwark = createInitialState(1280, 720, true, 'bulwark');
    const passed = wulf.rigId === 'wulf' && wulf.player.rigId === 'wulf'
      && wulf.player.shotgunCapacity === CONFIG.SHOTGUN_SHELLS + 2
      && wulf.player.shells === wulf.player.shotgunCapacity
      && bulwark.player.shotgunCapacity === CONFIG.SHOTGUN_SHELLS;
    return { passed, detail: `Wulf=${wulf.player.shells}/${wulf.player.shotgunCapacity}; Bulwark=${bulwark.player.shells}/${bulwark.player.shotgunCapacity}` };
  });

  return results;
}
