// Poster exporter: turns a generated world into a standalone SVG.
//
// Runs of identical biome cells in a row are merged into one <rect>, which
// keeps a poster to a few hundred elements instead of ~5,000. The same
// function backs the "Tải poster SVG" button and the CLI, so what you see
// in the browser is exactly what the command line writes to disk.

function escapeXml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function worldToSvg(world, { cell = 12 } = {}) {
  const mapWidth = world.width * cell;
  const mapHeight = world.height * cell;
  const footer = 132;
  const rects = [];

  for (let y = 0; y < world.height; y++) {
    let runStart = 0;
    for (let x = 1; x <= world.width; x++) {
      const biome = world.cells[y * world.width + runStart];
      if (x === world.width || world.cells[y * world.width + x] !== biome) {
        rects.push(
          `<rect x="${runStart * cell}" y="${y * cell}" width="${(x - runStart) * cell}" height="${cell}" fill="${world.palette.colors[biome]}"/>`,
        );
        runStart = x;
      }
    }
  }

  const trees = world.trees
    .map(
      (tree) =>
        `<circle cx="${(tree.x + 0.5) * cell}" cy="${(tree.y + 0.5) * cell}" r="${(cell * 0.32 * tree.size).toFixed(1)}" fill="${world.palette.colors.forest}" opacity="0.85"/>`,
    )
    .join("");

  const title = escapeXml(world.name);
  const subtitle = escapeXml(
    `gieo từ hạt giống “${world.seed}” · ${world.season} · trời ${world.weather} · bảng màu ${world.palette.name}`,
  );
  const speciesLine = escapeXml(
    world.species.map((s) => `${s.name} (${s.habitatLabel.toLowerCase()})`).join("  ·  "),
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${mapWidth}" height="${mapHeight + footer}" viewBox="0 0 ${mapWidth} ${mapHeight + footer}" role="img" aria-label="${title}">
<title>${title}</title>
<rect width="${mapWidth}" height="${mapHeight + footer}" fill="#fdf8ee"/>
${rects.join("\n")}
${trees}
<rect y="${mapHeight}" width="${mapWidth}" height="${footer}" fill="#fdf8ee"/>
<text x="36" y="${mapHeight + 52}" font-family="Georgia, 'Times New Roman', serif" font-size="34" fill="#22301f">${title}</text>
<text x="36" y="${mapHeight + 84}" font-family="Georgia, 'Times New Roman', serif" font-size="17" fill="#5a6b57">${subtitle}</text>
<text x="36" y="${mapHeight + 112}" font-family="Georgia, 'Times New Roman', serif" font-size="15" fill="#5a6b57">${speciesLine}</text>
<circle cx="${mapWidth - 48}" cy="${mapHeight + 58}" r="17" fill="${world.palette.accent}"/>
<text x="${mapWidth - 48}" y="${mapHeight + 100}" text-anchor="middle" font-family="Georgia, serif" font-size="13" fill="#5a6b57">the muse seed</text>
</svg>
`;
}
