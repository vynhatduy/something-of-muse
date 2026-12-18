// The pure heart of The Muse Seed.
//
// generateWorld(seed) is a pure function: same seed in, same world out,
// with no DOM, no clock and no Math.random(). The browser shell, the CLI
// and the SVG poster exporter all render the object returned here, and the
// tests can verify the whole world without opening a browser.

import {
  normalizeSeed,
  rngFromSeed,
  range,
  int,
  pick,
  chance,
  weighted,
} from "./prng.js";

export const WIDTH = 88;
export const HEIGHT = 56;

export const BIOMES = {
  "deep-sea": { label: "Biển sâu", land: false },
  sea: { label: "Biển", land: false },
  shallow: { label: "Nước nông", land: false },
  beach: { label: "Bãi cát", land: true },
  grass: { label: "Đồng cỏ", land: true },
  forest: { label: "Rừng", land: true },
  swamp: { label: "Đầm lầy", land: true },
  desert: { label: "Cồn cát", land: true },
  rock: { label: "Núi đá", land: true },
  snow: { label: "Đỉnh tuyết", land: true },
};

// Curated palettes: one harmonious set of colours per world. The seed picks
// the palette, so two islands can share a shape yet feel like different
// planets.
const PALETTES = [
  {
    name: "Bình minh san hô",
    colors: {
      "deep-sea": "#1d4e6b", sea: "#2a7fa5", shallow: "#63b8c4",
      beach: "#f2ddae", grass: "#7fb069", forest: "#386641",
      swamp: "#5a7d5a", desert: "#e9c46a", rock: "#8d7d72", snow: "#fdf6ec",
    },
    accent: "#e76f51",
  },
  {
    name: "Rừng ngọc lục bảo",
    colors: {
      "deep-sea": "#0b3954", sea: "#087e8b", shallow: "#5eb1a6",
      beach: "#f4e8c1", grass: "#5da85f", forest: "#1e5631",
      swamp: "#3f6b4f", desert: "#e0c084", rock: "#6c757d", snow: "#f1faee",
    },
    accent: "#ffd166",
  },
  {
    name: "Hoàng hôn hổ phách",
    colors: {
      "deep-sea": "#28355e", sea: "#3d5a80", shallow: "#7fa8c9",
      beach: "#f6d8a8", grass: "#98a24e", forest: "#556b2f",
      swamp: "#6b705c", desert: "#e8a87c", rock: "#9a6b5a", snow: "#fff3e2",
    },
    accent: "#ee6c4d",
  },
  {
    name: "Anh đào mùa xuân",
    colors: {
      "deep-sea": "#355070", sea: "#6d8ea0", shallow: "#a8c3c8",
      beach: "#f7e3c3", grass: "#a7c957", forest: "#4c956c",
      swamp: "#7a9b76", desert: "#f2cc8f", rock: "#8a817c", snow: "#fffaf0",
    },
    accent: "#e5989b",
  },
  {
    name: "Đêm chàm và đom đóm",
    colors: {
      "deep-sea": "#14213d", sea: "#1f4068", shallow: "#3d7ea6",
      beach: "#e8dcc3", grass: "#4e7a51", forest: "#24402e",
      swamp: "#33523f", desert: "#d9b380", rock: "#5c677d", snow: "#eef4f8",
    },
    accent: "#fca311",
  },
  {
    name: "Trăng trên sa mạc",
    colors: {
      "deep-sea": "#264653", sea: "#2a6f77", shallow: "#74a9a0",
      beach: "#f4e1c1", grass: "#8a9a5b", forest: "#4a6741",
      swamp: "#5f7161", desert: "#e9c46a", rock: "#a26769", snow: "#fdf0d5",
    },
    accent: "#e76f51",
  },
];

const ISLAND_FIRST = [
  "Mưa", "Trăng", "Muối", "Lụa", "Sương", "Gió", "Nắng", "Mây",
  "Sóng", "Cát", "Rêu", "Đom Đóm", "San Hô", "Hải Âu", "Mật", "Tuyết",
];
const ISLAND_SECOND = [
  "Lụa", "Muối", "Thủy Tinh", "Ngủ Quên", "Lạc Đường", "Thì Thầm",
  "Không Tên", "Đầu Tiên", "Cuối Cùng", "Mùa Hạ", "Bình Yên", "Xa Xôi",
];
const PEAK_NAMES = ["Đỉnh Gió Ngược", "Đỉnh Mây Thấp", "Đỉnh Im Lặng", "Đỉnh Sao Rơi", "Đỉnh Người Gác Đèn"];
const SEA_NAMES = ["Vịnh Kính Vỡ", "Vịnh Cá Ngủ", "Vịnh Lặng Sóng", "Vịnh Chuông Gió", "Vịnh Mực Tím"];
const FOREST_NAMES = ["Rừng Thì Thầm", "Rừng Đèn Lồng", "Rừng Mưa Ngược", "Rừng Chân Trần", "Rừng Sách Cũ"];

