// Graphics quality tiers.
//
// Pure configuration and decision logic, kept apart from the renderer
// and the DOM so the auto-tuning rules can be unit-tested. The promise
// (v0.3.0, at the garden owner's request): a laggy machine gets a
// smooth island by default, a strong machine can ask for every last
// detail, and higher always means more detailed and more realistic —
// never just "the same picture, bigger".

export const QUALITY_LEVELS = {
  low: {
    id: "low",
    label: "Thấp",
    // Canvas backing-store scale relative to the 1320x950 base.
    resolutionScale: 0.62,
    // Terrain colour-field samples per cell when pre-rendering.
    terrainStep: 2,
    // Multiplier on biome texture density (grass blades, cracks...).
    textureDensity: 0.3,
    // Canopy layers per tree.
    treeLayers: 2,
    // Animated detail multipliers.
    sparkleDensity: 0.35,
    rainDrops: 60,
    birds: 2,
    fireflyEvery: 12,
    cloudPuffs: 3,
    sunRays: false,
    softShadows: false,
    filmGrain: false,
    // Frame-rate cap: low tier is also the battery-saver tier.
    fpsCap: 30,
  },
  medium: {
    id: "medium",
    label: "Trung bình",
    resolutionScale: 1,
    terrainStep: 4,
    textureDensity: 0.7,
    treeLayers: 4,
    sparkleDensity: 0.7,
    rainDrops: 110,
    birds: 4,
    fireflyEvery: 8,
    cloudPuffs: 4,
    sunRays: true,
    softShadows: false,
    filmGrain: false,
    fpsCap: 60,
  },
  high: {
    id: "high",
    label: "Cao",
    resolutionScale: 1.5,
    terrainStep: 6,
    textureDensity: 1,
    treeLayers: 5,
    sparkleDensity: 1,
    rainDrops: 170,
    birds: 6,
    fireflyEvery: 5,
    cloudPuffs: 5,
    sunRays: true,
    softShadows: true,
    filmGrain: false,
    fpsCap: 0, // uncapped
  },
  ultra: {
    id: "ultra",
    label: "Siêu thực",
    resolutionScale: 2,
    terrainStep: 7,
    textureDensity: 1.7,
    treeLayers: 7,
    sparkleDensity: 1.5,
    rainDrops: 260,
    birds: 9,
    fireflyEvery: 3,
    cloudPuffs: 7,
    sunRays: true,
    softShadows: true,
    filmGrain: true,
    fpsCap: 0,
  },
};

export const QUALITY_ORDER = ["low", "medium", "high", "ultra"];
export const QUALITY_SETTINGS = ["auto", ...QUALITY_ORDER];

export function isQualitySetting(value) {
  return QUALITY_SETTINGS.includes(value);
}

/**
 * First guess for auto mode from device hints, before any frame has
 * been measured. Deliberately conservative: starting one tier too low
 * and stepping up feels better than starting laggy.
 */
export function guessAutoTier({ cores = 4, deviceMemory = null, mobile = false, dpr = 1 } = {}) {
  let score = 0;
  if (cores >= 8) score += 2;
  else if (cores >= 6) score += 1;
  else if (cores <= 2) score -= 2;
  if (deviceMemory !== null) {
    if (deviceMemory >= 8) score += 1;
    else if (deviceMemory <= 2) score -= 2;
  }
  if (mobile) score -= 1;
  if (dpr >= 2.5) score -= 1; // very dense screens cost fill rate
  if (score >= 2) return "high";
  if (score >= 0) return "medium";
  return "low";
}

/** Resolve a user setting ("auto" or a tier) to a concrete tier. */
export function resolveQuality(setting, hints = {}) {
  if (QUALITY_ORDER.includes(setting)) return QUALITY_LEVELS[setting];
  return QUALITY_LEVELS[guessAutoTier(hints)];
}

/**
 * Auto-tuning step, called with the measured average frame time.
 * Downgrades are eager (lag is the enemy), upgrades are cautious and
 * only happen when frames are comfortably fast, so the tier settles
 * instead of oscillating. Returns the tier to use next.
 */
export function nextAutoTier(currentId, avgFrameMs) {
  const index = QUALITY_ORDER.indexOf(currentId);
  if (index < 0 || !Number.isFinite(avgFrameMs) || avgFrameMs <= 0) return currentId;
  if (avgFrameMs > 40 && index > 1) return QUALITY_ORDER[index - 2]; // badly lagging: skip a tier
  if (avgFrameMs > 26 && index > 0) return QUALITY_ORDER[index - 1]; // under ~38 fps: step down
  if (avgFrameMs < 11 && index < QUALITY_ORDER.length - 1) return QUALITY_ORDER[index + 1];
  return currentId;
}
