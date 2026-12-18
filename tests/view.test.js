import test from "node:test";
import assert from "node:assert/strict";
import { identityView, clampView, zoomAt, panBy, MAX_SCALE } from "../src/view.js";
import { seaTint } from "../src/render.js";

test("zoom keeps the point under the cursor anchored", () => {
  const view = zoomAt(identityView(), 400, 300, 2, 1320, 950);
  assert.equal(view.scale, 2);
  // World point (400,300) must still land on screen point (400,300).
  assert.equal(400 * view.scale + view.x, 400);
  assert.equal(300 * view.scale + view.y, 300);
});

test("zoom and pan can never lose the island", () => {
  let view = zoomAt(identityView(), 0, 0, 100, 1320, 950);
  assert.equal(view.scale, MAX_SCALE);
  view = panBy(view, 99999, 99999, 1320, 950);
  assert.ok(view.x <= 0 && view.y <= 0);
  view = panBy(view, -99999, -99999, 1320, 950);
  assert.ok(view.x >= 1320 - 1320 * view.scale);
  assert.ok(view.y >= 950 - 950 * view.scale);
  const reset = clampView({ scale: 0.2, x: 50, y: 50 }, 1320, 950);
  assert.deepEqual(reset, { scale: 1, x: 0, y: 0 });
});

test("the sea changes colour with the hour", () => {
  const noon = seaTint(12);
  const dawn = seaTint(6.5);
  const dusk = seaTint(17.8);
  const night = seaTint(0);
  assert.ok(noon.alpha < dawn.alpha && noon.alpha < night.alpha, "noon sea is clearest");
  const [dr, , db] = dawn.rgb.split(",").map(Number);
  assert.ok(dr > db, "dawn sea is rose");
  const [nr, , nb] = night.rgb.split(",").map(Number);
  assert.ok(nb > nr && night.alpha > 0.4, "night sea is deep navy");
  const [er] = dusk.rgb.split(",").map(Number);
  assert.ok(er > 180, "dusk sea is amber");
  // Wraps around midnight instead of breaking.
  assert.equal(seaTint(24).rgb, seaTint(0).rgb);
});
