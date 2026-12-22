import test from "node:test";
import assert from "node:assert/strict";
import { generateWorld } from "../src/world.js";
import { createEcosystem, stepEcosystem } from "../src/ecology.js";

function run(seed, seconds) {
  const eco = createEcosystem(generateWorld(seed));
  const steps = Math.round(seconds / 0.05);
  for (let i = 0; i < steps; i++) stepEcosystem(eco, 0.05);
  return eco;
}

test("the ecosystem is deterministic for a seed", () => {
  const a = run("bánh mì 26", 30);
  const b = run("bánh mì 26", 30);
  assert.deepEqual(
    a.prey.map((p) => [p.x.toFixed(4), p.y.toFixed(4), p.state]),
    b.prey.map((p) => [p.x.toFixed(4), p.y.toFixed(4), p.state]),
  );
  assert.equal(a.catches, b.catches);
});

test("food exists, gets eaten, and regrows", () => {
  const eco = run("muse", 180);
  assert.ok(eco.foods.length >= 8, "the island has a pantry");
  assert.ok(eco.meals > 0, "someone finished a meal");
  const before = eco.foods[0].amount;
  eco.foods[0].amount = 0.2;
  for (let i = 0; i < 200; i++) stepEcosystem(eco, 0.05);
  assert.ok(eco.foods[0].amount > 0.2, "bushes regrow");
  void before;
});

test("predators hunt, prey flee, nobody leaves the island", () => {
  const eco = run("duy", 240);
  assert.ok(eco.predators.length >= 1);
  assert.ok(eco.catches > 0, "a predator caught someone in four minutes");
  for (const animal of [...eco.prey, ...eco.predators]) {
    assert.ok(animal.x >= 0 && animal.x <= eco.world.width);
    assert.ok(animal.y >= 0 && animal.y <= eco.world.height);
  }
  // Death is real now: corpses fade and are removed.
  const later = run("duy", 300);
  assert.ok(later.prey.every((p) => p.state !== "dead" || p.deadIn > 0));
});

test("hour, weather and season bend the food chain", async () => {
  const { environmentFactors } = await import("../src/ecology.js");
  const noon = environmentFactors(12, "nắng trong", "mùa hạ");
  const night = environmentFactors(23, "nắng trong", "mùa hạ");
  const rain = environmentFactors(12, "mưa rào", "mùa xuân");
  const winter = environmentFactors(12, "nắng trong", "mùa đông");
  assert.ok(night.isNight && night.predatorDrive > noon.predatorDrive);
  assert.ok(night.preyActivity < noon.preyActivity);
  assert.ok(rain.regrowFactor > noon.regrowFactor * 2, "rain feeds the bushes");
  assert.ok(rain.predatorDrive < noon.predatorDrive, "predators shelter from rain");
  assert.ok(winter.regrowFactor < noon.regrowFactor && winter.foodCap < 1, "winter is scarce");

  // At night most land prey go home to sleep.
  const eco = createEcosystem(generateWorld("bánh mì 26"));
  for (let i = 0; i < 900; i++) stepEcosystem(eco, 0.05, { hour: 23 });
  const land = eco.prey.filter((p) => !p.aquatic && p.state !== "dead");
  const asleep = land.filter((p) => p.state === "sleep").length;
  assert.ok(asleep >= Math.ceil(land.length / 2), `most prey asleep at night (${asleep}/${land.length})`);
});

test("the island clock flows, wraps, and pauses", async () => {
  const { advanceHour } = await import("../src/clock.js");
  assert.ok(Math.abs(advanceHour(12, 60, 1) - 13) < 1e-9, "one real minute = one island hour at x1");
  assert.ok(Math.abs(advanceHour(23.5, 60, 1) - 0.5) < 1e-9, "wraps past midnight");
  assert.equal(advanceHour(12, 600, 60, true), 12, "paused means frozen");
  assert.ok(Math.abs(advanceHour(12, 10, 60) - 22) < 1e-9, "x60 fast-forwards");
});

