# P011 encounter registry and decisions

P011 was audited against the live TET-2 repository before implementation. The repository supports a 4000 × 3000 arena, existing acid pools, permanent cover, destructible Smart Cover, and eight spawn points. It does not define Agent Orange, barrel entities, route-clock data, or a two-spawn encounter contract.

## Issues found

Agent Orange is not part of the verified `EnemyType` union. No canonical health, speed, weapon, cover-killer action, toxic-cloud effect, sprite, or encounter identifier exists in the live configuration. Adding those values would invent canon.

The prompt’s geometry contract also conflicts with the current repository. The live arena currently has six acid pools, seven permanent-cover blocks, eight destructible Smart Cover blocks, and eight spawn points. The requested counts are four acid pools, five barrels, thirteen permanent structures, and two spawns. Barrel entities and structure dimensions are absent, so their locations cannot be reconstructed from repository evidence.

## Reversible decisions

The provisional pacing choice is **slow and territorial**. If Agent Orange receives an approved canonical identifier and stats, its first implementation should use the existing Bastion movement cadence as the nearest verified slow-tank reference. This is a temporary implementation direction, not a canon ruling.

The provisional geometry choice is **preserve the verified current arena**. Existing acid, cover, gullet, and spawn placement remain unchanged until the missing geometry registry is supplied. No barrels, structures, or spawn replacements were fabricated.

The route-clock behavior remains a design requirement rather than code. It should be implemented only after the encounter route and timing contract are recorded.

## Outcome

P011 is marked `NEEDS_REVIEW`. The repository remains stable and the gameplay fairness fix from commit `394ab79` remains active. DEC-101 (Agent Orange speed) and DEC-102 (Toxic Causeway geometry) remain open for Director review. P012 is the explicit next prompt.
