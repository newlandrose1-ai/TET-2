# Balance lab

P027 records the current live balance surface without changing any proposed values. The harness in `lib/game/balanceLab.ts` reads the existing configuration and reproduces the engine's cannon range, shotgun falloff, reload, role-health, projectile-color, hazard-color, and Bloodlust calculations.

## Current results

| Check | Result |
| --- | --- |
| Cannon sample distances | 200, 400, 700, 1000 px |
| Cannon live range | 500 px; 200 and 400 are in range, 700 and 1000 are out of range |
| Shotgun sample distances | 80, 150, 250, 330 px |
| Shotgun live range | 300 px; 330 is out of range |
| Shotgun close damage | 130 at 80 px |
| Shotgun damage at 150 / 250 px | 112.21 / 67.74 |
| Empty shotgun to first shell | 1.5 s |
| Empty shotgun to full magazine | 6.0 s for four shells |
| Bloodlust from a shotgun kill | 15 |
| Approximate kills per Devour charge | 7 |
| Approximate kills to fill the initial three-charge cap | 20 |
| Projectile color separation | Pass: cannon and shotgun colors differ |
| Hazard color separation | Pass: acid and gullet acid colors differ from cannon |

## Role outcomes

| Role | HP | Cannon 200 / 400 px | Shotgun 80 / 150 / 250 px |
| --- | ---: | --- | --- |
| Grunt | 40 | 1 / 1 shot | 1 / 1 / 1 shot |
| Swarmer | 20 | 1 / 1 shot | 1 / 1 / 1 shot |
| Lancer | 120 | 2 / 2 shots | 1 / 2 / 2 shots |
| Bastion | 250 | 5 / 5 shots | 2 / 3 / 4 shots |

The 700 and 1000 px cannon samples are out of range for every role. The 330 px shotgun sample is out of range for every role. These are range-boundary results, not misses silently converted into damage.

## Before/after decision

No tuning change was authorized by the workbook. The before state is the current config, and the after state remains identical. This preserves the locked combat roles and keeps balance review separate from canon changes. The lab is now repeatable so a later approved tuning pass can supply before/after values and rerun the same matrix.

## Devour-rate interpretation

The current shotgun-kill contribution is 15 Bloodlust per kill against a 100-point charge threshold. That yields seven shotgun kills per charge after integer rounding. The three-charge cap therefore requires approximately 20 such kills if no critical hits or other Bloodlust sources contribute. This is a calculation, not a claim that a normal level produces that exact kill count. A real level playtest remains required to judge whether the target of roughly two Devours per level is met.

## Readability review

The harness confirms distinct configured colors and records a 1920×1080 review target. It does not claim visual readability from Node. A browser review must check projectile contrast, acid and hazard visibility, shell reload pressure, and whether the cannon and shotgun roles remain legible at the tested distances.

## Verification record

P027 automated checks cover all four verified enemy roles, the requested cannon and shotgun distances, reload risk windows, role outcomes, projectile/hazard color separation, and the separate Devour cap calculation. Human/browser verification remains open.
