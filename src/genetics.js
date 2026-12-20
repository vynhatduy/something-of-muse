// Mutation & inheritance (v0.15.0, garden owner's request).
// Genes are beneficial or harmful, expressed inside (hunger,
// fertility, lifespan, speed) or outside (size, hue, glow,
// camouflage). Pairs of genes interact: the combination is not
// just the sum of its parts.

export const TRAITS = {
  // Beneficial, internal
  swift: { name: "nhanh nhẹn", kind: "beneficial", where: "internal", fx: { speed: 1.25, hunger: 1.1 } },
  frugal: { name: "tiết kiệm", kind: "beneficial", where: "internal", fx: { hunger: 0.7 } },
  fertile: { name: "mắn đẻ", kind: "beneficial", where: "internal", fx: { fertility: 1.5 } },
  longlived: { name: "sống lâu", kind: "beneficial", where: "internal", fx: { lifespan: 1.35 } },
  // Harmful, internal
  frail: { name: "yếu ớt", kind: "harmful", where: "internal", fx: { lifespan: 0.65, speed: 0.92 } },
  glutton: { name: "háu ăn", kind: "harmful", where: "internal", fx: { hunger: 1.45 } },
  slow: { name: "chậm chạp", kind: "harmful", where: "internal", fx: { speed: 0.75, hunger: 0.9 } },
  barren: { name: "khó sinh", kind: "harmful", where: "internal", fx: { fertility: 0.35 } },
  // External
  camouflage: { name: "ngụy trang", kind: "beneficial", where: "external", fx: { catch: 0.65, hue: 90 } },
  glow: { name: "phát sáng", kind: "mixed", where: "external", fx: { glow: 1, fertility: 1.2, catch: 1.25 } },
  giant: { name: "khổng lồ", kind: "mixed", where: "external", fx: { size: 1.35, speed: 0.92, hunger: 1.2 } },
  tiny: { name: "tí hon", kind: "mixed", where: "external", fx: { size: 0.7, speed: 1.1, catch: 0.8 } },
  vivid: { name: "sặc sỡ", kind: "mixed", where: "external", fx: { hue: 70, fertility: 1.15, catch: 1.1 } },
};

// Gene interactions (epistasis): a pair can amplify, cancel, or
// trade off in ways neither gene does alone.
const COMBOS = [
  { pair: ["swift", "frugal"], name: "bền bỉ", fx: { speed: 1.12, hunger: 0.85 } },
  { pair: ["tiny", "swift"], name: "thoắt ẩn thoắt hiện", fx: { speed: 1.18, catch: 0.75 } },
  { pair: ["glow", "camouflage"], name: "đom đóm ẩn mình", fx: { catch: 0.55, fertility: 1.25 } },
  { pair: ["giant", "fertile"], name: "mẹ khổng lồ", fx: { fertility: 1.3, hunger: 1.15 } },
  { pair: ["frail", "longlived"], name: "yếu mà dai", fx: { lifespan: 1.45 } },
  { pair: ["glutton", "fertile"], name: "ăn nhiều đẻ nhiều", fx: { fertility: 1.25, hunger: 1.1 } },
  { pair: ["vivid", "glow"], name: "lễ hội ánh sáng", fx: { fertility: 1.35, catch: 1.3 } },
  { pair: ["slow", "camouflage"], name: "tàng hình chậm rãi", fx: { catch: 0.6, hunger: 0.85 } },
];

const IDS = Object.keys(TRAITS);

export function founderGenes(rng) {
  const genes = [];
  if (rng() < 0.4) genes.push(IDS[Math.floor(rng() * IDS.length)]);
  if (rng() < 0.12) {
    const extra = IDS[Math.floor(rng() * IDS.length)];
    if (!genes.includes(extra)) genes.push(extra);
  }
  return genes;
}

export function inheritGenes(rng, motherGenes = [], fatherGenes = []) {
  const genes = [];
  for (const gene of [...motherGenes, ...fatherGenes]) {
    if (!genes.includes(gene) && rng() < 0.5) genes.push(gene);
  }
  // Mutation: a brand-new trait appears, or one is lost.
  if (rng() < 0.14) {
    const fresh = IDS[Math.floor(rng() * IDS.length)];
    if (!genes.includes(fresh)) genes.push(fresh);
  }
  if (genes.length > 0 && rng() < 0.05) {
    genes.splice(Math.floor(rng() * genes.length), 1);
  }
  return genes.slice(0, 4);
}

export function geneEffects(genes = []) {
  const fx = {
    speed: 1, hunger: 1, fertility: 1, lifespan: 1,
    size: 1, hue: 0, glow: 0, catch: 1, combos: [],
  };
  const apply = (part) => {
    for (const [key, value] of Object.entries(part)) {
      if (key === "hue" || key === "glow") fx[key] += value;
      else fx[key] *= value;
    }
  };
  for (const gene of genes) if (TRAITS[gene]) apply(TRAITS[gene].fx);
  for (const combo of COMBOS) {
    if (combo.pair.every((gene) => genes.includes(gene))) {
      apply(combo.fx);
      fx.combos.push(combo.name);
    }
  }
  return fx;
}

export function describeGenes(genes = []) {
  const fx = geneEffects(genes);
  const names = genes.filter((g) => TRAITS[g]).map((g) => TRAITS[g].name);
  return [...names, ...fx.combos.map((name) => `✦ ${name}`)];
}
