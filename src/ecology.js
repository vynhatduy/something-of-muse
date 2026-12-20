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
//   prey flee; a fed predator naps.
// v0.9.0 adds a real life cycle (garden owner's request): sexes,
// maturity, reproduction scaled by food (prey) and prey abundance
// (predators), ageing, starvation and death. Caught prey now dies;
// the population is whatever the island can carry.

import { rngFromSeed, range, pick } from "./prng.js";
import { BIOMES } from "./world.js";
import { terrainFactor, slopeFactor, integrateVelocity } from "./physics.js";
import { createFlora, stepFlora } from "./flora.js";
import { seasonFactors } from "./seasons.js";
import { founderGenes, inheritGenes, geneEffects } from "./genetics.js";
import { extraSpecies } from "./species.js";

// Attach genes + precomputed effects; lifespan scales once at birth.
function withGenes(animal, genes) {
  animal.genes = genes;
  animal.geneFx = geneEffects(genes);
  animal.lifespan *= animal.geneFx.lifespan;
  return animal;
}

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

// A newborn/immigrant offset by up to half a cell from its mother or
// home can land across the shoreline (v0.12.2: a land pup born in the
// shallows). Fall back to the parent's own spot, which is in habitat.
function spawnPoint(world, aquatic, x, y, fallbackX, fallbackY) {
  const ok = aquatic ? isWater : isLand;
  return ok(world, x, y) ? { x, y } : { x: fallbackX, y: fallbackY };
}

