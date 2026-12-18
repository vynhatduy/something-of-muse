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
