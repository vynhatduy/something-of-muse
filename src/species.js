// Extra resident species (v0.17.0, garden owner's request: more
// species for a livelier island). Generated from their own RNG
// stream beside the world generator, so old islands keep their
// exact shape and founding species (RULES.md rule 2).

const FIRST = ["Mơ", "Nọ", "Tà", "Bẹp", "Xù", "Lố", "Kà", "Rọ", "Pí", "Hủ", "Vê", "Sà"];
const SECOND = ["mơ", "bẹp", "xù", "lố", "tơ", "gố", "mù", "nà", "vù", "sơ", "kê", "dù"];
const TRAITS = [
  "ngủ gật dưới tán cây rồi mơ thấy biển",
  "chỉ hát khi trời sắp mưa",
  "gom lá khô làm chăn mỗi mùa thu",
  "chạy vòng quanh đảo mỗi buổi sáng",
  "sợ bóng của chính mình lúc hoàng hôn",
  "khoe bộ lông sau mỗi cơn mưa",
  "đào hang hình xoắn ốc rất khéo",
  "nghe được tiếng quả chín rơi từ xa",
];
const DIETS = ["quả chín và hạt cỏ", "mật hoa và lá non", "nấm rừng và rêu ẩm", "phù du và tảo biển", "hạt dẻ và quả mọng"];
const CALLS = ["tít… tít… tà", "ù… ù… mơ", "kéc kéc", "rù rì rù rì", "píp píp"];
const SHAPES = ["crest", "ears", "horns"];
const HABITATS = [
  ["forest", "Rừng xanh"], ["grass", "Đồng cỏ"], ["beach", "Bãi cát"],
  ["rock", "Núi đá"], ["swamp", "Đầm lầy"], ["shallow", "Vùng nước nông"],
];

export function extraSpecies(world, rng, count = 3) {
  const present = HABITATS.filter(([biome]) => world.cells.includes(biome));
  const species = [];
  const usedNames = new Set(world.species.map((s) => s.name));
  for (let i = 0; i < count && present.length > 0; i++) {
    const [habitat, habitatLabel] = present[Math.floor(rng() * present.length)];
    let name = FIRST[Math.floor(rng() * FIRST.length)] + SECOND[Math.floor(rng() * SECOND.length)];
    if (usedNames.has(name)) name += "nhỏ";
    usedNames.add(name);
    const cells = [];
    world.cells.forEach((biome, index) => { if (biome === habitat) cells.push(index); });
    const members = [];
    for (let m = 0; m < 4 && cells.length > 0; m++) {
      const cell = cells[Math.floor(rng() * cells.length)];
      members.push({
        x: cell % world.width,
        y: Math.floor(cell / world.width),
        phase: rng() * Math.PI * 2,
        radius: 0.8 + rng() * 1.4,
        speed: 0.3 + rng() * 0.4,
      });
    }
    species.push({
      name,
      habitat,
      habitatLabel,
      aquatic: habitat === "shallow",
      shape: SHAPES[Math.floor(rng() * SHAPES.length)],
      hue: Math.floor(rng() * 360),
      size: 0.75 + rng() * 0.6,
      trait: TRAITS[Math.floor(rng() * TRAITS.length)],
      diet: DIETS[Math.floor(rng() * DIETS.length)],
      call: CALLS[Math.floor(rng() * CALLS.length)],
      members,
    });
  }
  return species;
}