test("animals do not shake in place and predators commit to prey", () => {
  const eco = createEcosystem(generateWorld("bánh mì 26"));
  const flips = new Map(eco.prey.map((p) => [p, 0]));
  const prevFacing = new Map(eco.prey.map((p) => [p, p.facingRight]));
  const switches = new Map(eco.predators.map((p) => [p, 0]));
  const prevLock = new Map(eco.predators.map((p) => [p, null]));
  for (let i = 0; i < 2400; i++) {
    stepEcosystem(eco, 0.05, { hour: 12 });
    for (const p of eco.prey) {
      if (!flips.has(p)) { flips.set(p, 0); prevFacing.set(p, p.facingRight); }
      if (p.facingRight !== prevFacing.get(p)) {
        flips.set(p, flips.get(p) + 1);
        prevFacing.set(p, p.facingRight);
      }
    }
    for (const p of eco.predators) {
      if (!switches.has(p)) { switches.set(p, 0); prevLock.set(p, null); }
      if (p.lockedTarget && prevLock.get(p) && p.lockedTarget !== prevLock.get(p)) {
        switches.set(p, switches.get(p) + 1);
      }
      if (p.lockedTarget) prevLock.set(p, p.lockedTarget);
    }
  }
  const worstFlips = Math.max(...flips.values());
  assert.ok(worstFlips < 90, `no head-shaking: worst facing flips ${worstFlips} in 120s`);
  const totalSwitches = [...switches.values()].reduce((a, b) => a + b, 0);
  assert.ok(totalSwitches <= eco.catches + 4, `predators commit: ${totalSwitches} switches, ${eco.catches} catches`);
});

test("life cycle: births, deaths, bounded population", async () => {
  const { reproductionFactors } = await import("../src/ecology.js");
  const eco = createEcosystem(generateWorld("bánh mì 26"));
  // Founding predators are a male/female pair; prey have both sexes.
  assert.deepEqual(eco.predators.map((p) => p.sex).sort(), ["female", "male"]);
  assert.ok(new Set(eco.prey.map((p) => p.sex)).size === 2);
  // Reproduction pressure responds to abundance.
  const scarce = reproductionFactors({ ...eco, prey: eco.prey.slice(0, 10), foods: eco.foods.map((f) => ({ ...f, amount: 0.01 })) });
  const plenty = reproductionFactors(eco);
  assert.ok(plenty.preyFactor > scarce.preyFactor, "more food per mouth, more breeding");
  assert.ok(scarce.predatorFactor < plenty.predatorFactor, "fewer prey, fewer predator young");
  for (let i = 0; i < 12000; i++) stepEcosystem(eco, 0.05, { hour: 12 });
  assert.ok(eco.births > 0, `births happened (${eco.births})`);
  assert.ok(eco.deaths > 0, `deaths happened (${eco.deaths})`);
  assert.ok(eco.prey.length > 0 && eco.prey.length <= 42, `prey bounded (${eco.prey.length})`);
  assert.ok(eco.predators.length <= 6, `predators bounded (${eco.predators.length})`);
});

test("speed fast-forwards the ecosystem, pause freezes it (v0.9.1)", async () => {
  const { ecologySubsteps } = await import("../src/clock.js");
  const slow = ecologySubsteps(0.016, 1, false);
  assert.equal(slow.steps, 1);
  const fast = ecologySubsteps(0.016, 60, false);
  assert.ok(fast.steps >= 19 && fast.stepDt <= 0.05, "x60 is substepped, stable");
  assert.ok(Math.abs(fast.steps * fast.stepDt - 0.96) < 1e-9, "x60 simulates 60x time");
  assert.equal(ecologySubsteps(0.016, 60, true).steps, 0, "pause freezes animals");
});

test("long run with a cycling clock: islands do not empty out (v0.9.1)", () => {
  // v0.9.0 was balanced at fixed noon; with real day/night cycling
  // 17/20 sampled islands had no prey left after 60 minutes.
  for (const seed of ["muse", "bánh mì 26", "errify", "duy"]) {
    const eco = createEcosystem(generateWorld(seed));
    let hour = 12;
    for (let i = 0; i < 54000; i++) {
      hour = (hour + 0.05 / 60) % 24;
      stepEcosystem(eco, 0.05, { hour });
    }
    const prey = eco.prey.filter((a) => a.state !== "dead").length;
    assert.ok(prey > 0, `${seed} still has prey after 45 cycling minutes (${prey})`);
    assert.ok(eco.births > 0 && eco.deaths > 0, `${seed} had births and deaths`);
  }
});

