// Browser shell: wires the pure world generator to the page.
//
// Responsibilities kept here (and only here): reading the URL, listening to
// buttons, running the animation clock, and turning clicks into downloads.
// The world itself comes from world.js and never knows the DOM exists.

import { generateWorld, BIOMES } from "./world.js";
import { normalizeSeed } from "./prng.js";
import { drawWorld } from "./render.js";
import { worldToSvg } from "./svg.js";
import { AmbientPlayer } from "./audio.js";

const $ = (id) => document.getElementById(id);
const canvas = $("island");
const ctx = canvas.getContext("2d");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const RANDOM_WORDS = [
  "cà phê", "trăng", "mưa rào", "hải đăng", "bánh mì", "gió mùa",
  "đom đóm", "sóng", "thư viện", "mèo", "sao băng", "rừng", "muối",
  "bình minh", "giấy", "chuông", "hạt dẻ", "mây", "sông", "lửa trại",
];

let world = null;
let hour = new Date().getHours() + new Date().getMinutes() / 60;
let animationFrame = null;
const player = new AmbientPlayer();

function formatHour(value) {
  const h = Math.floor(value);
  const m = Math.floor((value - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function renderInfo() {
  $("world-name").textContent = world.name;
  $("world-meta").textContent =
    `gieo từ hạt giống “${world.seed}” · ${world.season} · trời ${world.weather} · ` +
    `bảng màu ${world.palette.name} · nhạc ${world.music.scaleName}, ${world.music.tempo} nhịp/phút`;
  const lore = $("world-lore");
  lore.replaceChildren(
    ...world.lore.map((paragraph) => {
      const p = document.createElement("p");
      p.textContent = paragraph;
      return p;
    }),
  );

  const statRows = [
    ["Đất liền", world.stats.landPercent],
    ["Rừng", world.stats.forestPercent],
    ["Biển & nước nông", 100 - world.stats.landPercent],
  ];
  $("world-stats").replaceChildren(
    ...statRows.map(([label, percent]) => {
      const wrap = document.createElement("div");
      wrap.className = "stat";
      const head = document.createElement("div");
      head.className = "stat-label";
      const name = document.createElement("span");
      name.textContent = label;
      const value = document.createElement("span");
      value.textContent = `${percent}%`;
      head.append(name, value);
      const bar = document.createElement("div");
      bar.className = "bar";
      const fill = document.createElement("div");
      fill.style.width = `${percent}%`;
      bar.append(fill);
      wrap.append(head, bar);
      return wrap;
    }),
  );

  $("species-grid").replaceChildren(
    ...world.species.map((species) => {
      const card = document.createElement("article");
      card.className = "species";
      card.style.setProperty("--species-color", `hsl(${species.hue} 62% 52%)`);
      const title = document.createElement("h3");
      title.textContent = species.name;
      const habitat = document.createElement("p");
      habitat.className = "habitat";
      habitat.textContent = `sống ở ${species.habitatLabel.toLowerCase()} · ${species.members.length} cá thể được nhìn thấy`;
      const trait = document.createElement("p");
      trait.textContent = `Loài này ${species.trait}.`;
      const diet = document.createElement("p");
      diet.textContent = `Thức ăn: ${species.diet}.`;
      const call = document.createElement("p");
      call.className = "call";
      call.textContent = `Tiếng gọi: “${species.call}”`;
      card.append(title, habitat, trait, diet, call);
      return card;
    }),
  );
}

function draw(tick) {
  drawWorld(ctx, world, { hour, tick });
}

function startLoop() {
  cancelAnimationFrame(animationFrame);
  if (reducedMotion) {
    draw(0);
    return;
  }
  const frame = (tick) => {
    draw(tick);
    animationFrame = requestAnimationFrame(frame);
  };
  animationFrame = requestAnimationFrame(frame);
}

function plant(seed, { updateUrl = true } = {}) {
  world = generateWorld(seed);
  $("seed-input").value = world.seed;
  document.title = `${world.name} — The Muse Seed`;
  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set("seed", world.seed);
    window.history.replaceState(null, "", url);
  }
  if (player.playing) player.start(world.music);
  renderInfo();
  startLoop();
}

function download(filename, blob) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 4000);
}

$("seed-form").addEventListener("submit", (event) => {
  event.preventDefault();
  plant($("seed-input").value);
});

$("random-button").addEventListener("click", () => {
  // Math.random is allowed here and only here: choosing a seed is the
  // gardener's whim, growing the world from it is not.
  const word = RANDOM_WORDS[Math.floor(Math.random() * RANDOM_WORDS.length)];
  const suffix = Math.random() < 0.4 ? ` ${Math.floor(Math.random() * 90 + 10)}` : "";
  plant(word + suffix);
});

const slider = $("hour-slider");
slider.value = String(hour);
$("hour-label").textContent = formatHour(hour);
slider.addEventListener("input", () => {
  hour = Number(slider.value);
  $("hour-label").textContent = formatHour(hour);
  if (reducedMotion) draw(0);
});

$("sound-button").addEventListener("click", () => {
  const button = $("sound-button");
  if (player.playing) {
    player.stop();
    button.textContent = "Nghe nhạc của đảo";
    button.setAttribute("aria-pressed", "false");
  } else {
    player.start(world.music);
    button.textContent = "Tắt nhạc";
    button.setAttribute("aria-pressed", "true");
  }
});

$("copy-button").addEventListener("click", async () => {
  const hint = $("copy-hint");
  try {
    await navigator.clipboard.writeText(window.location.href);
    hint.textContent = "Đã sao chép liên kết — ai mở cũng thấy đúng hòn đảo này.";
  } catch {
    hint.textContent = "Không sao chép tự động được, bạn copy thanh địa chỉ nhé.";
  }
});

$("png-button").addEventListener("click", () => {
  canvas.toBlob((blob) => {
    if (blob) download(`${world.seed.replaceAll(" ", "-")}.png`, blob);
  }, "image/png");
});

$("svg-button").addEventListener("click", () => {
  download(
    `${world.seed.replaceAll(" ", "-")}.svg`,
    new Blob([worldToSvg(world)], { type: "image/svg+xml" }),
  );
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) cancelAnimationFrame(animationFrame);
  else startLoop();
});

// First planting: the seed in the URL wins, so shared links grow the
// shared island. The default seed is the garden's own name.
const initialSeed = new URLSearchParams(window.location.search).get("seed") ?? "muse";
plant(normalizeSeed(initialSeed), { updateUrl: false });

// Re-exported for curious consoles: open devtools and type museWorld().
window.museWorld = () => world;
window.museBiomes = BIOMES;
