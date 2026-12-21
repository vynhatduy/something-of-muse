// Browser shell: wires the pure world generator to the page.
//
// Responsibilities kept here (and only here): reading the URL, listening to
// buttons, running the animation clock, and turning clicks into downloads.
// The world itself comes from world.js and never knows the DOM exists.

import { generateWorld, BIOMES } from "./world.js";
import { normalizeSeed } from "./prng.js";
import { drawWorld } from "./render.js";
import { worldToSvg } from "./svg.js";
import { SongPlayer, RADIO_SONGS } from "./audio.js";
import { identityView, zoomAt, panBy } from "./view.js";
import { createEcosystem, stepEcosystem } from "./ecology.js";
import { advanceHour, CLOCK_SPEEDS, ecologySubsteps } from "./clock.js";
import { climateZone, seasonAt } from "./seasons.js";
import { TRAITS } from "./genetics.js";
import {
  QUALITY_LEVELS,
  isQualitySetting,
  resolveQuality,
  nextAutoTier,
} from "./quality.js";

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
let ecosystem = null;
let selectedAnimal = null;
let islandDays = 0;
let currentSeason = "";
let lastEcoTick = 0;
let hour = new Date().getHours() + new Date().getMinutes() / 60;
let animationFrame = null;
const player = new SongPlayer();

// --- graphics quality ------------------------------------------------------
// Setting priority: ?gfx= in the URL, then the visitor's saved choice,
// then "auto". Only this one preference is stored locally (RULES.md
// rule 6) — it never leaves the device.
const deviceHints = {
  cores: navigator.hardwareConcurrency ?? 4,
  deviceMemory: navigator.deviceMemory ?? null,
  mobile: window.matchMedia("(pointer: coarse)").matches,
  dpr: window.devicePixelRatio ?? 1,
};
const urlGfx = new URLSearchParams(window.location.search).get("gfx");
let savedGfx = null;
try {
  savedGfx = window.localStorage.getItem("muse-seed-quality");
} catch {
  savedGfx = null;
}
let qualitySetting = isQualitySetting(urlGfx)
  ? urlGfx
  : isQualitySetting(savedGfx)
    ? savedGfx
    : "auto";
let quality = resolveQuality(qualitySetting, deviceHints);

function applyQuality() {
  canvas.width = Math.round(1320 * quality.resolutionScale);
  canvas.height = Math.round(950 * quality.resolutionScale);
  $("quality-select").value = qualitySetting;
  updateFpsLabel(null);
  if (world && reducedMotion) draw(0);
}

function updatePopulationLabels() {
  if (!ecosystem) return;
  document.querySelectorAll("[data-population]").forEach((el) => {
    const key = el.dataset.population;
    if (key === "predators") {
      const n = ecosystem.predators.filter((p) => p.state !== "dead").length;
      el.textContent = `thú săn mồi của đảo · ${n} cá thể đang sống`;
    } else {
      const index = Number(key.split("-")[1]);
      const n = ecosystem.prey.filter((p) => p.speciesIndex === index && p.state !== "dead").length;
      const species = (ecosystem?.species ?? world.species)[index];
      el.textContent = `sống ở ${species.habitatLabel.toLowerCase()} · ${n} cá thể đang sống`;
    }
  });
}