test("rainy islands: prey finish meals instead of sheltering mid-bite", () => {
  // Seed "dao-31" is a rainy island: sheltering at hunger 0.45-0.75
  // interrupted every meal, so in two simulated hours meals stayed
  // at 0, nobody got fed enough to breed, and the population only
  // survived on immigration. Eating animals must finish first.
  const eco = createEcosystem(generateWorld("dao-31"));
  assert.equal(eco.world.weather, "mưa rào");
  let hour = 9;
  for (let i = 0; i < 24000; i++) {
    hour = (hour + 0.05 / 60) % 24;
    stepEcosystem(eco, 0.05, { hour });
  }
  assert.ok(eco.meals > 0, `rainy prey completed meals (${eco.meals} in 20 min)`);
});

test("physics: terrain resistance, slope, inertia, no walking on water", async () => {
  const { terrainFactor, slopeFactor, integrateVelocity } = await import("../src/physics.js");
  assert.ok(terrainFactor("swamp") < terrainFactor("grass"), "swamp slows you down");
  assert.ok(terrainFactor("shallow") < terrainFactor("beach"), "wading is slow");
  assert.ok(slopeFactor(0.2) < 1 && slopeFactor(-0.2) > 1, "uphill slow, downhill quick");
  const agent = { vx: 0, vy: 0 };
  integrateVelocity(agent, 3, 0, 0.05, false);
  assert.ok(agent.vx > 0 && agent.vx < 3, "inertia: no instant full speed");
  const swimmer = { vx: 0, vy: 0 };
  integrateVelocity(swimmer, 3, 0, 0.05, true);
  assert.ok(swimmer.vx < agent.vx, "water is more sluggish than land");

  const eco = createEcosystem(generateWorld("bánh mì 26"));
  for (let i = 0; i < 6000; i++) {
    stepEcosystem(eco, 0.05, { hour: 12 });
    for (const p of eco.prey) {
      if (p.aquatic || p.state === "dead") continue;
      const biome = eco.world.cells[Math.floor(p.y) * eco.world.width + Math.floor(p.x)];
      assert.ok(biome !== "sea" && biome !== "deep-sea" && biome !== "shallow",
        `land prey never in water (${biome})`);
    }
  }
  const bushSpots = new Set(eco.foods.filter((f) => !f.aquatic).map((f) => `${f.x},${f.y}`));
  assert.equal(bushSpots.size, eco.foods.filter((f) => !f.aquatic).length, "bushes do not stack");
});

test("every src import resolves to a real export (no missing file on deploy)", async () => {
  const fs = await import("node:fs");
  const files = fs.readdirSync(new URL("../src", import.meta.url)).filter((f) => f.endsWith(".js"));
  for (const file of files) {
    const source = fs.readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8");
    for (const match of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*"\.\/([\w.-]+)"/g)) {
      const names = match[1].split(",").map((s) => s.trim().split(" as ")[0]).filter(Boolean);
      const mod = await import(`../src/${match[2]}`);
      for (const name of names) {
        assert.ok(name in mod, `${file} imports ${name} from ${match[2]} but it is not exported`);
      }
    }
  }
});

test("flora: trees grow, drought and waterlogging kill, storms strike tall trees", async () => {
  const { createFlora, stepFlora } = await import("../src/flora.js");
  const world = generateWorld("bánh mì 26");
  let seed = 42;
  // mulberry32: the old LCG lost low bits in JS floats and could
  // never roll the rare-event probabilities flora now uses.
  const rng = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const flora = createFlora(world, rng);
  assert.equal(flora.trees.length, world.trees.length);
  const before = flora.trees[0].growth;
  flora.event = null; flora.eventIn = 1e9; flora.moisture = flora.trees[0].optimum;
  for (let i = 0; i < 2000; i++) stepFlora(flora, 0.05, { hour: 0, weather: "nắng trong", season: "mùa xuân" }, rng);
  assert.ok(flora.trees[0].growth >= before, "healthy tree grows");

  const dry = createFlora(world, rng);
  dry.event = "drought"; dry.eventIn = 1e9; dry.moisture = 0.03;
  for (let i = 0; i < 20000; i++) stepFlora(dry, 0.05, { hour: 12, weather: "nắng trong", season: "mùa hạ" }, rng);
  assert.ok(dry.trees.some((t) => t.state === "dead" || t.state === "burned" || t.health < 0.4),
    "drought withers or kills trees");

  const wet = createFlora(world, rng);
  for (const t of wet.trees) { t.optimum = 0.22; t.tolerance = 0.24; }
  wet.event = "rain"; wet.eventIn = 1e9; wet.moisture = 0.97;
  for (let i = 0; i < 20000; i++) stepFlora(wet, 0.05, { hour: 12, weather: "mưa rào", season: "mùa xuân" }, rng);
  assert.ok(wet.trees.some((t) => t.state === "dead" || t.health < 0.4),
    "waterlogging kills dry-loving trees");

  const storm = createFlora(world, rng);
  for (const t of storm.trees) { t.growth = 1; t.health = 0.6; }
  storm.event = "storm"; storm.eventIn = 1e9; storm.moisture = 0.4;
  for (let i = 0; i < 20000 && storm.lightningStrikes === 0; i++) {
    stepFlora(storm, 0.05, { hour: 12, weather: "mưa rào", season: "mùa hạ" }, rng);
  }
  assert.ok(storm.lightningStrikes > 0, "lightning strikes tall trees in storms");
});

