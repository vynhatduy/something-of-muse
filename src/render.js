// Canvas renderer: the impure shell around the pure world.
//
// Everything animated here (waves, clouds, wandering creatures, fireflies)
// is derived from the world's stored phases plus the clock, so the island
// itself never changes — only the light on it does.

import { BIOMES } from "./world.js";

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

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(",")})`;
}

function skyAt(hour) {
  for (let i = 1; i < SKY.length; i++) {
    if (hour <= SKY[i].hour) {
      const prev = SKY[i - 1];
      const next = SKY[i];
      const t = (hour - prev.hour) / (next.hour - prev.hour);
      return {
        top: mix(prev.top, next.top, t),
        horizon: mix(prev.horizon, next.horizon, t),
        dark: prev.dark + (next.dark - prev.dark) * t,
      };
    }
  }
  return SKY[0];
}

function shade(hex, factor) {
  const [r, g, b] = hexToRgb(hex);
  const apply = (v) =>
    Math.max(0, Math.min(255, Math.round(factor >= 0 ? v + (255 - v) * factor : v * (1 + factor))));
  return `rgb(${apply(r)},${apply(g)},${apply(b)})`;
}

export function drawWorld(ctx, world, { hour = 10, tick = 0 } = {}) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const cell = W / world.width;
  const mapH = world.height * cell;
  const sky = skyAt(((hour % 24) + 24) % 24);
  const seconds = tick / 1000;

  // Sky band above the map is part of the canvas: the island floats in it.
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(0.45, sky.horizon);
  gradient.addColorStop(1, world.palette.colors["deep-sea"]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Stars and the world's own constellation, fading in with darkness.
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
    ctx.globalAlpha = Math.min(1, sky.dark * 1.4) * 0.8;
    ctx.strokeStyle = "#ffe8a3";
    ctx.lineWidth = 1;
    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x * W, p.y * H);
      else ctx.lineTo(p.x * W, p.y * H);
    });
    ctx.stroke();
    ctx.fillStyle = "#ffe8a3";
    for (const p of points) {
      ctx.beginPath();
      ctx.arc(p.x * W, p.y * H, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Sun by day, moon by night, both on the same arc.
  const dayT = (hour - 6) / 12; // 0 at 06:00, 1 at 18:00
  const isDay = dayT >= 0 && dayT <= 1;
  const arcT = isDay ? dayT : ((hour + 6) % 24) / 12;
  const bodyX = (0.08 + arcT * 0.84) * W;
  const bodyY = (0.34 - Math.sin(arcT * Math.PI) * 0.26) * H;
  ctx.save();
  ctx.fillStyle = isDay ? "#ffd93d" : "#f1faee";
  ctx.shadowColor = isDay ? "#ffd93d" : "#cfe8ff";
  ctx.shadowBlur = isDay ? 42 : 24;
  ctx.beginPath();
  ctx.arc(bodyX, bodyY, isDay ? 26 : 19, 0, Math.PI * 2);
  ctx.fill();
  if (!isDay) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = sky.top;
    ctx.beginPath();
    ctx.arc(bodyX + 9, bodyY - 5, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // The island tiles, shaded by elevation; water shimmers.
  const mapTop = H - mapH;
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      const i = y * world.width + x;
      const biome = world.cells[i];
      let color = world.palette.colors[biome];
      if (BIOMES[biome].land) {
        color = shade(color, world.elevation[i] * 0.16);
      }
      ctx.fillStyle = color;
      ctx.fillRect(x * cell, mapTop + y * cell, cell + 0.5, cell + 0.5);
      if (!BIOMES[biome].land) {
        const shimmer = 0.05 + 0.05 * Math.sin(seconds * 1.4 + x * 0.55 + y * 0.8);
        ctx.fillStyle = `rgba(255,255,255,${shimmer.toFixed(3)})`;
        ctx.fillRect(x * cell, mapTop + y * cell, cell + 0.5, cell * 0.4);
      } else if (world.shore[i]) {
        ctx.fillStyle = `rgba(255,255,255,${(0.16 + 0.12 * Math.sin(seconds * 2 + x + y)).toFixed(3)})`;
        ctx.fillRect(x * cell, mapTop + y * cell, cell + 0.5, 2);
      }
    }
  }

  // Flowers, then trees swaying in the wind.
  for (const flower of world.flowers) {
    ctx.fillStyle = `hsl(${flower.hue} 80% 72%)`;
    ctx.beginPath();
    ctx.arc((flower.x + 0.5) * cell, mapTop + (flower.y + 0.5) * cell, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const tree of world.trees) {
    const sway = Math.sin(seconds * 1.1 + tree.phase) * 1.2;
    const cx = (tree.x + 0.5) * cell + sway;
    const cy = mapTop + (tree.y + 0.5) * cell;
    const r = cell * 0.42 * tree.size;
    ctx.fillStyle = shade(world.palette.colors.forest, -0.18);
    ctx.beginPath();
    ctx.arc(cx, cy + 1.5, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(world.palette.colors.forest, 0.14);
    ctx.beginPath();
    ctx.arc(cx - r * 0.25, cy - r * 0.3, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }

  // Creatures wandering around their home cells.
  for (const species of world.species) {
    for (const member of species.members) {
      const angle = seconds * member.speed + member.phase;
      const cx = (member.x + 0.5 + Math.cos(angle) * member.radius * 0.45) * cell;
      const cy =
        mapTop +
        (member.y + 0.5 + Math.sin(angle * 1.3) * member.radius * 0.3) * cell +
        Math.abs(Math.sin(seconds * 3 + member.phase)) * -1.6;
      drawCreature(ctx, species, cx, cy, cell * species.size, Math.cos(angle) >= 0);
    }
  }

  // Night tint over land and sea, then fireflies above it.
  if (sky.dark > 0) {
    ctx.fillStyle = `rgba(10,16,48,${(sky.dark * 0.55).toFixed(3)})`;
    ctx.fillRect(0, mapTop, W, mapH);
  }
  if (sky.dark > 0.25) {
    ctx.save();
    world.trees.forEach((tree, i) => {
      if (i % 7 !== 0) return;
      const blink = Math.max(0, Math.sin(seconds * 1.8 + tree.phase * 3));
      ctx.globalAlpha = blink * Math.min(1, sky.dark * 1.8);
      ctx.fillStyle = "#ffe66d";
      ctx.shadowColor = "#ffe66d";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(
        (tree.x + 0.5 + Math.sin(seconds + tree.phase) * 0.4) * cell,
        mapTop + (tree.y + 0.2 + Math.cos(seconds * 0.8 + tree.phase) * 0.3) * cell,
        1.8,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    });
    ctx.restore();
  }

  // Clouds drift over everything, and rain if the world asked for it.
  ctx.save();
  ctx.fillStyle = `rgba(255,255,255,${0.75 - sky.dark * 0.45})`;
  for (const cloud of world.sky.clouds) {
    const cx = (((cloud.x + seconds * cloud.speed) % 1.25) - 0.12) * W;
    const cy = cloud.y * H;
    const r = 26 * cloud.scale;
    for (const [dx, dy, scale] of [[0, 0, 1], [-0.9, 0.18, 0.7], [0.9, 0.15, 0.75], [0.2, -0.35, 0.8]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * r, cy + dy * r, r * scale, r * 0.42 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  if (world.weather === "mưa rào") {
    ctx.save();
    ctx.strokeStyle = "rgba(190,220,255,0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = ((i * 137.5) % W) + Math.sin(i) * 8;
      const ry = ((i * 89.3 + seconds * 620) % H);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + 13);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function drawCreature(ctx, species, cx, cy, unit, facingRight) {
  const dir = facingRight ? 1 : -1;
  const body = `hsl(${species.hue} 62% 58%)`;
  const belly = `hsl(${species.hue} 70% 78%)`;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir, 1);
  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.ellipse(0, unit * 0.42, unit * 0.42, unit * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body and belly
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, unit * 0.46, unit * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(unit * 0.08, unit * 0.14, unit * 0.3, unit * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head features by shape
  ctx.fillStyle = body;
  if (species.shape === "ears") {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(unit * 0.3 + s * unit * 0.16, -unit * 0.52, unit * 0.09, unit * 0.24, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.shape === "horns") {
    ctx.strokeStyle = belly;
    ctx.lineWidth = unit * 0.09;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(unit * 0.3 + s * unit * 0.2, -unit * 0.38, unit * 0.16, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
  } else if (species.shape === "crest") {
    ctx.fillStyle = `hsl(${(species.hue + 140) % 360} 75% 60%)`;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(unit * (0.14 + i * 0.15), -unit * (0.42 + (i === 1 ? 0.1 : 0)), unit * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Eye and cheek
  ctx.fillStyle = "#22301f";
  ctx.beginPath();
  ctx.arc(unit * 0.34, -unit * 0.08, unit * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,150,150,0.65)";
  ctx.beginPath();
  ctx.arc(unit * 0.42, unit * 0.08, unit * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
