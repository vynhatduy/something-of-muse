// Deterministic pseudo-random number generation.
//
// The whole project rests on one promise: the same seed always grows the
// same world, on any machine, forever. That means no Math.random(), no Date,
// and no platform-dependent behaviour anywhere in the core. Everything here
// is pure integer arithmetic, which JavaScript specifies exactly.

/**
 * Canonical form of a seed, so " Duy ", "duy" and the same word typed with
 * combining diacritics all grow the same world.
 */
export function normalizeSeed(seed) {
  const cleaned = String(seed ?? "")
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  return cleaned === "" ? "muse" : cleaned;
}

// xmur3: turns a string into a function that mints 32-bit hash values.
function xmur3(str) {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return () => {
    h1 ^= h2 ^ h3 ^ h4;
    h2 ^= h1;
    h3 ^= h1;
    h4 ^= h1;
    return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
  };
}

/**
 * A seeded RNG stream. Each concern of the world (terrain, life, story,
 * music...) draws from its own named stream, so adding a new feature to one
 * stream never reshuffles the others. Old seeds keep their old islands.
 */
export function rngFromSeed(seed, stream = "") {
  let [a, b, c, d] = xmur3(`${normalizeSeed(seed)}::${stream}`)();
  // sfc32: small, fast, and good enough for procedural generation.
  const next = () => {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  // Warm up: the first outputs of sfc32 correlate with the seed values.
  for (let i = 0; i < 12; i++) next();
  return next;
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function int(rng, min, maxInclusive) {
  return min + Math.floor(rng() * (maxInclusive - min + 1));
}

export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

export function chance(rng, probability) {
  return rng() < probability;
}

/** Pick with weights: entries are [value, weight] pairs. */
export function weighted(rng, entries) {
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = rng() * total;
  for (const [value, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return entries[entries.length - 1][0];
}
