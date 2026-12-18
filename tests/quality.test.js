// Graphics tiers: higher must always mean more detailed, and auto
// mode must protect a laggy machine first.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  QUALITY_LEVELS,
  QUALITY_ORDER,
  guessAutoTier,
  resolveQuality,
  nextAutoTier,
  isQualitySetting,
} from "../src/quality.js";

test("every tier is strictly more detailed than the one below", () => {
  for (let i = 1; i < QUALITY_ORDER.length; i++) {
    const below = QUALITY_LEVELS[QUALITY_ORDER[i - 1]];
    const above = QUALITY_LEVELS[QUALITY_ORDER[i]];
    for (const key of [
      "resolutionScale",
      "terrainStep",
      "textureDensity",
      "treeLayers",
      "sparkleDensity",
      "rainDrops",
      "birds",
      "cloudPuffs",
    ]) {
      assert.ok(above[key] > below[key], `${above.id}.${key} should exceed ${below.id}.${key}`);
    }
    assert.ok(above.fireflyEvery < below.fireflyEvery, "more fireflies when higher");
  }
});

test("auto guess: weak devices start low, strong devices start high", () => {
  assert.equal(guessAutoTier({ cores: 2, deviceMemory: 2, mobile: true }), "low");
  assert.equal(guessAutoTier({ cores: 4 }), "medium");
  assert.equal(guessAutoTier({ cores: 12, deviceMemory: 16 }), "high");
  // Auto never *starts* at ultra; it has to earn it with fast frames.
  assert.notEqual(guessAutoTier({ cores: 32, deviceMemory: 64 }), "ultra");
});

test("explicit settings win over device hints", () => {
  assert.equal(resolveQuality("ultra", { cores: 1 }).id, "ultra");
  assert.equal(resolveQuality("low", { cores: 32 }).id, "low");
  assert.equal(resolveQuality("auto", { cores: 2, mobile: true }).id, "low");
  assert.equal(resolveQuality("nonsense", { cores: 4 }).id, "medium");
  assert.ok(isQualitySetting("auto"));
  assert.ok(!isQualitySetting("cinematic"));
});

test("auto-tuning steps down when laggy, up only when comfortable", () => {
  assert.equal(nextAutoTier("high", 30), "medium");
  assert.equal(nextAutoTier("ultra", 55), "medium"); // badly lagging skips a tier
  assert.equal(nextAutoTier("low", 80), "low"); // cannot go below low
  assert.equal(nextAutoTier("medium", 16), "medium"); // healthy 60fps: stay
  assert.equal(nextAutoTier("medium", 9), "high"); // lots of headroom: step up
  assert.equal(nextAutoTier("ultra", 5), "ultra"); // cannot go above ultra
  assert.equal(nextAutoTier("high", Number.NaN), "high");
});