const SPECIES_ONSET = ["Mì", "Lố", "Tà", "Bù", "Xí", "Nọ", "Kề", "Vũ", "Sơ", "Hủ", "Pí", "Rọ"];
const SPECIES_CODA = ["mơ", "lụa", "tít", "ngố", "xù", "bẹp", "lon", "múp", "rít", "hề", "tó", "vằn"];
const TRAITS = [
  "ngủ gật giữa trưa và mơ thấy biển",
  "thu thập những chiếc lá có hình giống mình",
  "chỉ hát khi trời sắp mưa",
  "đi lùi vào những ngày trăng tròn",
  "giấu hạt giống trong má để trồng vào mùa sau",
  "đếm sao thành tiếng, nhưng luôn đếm sai một ngôi",
  "thích ngồi nhìn sóng như nhìn một người bạn cũ",
  "để lại dấu chân hình xoáy ốc dù chân không hề tròn",
  "sợ bóng của chính mình vào buổi chiều",
  "mang theo một viên sỏi may mắn suốt đời",
];
const DIETS = ["sương sớm và quả mọng", "rong biển phơi nắng", "nấm phát sáng", "hạt cỏ và mật hoa", "cá nhỏ lạc đàn", "lá non sau mưa"];
const CALLS = ["tít… tít… tà", "hùmmm, hùmmm", "píp píp, píp pà", "rừ rừ như mưa xa", "kéééc… rồi im bặt", "bụp, bụp, bụp bụp"];
const SHAPES = ["ears", "horns", "crest", "round"];

const SEASONS = ["mùa xuân", "mùa hạ", "mùa thu", "mùa đông"];
const WEATHERS = [
  ["nắng trong", 5],
  ["gió nhẹ", 4],
  ["sương sớm", 2],
  ["mưa rào", 2],
  ["trời nhiều mây", 3],
];
const CONSTELLATION_NAMES = ["Chòm Hạt Giống", "Chòm Cá Bay", "Chòm Đèn Dầu", "Chòm Mèo Ngủ", "Chòm Thuyền Giấy"];

// --- value noise -----------------------------------------------------------

function makeNoise(rng) {
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  const value = (ix, iy) => perm[(perm[ix & 255] + iy) & 255] / 255;
  const smooth = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smooth(x - ix);
    const fy = smooth(y - iy);
    const top = value(ix, iy) + (value(ix + 1, iy) - value(ix, iy)) * fx;
    const bottom = value(ix, iy + 1) + (value(ix + 1, iy + 1) - value(ix, iy + 1)) * fx;
    return top + (bottom - top) * fy;
  };
}

function fbm(noise, x, y, octaves) {
  let sum = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amplitude * noise(x * frequency, y * frequency);
    norm += amplitude;
    amplitude /= 2;
    frequency *= 2;
  }
  return sum / norm;
}

// --- generation ------------------------------------------------------------

