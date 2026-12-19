// Island physics (v0.10.0, garden owner's request: land animals must
// not walk on water, and movement should feel physical).
//
// Pure helpers: terrain resistance per biome, slope factor from the
// elevation field, and velocity integration with inertia — animals
// accelerate and decelerate instead of teleporting between speeds,
// wade slowly through shallows, labour uphill and hurry downhill.

export const TERRAIN_RESISTANCE = {
  "deep-sea": 0.7,
  sea: 0.85,
  shallow: 0.5,
  beach: 0.9,
  grass: 1,
  forest: 0.75,
  swamp: 0.55,
  desert: 0.85,
  rock: 0.65,
  snow: 0.7,
};

export function terrainFactor(biome) {
  return TERRAIN_RESISTANCE[biome] ?? 1;
}

/** Uphill is slow, downhill is quick, bounded both ways. */
export function slopeFactor(elevationGainPerCell) {
  return Math.max(0.45, Math.min(1.35, 1 - elevationGainPerCell * 2.2));
}

/**
 * Move velocity toward the desired velocity with inertia.
 * Water is sluggish (low acceleration), land is responsive.
 */
export function integrateVelocity(agent, desiredVx, desiredVy, dt, inWater) {
  const rate = inWater ? 2.2 : 6;
  const blend = 1 - Math.exp(-rate * dt);
  agent.vx += (desiredVx - agent.vx) * blend;
  agent.vy += (desiredVy - agent.vy) * blend;
  return agent;
}