export function createEcosystem(world) {
  const rng = rngFromSeed(world.seed, "ecology");

  // Food: fruit bushes on land (near flowers/trees), plankton blooms
  // in the shallows for aquatic species.
  const foods = [];
  const landSpots = [...world.flowers, ...world.trees].filter(
    (s) => BIOMES[world.cells[s.y * world.width + s.x]].land &&
      world.cells[s.y * world.width + s.x] !== "beach",
  );
  const usedSpots = new Set();
  for (let i = 0; i < Math.min(44, landSpots.length); i++) {
    let spot = pick(rng, landSpots);
    for (let tries = 0; tries < 8 && usedSpots.has(spot.x + "," + spot.y); tries++) {
      spot = pick(rng, landSpots);
    }
    usedSpots.add(spot.x + "," + spot.y);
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
  for (let i = 0; i < Math.min(16, shallow.length); i++) {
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
  // More resident species (v0.17.0) from their own stream; the
  // founding three and the island shape stay exactly as planted.
  const species = [...world.species, ...extraSpecies(world, rngFromSeed(world.seed, "extra-species"))];
  species.forEach((species, speciesIndex) => {
    species.members.forEach((member) => {
      prey.push(withGenes({
        speciesIndex,
        aquatic: species.aquatic,
        homeX: member.x + 0.5,
        homeY: member.y + 0.5,
        x: member.x + 0.5,
        y: member.y + 0.5,
        vx: 0,
        vy: 0,
        hunger: range(rng, 0.25, 0.8),
        state: "wander", // wander | seek | eat | flee | sleep | shelter | dead
        target: null,
        wanderAngle: range(rng, 0, Math.PI * 2),
        sparkle: 0,
        facingRight: true,
        sex: rng() < 0.5 ? "male" : "female",
        age: range(rng, 60, 300),
        lifespan: range(rng, 800, 1700),
        breedCooldown: range(rng, 0, 60),
        starveIn: 45,
      }, founderGenes(rng)));
    });
  });

  // Two predators, denning at the forest edge (or any land).
  const dens = world.trees.length > 0 ? world.trees : landSpots;
  const predators = [];
  for (let i = 0; i < 2 && dens.length > 0; i++) {
    const den = pick(rng, dens);
    predators.push(withGenes({
      name: PREDATOR_NAMES[Math.floor(rng() * PREDATOR_NAMES.length)],
      x: den.x + 0.5,
      y: den.y + 0.5,
      vx: 0,
      vy: 0,
      hunger: range(rng, 0.4, 0.85),
      state: "prowl", // prowl | hunt | nap | dead
      napIn: 0,
      wanderAngle: range(rng, 0, Math.PI * 2),
      facingRight: true,
      hue: Math.floor(range(rng, 18, 38)),
      // The founding pair is one male, one female.
      sex: i === 0 ? "male" : "female",
      age: range(rng, 180, 420),
      lifespan: range(rng, 1300, 2500),
      breedCooldown: range(rng, 0, 30),
      starveIn: 300,
    }, founderGenes(rng)));
  }

  // Flora draws from its own stream (v0.12.2): tuning trees must not
  // reshuffle every animal's life, and vice versa.
  const floraRng = rngFromSeed(world.seed, "flora");
  return {
    world, species, foods, prey, predators, flora: createFlora(world, floraRng), time: 0, catches: 0, meals: 0,
    births: 0, deaths: 0, baselinePrey: Math.max(1, prey.filter((p) => !p.aquatic).length), rng, floraRng,
  };
}

function biomeAt(world, x, y) {
  const cx = Math.max(0, Math.min(world.width - 1, Math.floor(x)));
  const cy = Math.max(0, Math.min(world.height - 1, Math.floor(y)));
  return world.cells[cy * world.width + cx];
}

function elevationAtCell(world, x, y) {
  const cx = Math.max(0, Math.min(world.width - 1, Math.floor(x)));
  const cy = Math.max(0, Math.min(world.height - 1, Math.floor(y)));
  return world.elevation[cy * world.width + cx];
}

function steer(agent, tx, ty, speed, dt, world) {
  speed *= agent.geneFx?.speed ?? 1;
  const dx = tx - agent.x;
  const dy = ty - agent.y;
  const dist = Math.hypot(dx, dy);
  const biome = world ? biomeAt(world, agent.x, agent.y) : "grass";
  const inWater = !BIOMES[biome].land;
  // Arrive behaviour (v0.8.2): ease off near the target and stop
  // inside a deadzone, instead of overshooting the point every frame
  // and flipping facing left-right like a broken toy. With physics
  // (v0.10.0) the stop is a deceleration, not a freeze.
  if (dist < 0.12) {
    integrateVelocity(agent, 0, 0, dt, inWater);
    agent.lastDx = agent.vx * dt;
    agent.lastDy = agent.vy * dt;
    agent.x += agent.lastDx;
    agent.y += agent.lastDy;
    return dist;
  }
  let effective = speed * Math.min(1, dist / 1.2) * terrainFactor(biome);
  if (world) {
    const gain = (elevationAtCell(world, tx, ty) - elevationAtCell(world, agent.x, agent.y)) / Math.max(1, dist);
    effective *= slopeFactor(gain);
  }
  integrateVelocity(agent, (dx / dist) * effective, (dy / dist) * effective, dt, inWater);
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
  const seasonRegrow = seasonFactors(season).regrow;
  return {
    isNight,
    isTwilight,
    raining,
    regrowFactor: seasonRegrow * (raining ? 3 : 1),
    foodCap: seasonFactors(season).foodCap,
    predatorDrive: (isNight ? 1.5 : isTwilight ? 1.25 : 0.8) * (raining ? 0.6 : 1),
    preyActivity: isNight ? 0.25 : isTwilight ? 1.2 : 1,
  };
}

/**
 * Reproduction pressure (v0.9.0), pure for tests.
 * Prey breed in proportion to food per mouth; predators breed in
 * proportion to prey abundance relative to the founding population,
 * throttled as predator numbers grow. Plenty -> many young; scarcity
 * -> few. This is the feedback loop that keeps the island bounded.
 */
export function reproductionFactors(eco) {
  const landPrey = eco.prey.filter((p) => !p.aquatic && p.state !== "dead").length;
  const alivePredators = eco.predators.filter((p) => p.state !== "dead").length;
  const totalFood = eco.foods.reduce((sum, f) => sum + f.amount, 0);
  const alivePrey = eco.prey.filter((p) => p.state !== "dead").length;
  const foodPerPrey = totalFood / Math.max(1, alivePrey);
  // Soft carrying capacity (long-run check 2026-12-19): food alone
  // never throttled breeding — bushes sat ~80% full while the herd
  // boomed to the hard cap, then crashed to zero as one cohort.
  // Breeding now eases off as the island fills.
  const crowding = Math.max(0.08, Math.min(1, 1 - alivePrey / 72));
  return {
    preyFactor: Math.max(0, Math.min(1.5, foodPerPrey / 1.4)) * crowding,
    predatorFactor:
      Math.max(0, Math.min(1.5, landPrey / Math.max(1, eco.baselinePrey))) *
      Math.max(0.15, Math.min(1, 1.5 / Math.max(1, alivePredators))),
    landPrey,
  };
}

function kill(eco, agent) {
  if (agent.state === "dead") return;
  agent.state = "dead";
  agent.deadIn = 5;
  agent.sparkle = 1;
  eco.deaths++;
}

function tryBreedPrey(eco, dt, factor) {
  const { prey, rng } = eco;
  const alive = prey.filter((p) => p.state !== "dead");
  if (factor <= 0.05) return;
  // Per-species counts (long-run check 2026-12-20): with six species
  // sharing one island-wide cap, one lucky species boomed to 30+
  // while others sat extinct — and at the 42 cap the extinct ones
  // could not even recolonise. Breeding now eases off per species
  // past ~7 and rare species get a small boost, so all six stay
  // visible; recolonisation is allowed slightly past the cap.
  const counts = eco.species.map((_, i) => alive.filter((a) => a.speciesIndex === i).length);
  // Colonisation: a near-empty island whose bushes are full draws a
  // new pair across the water (v0.9.1). Without it, one bad night
  // left the diorama empty forever.
  const extinctSpecies = eco.species.findIndex(
    (_, i) => !alive.some((a) => a.speciesIndex === i),
  );
  if ((alive.length <= 3 || extinctSpecies >= 0) && alive.length < 48 && factor > 0.3 && rng() < dt * 0.004) {
    const speciesIndex = extinctSpecies >= 0
      ? extinctSpecies
      : Math.floor(rng() * eco.species.length);
    const species = eco.species[speciesIndex];
    const home = species.members[0] || { x: 10, y: 10 };
    for (const sex of ["male", "female"]) {
      const spot = spawnPoint(
        eco.world, species.aquatic,
        home.x + 0.5 + (rng() - 0.5), home.y + 0.5 + (rng() - 0.5),
        home.x + 0.5, home.y + 0.5,
      );
      prey.push(withGenes({
        speciesIndex, aquatic: species.aquatic,
        homeX: home.x + 0.5, homeY: home.y + 0.5,
        x: spot.x, y: spot.y,
        vx: 0, vy: 0, hunger: 0.35, state: "wander", target: null,
        wanderAngle: range(rng, 0, Math.PI * 2), sparkle: 1,
        facingRight: true, sex,
        age: range(rng, 120, 300), lifespan: range(rng, 800, 1700),
        breedCooldown: 0, starveIn: 45,
      }, founderGenes(rng)));
    }
    eco.immigrations = (eco.immigrations || 0) + 1;
    return;
  }
  if (alive.length >= 42) return;
  for (const a of alive) {
    if (a.sex !== "female" || a.age < 90 || a.breedCooldown > 0 || a.hunger > 0.4) continue;
    const mate = alive.find(
      (b) => b !== a && b.sex === "male" && b.speciesIndex === a.speciesIndex &&
        b.age >= 90 && b.breedCooldown <= 0 && b.hunger < 0.45 &&
        Math.hypot(b.x - a.x, b.y - a.y) < 2.2,
    );
    if (!mate) continue;
    // A fed pair in reach may or may not breed; food abundance is
    // the dial. Expected wait at factor 1 is about 50 seconds.
    const speciesFactor = Math.max(0.04, Math.min(1.5, (10 - counts[a.speciesIndex]) / 6));
    if (rng() < dt * 0.05 * factor * speciesFactor * (a.geneFx?.fertility ?? 1)) {
      a.breedCooldown = 90;
      mate.breedCooldown = 90;
      a.hunger = Math.min(1, a.hunger + 0.25);
      const litter = rng() < 0.45 * factor * Math.min(1, speciesFactor) ? 2 : 1;
      for (let i = 0; i < litter; i++) {
        const spot = spawnPoint(
          eco.world, a.aquatic,
          a.x + (rng() - 0.5), a.y + (rng() - 0.5), a.x, a.y,
        );
        prey.push(withGenes({
          speciesIndex: a.speciesIndex,
          aquatic: a.aquatic,
          homeX: a.homeX, homeY: a.homeY,
          x: spot.x, y: spot.y,
          vx: 0, vy: 0, hunger: 0.3, state: "wander", target: null,
          wanderAngle: range(rng, 0, Math.PI * 2), sparkle: 1,
          facingRight: a.facingRight,
          sex: rng() < 0.5 ? "male" : "female",
          age: 0, lifespan: range(rng, 800, 1700),
          breedCooldown: 0, starveIn: 45,
        }, inheritGenes(rng, a.genes, mate.genes)));
        eco.births++;
      }
      return;
    }
  }
}

function tryBreedPredators(eco, dt, factor) {
  const { predators, rng } = eco;
  const alive = predators.filter((p) => p.state !== "dead");
  if (alive.length >= 3 || factor <= 0.05) return;
  // Immigration: if predators died out but prey are plentiful, a new
  // predator eventually swims to the island — prey abundance is what
  // draws the next generation of hunters.
  if (alive.length === 0 && factor > 0.6 && rng() < dt * 0.008) {
    const dens = eco.world.trees.length > 0 ? eco.world.trees : eco.world.flowers;
    const den = dens.length > 0 ? pick(rng, dens) : { x: 10, y: 10 };
    // A pair swims over together (v0.9.1): the lone immigrant of
    // v0.9.0 could never breed, so the line always died with her.
    for (const sex of ["male", "female"]) {
      const spot = spawnPoint(
        eco.world, false,
        den.x + 0.5 + (rng() - 0.5), den.y + 0.5 + (rng() - 0.5),
        den.x + 0.5, den.y + 0.5,
      );
      predators.push(withGenes({
        name: PREDATOR_NAMES[Math.floor(rng() * PREDATOR_NAMES.length)],
        x: spot.x, y: spot.y,
        vx: 0, vy: 0, hunger: 0.4,
        state: "prowl", napIn: 0,
        wanderAngle: range(rng, 0, Math.PI * 2), facingRight: true,
        hue: Math.floor(range(rng, 18, 38)),
        sex, age: 300, lifespan: range(rng, 1300, 2500),
        breedCooldown: 60, starveIn: 300,
      }, founderGenes(rng)));
    }
    eco.immigrations = (eco.immigrations || 0) + 1;
    return;
  }
  const female = alive.find(
    (p) => p.sex === "female" && p.age >= 180 && p.breedCooldown <= 0 && p.hunger < 0.75 && p.state !== "hunt",
  );
  const male = alive.find(
    (p) => p.sex === "male" && p.age >= 180 && p.breedCooldown <= 0 && p.hunger < 0.75 && p.state !== "hunt",
  );
  if (!female || !male) return;
  if (Math.hypot(male.x - female.x, male.y - female.y) > 4) return;
  if (rng() < dt * 0.025 * factor * (female.geneFx?.fertility ?? 1)) {
    female.breedCooldown = 600;
    male.breedCooldown = 600;
    female.hunger = Math.min(1, female.hunger + 0.3);
    predators.push(withGenes({
      name: PREDATOR_NAMES[Math.floor(rng() * PREDATOR_NAMES.length)],
      x: female.x, y: female.y, vx: 0, vy: 0, hunger: 0.35,
      state: "prowl", napIn: 0,
      wanderAngle: range(rng, 0, Math.PI * 2), facingRight: female.facingRight,
      hue: Math.floor(range(rng, 18, 38)),
      sex: rng() < 0.5 ? "male" : "female",
      age: 0, lifespan: range(rng, 1300, 2500),
      breedCooldown: 0, starveIn: 300,
    }, inheritGenes(rng, female.genes, male.genes)));
    eco.births++;
  }
}

export function stepEcosystem(eco, dt, env = {}) {
  dt = Math.min(dt, 0.05);
  eco.time += dt;
  const { world, foods, prey, predators, rng } = eco;
  stepFlora(eco.flora, dt, {
    hour: env.hour ?? 12,
    weather: env.weather ?? world.weather,
    season: env.season ?? world.season,
  }, eco.floraRng ?? rng);
  const factors = environmentFactors(
    env.hour ?? 12,
    env.weather ?? world.weather,
    env.season ?? world.season,
  );
  eco.factors = factors;

  for (const food of foods) {
    // Slow regrowth + wandering pantry (v0.13.0, garden owner's
    // request): a depleted source stays empty for a while, then
    // reappears at a random spot anywhere on the map, so animals
    // must explore instead of camping one bush forever.
    if (food.respawnIn > 0) {
      food.respawnIn -= dt;
      food.amount = 0;
      if (food.respawnIn <= 0) {
        const cells = [];
        world.cells.forEach((biome, i) => {
          const ok = food.aquatic ? !BIOMES[biome].land : BIOMES[biome].land && biome !== "snow";
          if (ok) cells.push(i);
        });
        if (cells.length > 0) {
          const cell = pick(rng, cells);
          food.x = (cell % world.width) + 0.5;
          food.y = Math.floor(cell / world.width) + 0.5;
        }
        food.amount = range(rng, 0.55, 1) * factors.foodCap;
        food.hue = food.aquatic ? 160 : Math.floor(range(rng, 330, 390)) % 360;
      }
      continue;
    }
    if (food.amount <= 0.15) {
      food.amount = 0;
      food.respawnIn = range(rng, 500, 1000) / Math.max(0.7, factors.regrowFactor);
      continue;
    }
    if (food.amount < factors.foodCap) {
      food.amount = Math.min(factors.foodCap, food.amount + dt * 0.0012 * factors.regrowFactor);
    }
    if (food.aquatic) {
      // Plankton drifts on a slow current and stays in the water.
      food.drift = (food.drift ?? rng() * Math.PI * 2) + dt * 0.05;
      const nx = food.x + Math.cos(food.drift) * dt * 0.12;
      const ny = food.y + Math.sin(food.drift) * dt * 0.12;
      if (isWater(world, nx, ny)) {
        food.x = nx;
        food.y = ny;
      } else {
        food.drift += Math.PI;
      }
    }
  }

  for (const animal of prey) {
    if (animal.state === "dead") {
      animal.deadIn -= dt;
      continue;
    }
    animal.age += dt;
    animal.breedCooldown = Math.max(0, animal.breedCooldown - dt);
    animal.sparkle = Math.max(0, animal.sparkle - dt);
    animal.hunger = Math.min(1, animal.hunger + dt * 0.004 * (animal.geneFx?.hunger ?? 1) * (factors.isNight ? 0.45 : factors.isTwilight ? 1.25 : 1));
    if (animal.hunger >= 0.98) {
      animal.starveIn -= dt;
    } else {
      animal.starveIn = 45;
    }
    if (animal.age >= animal.lifespan || animal.starveIn <= 0) {
      kill(eco, animal);
      continue;
    }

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
      // Burrow refuge (v0.9.1): prey that reaches home dives in and
      // the predator loses it — otherwise hunters wipe out the last
      // land species while aquatic species thrive untouched.
      if (Math.hypot(animal.homeX - animal.x, animal.homeY - animal.y) < 1.2) {
        animal.state = "shelter";
        steer(animal, animal.homeX, animal.homeY, 2, dt, world);
        keepInHabitat(eco, animal, animal.aquatic);
        continue;
      }
      animal.state = "flee";
      const awayX = animal.x + (animal.x - threat.x) * 2;
      const awayY = animal.y + (animal.y - threat.y) * 2;
      steer(animal, awayX, awayY, 3.8, dt, world);
      keepInHabitat(eco, animal, animal.aquatic);
      continue;
    }

    // Night: go home and sleep (unless starving). Rain: shelter at
    // home. Twilight is prime grazing time.
    const homeDistNow = Math.hypot(animal.homeX - animal.x, animal.homeY - animal.y);
    if (!animal.aquatic && factors.isNight && animal.hunger < 0.92) {
      if (homeDistNow > 0.7) {
        animal.state = "seek";
        steer(animal, animal.homeX, animal.homeY, 2.2, dt, world);
        keepInHabitat(eco, animal, animal.aquatic);
      } else {
        animal.state = "sleep";
      }
      continue;
    }
    // An animal already eating finishes its meal first: sheltering
    // mid-meal at hunger 0.45-0.75 looped forever on rainy islands
    // (eat a bite, shelter, get hungry, repeat) so nobody ever got
    // fed enough to breed and meals stayed at zero (found 2026-12-19
    // running seed "dao-31" for two hours: 0 meals, full bushes).
    if (!animal.aquatic && factors.raining && animal.state !== "eat" && animal.hunger >= 0.45 && animal.hunger < 0.75) {
      if (homeDistNow > 0.7) {
        animal.state = "seek";
        steer(animal, animal.homeX, animal.homeY, 1.3, dt, world);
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
      let bestScore = Infinity;
      for (const food of foods) {
        if (food.aquatic !== animal.aquatic || food.amount < 0.15) continue;
        const d = Math.hypot(food.x - animal.x, food.y - animal.y);
        // Crowding penalty (v0.13.1): a bush already mobbed by
        // others looks far away, so the herd spreads over the
        // island instead of orbiting one source.
        let crowd = 0;
        for (const other of prey) {
          if (other !== animal && other.state !== "dead" && other.target === food) crowd++;
        }
        const score = d + crowd * 12 - food.amount * 2;
        if (score < bestScore) {
          best = food;
          bestDist = d;
          bestScore = score;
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
        if (best && best === animal.target) {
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
          steer(animal, best.x, best.y, 1.7, dt, world);
          keepInHabitat(eco, animal, animal.aquatic);
        }
        continue;
      }
    }

    // Mate seeking: a fed adult off cooldown looks for the nearest
    // opposite-sex adult of its species. Without this, pairs almost
    // never meet and the island quietly goes extinct.
    if (animal.age >= 90 && animal.breedCooldown <= 0 && animal.hunger < 0.45 && !factors.isNight) {
      let mate = null;
      let mateDist = Infinity;
      for (const other of prey) {
        if (other === animal || other.state === "dead" || other.sex === animal.sex) continue;
        if (other.speciesIndex !== animal.speciesIndex || other.age < 90) continue;
        const d = Math.hypot(other.x - animal.x, other.y - animal.y);
        if (d < mateDist) { mate = other; mateDist = d; }
      }
      if (mate && mateDist > 1.6) {
        animal.state = "seek";
        steer(animal, mate.x, mate.y, 1.5, dt, world);
        keepInHabitat(eco, animal, animal.aquatic);
        continue;
      }
      if (mate) {
        animal.state = "wander";
        continue; // stay close; tryBreedPrey rolls the dice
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
    steer(animal, tx, ty, 0.85 * factors.preyActivity, dt, world);
    keepInHabitat(eco, animal, animal.aquatic);
  }

  for (const predator of predators) {
    if (predator.state === "dead") {
      predator.deadIn -= dt;
      continue;
    }
    predator.age += dt;
    predator.breedCooldown = Math.max(0, predator.breedCooldown - dt);
    if (predator.hunger >= 0.98) {
      predator.starveIn -= dt;
    } else {
      predator.starveIn = 300;
    }
    if (predator.age >= predator.lifespan || predator.starveIn <= 0) {
      kill(eco, predator);
      continue;
    }
    if (predator.state === "nap") {
      predator.napIn -= dt;
      if (predator.napIn <= 0) {
        predator.state = "prowl";
        predator.lockedTarget = null;
      }
      continue;
    }
    predator.hunger = Math.min(1, predator.hunger + dt * 0.0032 * (predator.geneFx?.hunger ?? 1) * factors.predatorDrive);
    // Mate seeking (v0.9.1): a fed adult off cooldown actively looks
    // for its mate, like prey do. Before, this ran for one frame when
    // a nap ended, so pairs almost never met and no cubs were born.
    if (predator.age >= 180 && predator.breedCooldown <= 0 && predator.hunger < 0.62) {
      const mate = predators.find(
        (p) => p !== predator && p.state !== "dead" && p.sex !== predator.sex && p.age >= 180,
      );
      if (mate && Math.hypot(mate.x - predator.x, mate.y - predator.y) > 2.5) {
        predator.state = "prowl";
        steer(predator, mate.x, mate.y, 1.6, dt, world);
        keepInHabitat(eco, predator, false);
        continue;
      }
    }
    if (predator.hunger > 0.74) {
      let target = null;
      let targetDist = Infinity;
      for (const animal of prey) {
        if (animal.aquatic || animal.state === "dead" || animal.state === "sleep" || animal.state === "shelter") continue;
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
      if (locked && !locked.aquatic && locked.state !== "dead") {
        const lockedDist = Math.hypot(locked.x - predator.x, locked.y - predator.y);
        predator.lockIn = (predator.lockIn || 0) - dt;
        if (lockedDist < 18 && predator.lockIn > 0) {
          if (locked.state === "sleep" || locked.state === "shelter") {
            // Prey dove into its burrow: wait it out instead of
            // swapping targets every time it shelters (v0.13.0).
            target = null;
            targetDist = Infinity;
          } else if (targetDist > lockedDist * 0.55) {
            target = locked;
            targetDist = lockedDist;
          }
        }
      }
      if (target && target !== predator.lockedTarget) {
        predator.lockedTarget = target;
        predator.lockIn = 20;
      }
      if (target) {
        predator.state = "hunt";
        steer(predator, target.x, target.y, (targetDist < 3 ? 4.1 : 3.7) * (factors.isNight ? 1.08 : factors.raining ? 0.85 : 1), dt, world);
        keepInHabitat(eco, predator, false);
        if (targetDist < 0.8 * (target.geneFx?.catch ?? 1)) {
          // Caught prey dies now (v0.9.0); the predator naps fed.
          kill(eco, target);
          predator.hunger = 0.05;
          predator.state = "nap";
          predator.napIn = 150;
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
      world,
    );
    keepInHabitat(eco, predator, false);
  }

  const repro = reproductionFactors(eco);
  tryBreedPrey(eco, dt, repro.preyFactor);
  tryBreedPredators(eco, dt, repro.predatorFactor);

  // Remove faded corpses.
  for (let i = prey.length - 1; i >= 0; i--) {
    if (prey[i].state === "dead" && prey[i].deadIn <= 0) prey.splice(i, 1);
  }
  for (let i = predators.length - 1; i >= 0; i--) {
    if (predators[i].state === "dead" && predators[i].deadIn <= 0) predators.splice(i, 1);
  }

  return eco;
}