export function generateWorld(rawSeed) {
  const seed = normalizeSeed(rawSeed);
  // One stream per concern: see RULES.md rule 2 (determinism is sacred).
  const terrain = rngFromSeed(seed, "terrain");
  const climate = rngFromSeed(seed, "climate");
  const life = rngFromSeed(seed, "life");
  const story = rngFromSeed(seed, "story");
  const skyRng = rngFromSeed(seed, "sky");
  const musicRng = rngFromSeed(seed, "music");

  const palette = pick(terrain, PALETTES);
  const heightNoise = makeNoise(terrain);
  const moistureNoise = makeNoise(climate);
  const offsetX = range(terrain, 0, 100);
  const offsetY = range(terrain, 0, 100);
  const centerX = range(terrain, 0.42, 0.58);
  const centerY = range(terrain, 0.42, 0.58);
  const stretchX = range(terrain, 0.85, 1.25);
  const stretchY = range(terrain, 0.8, 1.15);

  // Raw height field: fractal noise pulled down away from the centre, so
  // every world is an island rather than a continent cut by the frame.
  const heights = new Array(WIDTH * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const nx = x / WIDTH;
      const ny = y / HEIGHT;
      const dx = (nx - centerX) * stretchX;
      const dy = (ny - centerY) * stretchY * (WIDTH / HEIGHT) * 0.62;
      const distance = Math.sqrt(dx * dx + dy * dy) * 2;
      const n = fbm(heightNoise, offsetX + nx * 5.2, offsetY + ny * 5.2, 5);
      // A guaranteed rim of open water: the island must never touch the
      // frame, or it stops looking like an island.
      const rim = Math.max(
        0,
        1 - Math.min(nx / 0.05, (1 - nx) / 0.05, ny / 0.08, (1 - ny) / 0.08),
      );
      heights[y * WIDTH + x] =
        n * 1.25 - Math.pow(distance, 2.4) * 1.05 - rim * rim * 1.4;
    }
  }

  // Choose the sea level from a quantile of the height field. This is the
  // trick that makes every seed produce a good island: the seed decides
  // *how much* land there is, and the terrain decides *where*.
  const landTarget = range(terrain, 0.3, 0.46);
  const sorted = [...heights].sort((a, b) => a - b);
  const seaLevel = sorted[Math.floor((1 - landTarget) * sorted.length)];
  const peak = sorted[sorted.length - 1];
  const relief = Math.max(peak - seaLevel, 0.0001);

  const cells = new Array(WIDTH * HEIGHT);
  const elevation = new Array(WIDTH * HEIGHT);
  const counts = {};
  let moistureSum = 0;
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const i = y * WIDTH + x;
      const e = (heights[i] - seaLevel) / relief; // 0 at shore, 1 at peak
      elevation[i] = Math.round(e * 1000) / 1000;
      const moisture = fbm(moistureNoise, offsetY + (x / WIDTH) * 4, offsetX + (y / HEIGHT) * 4, 4);
      moistureSum += moisture;
      const warmth = 1 - Math.abs(y / HEIGHT - 0.5) * 1.1;
      let biome;
      if (e < -0.34) biome = "deep-sea";
      else if (e < -0.1) biome = "sea";
      else if (e < 0) biome = "shallow";
      else if (e < 0.06) biome = "beach";
      else if (e > 0.82) biome = "snow";
      else if (e > 0.58) biome = "rock";
      else if (moisture > 0.66 && e < 0.16) biome = "swamp";
      else if (moisture < 0.34 && warmth > 0.55) biome = "desert";
      else if (moisture > 0.52) biome = "forest";
      else biome = "grass";
      cells[i] = biome;
      counts[biome] = (counts[biome] ?? 0) + 1;
    }
  }

  // Shore cells (land touching water) get foam in the renderer.
  const shore = cells.map((biome, i) => {
    if (!BIOMES[biome].land) return false;
    const x = i % WIDTH;
    const y = Math.floor(i / WIDTH);
    const neighbours = [
      x > 0 ? i - 1 : -1,
      x < WIDTH - 1 ? i + 1 : -1,
      y > 0 ? i - WIDTH : -1,
      y < HEIGHT - 1 ? i + WIDTH : -1,
    ];
    return neighbours.some((n) => n >= 0 && !BIOMES[cells[n]].land);
  });

  const total = WIDTH * HEIGHT;
  const landCells = Object.entries(counts)
    .filter(([biome]) => BIOMES[biome].land)
    .reduce((sum, [, n]) => sum + n, 0);
  const stats = {
    landPercent: Math.round((landCells / total) * 100),
    forestPercent: Math.round(((counts.forest ?? 0) / total) * 100),
    peakHeight: Math.round(120 + relief * 1400),
    biomeCounts: counts,
  };

  // Vegetation and decoration, sampled from the cells that suit them.
  const trees = [];
  const flowers = [];
  for (let i = 0; i < total; i++) {
    const x = i % WIDTH;
    const y = Math.floor(i / WIDTH);
    if (cells[i] === "forest" && chance(life, 0.55)) {
      trees.push({ x, y, size: range(life, 0.7, 1.3), phase: range(life, 0, Math.PI * 2) });
    } else if (cells[i] === "grass" && chance(life, 0.05)) {
      flowers.push({ x, y, hue: int(life, 0, 359) });
    }
  }

  // Species: each one lives in a biome that actually exists on this island.
  const presentLand = Object.keys(counts).filter((b) => BIOMES[b].land && counts[b] >= 12);
  const habitatPool = presentLand.length > 0 ? presentLand : ["grass"];
  const usedNames = new Set();
  const species = [];
  for (let s = 0; s < 3; s++) {
    let name = pick(life, SPECIES_ONSET) + pick(life, SPECIES_CODA);
    while (usedNames.has(name)) name = pick(life, SPECIES_ONSET) + pick(life, SPECIES_CODA);
    usedNames.add(name);
    const aquatic = s === 2 && chance(life, 0.6);
    const habitat = aquatic ? pick(life, ["sea", "shallow"].filter((b) => counts[b] > 0)) : pick(life, habitatPool);
    const homes = [];
    for (let i = 0; i < total; i++) if (cells[i] === habitat) homes.push(i);
    const members = [];
    const memberCount = int(life, 3, 6);
    for (let m = 0; m < memberCount && homes.length > 0; m++) {
      const cell = pick(life, homes);
      members.push({
        x: cell % WIDTH,
        y: Math.floor(cell / WIDTH),
        phase: range(life, 0, Math.PI * 2),
        radius: range(life, 0.8, 2.2),
        speed: range(life, 0.25, 0.6),
      });
    }
    species.push({
      name,
      habitat,
      habitatLabel: BIOMES[habitat].label,
      aquatic,
      shape: pick(life, SHAPES),
      hue: int(life, 0, 359),
      size: range(life, 0.75, 1.35),
      trait: pick(life, TRAITS),
      diet: pick(life, DIETS),
      call: pick(life, CALLS),
      members,
    });
  }

  // Names and lore.
  const islandName = `Đảo ${pick(story, ISLAND_FIRST)} ${pick(story, ISLAND_SECOND)}`;
  const peakName = pick(story, PEAK_NAMES);
  const seaName = pick(story, SEA_NAMES);
  const forestName = pick(story, FOREST_NAMES);
  const season = pick(story, SEASONS);
  const avgMoisture = moistureSum / total;
  const weather =
    avgMoisture > 0.56 && chance(story, 0.5)
      ? "mưa rào"
      : weighted(story, WEATHERS);
  const hero = species[0];
  const lore = [
    `Người ta nói ${islandName} không nằm trên bản đồ nào, vì nó chỉ hiện ra khi có ai đó gieo đúng một từ xuống biển.`,
    `Trên đảo, ${forestName.toLowerCase()} chiếm khoảng ${stats.forestPercent}% diện tích, còn ${peakName.toLowerCase()} cao chừng ${stats.peakHeight} mét và là nơi duy nhất nghe được tiếng chuông gió từ ${seaName.toLowerCase()}.`,
    `Loài ${hero.name} sống ở vùng ${hero.habitatLabel.toLowerCase()}, ${hero.trait}. Vào ${season}, khi trời ${weather}, chúng gọi nhau bằng tiếng “${hero.call}” và không ai trên đảo nỡ làm phiền.`,
  ];

  // Sky: stars, one constellation, drifting clouds.
  const stars = Array.from({ length: 90 }, () => ({
    x: skyRng(),
    y: skyRng() * 0.55,
    size: range(skyRng, 0.6, 1.9),
    phase: range(skyRng, 0, Math.PI * 2),
  }));
  const constellation = {
    name: pick(skyRng, CONSTELLATION_NAMES),
    points: Array.from({ length: int(skyRng, 6, 9) }, (_, i) => ({
      x: 0.12 + i * 0.09 + range(skyRng, -0.025, 0.025),
      y: 0.1 + Math.sin(i * 1.3) * 0.05 + range(skyRng, -0.03, 0.03),
    })),
  };
  const clouds = Array.from({ length: int(skyRng, 4, 7) }, () => ({
    x: skyRng(),
    y: range(skyRng, 0.04, 0.3),
    scale: range(skyRng, 0.7, 1.6),
    speed: range(skyRng, 0.004, 0.012),
  }));

  // Music: a pentatonic motif the ambient player can loop forever.
  const scales = [
    { name: "ngũ cung trưởng", steps: [0, 2, 4, 7, 9] },
    { name: "ngũ cung thứ", steps: [0, 3, 5, 7, 10] },
    { name: "hirajoshi", steps: [0, 2, 3, 7, 8] },
  ];
  const scale = pick(musicRng, scales);
  const music = {
    rootMidi: int(musicRng, 55, 62),
    scaleName: scale.name,
    scale: scale.steps,
    tempo: int(musicRng, 54, 84),
    motif: Array.from({ length: 16 }, () =>
      chance(musicRng, 0.3) ? null : int(musicRng, 0, scale.steps.length + 2),
    ),
  };

  return {
    seed,
    name: islandName,
    palette,
    width: WIDTH,
    height: HEIGHT,
    cells,
    elevation,
    shore,
    trees,
    flowers,
    species,
    places: { peakName, seaName, forestName },
    season,
    weather,
    lore,
    sky: { stars, constellation, clouds },
    music,
    stats,
  };
}
