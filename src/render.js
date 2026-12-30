// Canvas renderer: the impure shell around the pure world.
//
// v0.2.0 repainted the island. The world data did not change at all —
// the same seed still grows the same island (see RULES.md rule 2) —
// but the terrain is now rendered as a smooth painted surface instead
// of flat square tiles:
//
//   * biome colours are bilinearly blended between cell centres, so
//     coastlines curve instead of stair-stepping;
//   * elevation drives shading and a NW hillshade, so mountains have
//     relief and the sea deepens away from shore;
//   * a foam band follows the exact waterline;
//   * each biome gets hand-placed texture (grass blades, dune arcs,
//     rock cracks, snow sparkle, lily pads) from a deterministic hash.
//
// The painted terrain is pre-rendered once per world into an offscreen
// canvas; each frame only animates light, water, trees, creatures,
// clouds and birds on top of it.

import { BIOMES } from "./world.js";
import { QUALITY_LEVELS } from "./quality.js";

// Sky keyframes by hour: [top, horizon, darkness 0..1]
const SKY = [
  { hour: 0, top: "#0b1026", horizon: "#1d2a4a", dark: 0.62 },
  { hour: 5, top: "#16213e", horizon: "#3a4a6b", dark: 0.5 },
  { hour: 6.5, top: "#7fb2d9", horizon: "#f6c177", dark: 0.12 },
  { hour: 9, top: "#8ecae6", horizon: "#e8f4f8", dark: 0 },
  { hour: 16, top: "#7fc8bc", horizon: "#fdf0d5", dark: 0 },
  { hour: 18.5, top: "#5e548e", horizon: "#f4a261", dark: 0.18 },
  { hour: 20, top: "#141b34", horizon: "#3d348b", dark: 0.5 },
  { hour: 24, top: "#0b1026", horizon: "#1d2a4a", dark: 0.62 },
];

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixRgb(a, b, t) {
  return a.map((v, i) => v + (b[i] - v) * t);
}