function updateFpsLabel(fps) {
  const auto = qualitySetting === "auto" ? "Tự động · " : "";
  $("fps-label").textContent =
    `${auto}${quality.label}` + (fps ? ` · ${Math.round(fps)} FPS` : "");
}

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

  const predatorCards = (ecosystem?.predators ?? []).map((predator) => {
    const card = document.createElement("article");
    card.className = "species";
    card.style.setProperty("--species-color", `hsl(${predator.hue} 64% 46%)`);
    const title = document.createElement("h3");
    title.textContent = predator.name;
    const habitat = document.createElement("p");
    habitat.className = "habitat";
    habitat.textContent = "thú săn mồi của đảo";
    habitat.dataset.population = "predators";
    const trait = document.createElement("p");
    trait.textContent =
      "Loài này rình bắt cư dân khi đói, no rồi thì ngủ một giấc dài. Con mồi bị bắt sẽ chết thật; con mồi càng nhiều, thế hệ săn mồi sau càng đông.";
    const diet = document.createElement("p");
    diet.textContent = "Thức ăn: cư dân chậm chân. Cư dân thì ăn quả mọng từ các bụi quả trên đảo.";
    card.append(title, habitat, trait, diet);
    return card;
  });
  $("species-grid").replaceChildren(
    ...predatorCards,
    ...(ecosystem?.species ?? world.species).map((species, index) => {
      const card = document.createElement("article");
      card.className = "species";
      card.style.setProperty("--species-color", `hsl(${species.hue} 62% 52%)`);
      const title = document.createElement("h3");
      title.textContent = species.name;
      const habitat = document.createElement("p");
      habitat.className = "habitat";
      habitat.textContent = `sống ở ${species.habitatLabel.toLowerCase()}`;
      habitat.dataset.population = `species-${index}`;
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

let view = identityView();

let clockSpeedIndex = 0;
let clockPaused = reducedMotion;
let sliderHeld = false;

function draw(tick) {
  if (tick && lastEcoTick) {
    // Speed and pause govern the whole island (v0.9.1): x60 fast-
    // forwards ageing/breeding/death too, pause freezes animals,
    // and the hour advances inside each ecology substep so day/
    // night behaviour tracks the lamp.
    const realDt = (tick - lastEcoTick) / 1000;
    const { steps, stepDt } = ecologySubsteps(
      realDt, CLOCK_SPEEDS[clockSpeedIndex], clockPaused,
    );
    // Calendar time follows real time x speed (v0.12.2), not the
    // ecology substep cap: on a slow machine the frame cap was
    // swallowing island time, so seasons never turned at x60.
    if (!clockPaused) {
      const calendarDt = Math.min(realDt, 1) * CLOCK_SPEEDS[clockSpeedIndex];
      islandDays += calendarDt / 1440; // one island day = 1440 seconds at x1
      hour = advanceHour(hour, calendarDt, 1);
      currentSeason = seasonAt(climateZone(world.seed), islandDays, world.season);
    }
    for (let i = 0; i < steps; i++) {
      if (ecosystem) {
        stepEcosystem(ecosystem, stepDt, { hour, weather: world.weather, season: currentSeason });
      }
    }
    if (currentSeason && currentSeason !== draw.shownSeason) {
      draw.shownSeason = currentSeason;
      const zoneLabel = climateZone(world.seed) === "tropical" ? "nhiệt đới 2 mùa" : "ôn đới 4 mùa";
      $("season-label").textContent = currentSeason;
      $("world-meta").textContent =
        `gieo từ hạt giống “${world.seed}” · ${currentSeason} (${zoneLabel}) · trời ${world.weather} · ` +
        `bảng màu ${world.palette.name} · nhạc ${world.music.scaleName}, ${world.music.tempo} nhịp/phút`;
    }
    if (!sliderHeld) {
      slider.value = String(hour);
      $("hour-label").textContent = formatHour(hour);
    }
  }
  lastEcoTick = tick;
  drawWorld(ctx, world, { hour, tick, quality, view, ecosystem, season: currentSeason || world.season, selected: selectedAnimal });
  updateAnimalPanel(tick);
}

function setView(next) {
  view = next;
  if (reducedMotion) draw(0);
}

// --- animal inspector (v0.16.0, garden owner's request) -----------------
// Click a creature: species, health ("máu"), hunger, age, state and
// its genes. Health is derived from hunger, age and starvation.
const STATE_LABELS = {
  wander: "lang thang", seek: "đi kiếm ăn", eat: "đang ăn", flee: "đang chạy trốn",
  sleep: "đang ngủ", shelter: "trú trong hang", prowl: "rình mồi",
  hunt: "đang săn", nap: "ngủ gật sau bữa", dead: "đã chết",
};
function animalHealth(a) {
  const ageFactor = Math.max(0, 1 - Math.max(0, a.age / a.lifespan - 0.75) * 2);
  const starveFactor = a.hunger >= 0.98 ? Math.max(0, a.starveIn / 45) : 1;
  return Math.round(100 * (1 - a.hunger * 0.55) * (0.55 + 0.45 * ageFactor) * starveFactor);
}
let panelUpdatedAt = 0;
function updateAnimalPanel(tick = 0) {
  const panel = $("animal-panel");
  if (!selectedAnimal || !ecosystem) { panel.hidden = true; return; }
  if (tick && tick - panelUpdatedAt < 250) return;
  panelUpdatedAt = tick;
  const a = selectedAnimal;
  const isPredator = ecosystem.predators.includes(a);
  const species = isPredator ? null : (ecosystem.species ?? world.species)[a.speciesIndex];
  const name = isPredator ? a.name : species.name;
  const hp = a.state === "dead" ? 0 : animalHealth(a);
  const genes = (a.genes ?? []).filter((g) => TRAITS[g]);
  const chips = genes.map((g) =>
    `<span class="gene-chip${TRAITS[g].kind === "harmful" ? " harmful" : ""}">${TRAITS[g].name}</span>`).join("")
    + (a.geneFx?.combos ?? []).map((name) => `<span class="gene-chip combo">✦ ${name}</span>`).join("");
  $("animal-panel-title").textContent = `${name} ${a.sex === "male" ? "♂" : "♀"}`;
  $("animal-panel-body").innerHTML =
    `<p>${isPredator ? "Thú săn mồi" : `Loài ${species.name} · ${species.habitatLabel}`} · ${STATE_LABELS[a.state] ?? a.state}</p>` +
    `<p>Máu / sức khỏe: <strong>${hp}/100</strong></p>` +
    `<div class="hp-bar"><div class="hp-fill" style="width:${hp}%"></div></div>` +
    `<p>Độ đói: ${Math.round(a.hunger * 100)}% · Tuổi: ${Math.round(a.age)} / ${Math.round(a.lifespan)} giây đảo</p>` +
    `<p>Gene: ${chips || "không có đột biến"}</p>` +
    (species ? `<p><em>${species.trait}</em></p>` : "");
  panel.hidden = false;
}
$("animal-panel-close").addEventListener("click", () => {
  selectedAnimal = null;
  updateAnimalPanel();
});
function pickAnimal(point) {
  if (!ecosystem || !world) return null;
  // Screen -> world cells, undoing the camera transform.
  const wx = (point.x - view.x) / view.scale;
  const wy = (point.y - view.y) / view.scale;
  const cell = canvas.width / world.width;
  const mapTop = canvas.height - world.height * cell;
  const cx = wx / cell;
  const cy = (wy - mapTop) / cell;
  let best = null;
  let bestDist = 1.6;
  for (const a of [...ecosystem.prey, ...ecosystem.predators]) {
    if (a.state === "dead") continue;
    const d = Math.hypot(a.x - cx, a.y - cy);
    if (d < bestDist) { best = a; bestDist = d; }
  }
  return best;
}

// --- zoom, pan, fullscreen (v0.5.0) -------------------------------------
// The controls moved inside the simulation; the camera follows: wheel
// zooms to the cursor, drag pans, pinch zooms on touch, double-click
// toggles, +/-/0 and F work from the keyboard.
const stage = $("stage");

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  const point = canvasPoint(event);
  const factor = Math.exp(-event.deltaY * 0.0016);
  setView(zoomAt(view, point.x, point.y, factor, canvas.width, canvas.height));
}, { passive: false });

const pointers = new Map();
let pinchDistance = 0;
let downPoint = null;
canvas.addEventListener("pointerdown", (event) => {
  downPoint = canvasPoint(event);
  canvas.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, canvasPoint(event));
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
  }
});
canvas.addEventListener("pointermove", (event) => {
  if (!pointers.has(event.pointerId)) return;
  const previous = pointers.get(event.pointerId);
  const point = canvasPoint(event);
  pointers.set(event.pointerId, point);
  if (pointers.size === 1) {
    setView(panBy(view, point.x - previous.x, point.y - previous.y, canvas.width, canvas.height));
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchDistance > 0) {
      setView(zoomAt(view, (a.x + b.x) / 2, (a.y + b.y) / 2, distance / pinchDistance, canvas.width, canvas.height));
    }
    pinchDistance = distance;
  }
});
const endPointer = (event) => {
  pointers.delete(event.pointerId);
  // A tap/click that barely moved selects the animal under it;
  // a drag pans instead (v0.16.0).
  if (event.type === "pointerup" && downPoint) {
    const point = canvasPoint(event);
    if (Math.hypot(point.x - downPoint.x, point.y - downPoint.y) < 6) {
      selectedAnimal = pickAnimal(point);
      panelUpdatedAt = 0;
      updateAnimalPanel();
      if (reducedMotion) draw(0);
    }
  }
  downPoint = null;
};
canvas.addEventListener("pointerup", endPointer);
canvas.addEventListener("pointercancel", endPointer);

