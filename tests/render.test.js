// The painted renderer must stay a pure function of the world:
// smoothing the picture may never move the island.

import { test } from "node:test";
import assert from "node:assert/strict";

import { generateWorld } from "../src/world.js";
import { sampleTerrainColor, mixRgb, hash2, drawWorld, isNewYearWindow } from "../src/render.js";
import { QUALITY_LEVELS } from "../src/quality.js";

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

// Regression (v0.3.0 hotfix): a botched text replacement turned
// "0.75 * density" into "0.7 * density5 * density" — syntactically
// valid, so every test passed while the real page crashed on the
// first grass cell and no island appeared. Drawing must be executed
// in tests, not just imported. The stub context records nothing; it
// only needs to let every drawing branch run.
function stubCanvas(width = 300, height = 150) {
  const canvas = { width, height };
  canvas.getContext = () => {
    const gradient = { addColorStop() {} };
    return new Proxy(
      {
        canvas,
        createLinearGradient: () => gradient,
        createRadialGradient: () => gradient,
        createPattern: () => ({}),
        createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      },
      {
        get(target, prop) {
          if (prop in target) return target[prop];
          return () => {};
        },
        set() {
          return true;
        },
      },
    );
  };
  return canvas;
}

test("drawWorld actually runs at every tier, hour and weather", () => {
  globalThis.document = { createElement: () => stubCanvas() };
  try {
    for (const seed of ["muse", "duy", "bánh mì 26"]) {
      const world = generateWorld(seed);
      for (const weather of [world.weather, "mưa rào"]) {
        const rainy = { ...world, weather };
        for (const quality of Object.values(QUALITY_LEVELS)) {
          const canvas = stubCanvas(
            Math.round(1320 * quality.resolutionScale),
            Math.round(950 * quality.resolutionScale),
          );
          for (const hour of [0, 10, 18.5]) {
            drawWorld(canvas.getContext("2d"), rainy, { hour, tick: 1234, quality });
          }
        }
      }
    }
  } finally {
    delete globalThis.document;
  }
});

test("every browser module URL carries the release version (no stale cache mix)", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const match = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  assert.ok(match, "index.html must declare an import map");
  const imports = JSON.parse(match[1]).imports;
  for (const file of readdirSync(new URL("../src/", import.meta.url))) {
    if (!file.endsWith(".js")) continue;
    assert.equal(
      imports[`./src/${file}`],
      `./src/${file}?v=${pkg.version}`,
      `${file} must be cache-busted at v${pkg.version}`,
    );
  }
  assert.ok(html.includes(`src/app.js?v=${pkg.version}`));
  assert.ok(html.includes(`styles.css?v=${pkg.version}`));
  assert.ok(html.includes(`v${pkg.version}`), "eyebrow shows the release version");
});

test("the hanging sun/moon: noon highest, midnight is the moon, pendulum sways", async () => {
  const { celestialPosition } = await import("../src/render.js");
  const morning = celestialPosition(8, 1320, 950, 0);
  const noon = celestialPosition(12, 1320, 950, 0);
  const evening = celestialPosition(17, 1320, 950, 0);
  const midnight = celestialPosition(0, 1320, 950, 0);
  assert.ok(noon.isDay && midnight.isDay === false);
  assert.ok(noon.y < morning.y && noon.y < evening.y, "noon hangs highest");
  assert.ok(morning.x < noon.x && noon.x < evening.x, "the lamp travels east to west");
  for (const body of [morning, noon, evening, midnight]) {
    assert.ok(body.x > 0 && body.x < 1320 && body.y > 0 && body.y < 950);
    assert.ok(body.radius > 0);
    assert.ok(body.shadowY > body.y, "shadow falls below the lamp, onto the island");
  }
  const swayA = celestialPosition(12, 1320, 950, 0);
  const swayB = celestialPosition(12, 1320, 950, 2.4);
  assert.notEqual(Math.round(swayA.x), Math.round(swayB.x), "the pendulum actually sways");
});

test("animal card lives outside the hidden ☰ menu (click shows it at once)", async () => {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const menuStart = html.indexOf('id="menu-panel"');
  const cardStart = html.indexOf('id="animal-panel"');
  assert.ok(menuStart >= 0 && cardStart >= 0, "menu and animal card both exist");
  // Walk div tags from the menu opening; the card must appear only
  // after the menu's own closing tag, or it stays invisible until
  // the visitor opens ☰ (the v0.18.0 regression).
  let depth = 1; // the menu opening tag itself
  let menuEnd = -1;
  for (const m of html.slice(menuStart).matchAll(/<(\/?)div\b[^>]*>/g)) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) { menuEnd = menuStart + m.index; break; }
  }
  assert.ok(menuEnd > menuStart, "menu panel closes");
  assert.ok(cardStart > menuEnd, "animal card must not be nested inside #menu-panel");
});

test("new year fireworks window boundaries (v0.22.0)", () => {
  assert.equal(isNewYearWindow(new Date(2026, 11, 31, 17, 59)), false);
  assert.equal(isNewYearWindow(new Date(2026, 11, 31, 18, 0)), true);
  assert.equal(isNewYearWindow(new Date(2026, 11, 31, 23, 59)), true);
  assert.equal(isNewYearWindow(new Date(2027, 0, 1, 0, 0)), true);
  assert.equal(isNewYearWindow(new Date(2027, 0, 1, 1, 59)), true);
  assert.equal(isNewYearWindow(new Date(2027, 0, 1, 2, 0)), false);
  assert.equal(isNewYearWindow(new Date(2026, 11, 30, 23, 0)), false);
  // The fireworks branch itself must execute at Low graphics too,
  // not only import (the v0.21.1 lights lesson).
  globalThis.document = { createElement: () => stubCanvas() };
  try {
    const world = generateWorld("duy");
    const canvas = stubCanvas(660, 475);
    drawWorld(canvas.getContext("2d"), world, {
      hour: 0, tick: 2600, quality: QUALITY_LEVELS.low, newYear: true,
    });
  } finally {
    delete globalThis.document;
  }
});
