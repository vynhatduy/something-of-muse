// Living trees (v0.11.0, garden owner's request): trees grow, depend
// on weather, die of drought or waterlogging, burn in dry spells, and
// tall trees draw lightning in storms which can set the forest alight.
//
// Pure simulation beside ecology.js, deterministic via the ecosystem
// RNG stream. Soil moisture is island-wide and driven by the world's
// weather/season plus passing events: rain showers, storms (rain +
// lightning) and hot droughts.

import { seasonFactors } from "./seasons.js";

const MOISTURE_PREFERENCE = {
  forest: { optimum: 0.55, tolerance: 0.34 },
  grass: { optimum: 0.5, tolerance: 0.36 },
  swamp: { optimum: 0.82, tolerance: 0.3 },
  desert: { optimum: 0.22, tolerance: 0.24 },
  rock: { optimum: 0.35, tolerance: 0.3 },
  snow: { optimum: 0.45, tolerance: 0.32 },
  beach: { optimum: 0.4, tolerance: 0.32 },
};

export function createFlora(world, rng) {
  const trees = world.trees.map((tree) => {
    const biome = world.cells[tree.y * world.width + tree.x];
    const pref = MOISTURE_PREFERENCE[biome] ?? MOISTURE_PREFERENCE.forest;
    return {
      x: tree.x, y: tree.y, biome,
      optimum: pref.optimum, tolerance: pref.tolerance,
      growth: 0.55 + rng() * 0.45, // 0 sprout .. 1 full-grown (tall)
      health: 0.85 + rng() * 0.15,
      state: "alive", // alive | burning | burned | dead
      stateIn: 0,
    };
  });
  return {
    trees,
    moisture: world.weather === "mưa rào" ? 0.72 : 0.52,
    event: null, // null | "rain" | "storm" | "drought"
    eventIn: 240 + rng() * 480,
    fires: 0,
    lightningStrikes: 0,
  };
}

export function stepFlora(flora, dt, env, rng) {
  const { hour = 12, weather = "", season = "" } = env ?? {};
  const isDay = hour >= 6 && hour < 18;

  // Weather events come and go.
  flora.eventIn -= dt;
  if (flora.eventIn <= 0) {
    if (flora.event) {
      flora.event = null;
      flora.eventIn = 300 + rng() * 600;
    } else {
      const roll = rng();
      flora.event = season === "mùa mưa" || weather === "mưa rào"
        ? (roll < 0.55 ? "storm" : "rain")
        : season === "mùa khô"
          ? (roll < 0.15 ? "rain" : "drought")
          : roll < 0.4 ? "rain" : roll < 0.55 ? "storm" : "drought";
      flora.eventIn = 120 + rng() * 240;
    }
  }

  // Soil moisture: rain wets, sun and drought dry.
  let moistureRate = 0;
  if (flora.event === "rain") moistureRate += 0.004;
  if (flora.event === "storm") moistureRate += 0.006;
  if (flora.event === "drought") moistureRate -= 0.004;
  if (weather === "mưa rào") moistureRate += 0.0012;
  if (isDay && !flora.event) moistureRate -= 0.0006;
  moistureRate += seasonFactors(season).moistureRate;
  flora.moisture = Math.max(0.02, Math.min(0.98, flora.moisture + moistureRate * dt));
  const moisture = flora.moisture;

  const burning = [];
  for (const tree of flora.trees) {
    tree.stateIn -= dt;
    if (tree.state === "burning") {
      burning.push(tree);
      if (tree.stateIn <= 0) {
        tree.state = "burned";
        tree.stateIn = 150 + rng() * 150;
        tree.health = 0;
        tree.growth = 0.05;
      }
      continue;
    }
    if (tree.state === "burned" || tree.state === "dead") {
      // A sprout returns once the soil is livable again.
      if (tree.stateIn <= 0 && Math.abs(moisture - tree.optimum) < tree.tolerance) {
        tree.state = "alive";
        tree.health = 0.7;
        tree.growth = Math.max(0.05, tree.growth);
      }
      continue;
    }

    const stress = Math.abs(moisture - tree.optimum) - tree.tolerance;
    if (stress > 0) {
      // Too dry or too wet for this kind of tree: it withers.
      tree.health -= dt * 0.004 * (1 + stress * 4);
    } else {
      tree.health = Math.min(1, tree.health + dt * 0.002);
      tree.growth = Math.min(1, tree.growth + (dt / 1500) * tree.health);
    }
    if (tree.health <= 0) {
      tree.state = "dead";
      tree.stateIn = 180 + rng() * 180;
      continue;
    }

    // Dry, weakened trees can catch fire in a drought.
    if (moisture < 0.3 && tree.health < 0.65 && rng() < dt * 0.0006) {
      tree.state = "burning";
      tree.stateIn = 18 + rng() * 14;
      flora.fires++;
      burning.push(tree);
      continue;
    }
    // Tall trees draw lightning in a storm.
    if (flora.event === "storm" && tree.growth > 0.85 && rng() < dt * 0.0016 * tree.growth) {
      flora.lightningStrikes++;
      if (moisture < 0.62 || tree.health < 0.7) {
        tree.state = "burning";
        tree.stateIn = 18 + rng() * 14;
        flora.fires++;
        burning.push(tree);
      } else {
        tree.health = Math.max(0.15, tree.health - 0.45);
      }
    }
  }

  // Fire spreads to dry neighbours.
  for (const source of burning) {
    for (const tree of flora.trees) {
      if (tree.state !== "alive") continue;
      const dist = Math.hypot(tree.x - source.x, tree.y - source.y);
      if (dist < 2.6 && moisture < 0.45 && rng() < dt * 0.02 * (1 - moisture)) {
        tree.state = "burning";
        tree.stateIn = 18 + rng() * 14;
        flora.fires++;
      }
    }
  }
  return flora;
}

export function floraSummary(flora) {
  const alive = flora.trees.filter((t) => t.state === "alive").length;
  return {
    total: flora.trees.length,
    alive,
    burning: flora.trees.filter((t) => t.state === "burning").length,
    moisture: flora.moisture,
    event: flora.event,
  };
}