canvas.addEventListener("dblclick", (event) => {
  const point = canvasPoint(event);
  setView(
    view.scale > 1.05
      ? identityView()
      : zoomAt(view, point.x, point.y, 2.4, canvas.width, canvas.height),
  );
});

$("zoom-in-button").addEventListener("click", () =>
  setView(zoomAt(view, canvas.width / 2, canvas.height / 2, 1.45, canvas.width, canvas.height)));
$("zoom-out-button").addEventListener("click", () =>
  setView(zoomAt(view, canvas.width / 2, canvas.height / 2, 1 / 1.45, canvas.width, canvas.height)));
$("zoom-reset-button").addEventListener("click", () => setView(identityView()));

function toggleFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen();
    return;
  }
  const request = stage.requestFullscreen?.();
  if (request?.catch) {
    request.catch(() => {
      $("copy-hint").textContent =
        "Trình duyệt chưa cho toàn màn hình ở đây — thử phím F hoặc mở trang ở tab riêng nhé.";
    });
  }
}
$("fullscreen-button").addEventListener("click", toggleFullscreen);

canvas.addEventListener("keydown", (event) => {
  if (event.key === "+" || event.key === "=") $("zoom-in-button").click();
  else if (event.key === "-") $("zoom-out-button").click();
  else if (event.key === "0") setView(identityView());
  else if (event.key.toLowerCase() === "f") toggleFullscreen();
});

