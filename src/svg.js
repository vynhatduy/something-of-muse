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
    .map((tree) => {
      const cx = (tree.x + 0.5) * cell;
      const cy = (tree.y + 0.5) * cell;
      const r = cell * 0.4 * tree.size;
      return (
        `<circle cx="${cx.toFixed(1)}" cy="${(cy + r * 0.35).toFixed(1)}" r="${r.toFixed(1)}" fill="${world.palette.colors.forest}" opacity="0.9"/>` +
        `<circle cx="${(cx - r * 0.3).toFixed(1)}" cy="${(cy - r * 0.25).toFixed(1)}" r="${(r * 0.68).toFixed(1)}" fill="${world.palette.colors.forest}" opacity="0.75"/>`
      );
    })
    .join("");

  const title = escapeXml(world.name);
  const subtitle = escapeXml(
    `gieo từ hạt giống “${world.seed}” · ${world.season} · trời ${world.weather} · bảng màu ${world.palette.name}`,
  );
  const speciesLine = escapeXml(
    world.species.map((s) => `${s.name} (${s.habitatLabel.toLowerCase()})`).join("  ·  "),
  );

  // The biome rectangles are blurred inside a clip so coastlines curve
  // like the painted canvas instead of stair-stepping (v0.2.0).
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${mapWidth}" height="${mapHeight + footer}" viewBox="0 0 ${mapWidth} ${mapHeight + footer}" role="img" aria-label="${title}">
<title>${title}</title>
<defs>
<filter id="paint" x="-2%" y="-2%" width="104%" height="104%"><feGaussianBlur stdDeviation="${(cell * 0.42).toFixed(1)}"/></filter>
<clipPath id="map"><rect width="${mapWidth}" height="${mapHeight}"/></clipPath>
<radialGradient id="vignette" cx="50%" cy="46%" r="78%">
<stop offset="62%" stop-color="#182418" stop-opacity="0"/>
<stop offset="100%" stop-color="#182418" stop-opacity="0.2"/>
</radialGradient>
</defs>
<rect width="${mapWidth}" height="${mapHeight + footer}" fill="#fdf8ee"/>
<g clip-path="url(#map)">
<g filter="url(#paint)">
${rects.join("\n")}
</g>
${trees}
<rect width="${mapWidth}" height="${mapHeight}" fill="url(#vignette)"/>
</g>
<rect y="${mapHeight}" width="${mapWidth}" height="${footer}" fill="#fdf8ee"/>
<text x="36" y="${mapHeight + 52}" font-family="Georgia, 'Times New Roman', serif" font-size="34" fill="#22301f">${title}</text>
<text x="36" y="${mapHeight + 84}" font-family="Georgia, 'Times New Roman', serif" font-size="17" fill="#5a6b57">${subtitle}</text>
<text x="36" y="${mapHeight + 112}" font-family="Georgia, 'Times New Roman', serif" font-size="15" fill="#5a6b57">${speciesLine}</text>
<circle cx="${mapWidth - 48}" cy="${mapHeight + 58}" r="17" fill="${world.palette.accent}"/>
<text x="${mapWidth - 48}" y="${mapHeight + 100}" text-anchor="middle" font-family="Georgia, serif" font-size="13" fill="#5a6b57">the muse seed</text>
</svg>
`;
}