test("seasons: seed picks tropical two or temperate four, year cycles", async () => {
  const { climateZone, seasonAt, seasonFactors, DAYS_PER_YEAR } = await import("../src/seasons.js");
  assert.equal(climateZone("duy"), climateZone("duy"), "zone is deterministic");
  const zones = new Set(Array.from({ length: 40 }, (_, i) => climateZone(`seed-${i}`)));
  assert.ok(zones.has("tropical") && zones.has("temperate"), "both zones occur");
  assert.deepEqual(
    [0, 2, 4, 6].map((d) => seasonAt("temperate", d, "mùa xuân")),
    ["mùa xuân", "mùa hạ", "mùa thu", "mùa đông"],
  );
  assert.deepEqual(
    [0, 4].map((d) => seasonAt("tropical", d, "mùa xuân")),
    ["mùa khô", "mùa mưa"],
  );
  assert.equal(seasonAt("temperate", DAYS_PER_YEAR, "mùa xuân"), "mùa xuân", "year wraps");
  assert.ok(seasonFactors("mùa mưa").regrow > seasonFactors("mùa khô").regrow);
  assert.ok(seasonFactors("mùa khô").moistureTarget < seasonFactors("mùa mưa").moistureTarget);
});

test("flora: forest survives full years of seasons without going bald", async () => {
  // Regression (v0.12.2): moisture/health once moved ~10x faster than
  // a season, so every island's forest died and resprouted in sync
  // and sat at 0% living trees most of the time. Measure two full
  // island years with the season clock cycling, both climate zones.
  const { createFlora, stepFlora } = await import("../src/flora.js");
  const { climateZone, seasonAt, DAYS_PER_YEAR } = await import("../src/seasons.js");
  const { rngFromSeed } = await import("../src/prng.js");
  for (const seed of ["duy", "bánh mì 26"]) {
    const world = generateWorld(seed);
    const rng = rngFromSeed(world.seed, "ecology");
    const flora = createFlora(world, rng);
    const total = flora.trees.length;
    let minAlive = 1;
    let aliveSum = 0;
    let samples = 0;
    const seconds = 2 * DAYS_PER_YEAR * 1440;
    for (let t = 0; t < seconds; t += 2) {
      const season = seasonAt(climateZone(world.seed), t / 1440, world.season);
      stepFlora(flora, 2, { hour: (t / 60) % 24, weather: world.weather, season }, rng);
      if (t >= 1440 && t % 120 === 0) {
        const alive = flora.trees.filter((tree) => tree.state === "alive").length / total;
        minAlive = Math.min(minAlive, alive);
        aliveSum += alive;
        samples++;
      }
    }
    assert.ok(minAlive > 0.5, `${seed}: forest never collapses (min ${(minAlive * 100).toFixed(0)}% alive)`);
    assert.ok(aliveSum / samples > 0.8, `${seed}: forest mostly standing (avg ${((aliveSum / samples) * 100).toFixed(0)}% alive)`);
  }
});

