// The island's food chain (v0.6.0, garden owner's idea: the animals
// only wandered — give them food and predators).
//
// Pure simulation in cell coordinates, DOM-free and deterministic:
// the same seed stepped the same number of seconds always reaches the
// same state, so the ecosystem is unit-testable. It lives beside the
// world generator, not inside it — old islands keep their exact shape
// and species (RULES.md rule 2); only their behaviour grows.
//
// The chain, kept gentle for a diorama:
//   fruit bushes (regrow) -> island species graze when hungry
//   predators (2, fox-like) hunt the nearest land prey when hungry
//   prey flee; caught prey bursts into stars and respawns at home
//   a fed predator naps. Nobody truly dies on this island.

import { rngFromSeed, range, pick } from "./prng.js";
import { BIOMES } from "./world.js";

const PREDATOR_NAMES = ["Cáo Mù Sương", "Sói Nhỏ", "Mèo Rừng", "Cáo Đỏ", "Linh Miêu Nhỏ"];

function isLand(world, x, y) {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  if (cx < 0 || cy < 0 || cx >= world.width || cy >= world.height) return false;
  return BIOMES[world.cells[cy * world.width + cx]].land;
}

function isWater(world, x, y) {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  if (cx < 0 || cy < 0 || cx >= world.width || cy >= world.height) return false;
  return !BIOMES[world.cells[cy * world.width + cx]].land;
}

export function createEcosystem(world) {
  const rng = rngFromSeed(world.seed, "ecology");

  // Food: fruit bushes on land (near flowers/trees), plankton blooms
  // in the shallows for aquatic species.
  const foods = [];
  const landSpots = [...world.flowers, ...world.trees];
  for (let i = 0; i < Math.min(16, landSpots.length); i++) {
    const spot = pick(rng, landSpots);
    foods.push({
      x: spot.x + 0.5,
      y: spot.y + 0.5,
      amount: range(rng, 0.55, 1),
      aquatic: false,
      hue: Math.floor(range(rng, 330, 390)) % 360,
    });
  }
  const shallow = [];
  world.cells.forEach((biome, i) => {
    if (biome === "shallow" || biome === "sea") shallow.push(i);
  });
  for (let i = 0; i < Math.min(8, shallow.length); i++) {
    const cell = pick(rng, shallow);
    foods.push({
      x: (cell % world.width) + 0.5,
      y: Math.floor(cell / world.width) + 0.5,
      amount: range(rng, 0.55, 1),
      aquatic: true,
      hue: 160,
    });
  }

  const prey = [];
  world.species.forEach((species, speciesIndex) => {
    species.members.forEach((member) => {
      prey.push({
        speciesIndex,
        aquatic: species.aquatic,
        homeX: member.x + 0.5,
        homeY: member.y + 0.5,
        x: member.x + 0.5,
        y: member.y + 0.5,
        vx: 0,
        vy: 0,
        hunger: range(rng, 0.25, 0.8),
        state: "wander", // wander | seek | eat | flee | gone
        target: null,
        wanderAngle: range(rng, 0, Math.PI * 2),
        respawnIn: 0,
        sparkle: 0,
        facingRight: true,
      });
    });
  });

  // Two predators, denning at the forest edge (or any land).
  const dens = world.trees.length > 0 ? world.trees : landSpots;
  const predators = [];
  for (let i = 0; i < 2 && dens.length > 0; i++) {
    const den = pick(rng, dens);
    predators.push({
      name: PREDATOR_NAMES[Math.floor(rng() * PREDATOR_NAMES.length)],
      x: den.x + 0.5,
      y: den.y + 0.5,
      vx: 0,
      vy: 0,
      hunger: range(rng, 0.4, 0.85),
      state: "prowl", // prowl | hunt | nap
      napIn: 0,
      wanderAngle: range(rng, 0, Math.PI * 2),
      facingRight: true,
      hue: Math.floor(range(rng, 18, 38)),
    });
  }

  return { world, foods, prey, predators, time: 0, catches: 0, meals: 0, rng };
}

function steer(agent, tx, ty, speed, dt) {
  const dx = tx - agent.x;
  const dy = ty - agent.y;
  const dist = Math.hypot(dx, dy);
  // Arrive behaviour (v0.8.2): ease off near the target and stop
  // inside a deadzone, instead of overshooting the point every frame
  // and flipping facing left-right like a broken toy.
  if (dist < 0.12) {
    agent.vx = 0;
    agent.vy = 0;
    agent.lastDx = 0;
    agent.lastDy = 0;
    return dist;
  }
  const eased = speed * Math.min(1, dist / 1.2);
  agent.vx = (dx / dist) * eased;
  agent.vy = (dy / dist) * eased;
  agent.lastDx = agent.vx * dt;
  agent.lastDy = agent.vy * dt;
  agent.x += agent.lastDx;
  agent.y += agent.lastDy;
  if (Math.abs(agent.vx) > 0.35) agent.facingRight = agent.vx > 0;
  return dist;
}