function rgbString([r, g, b], alpha = 1) {
  return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${alpha})`;
}

function mixHex(a, b, t) {
  return rgbString(mixRgb(hexToRgb(a), hexToRgb(b), t));
}

function skyAt(hour) {
  for (let i = 1; i < SKY.length; i++) {
    if (hour <= SKY[i].hour) {
      const prev = SKY[i - 1];
      const next = SKY[i];
      const t = (hour - prev.hour) / (next.hour - prev.hour);
      return {
        top: mixHex(prev.top, next.top, t),
        horizon: mixHex(prev.horizon, next.horizon, t),
        dark: prev.dark + (next.dark - prev.dark) * t,
      };
    }
  }
  return { top: SKY[0].top, horizon: SKY[0].horizon, dark: SKY[0].dark };
}

// Deterministic 2D hash for texture placement. Render-only: it never
// feeds back into world generation, so islands cannot change shape.
export function hash2(x, y, salt = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 974634211);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function clampCell(world, x, y) {
  const cx = Math.max(0, Math.min(world.width - 1, x));
  const cy = Math.max(0, Math.min(world.height - 1, y));
  return cy * world.width + cx;
}

/** Bilinear elevation at fractional cell coordinates. */
export function elevationAt(world, gx, gy) {
  const x0 = Math.floor(gx - 0.5);
  const y0 = Math.floor(gy - 0.5);
  const fx = gx - 0.5 - x0;
  const fy = gy - 0.5 - y0;
  const e = world.elevation;
  const w00 = (1 - fx) * (1 - fy);
  const w10 = fx * (1 - fy);
  const w01 = (1 - fx) * fy;
  const w11 = fx * fy;
  return (
    e[clampCell(world, x0, y0)] * w00 +
    e[clampCell(world, x0 + 1, y0)] * w10 +
    e[clampCell(world, x0, y0 + 1)] * w01 +
    e[clampCell(world, x0 + 1, y0 + 1)] * w11
  );
}

const paletteRgbCache = new WeakMap();
function paletteRgb(world) {
  let cached = paletteRgbCache.get(world);
  if (!cached) {
    cached = {};
    for (const [biome, hex] of Object.entries(world.palette.colors)) {
      cached[biome] = hexToRgb(hex);
    }
    paletteRgbCache.set(world, cached);
  }
  return cached;
}

const warpPhaseCache = new WeakMap();

function warpPhase(world) {
  let phase = warpPhaseCache.get(world);
  if (phase === undefined) {
    phase = 0;
    for (const ch of world.seed) phase += ch.charCodeAt(0) * 0.37;
    warpPhaseCache.set(world, phase);
  }
  return phase;
}

/**
 * The painted colour of the terrain at fractional cell coordinates
 * (gx, gy). Pure and DOM-free so tests can verify the smoothing, and
 * tools can rasterise a preview without a browser.
 *
 * Domain warp bends the sampling coordinates with smooth waves so
 * biome borders meander like a coastline instead of following the
 * square grid; a small kernel average then softens every border over
 * roughly two cells. The island's data never moves — only the paint.
 */
export function sampleTerrainColor(world, gx, gy) {
  const phase = warpPhase(world);
  const wx = gx + 0.52 * Math.sin(gy * 0.62 + phase) + 0.26 * Math.sin(gy * 1.65 + gx * 0.3);
  const wy = gy + 0.52 * Math.cos(gx * 0.58 + phase * 1.7) + 0.26 * Math.cos(gx * 1.5 + gy * 0.28);
  let r = 0;
  let g = 0;
  let b = 0;
  for (const [dx, dy, weight] of [
    [0, 0, 0.36],
    [0.78, 0, 0.16],
    [-0.78, 0, 0.16],
    [0, 0.78, 0.16],
    [0, -0.78, 0.16],
  ]) {
    const sample = sampleRawTerrain(world, wx + dx, wy + dy);
    r += sample[0] * weight;
    g += sample[1] * weight;
    b += sample[2] * weight;
  }
  return [r, g, b];
}

function sampleRawTerrain(world, gx, gy) {
  const x0 = Math.floor(gx - 0.5);
  const y0 = Math.floor(gy - 0.5);
  const fx = gx - 0.5 - x0;
  const fy = gy - 0.5 - y0;
  const colors = paletteRgb(world);
  let r = 0;
  let g = 0;
  let b = 0;
  let elevation = 0;
  const corners = [
    [x0, y0, (1 - fx) * (1 - fy)],
    [x0 + 1, y0, fx * (1 - fy)],
    [x0, y0 + 1, (1 - fx) * fy],
    [x0 + 1, y0 + 1, fx * fy],
  ];
  for (const [cx, cy, weight] of corners) {
    const i = clampCell(world, cx, cy);
    const cellColor = colors[world.cells[i]];
    r += cellColor[0] * weight;
    g += cellColor[1] * weight;
    b += cellColor[2] * weight;
    elevation += world.elevation[i] * weight;
  }

  // Elevation shading: high land catches light, deep water darkens.
  const lift = elevation >= 0 ? elevation * 0.14 : elevation * 0.22;
  if (lift >= 0) {
    r += (255 - r) * lift;
    g += (255 - g) * lift;
    b += (255 - b) * lift;
  } else {
    r *= 1 + lift;
    g *= 1 + lift;
    b *= 1 + lift;
  }

  // Hillshade from the north-west, from the smooth elevation field.
  if (elevation > 0.02) {
    const d = 0.6;
    const gradX = elevationAt(world, gx + d, gy) - elevationAt(world, gx - d, gy);
    const gradY = elevationAt(world, gx, gy + d) - elevationAt(world, gx, gy - d);
    const shade = Math.max(-0.16, Math.min(0.16, (-gradX - gradY) * 0.5));
    if (shade >= 0) {
      r += (255 - r) * shade;
      g += (255 - g) * shade;
      b += (255 - b) * shade;
    } else {
      r *= 1 + shade;
      g *= 1 + shade;
      b *= 1 + shade;
    }
  }

  // Foam at the waterline, wet-sand darkening just above it.
  const foam = Math.max(0, 1 - Math.abs(elevation + 0.004) / 0.032);
  if (foam > 0) {
    const t = foam * 0.68;
    r += (255 - r) * t;
    g += (252 - g) * t;
    b += (240 - b) * t;
  }
  const wet = Math.max(0, 1 - Math.abs(elevation - 0.03) / 0.03);
  if (wet > 0 && elevation > 0) {
    const t = 1 - wet * 0.08;
    r *= t;
    g *= t;
    b *= t;
  }

  const grain = (hash2(Math.round(gx * 4), Math.round(gy * 4), 7) - 0.5) * 7;
  return [
    Math.max(0, Math.min(255, r + grain)),
    Math.max(0, Math.min(255, g + grain)),
    Math.max(0, Math.min(255, b + grain)),
  ];
}

// --- pre-rendered painted terrain -----------------------------------------

const terrainCache = new WeakMap();

function terrainLayer(world, width, height, quality) {
  let perWorld = terrainCache.get(world);
  if (!perWorld) {
    perWorld = new Map();
    terrainCache.set(world, perWorld);
  }
  const cacheKey = `${width}x${height}:${quality.id}`;
  if (perWorld.has(cacheKey)) return perWorld.get(cacheKey);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Rasterise the smooth colour field at quarter-cell resolution, then
  // let the GPU-friendly canvas scaler smooth it the rest of the way.
  const step = quality.terrainStep; // colour-field samples per cell, by tier
  const field = document.createElement("canvas");
  field.width = world.width * step;
  field.height = world.height * step;
  const fieldCtx = field.getContext("2d");
  const image = fieldCtx.createImageData(field.width, field.height);
  for (let py = 0; py < field.height; py++) {
    for (let px = 0; px < field.width; px++) {
      const [r, g, b] = sampleTerrainColor(world, (px + 0.5) / step, (py + 0.5) / step);
      const o = (py * field.width + px) * 4;
      image.data[o] = r;
      image.data[o + 1] = g;
      image.data[o + 2] = b;
      image.data[o + 3] = 255;
    }
  }
  fieldCtx.putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(field, 0, 0, width, height);

  paintBiomeTexture(ctx, world, width / world.width, quality);
  perWorld.set(cacheKey, canvas);
  return canvas;
}

function paintBiomeTexture(ctx, world, cell, quality) {
  const density = quality.textureDensity;
  ctx.save();
  ctx.lineCap = "round";
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      const biome = world.cells[y * world.width + x];
      const cx = (x + 0.5) * cell;
      const cy = (y + 0.5) * cell;
      const r1 = hash2(x, y, 11);
      const r2 = hash2(x, y, 23);
      const r3 = hash2(x, y, 37);
      if (biome === "grass" && r1 < 0.75 * density) {
        // Two or three blades leaning with an imaginary breeze.
        ctx.strokeStyle = `rgba(46,94,52,${0.25 + r2 * 0.2})`;
        ctx.lineWidth = Math.max(1, cell * 0.07);
        for (let b = 0; b < 3; b++) {
          const bx = cx + (hash2(x, y, 40 + b) - 0.5) * cell * 0.7;
          const by = cy + (hash2(x, y, 50 + b) - 0.5) * cell * 0.6;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx + cell * 0.06, by - cell * 0.22, bx + cell * 0.16, by - cell * 0.3);
          ctx.stroke();
        }
      } else if (biome === "beach" && r1 < 0.6 * density) {
        ctx.fillStyle = `rgba(190,155,95,${0.3 + r2 * 0.25})`;
        ctx.beginPath();
        ctx.arc(cx + (r2 - 0.5) * cell * 0.7, cy + (r3 - 0.5) * cell * 0.7, cell * 0.06, 0, Math.PI * 2);
        ctx.fill();
      } else if (biome === "desert" && r1 < 0.7 * density) {
        // A dune crest arc.
        ctx.strokeStyle = `rgba(176,124,54,${0.35 + r2 * 0.2})`;
        ctx.lineWidth = Math.max(1, cell * 0.08);
        ctx.beginPath();
        ctx.arc(cx, cy + cell * 0.35, cell * (0.32 + r2 * 0.2), Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (biome === "rock" && r1 < 0.65 * density) {
        // A short crack.
        ctx.strokeStyle = `rgba(52,46,44,${0.3 + r2 * 0.2})`;
        ctx.lineWidth = Math.max(1, cell * 0.06);
        ctx.beginPath();
        ctx.moveTo(cx - cell * 0.25, cy + (r2 - 0.5) * cell * 0.65);
        ctx.lineTo(cx, cy + (r3 - 0.5) * cell * 0.4);
        ctx.lineTo(cx + cell * 0.28, cy + (r1 - 0.5) * cell * 0.4);
        ctx.stroke();
      } else if (biome === "snow" && r1 < 0.5 * density) {
        ctx.fillStyle = `rgba(255,255,255,${0.55 + r2 * 0.4})`;
        const sx = cx + (r2 - 0.5) * cell * 0.7;
        const sy = cy + (r3 - 0.5) * cell * 0.7;
        ctx.beginPath();
        ctx.arc(sx, sy, cell * 0.07, 0, Math.PI * 2);
        ctx.fill();
      } else if (biome === "swamp" && r1 < 0.55 * density) {
        // Lily pad with a notch.
        ctx.fillStyle = `rgba(74,124,79,${0.55 + r2 * 0.3})`;
        ctx.beginPath();
        ctx.arc(cx + (r2 - 0.5) * cell * 0.5, cy + (r3 - 0.5) * cell * 0.5, cell * 0.2, 0.5, Math.PI * 2 - 0.5);
        ctx.lineTo(cx, cy);
        ctx.fill();
      } else if (biome === "forest" && r1 < 0.4 * density) {
        // Undergrowth shadow between the trees.
        ctx.fillStyle = `rgba(24,52,32,${0.16 + r2 * 0.14})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, cell * 0.42, cell * 0.3, r3 * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// --- frame -----------------------------------------------------------------

// Christmas week (v0.21.0): Dec 20-26 in the viewer's own calendar.
// Shell-only decoration; the deterministic world never changes.
export function isChristmasWeek(date = new Date()) {
  return date.getMonth() === 11 && date.getDate() >= 20 && date.getDate() <= 26;
}

// New Year fireworks (v0.22.0): Dec 31 from 18:00 to Jan 1 02:00 in
// the viewer's own calendar. Shell-only decoration, like the
// Christmas lights; the deterministic world never changes.
export function isNewYearWindow(date = new Date()) {
  const month = date.getMonth();
  const day = date.getDate();
  const hour = date.getHours();
  return (month === 11 && day === 31 && hour >= 18) || (month === 0 && day === 1 && hour < 2);
}

const FIREWORK_COLORS = ["#ffd166", "#ff7aa2", "#7ae0ff", "#b8f26d", "#c39bff", "#ffffff"];