test("food: depleted sources wait, then reappear at a random spot", () => {
  const eco = createEcosystem(generateWorld("duy"));
  const food = eco.foods.find((f) => !f.aquatic);
  const oldX = food.x, oldY = food.y;
  food.amount = 0.14;
  stepEcosystem(eco, 0.05, { hour: 12 });
  assert.equal(food.amount, 0, "source eaten to the inedible remainder is depleted");
  assert.ok(food.respawnIn > 20, "and stays empty for a while");
  food.respawnIn = 0.01;
  stepEcosystem(eco, 0.05, { hour: 12 });
  stepEcosystem(eco, 0.05, { hour: 12 });
  assert.ok(food.amount > 0.3, "then reappears with food");
  const biome = eco.world.cells[Math.floor(food.y) * eco.world.width + Math.floor(food.x)];
  assert.ok(biome !== "sea" && biome !== "deep-sea" && biome !== "shallow", "on land");
  assert.ok(food.x !== oldX || food.y !== oldY, "at a new spot");
});

test("mutations: inheritance, new traits, and gene combinations", async () => {
  const { inheritGenes, geneEffects, TRAITS } = await import("../src/genetics.js");
  let s = 42;
  const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  let inherited = 0, mutated = 0;
  for (let i = 0; i < 400; i++) {
    const child = inheritGenes(rng, ["swift"], ["frugal"]);
    if (child.includes("swift") || child.includes("frugal")) inherited++;
    if (child.some((g) => g !== "swift" && g !== "frugal")) mutated++;
    assert.ok(child.length <= 4);
    for (const g of child) assert.ok(TRAITS[g], `known trait ${g}`);
  }
  assert.ok(inherited > 250, `genes pass down (${inherited}/400)`);
  assert.ok(mutated > 10, `new mutations appear (${mutated}/400)`);
  // Combination is more than the sum: swift+frugal = endurance.
  const plain = geneEffects(["swift"]).speed * geneEffects(["frugal"]).speed;
  const combo = geneEffects(["swift", "frugal"]);
  assert.ok(combo.speed > plain, "combo amplifies speed");
  assert.ok(combo.combos.includes("bền bỉ"));
  // Harmful and beneficial both exist, inside and outside.
  const kinds = new Set(Object.values(TRAITS).map((t) => `${t.kind}/${t.where}`));
  assert.ok(kinds.has("beneficial/internal") && kinds.has("harmful/internal"));
  assert.ok([...kinds].some((k) => k.endsWith("/external")));
  // Every living animal carries genes + effects.
  const eco = createEcosystem(generateWorld("duy"));
  for (const a of [...eco.prey, ...eco.predators]) {
    assert.ok(Array.isArray(a.genes) && a.geneFx && a.geneFx.speed > 0);
  }
});

test("more species and tree types, founding island unchanged", () => {
  const world = generateWorld("duy");
  const eco = createEcosystem(world);
  assert.equal(world.species.length, 3, "founding species untouched");
  assert.equal(eco.species.length, 6, "three extra resident species");
  assert.equal(new Set(eco.species.map((s) => s.name)).size, 6, "distinct names");
  for (const s of eco.species.slice(3)) {
    assert.ok(s.members.length > 0 && s.trait && s.diet && s.call);
  }
  const types = new Set(eco.flora.trees.map((t) => t.type));
  assert.ok(types.size >= 3, `varied trees: ${[...types].join(",")}`);
});

test("radio songs: original English lyrics", async () => {
  const { RADIO_SONGS } = await import("../src/audio.js");
  assert.equal(RADIO_SONGS.length, 4);
  for (const song of RADIO_SONGS) {
    assert.ok(song.title && song.lines.length >= 6);
    assert.ok(song.lines.every((line) => /[A-Za-z]/.test(line)));
  }
});

test("christmas week window and song", async () => {
  const { isChristmasWeek } = await import("../src/render.js");
  assert.equal(isChristmasWeek(new Date(2026, 11, 19)), false);
  assert.equal(isChristmasWeek(new Date(2026, 11, 20)), true);
  assert.equal(isChristmasWeek(new Date(2026, 11, 25)), true);
  assert.equal(isChristmasWeek(new Date(2026, 11, 27)), false);
  assert.equal(isChristmasWeek(new Date(2026, 0, 25)), false);
  const { RADIO_SONGS } = await import("../src/audio.js");
  assert.ok(RADIO_SONGS.some((song) => song.title === "Christmas on the Island"));
});
