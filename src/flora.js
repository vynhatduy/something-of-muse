// Living trees (v0.11.0, garden owner's request): trees grow, depend
// on weather, die of drought or waterlogging, burn in dry spells, and
// tall trees draw lightning in storms which can set the forest alight.
//
// Pure simulation beside ecology.js, deterministic via the ecosystem
// RNG stream. Soil moisture is island-wide and driven by the world's
// weather/season plus passing events: rain showers, storms (rain +
// lightning) and hot droughts.
//
// Timescale note (v0.12.2): a season lasts 2-4 island days =
// 2880-5760 ecology seconds. The first version moved moisture and
// tree health on a ~200-second timescale, so moisture slammed between
// 0.02 and 0.98 within hours and the whole forest died and resprouted
// in sync — measured over 30 seeds, every island hit 0% living trees
// and sat bald most of the time. Moisture now relaxes toward a
// season/weather target over ~1000 seconds, health moves over
// ~1000+ seconds, and each tree has its own moisture preference, so
// droughts, floods and fires thin the forest instead of erasing it.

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
    const typeRoll = rng();
    const type = biome === "beach" ? "palm"
      : biome === "rock" || biome === "snow" ? "pine"
      : biome === "swamp" ? "willow"
      : typeRoll < 0.45 ? "round"
      : typeRoll < 0.65 ? "blossom"
      : typeRoll < 0.85 ? "fruit"
      : "pine";
    return {
      x: tree.x, y: tree.y, biome, type,
      // Individual variation: without it every tree of a biome shares
      // one threshold and the forest dies/resprouts all at once.
      optimum: pref.optimum + (rng() - 0.5) * 0.18,
      tolerance: pref.tolerance * (0.85 + rng() * 0.5),
      growth: 0.55 + rng() * 0.45, // 0 sprout .. 1 full-grown (tall)
      health: 0.8 + rng() * 0.2,
      state: "alive", // alive | burning | burned | dead
      stateIn: 0,
    };
  });
  return {
    trees,
    moisture: world.weather === "mưa rào" ? 0.66 : 0.52,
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

  // Soil moisture relaxes toward what the season, the island's base
  // weather and the passing event imply — it never slams to an
  // extreme in minutes, and a dry season ends dry, not bone-dry.
  let target = seasonFactors(season).moistureTarget;
  if (weather === "mưa rào") target += 0.1;
  if (flora.event === "rain") target += 0.18;
  if (flora.event === "storm") target += 0.26;
  if (flora.event === "drought") target -= 0.26;
  if (isDay && !flora.event) target -= 0.03;
  target = Math.max(0.1, Math.min(0.9, target));
  flora.moisture += (target - flora.moisture) * Math.min(1, dt / 650);
  const moisture = flora.moisture;

  const burning = [];
  for (const tree of flora.trees) {
    tree.stateIn -= dt;
    if (tree.state === "burning") {
      burning.push(tree);
      if (tree.stateIn <= 0) {
        tree.state = "burned";
        tree.stateIn = 300 + rng() * 600;
        tree.health = 0;
        tree.growth = 0.05;
      }
      continue;
    }
    if (tree.state === "burned" || tree.state === "dead") {
      // A sprout returns once the soil is livable again. It starts
      // small — regrowth is visible, not an instant full forest.
      if (tree.stateIn <= 0 && Math.abs(moisture - tree.optimum) < tree.tolerance + 0.1) {
        tree.state = "alive";
        tree.health = 0.55 + rng() * 0.3;
        tree.growth = 0.05 + rng() * 0.1;
      }
      continue;
    }

    const stress = Math.abs(moisture - tree.optimum) - tree.tolerance;
    if (stress > 0) {
      // Too dry or too wet for this tree: it withers over most of a
      // season, fastest for the trees furthest from their preference.
      tree.health -= dt * 0.0007 * (1 + stress * 3);
    } else {
      tree.health = Math.min(1, tree.health + dt * 0.0006);
      tree.growth = Math.min(1, tree.growth + (dt / 1500) * tree.health);
    }
    if (tree.health <= 0) {
      tree.state = "dead";
      tree.stateIn = 300 + rng() * 600;
      continue;
    }

    // Dry, weakened trees can catch fire in a drought — rare enough
    // that a fire is an event, not the forest's normal state.
    if (moisture < 0.3 && tree.health < 0.6 && rng() < dt * 0.00004) {
      tree.state = "burning";
      tree.stateIn = 18 + rng() * 14;
      flora.fires++;
      burning.push(tree);
      continue;
    }
    // Tall trees draw lightning in a storm. Wet, healthy trees are
    // only wounded; dry or weakened ones catch.
    if (flora.event === "storm" && tree.growth > 0.85 && rng() < dt * 0.00015 * tree.growth) {
      flora.lightningStrikes++;
      if (moisture < 0.45 || tree.health < 0.45) {
        tree.state = "burning";
        tree.stateIn = 18 + rng() * 14;
        flora.fires++;
        burning.push(tree);
      } else {
        tree.health = Math.max(0.15, tree.health - 0.45);
      }
    }
  }

  // Fire spreads to dry neighbours, patch by patch.
  for (const source of burning) {
    for (const tree of flora.trees) {
      if (tree.state !== "alive") continue;
      const dist = Math.hypot(tree.x - source.x, tree.y - source.y);
      if (dist < 2.4 && moisture < 0.42 && rng() < dt * 0.005 * (1 - moisture)) {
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
