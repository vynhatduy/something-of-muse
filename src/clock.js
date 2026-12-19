// The island clock (v0.8.0): time flows on its own, the slider scrubs.
//
// At speed 1, one real minute is one island hour — a full day in
// 24 minutes, slow enough to watch the lamp travel, fast enough to
// see dusk arrive. Speeds multiply that; pause freezes the island.

export const CLOCK_SPEEDS = [1, 10, 60];
export const BASE_HOURS_PER_SECOND = 1 / 60;

export function advanceHour(hour, dtSeconds, speed = 1, paused = false) {
  if (paused || dtSeconds <= 0) return ((hour % 24) + 24) % 24;
  const next = hour + dtSeconds * BASE_HOURS_PER_SECOND * speed;
  return ((next % 24) + 24) % 24;
}

/**
 * How much ecosystem time one frame should simulate (v0.9.1).
 * Speed multiplies the whole island, not just the hour label:
 * at x60 animals age, breed and die sixty times faster, split
 * into substeps of at most 0.05s so the simulation stays stable.
 * Pause freezes the ecosystem too. Real dt is capped so a laggy
 * tab does not fast-forward in one giant leap.
 */
export function ecologySubsteps(dtSeconds, speed = 1, paused = false) {
  if (paused || dtSeconds <= 0) return { steps: 0, stepDt: 0 };
  const ecoDt = Math.min(dtSeconds, 0.05) * speed;
  const steps = Math.max(1, Math.ceil(ecoDt / 0.05));
  return { steps, stepDt: ecoDt / steps };
}
