// The promise of this project, written as tests:
// same seed -> same world, every seed -> a real island, forever.

import { test } from "node:test";
import assert from "node:assert/strict";

import { generateWorld, BIOMES, WIDTH, HEIGHT } from "../src/world.js";
import { normalizeSeed, rngFromSeed } from "../src/prng.js";
import { worldToSvg } from "../src/svg.js";

const SAMPLE_SEEDS = ["muse", "duy", "cà phê", "trăng", "something", "🌱", "a", "một từ rất dài để thử"];

test("same seed grows the identical world", () => {
  assert.deepEqual(generateWorld("duy"), generateWorld("duy"));
});

test("seed spelling variants grow the same world", () => {
  assert.deepEqual(generateWorld("  Duy "), generateWorld("duy"));
  // Precomposed vs combining diacritics must not matter.
  assert.deepEqual(generateWorld("cà phê"), generateWorld("ca\u0300 phe\u0302"));
  assert.equal(normalizeSeed(""), "muse");
});

test("different seeds grow different worlds", () => {
  const islands = new Set(SAMPLE_SEEDS.map((seed) => generateWorld(seed).cells.join(",")));
  assert.equal(islands.size, SAMPLE_SEEDS.length);
});

test("every seed produces a complete island grid", () => {
  for (const seed of SAMPLE_SEEDS) {
    const world = generateWorld(seed);
    assert.equal(world.cells.length, WIDTH * HEIGHT, seed);
    for (const cell of world.cells) assert.ok(cell in BIOMES, `${seed}: ${cell}`);
    // The quantile sea level guarantees a real island, never a puddle or a continent.
    assert.ok(world.stats.landPercent >= 25, `${seed}: land ${world.stats.landPercent}%`);
    assert.ok(world.stats.landPercent <= 55, `${seed}: land ${world.stats.landPercent}%`);
    const counted = Object.values(world.stats.biomeCounts).reduce((a, b) => a + b, 0);
    assert.equal(counted, WIDTH * HEIGHT, seed);
  }
});

test("the island never touches the frame", () => {
  for (const seed of SAMPLE_SEEDS) {
    const world = generateWorld(seed);
    for (let x = 0; x < WIDTH; x++) {
      assert.equal(BIOMES[world.cells[x]].land, false, seed);
      assert.equal(BIOMES[world.cells[(HEIGHT - 1) * WIDTH + x]].land, false, seed);
    }
    for (let y = 0; y < HEIGHT; y++) {
      assert.equal(BIOMES[world.cells[y * WIDTH]].land, false, seed);
      assert.equal(BIOMES[world.cells[y * WIDTH + WIDTH - 1]].land, false, seed);
    }
  }
});

test("species live in biomes that exist on their island", () => {
  for (const seed of SAMPLE_SEEDS) {
    const world = generateWorld(seed);
    assert.equal(world.species.length, 3, seed);
    for (const species of world.species) {
      assert.ok(world.stats.biomeCounts[species.habitat] > 0, `${seed}: ${species.name}`);
      assert.ok(species.members.length > 0, `${seed}: ${species.name} has no members`);
      for (const member of species.members) {
        assert.equal(world.cells[member.y * WIDTH + member.x], species.habitat);
      }
    }
  }
});

test("every world has a name, lore and music", () => {
  for (const seed of SAMPLE_SEEDS) {
    const world = generateWorld(seed);
    assert.match(world.name, /^Đảo /);
    assert.equal(world.lore.length, 3);
    for (const paragraph of world.lore) assert.ok(paragraph.length > 30);
    assert.equal(world.music.motif.length, 16);
    assert.ok(world.music.tempo >= 54 && world.music.tempo <= 84);
  }
});

test("named RNG streams are independent", () => {
  const terrainA = rngFromSeed("duy", "terrain");
  const expected = [terrainA(), terrainA(), terrainA()];
  // Drawing from another stream must not disturb the terrain stream.
  const life = rngFromSeed("duy", "life");
  life(); life(); life();
  const terrainB = rngFromSeed("duy", "terrain");
  assert.deepEqual([terrainB(), terrainB(), terrainB()], expected);
});

test("SVG poster is well-formed and carries the island's name", () => {
  const world = generateWorld("muse");
  const svg = worldToSvg(world);
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.includes(world.name));
  assert.ok(!svg.includes("NaN"));
  assert.ok(!svg.includes("undefined"));
});

// Golden test: if this fails, an existing seed's island changed shape.
// That is a breaking change — see RULES.md rule 2 before updating it.
test("golden island: seed 'muse' never changes shape", () => {
  const world = generateWorld("muse");
  let checksum = 0;
  const joined = world.cells.join(",");
  for (let i = 0; i < joined.length; i++) {
    checksum = (Math.imul(checksum, 31) + joined.charCodeAt(i)) | 0;
  }
  assert.equal(world.name, GOLDEN_NAME);
  assert.equal(checksum, GOLDEN_CHECKSUM);
});

const GOLDEN_NAME = "Đảo Trăng Muối";
const GOLDEN_CHECKSUM = 2016024954;