function keepInHabitat(eco, agent, aquatic) {
  const ok = aquatic ? isWater : isLand;
  if (!ok(eco.world, agent.x, agent.y)) {
    // Slide along the coast (v0.8.2): undo the step, then keep
    // whichever axis still stays in habitat. Bouncing straight back
    // made animals shake in place at the shoreline.
    agent.x -= agent.lastDx || 0;
    agent.y -= agent.lastDy || 0;
    if (ok(eco.world, agent.x + (agent.lastDx || 0), agent.y)) {
      agent.x += agent.lastDx || 0;
    } else if (ok(eco.world, agent.x, agent.y + (agent.lastDy || 0))) {
      agent.y += agent.lastDy || 0;
    } else if (eco.time - (agent.lastTurnAt ?? -1) > 0.8) {
      // Turn away at most once per 0.8s: turning every step while
      // wedged in a coastal corner spun the heading (and the head)
      // back and forth in place.
      agent.lastTurnAt = eco.time;
      agent.wanderAngle += Math.PI * 0.75;
    }
  }
  agent.x = Math.min(eco.world.width - 0.4, Math.max(0.4, agent.x));
  agent.y = Math.min(eco.world.height - 0.4, Math.max(0.4, agent.y));
}

/**
 * How hour, weather and season bend the food chain (v0.7.0).
 * Pure and exported for tests: night wakes predators and sends prey
 * home to sleep, rain feeds the bushes but shelters everyone, winter
 * makes food scarce, spring and autumn make it plentiful.
 */
export function environmentFactors(hour = 12, weather = "", season = "") {
  const h = ((hour % 24) + 24) % 24;
  const isNight = h < 5.5 || h >= 19.5;
  const isTwilight = !isNight && (h < 7.5 || h >= 17);
  const raining = weather === "mưa rào";
  const seasonRegrow =
    season === "mùa xuân" ? 1.6 :
    season === "mùa thu" ? 1.4 :
    season === "mùa hạ" ? 1.1 :
    season === "mùa đông" ? 0.35 : 1;
  return {
    isNight,
    isTwilight,
    raining,
    regrowFactor: seasonRegrow * (raining ? 3 : 1),
    foodCap: season === "mùa đông" ? 0.55 : 1,
    predatorDrive: (isNight ? 1.5 : isTwilight ? 1.25 : 0.8) * (raining ? 0.6 : 1),
    preyActivity: isNight ? 0.25 : isTwilight ? 1.2 : 1,
  };
}

