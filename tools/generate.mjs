#!/usr/bin/env node
// Grow an island from the command line.
//
//   node tools/generate.mjs duy              print the island's story
//   node tools/generate.mjs duy --json       print the whole world as JSON
//   node tools/generate.mjs duy --svg out.svg  write a poster

import { writeFileSync } from "node:fs";
import { generateWorld } from "../src/world.js";
import { worldToSvg } from "../src/svg.js";

const args = process.argv.slice(2);
const seed = args.find((arg) => !arg.startsWith("--")) ?? "muse";
const world = generateWorld(seed);

if (args.includes("--json")) {
  console.log(JSON.stringify(world, null, 2));
} else if (args.includes("--svg")) {
  const out = args[args.indexOf("--svg") + 1];
  if (!out) {
    console.error("Thiếu đường dẫn file SVG. Ví dụ: node tools/generate.mjs duy --svg duy.svg");
    process.exit(1);
  }
  writeFileSync(out, worldToSvg(world));
  console.log(`Đã vẽ poster của ${world.name} vào ${out}`);
} else {
  console.log(`\n${world.name}`);
  console.log(
    `hạt giống “${world.seed}” · ${world.season} · trời ${world.weather} · bảng màu ${world.palette.name}`,
  );
  console.log(
    `đất liền ${world.stats.landPercent}% · rừng ${world.stats.forestPercent}% · đỉnh cao nhất ${world.stats.peakHeight} m`,
  );
  for (const paragraph of world.lore) console.log(`\n${paragraph}`);
  console.log("\nCư dân:");
  for (const species of world.species) {
    console.log(
      `  ${species.name} — sống ở ${species.habitatLabel.toLowerCase()}, ${species.trait}. Tiếng gọi: “${species.call}”`,
    );
  }
  console.log(
    `\nNhạc của đảo: ${world.music.scaleName}, ${world.music.tempo} nhịp/phút. ` +
      `Chòm sao: ${world.sky.constellation.name}.\n`,
  );
}