// Hamburger menu (v0.18.0, garden owner's request): all controls
// hide behind the ☰ button; the simulation gets the whole stage.
// On load the stage scrolls into view and takes focus, and the
// first tap/click/keypress enters fullscreen (browsers require a
// user gesture for fullscreen, so it cannot happen on load alone).
const menuPanel = $("menu-panel");
const menuButton = $("menu-button");
function setMenu(open) {
  menuPanel.hidden = !open;
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Đóng menu điều khiển" : "Mở menu điều khiển");
}
menuButton.addEventListener("click", () => setMenu(menuPanel.hidden));
canvas.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenu(false);
});
requestAnimationFrame(() => {
  stage.scrollIntoView({ block: "start" });
  canvas.focus({ preventScroll: true });
});
let autoFullscreenDone = false;
function autoFullscreen() {
  if (autoFullscreenDone || document.fullscreenElement) return;
  autoFullscreenDone = true;
  stage.requestFullscreen?.()?.catch?.(() => {});
}
stage.addEventListener("pointerdown", autoFullscreen);
canvas.addEventListener("keydown", autoFullscreen);

let lastDrawnAt = 0;
let frameSamples = [];
let framesThisSecond = 0;
let fpsWindowStart = 0;

function startLoop() {
  cancelAnimationFrame(animationFrame);
  if (reducedMotion) {
    draw(0);
    return;
  }
  lastDrawnAt = 0;
  frameSamples = [];
  framesThisSecond = 0;
  fpsWindowStart = performance.now();
  const frame = (tick) => {
    animationFrame = requestAnimationFrame(frame);
    // Frame-rate cap (low tier doubles as battery saver). Auto mode
    // stays uncapped above low so it can measure real headroom.
    const cap = qualitySetting === "auto" && quality.id !== "low" ? 0 : quality.fpsCap;
    if (cap && lastDrawnAt && tick - lastDrawnAt < 1000 / cap - 1) return;
    const interval = lastDrawnAt ? tick - lastDrawnAt : 16.7;
    lastDrawnAt = tick;
    draw(tick);
    framesThisSecond++;
    if (tick - fpsWindowStart >= 1000) {
      updateFpsLabel((framesThisSecond * 1000) / (tick - fpsWindowStart));
      updatePopulationLabels();
      framesThisSecond = 0;
      fpsWindowStart = tick;
    }
    // Auto-tuning: judge by measured frame intervals, skip the warm-up
    // (first terrain pre-render), then settle on a tier that is smooth.
    if (qualitySetting === "auto") {
      frameSamples.push(interval);
      if (frameSamples.length >= 150) {
        const measured = frameSamples.slice(30);
        const avg = measured.reduce((a, b) => a + b, 0) / measured.length;
        frameSamples = [];
        const next = nextAutoTier(quality.id, avg);
        if (next !== quality.id) {
          quality = QUALITY_LEVELS[next];
          applyQuality();
          $("copy-hint").textContent =
            avg > 26
              ? `Máy hơi đuối nên mình tự hạ đồ họa xuống ${quality.label} cho mượt — bạn chỉnh tay ở mục Đồ họa bất cứ lúc nào.`
              : `Máy khỏe nên mình tự nâng đồ họa lên ${quality.label}.`;
        }
      }
    }
  };
  animationFrame = requestAnimationFrame(frame);
}