export function stepEcosystem(eco, dt, env = {}) {
  dt = Math.min(dt, 0.05);
  eco.time += dt;
  const { world, foods, prey, predators, rng } = eco;
  const factors = environmentFactors(
    env.hour ?? 12,
    env.weather ?? world.weather,
    env.season ?? world.season,
  );
  eco.factors = factors;

  for (const food of foods) {
    if (food.amount < factors.foodCap) {
      food.amount = Math.min(factors.foodCap, food.amount + dt * 0.012 * factors.regrowFactor);
    }
  }

  for (const animal of prey) {
    if (animal.state === "gone") {
      animal.respawnIn -= dt;
      if (animal.respawnIn <= 0) {
        animal.state = "wander";
        animal.x = animal.homeX;
        animal.y = animal.homeY;
        animal.hunger = 0.35;
        animal.sparkle = 1;
      }
      continue;
    }
    animal.sparkle = Math.max(0, animal.sparkle - dt);
    animal.hunger = Math.min(1, animal.hunger + dt * 0.008 * (factors.isNight ? 0.45 : factors.isTwilight ? 1.25 : 1));

    // Flee the nearest awake predator within sight (land prey only).
    let threat = null;
    let threatDist = 4.6;
    if (!animal.aquatic) {
      for (const predator of predators) {
        if (predator.state !== "hunt") continue;
        const d = Math.hypot(predator.x - animal.x, predator.y - animal.y);
        if (d < threatDist) {
          threat = predator;
          threatDist = d;
        }
      }
    }
    if (threat) {
      animal.state = "flee";
      const awayX = animal.x + (animal.x - threat.x) * 2;
      const awayY = animal.y + (animal.y - threat.y) * 2;
      steer(animal, awayX, awayY, 3.65, dt);
      keepInHabitat(eco, animal, animal.aquatic);
      continue;
    }

    // Night: go home and sleep (unless starving). Rain: shelter at
    // home. Twilight is prime grazing time.
    const homeDistNow = Math.hypot(animal.homeX - animal.x, animal.homeY - animal.y);
    if (!animal.aquatic && factors.isNight && animal.hunger < 0.85) {
      if (homeDistNow > 0.7) {
        animal.state = "seek";
        steer(animal, animal.homeX, animal.homeY, 1.5, dt);
        keepInHabitat(eco, animal, animal.aquatic);
      } else {
        animal.state = "sleep";
      }
      continue;
    }
    if (!animal.aquatic && factors.raining && animal.hunger < 0.75) {
      if (homeDistNow > 0.7) {
        animal.state = "seek";
        steer(animal, animal.homeX, animal.homeY, 1.3, dt);
        keepInHabitat(eco, animal, animal.aquatic);
      } else {
        animal.state = "shelter";
      }
      continue;
    }

    if (animal.hunger > 0.55 || (animal.state === "eat" && animal.hunger > 0.22)) {
      // Seek the nearest food with something left.
      let best = null;
      let bestDist = Infinity;
      for (const food of foods) {
        if (food.aquatic !== animal.aquatic || food.amount < 0.15) continue;
        const d = Math.hypot(food.x - animal.x, food.y - animal.y);
        if (d < bestDist) {
          best = food;
          bestDist = d;
        }
      }
      // Stick with the current bush unless another is much closer,
      // so animals do not ping-pong between two bushes.
      if (
        animal.target &&
        animal.target.amount >= 0.15 &&
        animal.target.aquatic === animal.aquatic
      ) {
        const curDist = Math.hypot(animal.target.x - animal.x, animal.target.y - animal.y);
        if (best && curDist < bestDist * 1.4) {
          best = animal.target;
          bestDist = curDist;
        }
      }
      if (best) {
        animal.target = best;
        if (bestDist < 0.85) {
          animal.state = "eat";
          const bite = Math.min(best.amount, dt * 0.3);
          best.amount -= bite;
          animal.hunger = Math.max(0, animal.hunger - bite * 3);
          animal.sparkle = Math.max(animal.sparkle, 0.4);
          if (animal.hunger < 0.3) {
            animal.state = "wander";
            eco.meals++;
          }
        } else {
          animal.state = "seek";
          steer(animal, best.x, best.y, 1.7, dt);
          keepInHabitat(eco, animal, animal.aquatic);
        }
        continue;
      }
    }

    // Wander near home.
    animal.state = "wander";
    animal.wanderAngle += (rng() - 0.5) * dt * 2.4;
    const homeDist = Math.hypot(animal.homeX - animal.x, animal.homeY - animal.y);
    // Hysteresis (v0.8.2): head home past 7 cells, stop returning
    // inside 4.5. A single 6-cell threshold made animals standing on
    // the boundary flip between "go home" and "wander" every frame,
    // shaking their heads in place.
    if (homeDist > 7) animal.returningHome = true;
    if (homeDist < 4.5) animal.returningHome = false;
    const tx = animal.returningHome ? animal.homeX : animal.x + Math.cos(animal.wanderAngle) * 3;
    const ty = animal.returningHome ? animal.homeY : animal.y + Math.sin(animal.wanderAngle) * 3;
    steer(animal, tx, ty, 0.85 * factors.preyActivity, dt);
    keepInHabitat(eco, animal, animal.aquatic);
  }

  for (const predator of predators) {
    if (predator.state === "nap") {
      predator.napIn -= dt;
      if (predator.napIn <= 0) {
        predator.state = "prowl";
    predator.lockedTarget = null;
        predator.hunger = 0.55;
      }
      continue;
    }
    predator.hunger = Math.min(1, predator.hunger + dt * 0.006 * factors.predatorDrive);

    if (predator.hunger > 0.65 / factors.predatorDrive) {
      let target = null;
      let targetDist = Infinity;
      for (const animal of prey) {
        if (animal.aquatic || animal.state === "gone") continue;
        const d = Math.hypot(animal.x - predator.x, animal.y - predator.y);
        if (d < targetDist) {
          target = animal;
          targetDist = d;
        }
      }
      // Target lock (v0.8.2): a fox commits to its prey. Keep the
      // locked animal unless it vanished, escaped far away, the lock
      // timed out, or another prey is dramatically closer — picking
      // the nearest every frame made predators swap targets wildly.
      const locked = predator.lockedTarget;
      if (locked && !locked.aquatic && locked.state !== "gone") {
        const lockedDist = Math.hypot(locked.x - predator.x, locked.y - predator.y);
        predator.lockIn = (predator.lockIn || 0) - dt;
        if (lockedDist < 18 && predator.lockIn > 0 && targetDist > lockedDist * 0.55) {
          target = locked;
          targetDist = lockedDist;
        }
      }
      if (target && target !== predator.lockedTarget) {
        predator.lockedTarget = target;
        predator.lockIn = 20;
      }
      if (target) {
        predator.state = "hunt";
        steer(predator, target.x, target.y, 2.95 * (factors.isNight ? 1.12 : factors.raining ? 0.85 : 1), dt);
        keepInHabitat(eco, predator, false);
        if (targetDist < 0.8) {
          // Caught: stars, a nap, and the prey respawns at home.
          target.state = "gone";
          target.respawnIn = 6;
          target.sparkle = 1;
          predator.hunger = 0.05;
          predator.state = "nap";
          predator.napIn = 26;
          predator.lockedTarget = null;
          eco.catches++;
        }
        continue;
      }
    }

    predator.state = "prowl";
    predator.wanderAngle += (rng() - 0.5) * dt * 1.8;
    steer(
      predator,
      predator.x + Math.cos(predator.wanderAngle) * 3,
      predator.y + Math.sin(predator.wanderAngle) * 3,
      1.05,
      dt,
    );
    keepInHabitat(eco, predator, false);
  }

  return eco;
}
