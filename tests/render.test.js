// The painted renderer must stay a pure function of the world:
// smoothing the picture may never move the island.

import { test } from "node:test";
import assert from "node:assert/strict";

import { generateWorld } from "../src/world.js";
import { sampleTerrainColor, mixRgb, hash2 } from "../src/render.js";

test("terrain sampling is deterministic and in gamut", () => {
  const world = generateWorld("muse");
  for (const [gx, gy] of [[0.5, 0.5], [44.2, 28.7], [87.5, 55.5], [30.1, 12.9]]) {
    const a = sampleTerrainColor(world, gx, gy);
    const b = sampleTerrainColor(world, gx, gy);
    assert.deepEqual(a, b);
    for (const channel of a) assert.ok(channel >= 0 && channel <= 255);
  }
});

test("painted terrain is smooth: nearby points have nearby colours", () => {
  const world = generateWorld("duy");
  let worstJump = 0;
  for (let gy = 2; gy < world.height - 2; gy += 1.7) {
    for (let gx = 2; gx < world.width - 2; gx += 1.7) {
      const here = sampleTerrainColor(world, gx, gy);
      const beside = sampleTerrainColor(world, gx + 0.2, gy);
      const jump = Math.max(...here.map((v, i) => Math.abs(v - beside[i])));
      worstJump = Math.max(worstJump, jump);
    }
  }
  // A fifth of a cell may shift a channel a little (foam line, grain),
  // but never snap like the old flat tiles did.
  assert.ok(worstJump < 60, `worst colour jump ${worstJump}`);
});

test("colour mixing hits its endpoints", () => {
  assert.deepEqual(mixRgb([0, 10, 20], [100, 110, 120], 0), [0, 10, 20]);
  assert.deepEqual(mixRgb([0, 10, 20], [100, 110, 120], 1), [100, 110, 120]);
  assert.deepEqual(mixRgb([0, 0, 0], [100, 100, 100], 0.5), [50, 50, 50]);
});

test("texture hash is stable and spreads over [0, 1)", () => {
  assert.equal(hash2(3, 4, 5), hash2(3, 4, 5));
  const values = new Set();
  for (let x = 0; x < 40; x++) {
    for (let y = 0; y < 40; y++) {
      const v = hash2(x, y, 11);
      assert.ok(v >= 0 && v < 1);
      values.add(Math.round(v * 20));
    }
  }
  assert.ok(values.size > 15, "hash should not clump");
});