function plant(seed, { updateUrl = true } = {}) {
  world = generateWorld(seed);
  ecosystem = createEcosystem(world);
  selectedAnimal = null;
  islandDays = 0;
  currentSeason = "";
  draw.shownSeason = "";
  lastEcoTick = 0;
  $("seed-input").value = world.seed;
  document.title = `${world.name} — The Muse Seed`;
  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set("seed", world.seed);
    window.history.replaceState(null, "", url);
  }
  if (player.playing) playRadio();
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
slider.addEventListener("pointerdown", () => { sliderHeld = true; });
window.addEventListener("pointerup", () => { sliderHeld = false; });

const clockButton = $("clock-button");
function renderClockButton() {
  clockButton.textContent = clockPaused ? "▶" : "⏸";
  clockButton.setAttribute("aria-pressed", String(clockPaused));
  clockButton.setAttribute("aria-label", clockPaused ? "Chạy thời gian" : "Tạm dừng thời gian");
}
clockButton.addEventListener("click", () => {
  clockPaused = !clockPaused;
  renderClockButton();
});
renderClockButton();

$("speed-button").addEventListener("click", () => {
  clockSpeedIndex = (clockSpeedIndex + 1) % CLOCK_SPEEDS.length;
  $("speed-button").textContent = `×${CLOCK_SPEEDS[clockSpeedIndex]}`;
  if (clockPaused) {
    clockPaused = false;
    renderClockButton();
  }
});

// Island radio (v0.19.0, garden owner's request): a few generative
// stations derived from the island's own music, small and inside
// the simulation. Prev/next switch station, play toggles on/off.
const RADIO_STATIONS = [
  { name: "Nhạc của đảo", make: (m) => m },
  { name: "Bình minh", make: (m) => ({ ...m, tempo: Math.round(m.tempo * 0.8), rootMidi: m.rootMidi + 5, wave: "sine" }) },
  { name: "Rừng mưa", make: (m) => ({ ...m, tempo: Math.round(m.tempo * 0.65), rootMidi: m.rootMidi - 5, motif: [...m.motif].reverse() }) },
  { name: "Chợ phiên", make: (m) => ({ ...m, tempo: Math.round(m.tempo * 1.35), rootMidi: m.rootMidi + 7, wave: "square", gain: 0.07 }) },
  { name: "Đêm đom đóm", make: (m) => ({ ...m, tempo: Math.round(m.tempo * 0.55), rootMidi: m.rootMidi - 12, wave: "sine", motif: m.motif.map((d, i) => (i % 2 ? null : d)) }) },
  ...RADIO_SONGS.map((song) => ({ name: `🎤 ${song.title}`, song })),
];
let radioStation = 0;
function renderRadio() {
  $("radio-label").textContent = `📻 ${RADIO_STATIONS[radioStation].name}`;
  $("radio-toggle").textContent = player.playing ? "⏸" : "▶";
  const button = $("sound-button");
  button.textContent = player.playing ? "Tắt nhạc" : "Nghe nhạc của đảo";
  button.setAttribute("aria-pressed", String(player.playing));
}
function playRadio() {
  const station = RADIO_STATIONS[radioStation];
  if (station.song) player.startSong(world.music, station.song);
  else player.start(station.make(world.music));
  renderRadio();
}
$("radio-toggle").addEventListener("click", () => {
  if (player.playing) { player.stop(); renderRadio(); } else playRadio();
});
$("radio-next").addEventListener("click", () => {
  radioStation = (radioStation + 1) % RADIO_STATIONS.length;
  playRadio();
});
$("radio-prev").addEventListener("click", () => {
  radioStation = (radioStation + RADIO_STATIONS.length - 1) % RADIO_STATIONS.length;
  playRadio();
});
$("sound-button").addEventListener("click", () => $("radio-toggle").click());
renderRadio();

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

$("quality-select").addEventListener("change", (event) => {
  qualitySetting = event.target.value;
  quality = resolveQuality(qualitySetting, deviceHints);
  try {
    window.localStorage.setItem("muse-seed-quality", qualitySetting);
  } catch {
    // Private mode etc.: the choice simply will not persist.
  }
  const url = new URL(window.location.href);
  if (qualitySetting === "auto") url.searchParams.delete("gfx");
  else url.searchParams.set("gfx", qualitySetting);
  window.history.replaceState(null, "", url);
  applyQuality();
  startLoop();
});

// First planting: the seed in the URL wins, so shared links grow the
// shared island. The default seed is the garden's own name.
applyQuality();
const initialSeed = new URLSearchParams(window.location.search).get("seed") ?? "muse";
plant(normalizeSeed(initialSeed), { updateUrl: false });

// Re-exported for curious consoles: open devtools and type museWorld().
window.museWorld = () => world;
window.museBiomes = BIOMES;
