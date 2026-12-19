// Island seasons (v0.12.0, garden owner's request): some islands sit
// in a tropical zone with two seasons (dry / rainy), others in a
// temperate zone with four (spring, summer, autumn, winter) — the
// seed decides. A year is 12 island days, so at x60 a full year
// passes in about five real minutes and seasons visibly turn.

import { rngFromSeed } from "./prng.js";

export const TEMPERATE_SEASONS = ["mùa xuân", "mùa hạ", "mùa thu", "mùa đông"];
export const TROPICAL_SEASONS = ["mùa khô", "mùa mưa"];
export const DAYS_PER_YEAR = 12;

export function climateZone(seed) {
  return rngFromSeed(seed, "climate")() < 0.5 ? "tropical" : "temperate";
}

export function seasonList(zone) {
  return zone === "tropical" ? TROPICAL_SEASONS : TEMPERATE_SEASONS;
}

/**
 * Season at a point in island time. `startSeason` is the world's
 * generated season (temperate islands begin there; tropical islands
 * begin in the dry season unless their generated season is wet).
 */
export function seasonAt(zone, islandDays, startSeason = "") {
  const list = seasonList(zone);
  let startIndex = list.indexOf(startSeason);
  if (startIndex < 0) startIndex = zone === "tropical" && startSeason === "mùa đông" ? 1 : 0;
  const seasonLength = DAYS_PER_YEAR / list.length;
  const index = Math.floor(islandDays / seasonLength + startIndex) % list.length;
  return list[(index + list.length) % list.length];
}

export function seasonFactors(season) {
  switch (season) {
    case "mùa xuân": return { regrow: 1.6, moistureRate: 0.0004, foodCap: 1 };
    case "mùa hạ": return { regrow: 1.1, moistureRate: -0.0012, foodCap: 1 };
    case "mùa thu": return { regrow: 1.4, moistureRate: 0.0002, foodCap: 1 };
    case "mùa đông": return { regrow: 0.35, moistureRate: 0.0003, foodCap: 0.55 };
    case "mùa khô": return { regrow: 0.45, moistureRate: -0.0018, foodCap: 0.7 };
    case "mùa mưa": return { regrow: 1.9, moistureRate: 0.0018, foodCap: 1 };
    default: return { regrow: 1, moistureRate: 0, foodCap: 1 };
  }
}