// Five bursts on staggered cycles so the sky is never empty and never
// crowded. Positions and colours come from hash2, not Math.random,
// so a frozen frame (reduced motion) still shows finished bursts.
// Spark size has a floor in pixels: at Low graphics the Christmas
// lights once vanished (v0.21.1), and fireworks must not repeat that.
function drawFireworks(ctx, W, H, seconds) {
  ctx.save();
  ctx.lineCap = "round";
  const cycle = 3.2;
  for (let burst = 0; burst < 5; burst++) {
    const phase = ((seconds / cycle + burst / 5) % 1 + 1) % 1;
    const round = Math.floor(seconds / cycle + burst / 5);
    const cx = (0.14 + hash2(burst, round, 701) * 0.72) * W;
    const cy = (0.08 + hash2(burst, round, 702) * 0.2) * H;
    const radius = (0.035 + phase * 0.085) * Math.min(W, H * 1.4);
    const alpha = Math.max(0, 1 - phase * 1.15);
    if (alpha <= 0) continue;
    const color = FIREWORK_COLORS[(burst + round) % FIREWORK_COLORS.length];
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.lineWidth = Math.max(2, W / 520);
    const sparks = 18;
    for (let i = 0; i < sparks; i++) {
      const angle = (i / sparks) * Math.PI * 2 + hash2(i, burst, 703) * 0.16;
      const reach = radius * (0.78 + hash2(i, round, 704) * 0.34);
      const droop = phase * phase * radius * 0.35;
      const x1 = cx + Math.cos(angle) * reach * 0.62;
      const y1 = cy + Math.sin(angle) * reach * 0.62 + droop * 0.5;
      const x2 = cx + Math.cos(angle) * reach;
      const y2 = cy + Math.sin(angle) * reach + droop;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x2, y2, Math.max(2.2, W / 460), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2.6, W / 420), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWorld(
  ctx,
  world,
  { hour = 10, tick = 0, quality = QUALITY_LEVELS.high, view = { scale: 1, x: 0, y: 0 }, ecosystem = null, season = "", selected = null, christmas = isChristmasWeek(), newYear = isNewYearWindow() } = {},
) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const cell = W / world.width;
  const mapH = world.height * cell;
  const mapTop = H - mapH;
  const sky = skyAt(((hour % 24) + 24) % 24);
  const seconds = tick / 1000;

  // Sky.
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(0.42, sky.horizon);
  gradient.addColorStop(1, world.palette.colors["deep-sea"]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Stars and the world's own constellation.
  if (sky.dark > 0.08) {
    ctx.save();
    for (const star of world.sky.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(seconds * 1.7 + star.phase);
      ctx.globalAlpha = Math.min(1, sky.dark * 1.6) * twinkle;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(star.x * W, star.y * H, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    const points = world.sky.constellation.points;
    ctx.globalAlpha = Math.min(1, sky.dark * 1.4) * 0.85;
    ctx.strokeStyle = "#ffe8a3";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x * W, p.y * H);
      else ctx.lineTo(p.x * W, p.y * H);
    });
    ctx.stroke();
    ctx.fillStyle = "#ffe8a3";
    ctx.shadowColor = "#ffe8a3";
    ctx.shadowBlur = 6;
    for (const p of points) {
      ctx.beginPath();
      ctx.arc(p.x * W, p.y * H, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // The sun/moon is NOT part of the sky backdrop (v0.4.0, garden
  // owner's critique): the island is seen from above, so a flat sun
  // behind it broke the perspective. Instead it hangs in the
  // foreground like a lamp over a diorama — a shaded 3D sphere on a
  // string, swaying gently, casting a shadow onto the island below.
  // Its ground shadow and light pool are painted right after the
  // terrain; the sphere itself is drawn near the end of the frame.
  const celestial = celestialPosition(hour, W, H, seconds);
  const sea = seaTint(((hour % 24) + 24) % 24);

  // Camera: everything from here to the rain is the diorama itself, so
  // zooming moves the island, its lamp and its weather together. The
  // sky backdrop and the vignette stay fixed to the frame.
  ctx.save();
  if (view.scale !== 1 || view.x !== 0 || view.y !== 0) {
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
  }

  // The painted island.
  ctx.drawImage(terrainLayer(world, W, Math.round(mapH), quality), 0, mapTop);

  // The sea takes the colour of the hour (v0.5.0): rose at dawn, clear
  // turquoise at noon, amber at dusk, deep navy at night. A cached
  // tint layer over water cells only, rebuilt per half-hour bucket.
  ctx.save();
  try { ctx.filter = `blur(${Math.max(2, cell * 0.35).toFixed(1)}px)`; } catch { /* older canvas */ }
  ctx.drawImage(seaTintLayer(world, W, Math.round(mapH), hour, sea), 0, mapTop);
  ctx.restore();

  // Light pool and the hanging sphere's shadow on the island plane.
  // This is what sells the diorama depth: the lamp is above the model,
  // so its shadow lands on the model and slides as the day passes.
  ctx.save();
  const pool = ctx.createRadialGradient(
    celestial.shadowX, celestial.shadowY, 4,
    celestial.shadowX, celestial.shadowY, celestial.radius * 7,
  );
  pool.addColorStop(0, celestial.isDay ? "rgba(255,224,150,0.20)" : "rgba(190,215,255,0.13)");
  pool.addColorStop(1, "rgba(255,224,150,0)");
  ctx.fillStyle = pool;
  ctx.fillRect(0, mapTop, W, mapH);
  // A radial-gradient ellipse, not a hard-edged shape: a crisp ellipse
  // read as a hole in the island when verified on the live page.
  ctx.save();
  ctx.translate(celestial.shadowX, celestial.shadowY);
  ctx.scale(1, 0.42);
  const shadow = ctx.createRadialGradient(0, 0, 2, 0, 0, celestial.radius * 1.9);
  shadow.addColorStop(0, celestial.isDay ? "rgba(70,52,24,0.30)" : "rgba(16,24,48,0.38)");
  shadow.addColorStop(0.62, celestial.isDay ? "rgba(70,52,24,0.16)" : "rgba(16,24,48,0.2)");
  shadow.addColorStop(1, "rgba(70,52,24,0)");
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(0, 0, celestial.radius * 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Animated water: drifting sparkles and breathing shore foam.
  ctx.save();
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      const i = y * world.width + x;
      const biome = world.cells[i];
      if (!BIOMES[biome].land) {
        const sparkle = hash2(x, y, 71);
        // Sun/moon glitter: sparkles crowd into a shimmering path on
        // the water under the hanging lamp, coloured by the hour.
        const pathDist = Math.abs((x + 0.5) * cell - celestial.shadowX);
        const inPath = pathDist < celestial.radius * 3.2;
        const density = 0.16 * quality.sparkleDensity * (inPath ? 3.2 : 1);
        if (sparkle < density) {
          const twinkle = Math.max(0, Math.sin(seconds * 1.6 + sparkle * 40));
          const strength = twinkle * (inPath ? 0.75 : 0.4);
          ctx.fillStyle = `rgba(${sea.glitter},${strength.toFixed(3)})`;
          const sx = (x + hash2(x, y, 73)) * cell;
          const sy = mapTop + (y + hash2(x, y, 79)) * cell;
          ctx.beginPath();
          ctx.ellipse(sx, sy, cell * 0.22, cell * 0.07, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (world.shore[i]) {
        const breathe = 0.14 + 0.1 * Math.sin(seconds * 1.8 + x * 0.7 + y * 0.9);
        ctx.fillStyle = `rgba(255,252,240,${breathe.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse((x + 0.5) * cell, mapTop + (y + 0.5) * cell, cell * 0.62, cell * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  // Flowers.
  for (const flower of world.flowers) {
    const fx = (flower.x + 0.5) * cell;
    const fy = mapTop + (flower.y + 0.5) * cell;
    ctx.fillStyle = `hsl(${flower.hue} 82% 72%)`;
    for (let p = 0; p < 5; p++) {
      const angle = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(angle) * 2.4, fy + Math.sin(angle) * 2.4, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fff3b0";
    ctx.beginPath();
    ctx.arc(fx, fy, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fruit bushes and plankton blooms: the island's pantry (v0.6.0).
  if (ecosystem) {
    for (const food of ecosystem.foods) {
      if (food.amount < 0.04) continue;
      const fx = food.x * cell;
      const fy = mapTop + food.y * cell;
      const r = cell * (0.36 + food.amount * 0.44);
      ctx.fillStyle = food.aquatic ? "rgba(120,230,190,0.55)" : "rgba(44,92,52,0.92)";
      ctx.beginPath();
      ctx.ellipse(fx, fy, r, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      const berries = Math.round(food.amount * 7);
      ctx.fillStyle = `hsl(${food.hue} 82% 62%)`;
      for (let b = 0; b < berries; b++) {
        const angle = hash2(Math.round(food.x * 10), b, 307) * Math.PI * 2;
        const dist = hash2(b, Math.round(food.y * 10), 311) * r * 0.75;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(angle) * dist, fy + Math.sin(angle) * dist * 0.7, Math.max(2, cell * 0.14), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Trees: trunk, ground shadow, three canopy layers with a lit side.
  const forestRgb = hexToRgb(world.palette.colors.forest);
  world.trees.forEach((tree, treeIndex) => {
    const floraTree = ecosystem?.flora?.trees[treeIndex];
    const growth = floraTree ? 0.3 + floraTree.growth * 0.85 : 1;
    const health = floraTree ? floraTree.health : 1;
    const treeState = floraTree ? floraTree.state : "alive";
    const sway = Math.sin(seconds * 1.1 + tree.phase) * 1.4;
    const cx = (tree.x + 0.5) * cell + sway;
    const baseY = mapTop + (tree.y + 0.72) * cell;
    const r = cell * 0.52 * tree.size * growth;
    ctx.save();
    if (quality.softShadows) {
      ctx.shadowColor = "rgba(30,45,28,0.45)";
      ctx.shadowBlur = r * 0.55;
    }
    ctx.fillStyle = "rgba(30,45,28,0.25)";
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.25, baseY + 2, r * 0.85, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = treeState === "burned" ? "#2b2320" : treeState === "dead" ? "#8a7a68" : "#6b4a2f";
    ctx.lineWidth = Math.max(1.4, cell * 0.11 * tree.size);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + sway * 0.4, baseY - r * 0.7, cx + sway * 0.7, baseY - r * 1.05);
    ctx.stroke();
    const topX = cx + sway * 0.7;
    const topY = baseY - r * 1.25;
    const layers = [
      [0, 0.22, 1, -0.16],
      [-0.32, -0.12, 0.74, 0.02],
      [0.3, -0.18, 0.68, 0.1],
      [-0.08, -0.42, 0.55, 0.22],
      [0.42, 0.08, 0.5, 0.16],
      [-0.48, 0.14, 0.46, -0.02],
      [0.05, -0.62, 0.4, 0.3],
    ].slice(0, quality.treeLayers);
    const treeType = floraTree?.type ?? "round";
    if (treeState !== "burned" && treeState !== "dead" && treeType === "palm") {
      // Palm: arching fronds from the crown (v0.17.0 tree types).
      ctx.strokeStyle = rgbString(forestRgb.map((v) => v + (120 - v) * 0.25), 0.95);
      ctx.lineWidth = Math.max(1.6, cell * 0.09);
      for (let f = 0; f < 7; f++) {
        const angle = Math.PI * (0.08 + f * 0.14);
        ctx.beginPath();
        ctx.moveTo(topX, topY + r * 0.25);
        ctx.quadraticCurveTo(
          topX + Math.cos(angle) * r * 1.1, topY - Math.sin(angle) * r * 0.75,
          topX + Math.cos(angle) * r * 1.55, topY - Math.sin(angle) * r * 0.35 + r * 0.35,
        );
        ctx.stroke();
      }
    } else if (treeState !== "burned") {
      for (const [dx, dy, scale, lift] of layers) {
        let c = forestRgb.map((v) => (lift >= 0 ? v + (255 - v) * lift : v * (1 + lift)));
        if (treeState === "dead") c = [150, 138, 120];
        else if (season === "mùa thu") c = c.map((v, i) => v + ([214, 130, 52][i] - v) * 0.8);
        else if (season === "mùa đông") c = c.map((v, i) => v + ([196, 208, 210][i] - v) * 0.7);
        else if (season === "mùa khô") c = c.map((v, i) => v + ([190, 168, 92][i] - v) * 0.4);
        else if (season === "mùa xuân" || season === "mùa mưa") c = c.map((v, i) => v + ([92, 196, 96][i] - v) * 0.45);
        else if (health < 0.75) {
          // Withering: green drains toward dry yellow-brown.
          const dry = [196, 164, 84];
          const k = (0.75 - health) / 0.75;
          c = c.map((v, i) => v + (dry[i] - v) * k);
        }
        if (treeState !== "dead" && treeType === "blossom") {
          c = c.map((v, i) => v + ([244, 168, 196][i] - v) * 0.65);
        }
        ctx.fillStyle = rgbString(c, treeState === "dead" ? 0.55 : 0.96);
        ctx.beginPath();
        if (treeState !== "dead" && treeType === "pine") {
          const px = topX + dx * r * 0.45;
          const py = topY + dy * r - r * 0.35;
          const pw = r * scale * 0.85;
          ctx.moveTo(px, py - pw * 1.15);
          ctx.lineTo(px - pw * 0.62, py + pw * 0.75);
          ctx.lineTo(px + pw * 0.62, py + pw * 0.75);
          ctx.closePath();
        } else if (treeState !== "dead" && treeType === "willow") {
          ctx.ellipse(topX + dx * r, topY + dy * r + r * 0.28, r * scale * 0.62, r * scale * 1.05, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(topX + dx * r, topY + dy * r, r * scale * (treeState === "dead" ? 0.6 : 1), 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }
    if (christmas && treeState === "alive" && (treeType === "pine" || treeType === "round")) {
      // Fairy lights + a star, twinkling out of phase per tree.
      const bulbColors = ["#ffd166", "#ef476f", "#06d6a0", "#4cc9f0"];
      for (let b = 0; b < 9; b++) {
        const t = b / 8;
        const bx = topX + Math.sin(t * Math.PI * 3 + tree.phase) * r * (0.75 - t * 0.45);
        const by = topY + r * (0.55 - t * 1.15);
        const twinkle = 0.55 + 0.45 * Math.sin(seconds * 3 + tree.phase * 4 + b * 1.7);
        ctx.save();
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = bulbColors[b % bulbColors.length];
        ctx.shadowColor = bulbColors[b % bulbColors.length];
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(2.8, cell * 0.17), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      ctx.fillStyle = "#ffe8a3";
      ctx.shadowColor = "#ffe8a3";
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.arc(topX, topY - r * 0.85, Math.max(3.6, cell * 0.22), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (treeState === "alive" && treeType === "fruit") {
      ctx.fillStyle = "rgba(230, 90, 60, 0.95)";
      for (let f = 0; f < 6; f++) {
        const angle = tree.phase + f * 1.05;
        ctx.beginPath();
        ctx.arc(topX + Math.cos(angle) * r * 0.62, topY + Math.sin(angle) * r * 0.5, Math.max(1.6, cell * 0.09), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (treeState === "burning") {
      for (let f = 0; f < 5; f++) {
        const fx = topX + Math.sin(seconds * 9 + tree.phase + f * 2.1) * r * 0.5;
        const fy = topY - Math.abs(Math.sin(seconds * 7 + f * 1.7)) * r * 0.9;
        const flame = ctx.createRadialGradient(fx, fy, 1, fx, fy, r * 0.55);
        flame.addColorStop(0, "rgba(255,220,120,0.95)");
        flame.addColorStop(0.55, "rgba(255,130,40,0.8)");
        flame.addColorStop(1, "rgba(200,60,20,0)");
        ctx.fillStyle = flame;
        ctx.beginPath();
        ctx.arc(fx, fy, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // Creatures: with an ecosystem they graze, flee and hunt (v0.6.0);
  // without one they wander their home cells as before.
  if (ecosystem) {
    for (const animal of ecosystem.prey) {
      const species = (ecosystem.species ?? world.species)[animal.speciesIndex];
      const dead = animal.state === "dead";
      const hop = dead ? 0 : animal.state === "flee"
        ? Math.abs(Math.sin(seconds * 11 + animal.homeX)) * -cell * 0.16
        : Math.abs(Math.sin(seconds * 3 + animal.homeX)) * -2;
      // Juveniles are visibly smaller; corpses fade out grey.
      const growth = Math.min(1, 0.45 + (animal.age / 90) * 0.55) * (animal.geneFx?.size ?? 1);
      const shownSpecies = animal.geneFx?.hue
        ? { ...species, hue: (species.hue + animal.geneFx.hue) % 360 }
        : species;
      if (animal.geneFx?.glow && !dead) {
        const night = hour < 6 || hour > 18 ? 1 : hour < 8 || hour > 16.5 ? 0.6 : 0.3;
        const pulse = 1 + Math.sin(seconds * 2.4 + animal.homeX * 3) * 0.15;
        const haloR = cell * 1.5 * pulse;
        const halo = ctx.createRadialGradient(animal.x * cell, mapTop + animal.y * cell, 1, animal.x * cell, mapTop + animal.y * cell, haloR);
        halo.addColorStop(0, `rgba(255,240,160,${0.75 * night})`);
        halo.addColorStop(0.5, `rgba(255,225,120,${0.35 * night})`);
        halo.addColorStop(1, "rgba(255,240,160,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(animal.x * cell, mapTop + animal.y * cell, haloR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      if (dead) ctx.globalAlpha = Math.max(0, Math.min(0.55, animal.deadIn / 5));
      if (animal.aquatic && !dead) {
        // Swimming, not walking on water: body sits low, lower half
        // submerged, ripple rings spread from the waterline.
        const bob = Math.sin(seconds * 2.2 + animal.homeX * 3) * cell * 0.05;
        const cy = mapTop + animal.y * cell + bob;
        ctx.beginPath();
        ctx.rect(animal.x * cell - cell, cy - cell * 1.4, cell * 2, cell * 1.55);
        ctx.clip();
        drawCreature(
          ctx, shownSpecies,
          animal.x * cell, cy + cell * 0.18,
          cell * 1.18 * species.size * growth, animal.facingRight,
        );
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.lineWidth = 1.2;
        const ripple = (seconds * 0.7 + animal.homeX) % 1;
        ctx.beginPath();
        ctx.ellipse(animal.x * cell, cy + cell * 0.32, cell * (0.35 + ripple * 0.5), cell * (0.12 + ripple * 0.18), 0, 0, Math.PI * 2);
        ctx.globalAlpha = 0.55 * (1 - ripple);
        ctx.stroke();
      } else {
        drawCreature(
          ctx, shownSpecies,
          animal.x * cell, mapTop + animal.y * cell + hop,
          cell * 1.18 * species.size * growth, animal.facingRight,
        );
      }
      ctx.restore();
      if (dead) continue;
      if (animal.state === "eat" || animal.sparkle > 0.3) {
        ctx.fillStyle = "rgba(255,120,150,0.9)";
        ctx.font = `${Math.round(cell * 0.55)}px serif`;
        ctx.fillText("♥", animal.x * cell + cell * 0.3, mapTop + animal.y * cell - cell * 0.7);
      }
      if (animal.state === "sleep") {
        ctx.fillStyle = "rgba(160,180,230,0.95)";
        ctx.font = `bold ${Math.round(cell * 0.6)}px serif`;
        ctx.fillText("z", animal.x * cell + cell * 0.3, mapTop + animal.y * cell - cell * 0.7 - Math.sin(seconds * 2 + animal.homeX) * 2);
      }
      if (animal.state === "flee") {
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.font = `bold ${Math.round(cell * 0.6)}px serif`;
        ctx.fillText("!", animal.x * cell + cell * 0.32, mapTop + animal.y * cell - cell * 0.75);
      }
    }
    if (selected && selected.state !== "dead") {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 210, 80, 0.95)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -seconds * 14;
      ctx.beginPath();
      ctx.arc(selected.x * cell, mapTop + selected.y * cell, cell * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const predator of ecosystem.predators) {
      const growth = Math.min(1, 0.5 + (predator.age / 180) * 0.5) * (predator.geneFx?.size ?? 1);
      ctx.save();
      if (predator.state === "dead") ctx.globalAlpha = Math.max(0, Math.min(0.55, predator.deadIn / 5));
      drawPredator(ctx, predator, predator.x * cell, mapTop + predator.y * cell, cell * 1.55 * growth, seconds);
      ctx.restore();
    }
  } else {
    for (const species of world.species) {
      for (const member of species.members) {
        const angle = seconds * member.speed + member.phase;
        const cx = (member.x + 0.5 + Math.cos(angle) * member.radius * 0.45) * cell;
        const cy =
          mapTop +
          (member.y + 0.5 + Math.sin(angle * 1.3) * member.radius * 0.3) * cell +
          Math.abs(Math.sin(seconds * 3 + member.phase)) * -2;
        drawCreature(ctx, species, cx, cy, cell * 1.18 * species.size, Math.cos(angle) >= 0);
      }
    }
  }

  // Season made visible (v0.12.1): a wash over the whole island
  // plus falling snow/leaves/petals/rain/dust, so the turn of the
  // year cannot be missed.
  const seasonWash = {
    "mùa xuân": "rgba(255,183,213,0.10)",
    "mùa hạ": "rgba(255,214,120,0.10)",
    "mùa thu": "rgba(230,126,34,0.16)",
    "mùa đông": "rgba(220,235,250,0.28)",
    "mùa khô": "rgba(222,184,96,0.20)",
    "mùa mưa": "rgba(90,130,170,0.20)",
  }[season];
  if (seasonWash) {
    ctx.fillStyle = seasonWash;
    ctx.fillRect(0, mapTop, W, mapH);
  }
  if (season) {
    ctx.save();
    const particleCount = season === "mùa hạ" ? 0 : 90;
    for (let i = 0; i < particleCount; i++) {
      const px = ((hash2(i, 17, 401) + seconds * 0.008 * (1 + hash2(i, 3, 402))) % 1) * W;
      const fall = (hash2(i, 29, 403) + seconds * (season === "mùa mưa" ? 0.25 : 0.03)) % 1;
      const py = mapTop + fall * mapH;
      if (season === "mùa mưa") {
        ctx.strokeStyle = "rgba(190,220,255,0.65)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 3, py + 13);
        ctx.stroke();
      } else {
        ctx.fillStyle = season === "mùa đông" ? "rgba(255,255,255,0.9)"
          : season === "mùa thu" ? "rgba(226,130,40,0.85)"
          : season === "mùa khô" ? "rgba(230,200,130,0.7)"
          : "rgba(255,183,213,0.85)";
        ctx.beginPath();
        ctx.ellipse(px, py, season === "mùa đông" ? 2.6 : 3.6, 2, seconds + i, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Night tint, then fireflies above it.
  if (sky.dark > 0) {
    ctx.fillStyle = `rgba(10,16,48,${(sky.dark * 0.52).toFixed(3)})`;
    ctx.fillRect(0, mapTop, W, mapH);
  }
  if (sky.dark > 0.25) {
    ctx.save();
    world.trees.forEach((tree, i) => {
      if (i % quality.fireflyEvery !== 0) return;
      const blink = Math.max(0, Math.sin(seconds * 1.8 + tree.phase * 3));
      ctx.globalAlpha = blink * Math.min(1, sky.dark * 1.8);
      ctx.fillStyle = "#ffe66d";
      ctx.shadowColor = "#ffe66d";
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.arc(
        (tree.x + 0.5 + Math.sin(seconds + tree.phase) * 0.5) * cell,
        mapTop + (tree.y + 0.1 + Math.cos(seconds * 0.8 + tree.phase) * 0.35) * cell,
        2,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    });
    ctx.restore();
  }

  // Birds crossing the daytime sky.
  if (sky.dark < 0.35) {
    ctx.save();
    ctx.strokeStyle = `rgba(40,55,70,${0.55 - sky.dark})`;
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    for (let b = 0; b < quality.birds; b++) {
      const speed = 0.012 + b * 0.0016;
      const bx = (((seconds * speed + b * 0.17) % 1.3) - 0.15) * W;
      const by = H * (0.1 + b * 0.035) + Math.sin(seconds * 0.9 + b * 2) * 7;
      const flap = Math.sin(seconds * 7 + b * 1.7) * 4.5;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 3.5, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 3.5, bx + 9, by + flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  // The hanging sun/moon, in front of the island it lights.
  drawHangingCelestial(ctx, celestial, quality, seconds, sky.dark);

  // Soft clouds with shaded bellies.
  for (const cloud of world.sky.clouds) {
    const cx = (((cloud.x + seconds * cloud.speed) % 1.25) - 0.12) * W;
    const cy = cloud.y * H;
    const r = 30 * cloud.scale;
    for (const [dx, dy, scale] of [[0, 0, 1], [-0.95, 0.2, 0.72], [0.95, 0.16, 0.78], [0.2, -0.38, 0.82], [-0.45, -0.3, 0.6], [0.62, -0.28, 0.58], [0, 0.28, 0.85]].slice(0, quality.cloudPuffs)) {
      const px = cx + dx * r;
      const py = cy + dy * r;
      const puff = ctx.createRadialGradient(px, py - r * 0.18 * scale, 2, px, py, r * scale);
      puff.addColorStop(0, `rgba(255,255,255,${0.88 - sky.dark * 0.5})`);
      puff.addColorStop(0.72, `rgba(244,248,252,${0.55 - sky.dark * 0.35})`);
      puff.addColorStop(1, "rgba(244,248,252,0)");
      ctx.fillStyle = puff;
      ctx.beginPath();
      ctx.ellipse(px, py, r * scale, r * 0.46 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rain, if the world asked for it.
  if (world.weather === "mưa rào") {
    ctx.save();
    ctx.strokeStyle = "rgba(190,220,255,0.5)";
    ctx.lineWidth = 1.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < quality.rainDrops; i++) {
      const rx = ((i * 137.5) % W) + Math.sin(i) * 8;
      const ry = (i * 89.3 + seconds * 640) % H;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + 14);
    }
    ctx.stroke();
    ctx.restore();
  }

  // New Year fireworks over the island (v0.22.0), in front of the
  // clouds so the bursts read clearly even at Low graphics.
  if (newYear) drawFireworks(ctx, W, H, seconds);

  ctx.restore(); // end of camera transform

  // A gentle vignette to seat the island in its frame — but only as
  // darkness falls. In daylight the borders stay bright (v0.5.0: the
  // garden owner rightly called the always-dark frame uncomfortable).
  const vignette = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vignette.addColorStop(0, "rgba(24,36,24,0)");
  vignette.addColorStop(1, `rgba(24,36,24,${(0.03 + sky.dark * 0.19).toFixed(3)})`);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  // Film grain (ultra only): a tiny deterministic noise tile, re-offset
  // every frame so it shimmers like real grain instead of dirt.
  if (quality.filmGrain) {
    ctx.save();
    ctx.globalAlpha = 0.05;
    const pattern = ctx.createPattern(grainTile(), "repeat");
    const shift = Math.floor(seconds * 24) % 128;
    ctx.translate(-shift, -((shift * 7) % 128));
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, W + 128, H + 128);
    ctx.restore();
  }
}

let grainCanvas = null;
function grainTile() {
  if (grainCanvas) return grainCanvas;
  grainCanvas = document.createElement("canvas");
  grainCanvas.width = 128;
  grainCanvas.height = 128;
  const gtx = grainCanvas.getContext("2d");
  const image = gtx.createImageData(128, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const v = Math.floor(hash2(x, y, 131) * 255);
      const o = (y * 128 + x) * 4;
      image.data[o] = v;
      image.data[o + 1] = v;
      image.data[o + 2] = v;
      image.data[o + 3] = 255;
    }
  }
  gtx.putImageData(image, 0, 0);
  return grainCanvas;
}


/**
 * The sea's colour at a given hour, as a pure function (v0.5.0).
 * Keyframes through the day, linearly interpolated: deep navy night,
 * rose dawn, clear noon, amber dusk. `tint` is an rgb triplet laid
 * over the palette's water at `alpha`; `glitter` colours the
 * sun/moon path sparkles. Exported for tests.
 */
const SEA_KEYFRAMES = [
  // hour, tint rgb, alpha, glitter rgb
  [0, [10, 26, 58], 0.52, "190,215,255"],
  [4.5, [12, 30, 62], 0.5, "190,215,255"],
  [6.5, [214, 120, 110], 0.3, "255,196,160"],
  [8.5, [74, 190, 210], 0.26, "255,244,200"],
  [12, [52, 204, 220], 0.24, "255,252,230"],
  [16, [54, 176, 204], 0.24, "255,240,190"],
  [17.8, [238, 132, 74], 0.34, "255,178,110"],
  [18.6, [96, 74, 110], 0.4, "230,190,200"],
  [20, [22, 44, 86], 0.46, "200,220,255"],
  [24, [10, 26, 58], 0.52, "190,215,255"],
];

export function seaTint(hour) {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < SEA_KEYFRAMES.length - 2 && SEA_KEYFRAMES[i + 1][0] <= h) i++;
  const [h0, rgb0, a0, glitter0] = SEA_KEYFRAMES[i];
  const [h1, rgb1, a1, glitter1] = SEA_KEYFRAMES[i + 1];
  const t = h1 === h0 ? 0 : (h - h0) / (h1 - h0);
  const rgb = rgb0.map((v, k) => Math.round(v + (rgb1[k] - v) * t));
  return {
    rgb: rgb.join(","),
    alpha: a0 + (a1 - a0) * t,
    glitter: t < 0.5 ? glitter0 : glitter1,
  };
}

const seaTintCache = new WeakMap();

function seaTintLayer(world, width, height, hour, sea) {
  const bucket = Math.floor((((hour % 24) + 24) % 24) * 2);
  let entry = seaTintCache.get(world);
  if (!entry || entry.width !== width || entry.height !== height) {
    // Water mask is built once per world/size; the tint layer is a
    // single canvas repainted when the half-hour bucket changes.
    // (v0.8.0 cached per bucket and cleared past 8 entries, so at
    // x60 clock speed it rebuilt the mask constantly and FPS hit 0.)
    const mask = document.createElement("canvas");
    mask.width = width;
    mask.height = height;
    const mctx = mask.getContext("2d");
    const cell = width / world.width;
    mctx.fillStyle = "#fff";
    for (let y = 0; y < world.height; y++) {
      for (let x = 0; x < world.width; x++) {
        if (BIOMES[world.cells[y * world.width + x]].land) continue;
        mctx.fillRect(x * cell - 0.5, y * cell - 0.5, cell + 1, cell + 1);
      }
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    entry = { width, height, mask, canvas, bucket: -1 };
    seaTintCache.set(world, entry);
  }
  if (entry.bucket !== bucket) {
    entry.bucket = bucket;
    const ctx = entry.canvas.getContext("2d");
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, width, height);
    // Uniform fill masked to water: overlapping shapes would stack
    // alpha into a checkerboard (seen live at dusk, v0.5.0).
    ctx.fillStyle = `rgba(${sea.rgb},${sea.alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(entry.mask, 0, 0);
    ctx.globalCompositeOperation = "source-over";
  }
  return entry.canvas;
}

/**
 * Where the hanging sun/moon is, as a pure function of the hour.
 * Exported for tests: noon must hang highest, midnight is the moon,
 * and the pendulum sway must actually move it.
 */
export function celestialPosition(hour, W, H, seconds = 0) {
  const dayT = (hour - 6) / 12;
  const isDay = dayT >= 0 && dayT <= 1;
  const arcT = isDay ? dayT : ((hour + 6) % 24) / 12;
  const altitude = Math.sin(arcT * Math.PI);
  const scale = W / 1320;
  const sway = Math.sin(seconds * 0.65) * 11 * scale;
  const x = (0.1 + arcT * 0.8) * W + sway;
  const y = (0.3 - altitude * 0.19) * H + Math.cos(seconds * 0.65) * 3 * scale;
  const radius = (isDay ? 35 : 28) * scale * (0.9 + altitude * 0.18);
  return {
    isDay,
    arcT,
    altitude,
    x,
    y,
    radius,
    // The string's ceiling anchor lags the sway, like a real pendulum.
    anchorX: x - sway * 1.7,
    anchorY: -6,
    // Shadow projected onto the island plane below the lamp, sliding
    // opposite the light as the arc progresses.
    shadowX: x + (0.5 - arcT) * W * 0.09,
    shadowY: H * 0.66,
  };
}

function drawHangingCelestial(ctx, body, quality, seconds, darkness) {
  const { x, y, radius: r, isDay } = body;
  ctx.save();

  // Corona rays behind the sun (quality permitting).
  if (isDay && quality.sunRays) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(seconds * 0.03);
    ctx.fillStyle = "rgba(255,226,140,0.13)";
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(r * 0.7, -r * 0.16);
      ctx.lineTo(r * 2.5, 0);
      ctx.lineTo(r * 0.7, r * 0.16);
      ctx.fill();
    }
    ctx.restore();
  }

  // Halo.
  const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 4.2);
  halo.addColorStop(0, isDay ? "rgba(255,217,61,0.42)" : "rgba(207,232,255,0.3)");
  halo.addColorStop(1, "rgba(255,217,61,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 4.2, y - r * 4.2, r * 8.4, r * 8.4);

  // The string, from the ceiling to a little ring on top of the sphere.
  ctx.strokeStyle = darkness > 0.3 ? "rgba(230,238,248,0.55)" : "rgba(70,60,45,0.55)";
  ctx.lineWidth = Math.max(1, r * 0.045);
  ctx.beginPath();
  ctx.moveTo(body.anchorX, body.anchorY);
  ctx.quadraticCurveTo(
    (body.anchorX + x) / 2 + Math.sin(seconds * 0.65) * r * 0.12,
    (body.anchorY + y) / 2,
    x,
    y - r - r * 0.16,
  );
  ctx.stroke();
  // Ceiling mount.
  ctx.fillStyle = darkness > 0.3 ? "rgba(230,238,248,0.8)" : "rgba(70,60,45,0.8)";
  ctx.beginPath();
  ctx.ellipse(body.anchorX, r * 0.16, r * 0.36, r * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ring.
  ctx.strokeStyle = isDay ? "#c98a2d" : "#8fa6ba";
  ctx.lineWidth = Math.max(1.2, r * 0.07);
  ctx.beginPath();
  ctx.arc(x, y - r - r * 0.08, r * 0.14, 0, Math.PI * 2);
  ctx.stroke();

  // Two tiny star charms hanging beside the sphere, mobile-style.
  if (quality.id !== "low") {
    for (const side of [-1, 1]) {
      const charmSway = Math.sin(seconds * 0.9 + side * 2.1) * r * 0.16;
      const charmX = x + side * r * 2.1 + charmSway;
      const charmY = y - r * 1.15 + Math.cos(seconds * 0.9 + side) * r * 0.08;
      ctx.strokeStyle = darkness > 0.3 ? "rgba(230,238,248,0.4)" : "rgba(70,60,45,0.4)";
      ctx.lineWidth = Math.max(0.8, r * 0.03);
      ctx.beginPath();
      ctx.moveTo(body.anchorX + side * r * 0.8, body.anchorY);
      ctx.lineTo(charmX, charmY - r * 0.3);
      ctx.stroke();
      drawStarCharm(ctx, charmX, charmY, r * 0.3, isDay ? "#f4b942" : "#ffe8a3");
    }
  }

  // The sphere: offset-highlight radial gradient is what makes it
  // read as a ball instead of a disc.
  const sphere = ctx.createRadialGradient(
    x - r * 0.38, y - r * 0.42, r * 0.12,
    x, y, r * 1.08,
  );
  if (isDay) {
    sphere.addColorStop(0, "#fff8c9");
    sphere.addColorStop(0.42, "#ffd93d");
    sphere.addColorStop(0.78, "#f6a93b");
    sphere.addColorStop(1, "#dd7e26");
  } else {
    sphere.addColorStop(0, "#ffffff");
    sphere.addColorStop(0.45, "#e6eef6");
    sphere.addColorStop(0.8, "#b9c9da");
    sphere.addColorStop(1, "#8299b1");
  }
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Surface detail, clipped to the sphere.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (isDay) {
    // Granulation: deterministic warm speckles.
    const speckles = Math.round(46 * quality.textureDensity);
    for (let i = 0; i < speckles; i++) {
      const angle = hash2(i, 3, 211) * Math.PI * 2;
      const dist = Math.sqrt(hash2(i, 5, 223)) * r * 0.92;
      ctx.fillStyle = `rgba(214,120,32,${0.1 + hash2(i, 7, 227) * 0.16})`;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist, r * (0.05 + hash2(i, 11, 229) * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Craters with a lit rim, then a soft terminator shadow.
    const craters = [
      [-0.34, -0.18, 0.2], [0.18, 0.3, 0.26], [0.42, -0.34, 0.15],
      [-0.08, 0.52, 0.13], [0.52, 0.12, 0.11], [-0.52, 0.3, 0.12],
    ];
    for (const [dx, dy, cr] of craters) {
      ctx.fillStyle = "rgba(130,153,177,0.5)";
      ctx.beginPath();
      ctx.arc(x + dx * r, y + dy * r, cr * r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = Math.max(1, r * 0.035);
      ctx.beginPath();
      ctx.arc(x + dx * r, y + dy * r, cr * r, Math.PI * 0.9, Math.PI * 1.7);
      ctx.stroke();
    }
    const terminator = ctx.createLinearGradient(x - r, y, x + r, y);
    terminator.addColorStop(0.55, "rgba(40,58,86,0)");
    terminator.addColorStop(1, "rgba(40,58,86,0.38)");
    ctx.fillStyle = terminator;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Specular highlight.
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.ellipse(x - r * 0.38, y - r * 0.44, r * 0.17, r * 0.1, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rim light on the lit edge.
  ctx.strokeStyle = isDay ? "rgba(255,244,190,0.85)" : "rgba(240,248,255,0.8)";
  ctx.lineWidth = Math.max(1.2, r * 0.05);
  ctx.beginPath();
  ctx.arc(x, y, r - ctx.lineWidth / 2, Math.PI * 0.95, Math.PI * 1.62);
  ctx.stroke();

  ctx.restore();
}

function drawStarCharm(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = r * 0.7;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const dist = i % 2 === 0 ? r : r * 0.45;
    const px = cx + Math.cos(angle) * dist;
    const py = cy + Math.sin(angle) * dist;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}


function drawPredator(ctx, predator, cx, cy, unit, seconds) {
  const dir = predator.facingRight ? 1 : -1;
  const body = `hsl(${predator.hue} 64% 50%)`;
  const dark = `hsl(${predator.hue} 58% 36%)`;
  const cream = `hsl(${predator.hue} 80% 86%)`;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir, 1);
  // Shadow
  ctx.fillStyle = "rgba(24,36,24,0.26)";
  ctx.beginPath();
  ctx.ellipse(0, unit * 0.46, unit * 0.52, unit * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Bushy tail with a cream tip, wagging faster on the hunt.
  const wag = Math.sin(seconds * (predator.state === "hunt" ? 9 : 3)) * unit * 0.08;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(-unit * 0.52, -unit * 0.08 + wag, unit * 0.34, unit * 0.17, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.ellipse(-unit * 0.72, -unit * 0.2 + wag, unit * 0.15, unit * 0.1, -0.7, 0, Math.PI * 2);
  ctx.fill();
  // Legs
  ctx.strokeStyle = dark;
  ctx.lineWidth = unit * 0.11;
  ctx.lineCap = "round";
  const stride = predator.state === "nap" ? 0 : Math.sin(seconds * 10) * unit * 0.1;
  for (const [lx, phase] of [[-0.3, 0], [0.3, Math.PI]]) {
    ctx.beginPath();
    ctx.moveTo(lx * unit, unit * 0.22);
    ctx.lineTo(lx * unit + Math.sin(seconds * 10 + phase) * unit * 0.12, unit * 0.46);
    ctx.stroke();
  }
  void stride;
  // Body and cream chest
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, unit * 0.52, unit * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.ellipse(unit * 0.3, unit * 0.14, unit * 0.26, unit * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Pointed ears
  ctx.fillStyle = dark;
  for (const ex of [0.18, 0.44]) {
    ctx.beginPath();
    ctx.moveTo(ex * unit - unit * 0.1, -unit * 0.42);
    ctx.lineTo(ex * unit, -unit * 0.72);
    ctx.lineTo(ex * unit + unit * 0.12, -unit * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  // Head and snout
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(unit * 0.34, -unit * 0.3, unit * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.ellipse(unit * 0.58, -unit * 0.2, unit * 0.18, unit * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#33302b";
  ctx.beginPath();
  ctx.arc(unit * 0.72, -unit * 0.24, unit * 0.055, 0, Math.PI * 2);
  ctx.fill();
  // Eye: sharp on the hunt, closed while napping.
  if (predator.state === "nap") {
    ctx.strokeStyle = "#33302b";
    ctx.lineWidth = unit * 0.045;
    ctx.beginPath();
    ctx.moveTo(unit * 0.36, -unit * 0.36);
    ctx.quadraticCurveTo(unit * 0.44, -unit * 0.3, unit * 0.52, -unit * 0.36);
    ctx.stroke();
    ctx.fillStyle = "rgba(70,90,150,0.95)";
    ctx.font = `bold ${Math.round(unit * 0.72)}px serif`;
    ctx.fillText("z", unit * 0.55, -unit * 0.75 - Math.sin(seconds * 2) * 2);
  } else {
    ctx.fillStyle = "#26221e";
    ctx.beginPath();
    ctx.arc(unit * 0.44, -unit * 0.38, unit * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(unit * 0.46, -unit * 0.4, unit * 0.022, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}


function drawCreature(ctx, species, cx, cy, unit, facingRight) {
  const dir = facingRight ? 1 : -1;
  const body = `hsl(${species.hue} 62% 58%)`;
  const dark = `hsl(${species.hue} 58% 42%)`;
  const belly = `hsl(${species.hue} 72% 80%)`;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir, 1);
  // Shadow
  ctx.fillStyle = "rgba(24,36,24,0.22)";
  ctx.beginPath();
  ctx.ellipse(0, unit * 0.46, unit * 0.44, unit * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail
  ctx.strokeStyle = dark;
  ctx.lineWidth = unit * 0.13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-unit * 0.4, unit * 0.12);
  ctx.quadraticCurveTo(-unit * 0.72, unit * 0.02, -unit * 0.66, -unit * 0.3);
  ctx.stroke();
  // Feet
  ctx.fillStyle = dark;
  for (const fx of [-0.2, 0.22]) {
    ctx.beginPath();
    ctx.ellipse(unit * fx, unit * 0.42, unit * 0.14, unit * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body with a lit back and soft belly
  const bodyGradient = ctx.createLinearGradient(0, -unit * 0.45, 0, unit * 0.45);
  bodyGradient.addColorStop(0, `hsl(${species.hue} 68% 68%)`);
  bodyGradient.addColorStop(0.55, body);
  bodyGradient.addColorStop(1, dark);
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.ellipse(0, 0, unit * 0.47, unit * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(unit * 0.1, unit * 0.16, unit * 0.29, unit * 0.21, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head features by shape
  ctx.fillStyle = body;
  if (species.shape === "ears") {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(unit * 0.3 + s * unit * 0.17, -unit * 0.54, unit * 0.1, unit * 0.26, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `hsl(${species.hue} 75% 82%)`;
      ctx.beginPath();
      ctx.ellipse(unit * 0.3 + s * unit * 0.17, -unit * 0.52, unit * 0.045, unit * 0.15, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = body;
    }
  } else if (species.shape === "horns") {
    ctx.strokeStyle = belly;
    ctx.lineWidth = unit * 0.1;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(unit * 0.3 + s * unit * 0.21, -unit * 0.4, unit * 0.17, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
  } else if (species.shape === "crest") {
    ctx.fillStyle = `hsl(${(species.hue + 140) % 360} 78% 62%)`;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(unit * (0.12 + i * 0.16), -unit * (0.44 + (i === 1 ? 0.12 : 0)), unit * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Eye with a sparkle, cheek, tiny smile
  ctx.fillStyle = "#22301f";
  ctx.beginPath();
  ctx.arc(unit * 0.35, -unit * 0.1, unit * 0.062, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(unit * 0.375, -unit * 0.13, unit * 0.022, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,150,150,0.7)";
  ctx.beginPath();
  ctx.arc(unit * 0.44, unit * 0.07, unit * 0.095, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(34,48,31,0.65)";
  ctx.lineWidth = unit * 0.035;
  ctx.beginPath();
  ctx.arc(unit * 0.42, unit * 0.02, unit * 0.09, 0.25, Math.PI * 0.62);
  ctx.stroke();
  ctx.restore();
}
