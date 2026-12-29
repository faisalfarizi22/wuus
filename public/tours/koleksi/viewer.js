import { lightDevice, pacing } from "../finish.js";
import { stairSurface, stairStep } from "./walk.mjs";
import { ambience as makeAmbience } from "../audio.js";
import { fetchHouse, renderer as createRenderer } from "./engine.js";

const PATHS = {
  walk: '<circle cx="13" cy="4" r="2"/><path d="m4 14 2-5 5-1 4 5 4 1m-8-6-1 6 4 3 1.5 5m-5.5-8-1 4-4 4"/>',
  play: '<path d="M6.5 4.5a1 1 0 0 1 1.5-.8l12 7.5a1 1 0 0 1 0 1.6L8 20.3a1 1 0 0 1-1.5-.8Z"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="3.4"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16"/>',
  info: '<circle cx="12" cy="12" r="9.3"/><path d="M12 11v5m0-9v.15" stroke-width="2.2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  sunset: '<path d="M3 17h18M5 20h14M7 17a5 5 0 0 1 10 0M3 11l1.6 1M21 11l-1.6 1M12 2v7m-3-3 3 3 3-3"/>',
  sunrise: '<path d="M3 17h18M5 20h14M7 17a5 5 0 0 1 10 0M3 11l1.6 1M21 11l-1.6 1M12 2v7m-3-4 3-3 3 3"/>',
  moon: '<path d="M20.9 13.3A9 9 0 1 1 10.6 3a7.8 7.8 0 0 0 10.3 10.3Z"/>',
  bulb: '<path d="M9.5 18h5m-4 3h3M9 15c0-3-3-3-3-7a6 6 0 1 1 12 0c0 4-3 4-3 7Z"/>',
  sound: '<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM16 9l6 6m0-6-6 6"/>',
  full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  exit: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  left: '<path d="m14.5 5.5-6 6.5 6 6.5"/>',
  right: '<path d="m9.5 5.5 6 6.5-6 6.5"/>',
};
const icon = (n) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (PATHS[n] || "") + "</svg>";
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
document.querySelectorAll("i[data-icon]").forEach((i) => (i.outerHTML = icon(i.dataset.icon)));

const app = $("#app"), cover = $("#cover"), world = $("#world"), modal = $("#modal"), modalContent = $("#modalContent");
const cut = $("#cut"), settings = $("#settings"), progress = $("#progress"), hintEl = $("#hint"), joy = $("#joy");
const params = new URLSearchParams(location.search);
const ORDER = ["aksara"];
const id = params.get("id") || "aksara";
const scale = Math.max(0.5, Math.min(2, Number(params.get("scale")) || 1));
let meta = null, house = null, view = null, loading = true, failure = false;
let live = false, auto = false, paused = false, pendingTour = null, pendingTimer = 0;
let mood = 2, lamps = true, soundOn = false, sound = null, manualHint = true;
let camera = { x: 0, y: 1.7, z: -6, a: 0, p: 0, fov: 50, shift: 0 };
let currentFloor = 0, roomIndex = 0, dotsFloor = -1;
let drag = null, keys = new Set(), vx = 0, vz = 0, jx = 0, jz = 0, goal = null, joyId = null;
let ghost = new Set();
let settleAt = 0, moving = false;
let lastStamp = performance.now(), lastPaint = 0, dirty = true, hintTimer = 0;
let tourStops = [], tourDurations = [], tourStarts = [], tourTotal = 0, tourStep = 0, tourElapsed = 0;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = matchMedia("(pointer: coarse)").matches;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const pad2 = (n) => String(n).padStart(2, "0");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const DEG = Math.PI / 180;
const notify = (name, details = {}) => {
  if (parent !== window) parent.postMessage({ tour: name, id, type: meta?.type, ...details }, location.origin);
};

// ---------------------------------------------------------------------------
// Data helpers
const floorPlan = (fi) => meta?.plans?.[fi] || (fi === 0 ? meta?.plan : null);
const roomsOnFloor = (fi) => (meta?.rooms || []).map((r, i) => [i, r]).filter(([, r]) => r.floor === fi);
// A narrow viewport otherwise frames only the door or partition between the seats.
function cameraFromRoom(r) {
  const portrait = clamp((1 - innerWidth / innerHeight) * 2, 0, 1);
  const living = r.id === "tamu";
  const yaw = living ? -.76 : 0;
  const tilt = living ? -.075 : 0;
  const fov = r.fov ?? 55;
  const facade = r.id === "fasad";
  const vertical = facade ? Math.max(fov, Math.min(88, 2*Math.atan(.382*innerHeight/innerWidth)/DEG))
    : fov + portrait * Math.min(14, Math.max(0, 86 - fov));
  return {
    x:r.x, y:r.y, z:r.z, shift:(r.shift ?? 0)*Math.tan(fov*DEG/2)/Math.tan(vertical*DEG/2),
    a: (r.yaw ?? 0) + portrait * yaw,
    p: (r.pitch ?? 0) + portrait * tilt,
    fov: vertical,
  };
}
function setCameraToRoom(i) {
  roomIndex = i;
  const room = meta.rooms[i];
  currentFloor = room.floor;
  camera = cameraFromRoom(room);
  vx = vz = jx = jz = 0;
  goal = null;
  keys.clear();
  drag = null;
  ghost = new Set(blockHits(camera.x, camera.z));
  if (joy.firstElementChild) joy.firstElementChild.style.transform = "none";
}

function wrapLabel(text, width) {
  const max = Math.max(8, Math.floor(width * 8.1));
  const words = String(text).split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (next.length > max && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
function planSvg(fi, { mini = false, here = roomIndex } = {}) {
  const plan = floorPlan(fi);
  if (!plan) return "";
  const placed = (plan.rooms || []).filter((r) => r.floor === undefined || r.floor === fi);
  let [minX, minZ, maxX, maxZ] = plan.bounds || [null, null, null, null];
  if (minX === null) {
    minX = Math.min(...placed.map((r) => r.x - r.w / 2), -1);
    maxX = Math.max(...placed.map((r) => r.x + r.w / 2), 1);
    minZ = Math.min(...placed.map((r) => r.z - r.d / 2), -1);
    maxZ = Math.max(...placed.map((r) => r.z + r.d / 2), 1);
  }
  const pad = mini ? 0.2 : 0.35;
  const extra = mini ? 0 : 0.55;
  const street=mini && fi===0 && meta.id==="aksara" && meta.rooms[here]?.kind==="Eksterior";
  if (street) {
    const [left,right,front]=meta.floors[fi].bounds;
    minX=left; maxX=right; minZ=front;
  }
  const vbX = minX - pad, vbY = -(maxZ + pad);
  const vbW = maxX - minX + pad * 2, vbH = maxZ - minZ + pad * 2 + extra;
  let body = "";
  if(street)
    body='<rect x="-10.6" y="5.3" width="21.2" height="6.15" fill="#ffffff24"/>';
  for (const r of placed) {
    const idx = r.roomId ? meta.rooms.findIndex((x) => x.id === r.roomId) : -1;
    const active = idx === here;
    const kind = r.kind || "room";
    const fill = mini
      ? active ? "#ffd89566" : kind === "garden" ? "#78a99166" : kind === "outdoor" ? "#ffffff18" : "#101a2d88"
      : active ? "#e9c487" : kind === "garden" ? "#bfcfb3" : kind === "outdoor" ? "#e3d7c2" : "#f3ebdc";
    const rect = `<rect x="${(r.x - r.w / 2).toFixed(3)}" y="${(-(r.z + r.d / 2)).toFixed(3)}" width="${r.w.toFixed(3)}" height="${r.d.toFixed(3)}" rx="${mini ? 0.035 : 0.06}" fill="${fill}" stroke="${mini ? "#ffffff40" : "#d5c5ae"}" stroke-width="${mini ? 0.025 : 0.018}"/>`;
    if (mini) {
      body += rect;
    } else if (idx >= 0) {
      body += `<g class="plan-room" data-room="${idx}" tabindex="0" role="button" aria-label="${esc(meta.rooms[idx].name)}">${rect}`;
      const label = r.label || meta.rooms[idx].short || meta.rooms[idx].name;
      const lines = wrapLabel(label, r.w);
      const fontSize = r.w < 1.35 ? 0.19 : 0.225;
      body += `<text x="${r.x.toFixed(3)}" y="${(-r.z - (lines.length - 1) * 0.13 + 0.03).toFixed(3)}" text-anchor="middle" font-size="${fontSize}" font-weight="750">${lines.map((line, k) => `<tspan x="${r.x.toFixed(3)}" dy="${k ? 0.25 : 0}">${esc(line)}</tspan>`).join("")}</text>`;
      body += `<title>${esc(meta.rooms[idx].name)}</title></g>`;
    } else {
      body += `${rect}<text x="${r.x.toFixed(3)}" y="${(-r.z + 0.07).toFixed(3)}" text-anchor="middle" font-size=".2" font-weight="650" fill="#716d60">${esc(r.label)}</text>`;
    }
  }
  for (const [x1, z1, x2, z2] of plan.walls || [])
    body += `<line x1="${x1}" y1="${-z1}" x2="${x2}" y2="${-z2}" stroke="${mini ? "#fff" : "#244247"}" stroke-width="${mini ? 0.075 : 0.09}" stroke-linecap="square"/>`;
  for (const [x1, z1, x2, z2] of plan.doors || [])
    body += `<line x1="${x1}" y1="${-z1}" x2="${x2}" y2="${-z2}" stroke="${mini ? "#172c41" : "#f3eadb"}" stroke-width="${mini ? 0.1 : 0.125}"/>`;
  if (!mini && fi===0) body += `<text x="${((minX + maxX) / 2).toFixed(2)}" y="${(pad - minZ + 0.14).toFixed(2)}" text-anchor="middle" font-size=".2" class="plan-micro" fill="#8d7c68">JALAN</text>`;
  if (mini) {
    const r = meta.rooms[here] || { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 };
    body += `<g id="planMarker" transform="translate(${r.x},${-r.z})"><circle r=".28" fill="#10223c"/><circle r=".19" fill="#f7bd5c" stroke="white" stroke-width=".065"/></g>`;
  }
  return `<svg class="plan-svg${mini ? " mini-svg" : ""}" viewBox="${vbX.toFixed(3)} ${vbY.toFixed(3)} ${vbW.toFixed(3)} ${vbH.toFixed(3)}" role="img" aria-label="${esc(meta.planTitle || "Denah " + meta.name)}">${body}</svg>`;
}

// ---------------------------------------------------------------------------
// Interface
function applyMeta() {
  document.title = `${meta.name} · ${meta.category} | WUUS`;
  cover.src = "./" + id + ".webp";
  cover.alt = "Fasad " + meta.name;
  $("#posterKicker").textContent = "Contoh desain";
  $("#posterName").textContent = meta.name;
  const levels = meta.floorLabel ? "3 lantai + teras atap" : meta.floors.length + " lantai";
  $("#posterSpecs").textContent = [levels, meta.beds + " kamar tidur", meta.baths + " kamar mandi"].join(" · ");
  $("#liveName").textContent = meta.name;
  $("#liveCategory").textContent = "Contoh desain";
  const floors = meta.floors || [];
  $("#floors").hidden = floors.length <= 1;
  $("#floors").innerHTML = floors.map((f, i) => `<button type="button" data-floor="${i}" aria-pressed="false">${esc(f.short || f.label)}</button>`).join("");
  // remove any single-floor plan into the multi-floor interface
  if (!meta.plans && meta.plan) meta.plans = [meta.plan];
  dotsFloor = -1;
}

function walkingZone() {
  if(!live || auto || id!=="aksara")return "";
  const {x,z}=camera;
  if(currentFloor===0 && z< -5.3 && (z> -10.8 || Math.abs(x)>.4)) return "Jalan depan";
  if(currentFloor===0 && z>6.03) return "Taman Belakang";
  if(currentFloor===0 && Math.abs(x)>3 && z>0) return "Samping Rumah";
  const h=walkHeight(x,z);
  if(h>0 && h<meta.floors[1].y)return "Tangga";
  if(currentFloor===1 && z>3.1 && z<4.185 && (x<-.9 || x>1.05))return "Selasar";
  return "";
}
function updateHud() {
  soundLevel();
  if (!meta) return;
  const r = meta.rooms[roomIndex];
  const list = roomsOnFloor(currentFloor);
  const floor = meta.floors[currentFloor];
  $("#roomKind").textContent = meta.floors.length > 1
    ? `${r.kind} · ${floor.short || floor.label}`
    : r.kind;
  const zone=walkingZone();
  $("#roomName").textContent = zone || r.name;
  $("#roomBlurb").textContent = zone ? "" : (r.blurb || "");
  if (dotsFloor !== currentFloor || $("#dots").children.length !== list.length) buildDots();
  $$("#dots [data-room]").forEach((b) => b.setAttribute("aria-current", +b.dataset.room === roomIndex ? "true" : "false"));
  $$("#floors button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.floor === currentFloor ? "true" : "false"));
  $("#miniPlan").innerHTML = planSvg(currentFloor, { mini: true, here: roomIndex });
  $("#miniCaption").textContent = `Denah · ${floor.short || floor.label}`;
  if (failure) {
    const src = r.kind === "Eksterior" ? `./${id}.webp` : `./room-${id}-${roomIndex}.webp`;
    $("#failImg").src = src;
    $("#failImg").alt = r.name;
  }
}
function buildDots() {
  const list = roomsOnFloor(currentFloor);
  $("#dots").innerHTML = list.map(([i, r]) => `<button type="button" role="tab" data-room="${i}" aria-label="${esc(r.name)}"></button>`).join("");
  dotsFloor = currentFloor;
}
function sync() {
  app.classList.toggle("exploring", live);
  app.classList.toggle("touring", auto);
  app.classList.toggle("poster-mode", !live);
  if (auto) {
    $("#explore").innerHTML = icon("walk") + "<span>Jelajahi sendiri</span>";
    $("#tour").innerHTML = icon(paused ? "play" : "pause") + `<span>${paused ? "Lanjutkan" : "Jeda"}</span>`;
  } else {
    $("#explore").innerHTML = icon("walk") + "<span>Cara bergerak</span>";
    $("#tour").innerHTML = icon("play") + "<span>Tur Otomatis</span>";
    progress.firstElementChild.style.width = "0%";
  }
  $("#mood").setAttribute("aria-expanded", String(!settings.hidden));
  $("#mood").innerHTML = icon(["sunrise", "sun", "sunset", "moon"][mood]);
  $$("[data-time]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.time === mood)));
  $("#lamps").setAttribute("aria-checked", String(lamps));
  for (const el of $$("#dock button")) el.setAttribute("aria-label", el.textContent.trim());
  $("#sound").innerHTML = icon(soundOn ? "sound" : "mute");
  $("#sound").setAttribute("aria-pressed", String(soundOn));
  $("#sound").setAttribute("aria-label", soundOn ? "Matikan suara" : "Aktifkan suara");
}
function toggleSettings(open) {
  settings.hidden = !open;
  $("#mood").setAttribute("aria-expanded", String(open));
  if (open) {
    keys.clear();
    drag = null;
  }
}
function hint(message, delay = 3700) {
  clearTimeout(hintTimer);
  hintEl.textContent = message;
  hintEl.classList.toggle("visible", !!message);
  if (message) hintTimer = setTimeout(() => hintEl.classList.remove("visible"), delay);
}
function updateMarker() {
  const marker = document.querySelector("#planMarker");
  if (marker) marker.setAttribute("transform", `translate(${camera.x.toFixed(3)},${(-camera.z).toFixed(3)})`);
}
const studio = $("#studio");
let enhanced=params.get("detail")==="tinggi";
function syncDetail() {
  const supported=Boolean(view?.gpu);
  camera.studio=enhanced && supported;
  studio.hidden=!supported;
  const checked=String(camera.studio);
  if (studio.getAttribute("aria-checked")!==checked) studio.setAttribute("aria-checked",checked);
  const room=meta.rooms[roomIndex];
  camera.detailRoom=id==="aksara" && live && room?.kind==="Interior" &&
    Math.hypot(camera.x-room.x,camera.z-room.z)<2.75 ? room.id : null;
}
studio.addEventListener("click", () => {
  enhanced=!enhanced;
  syncDetail();
  if (view && !failure) renderNow(performance.now() / 1000);
});
function renderNow(time = 3, motion = false) {
  if (!view || !meta) return;
  syncDetail();
  camera.floor=currentFloor;
  view.draw(camera, camera.fov || 55, motion, reduce ? 0 : time);
  dirty = moving = false;
  settleAt = motion && (lightDevice || !view.gpu) ? performance.now() + 155 : 0;
  lastPaint = performance.now();
  if (live && !auto) updateMarker();
}
function setMood(i) {
  if (i === mood) return;
  mood = i;
  sound?.mood(i);
  $$("[data-time]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.time === mood)));
  $("#mood").innerHTML = icon(["sunrise", "sun", "sunset", "moon"][mood]);
  if (view && house) view.load(house, mood, lamps);
  dirty = true;
  if (view) renderNow(performance.now() / 1000);
}
function toggleLamps() {
  lamps = !lamps;
  if (view && house) view.load(house, mood, lamps);
  $("#lamps").setAttribute("aria-checked", String(lamps));
  dirty = true;
  if (view) renderNow(performance.now() / 1000);
}

// ---------------------------------------------------------------------------
// Modes
function startFree(fromPoster) {
  if (!meta) return;
  if (failure) {
    live = true; auto = false;
    sync();
    return;
  }
  const first = meta.rooms.findIndex((r) => r.kind !== "Eksterior");
  const target = fromPoster || !live ? (first >= 0 ? first : 0) : roomIndex;
  tourStopNow();
  setCameraToRoom(target);
  live = true; auto = false; paused = false;
  updateHud(); sync(); renderNow(performance.now() / 1000);
  if (manualHint) {
    hint(touch ? "Geser joystick untuk berjalan. Usap layar untuk melihat sekitar." : "W A S D untuk berjalan · Seret untuk melihat sekitar", 4700);
    manualHint = false;
  }
  notify("start", { mode: "free" });
}
function switchToFree() {
  if (!auto) return;
  auto = false; paused = false;
  tourStopNow();
  live = true;
  sync();
  updateHud();
  dirty = true;
  hint(touch ? "Joystick kiri untuk berjalan, usap layar untuk melihat." : "W A S D untuk berjalan · Seret untuk melihat sekitar", 4300);
}
function buildTour() {
  const wanted = meta.tour || meta.rooms.map((r) => r.id);
  tourStops = wanted.map((rid) => meta.rooms.findIndex((r) => r.id === rid)).filter((i) => i >= 0);
  if (!tourStops.length) tourStops = meta.rooms.map((_, i) => i);
  tourDurations = tourStops.map((i) => meta.rooms[i].duration ?? (meta.rooms[i].kind === "Eksterior" ? 5.4 : 4.5));
  const duration = tourDurations.reduce((sum,d)=>sum+d,0);
  tourDurations = tourDurations.map(d=>60*d/duration);
  tourStarts = [];
  let acc = 0;
  for (const d of tourDurations) { tourStarts.push(acc); acc += d; }
  tourTotal = acc;
}
function tourStopNow() {
  pendingTour = null;
  clearTimeout(pendingTimer);
  cut.classList.remove("on");
}
function startTour() {
  if (!meta) return;
  if (failure) {
    hint("Mode foto: pilih ruang lewat denah atau tombol sebelumnya/berikutnya.", 3800);
    return;
  }
  buildTour();
  tourStopNow();
  live = true; auto = true; paused = false;
  tourElapsed = 0; tourStep = 0;
  roomIndex = tourStops[0];
  currentFloor = meta.rooms[roomIndex].floor;
  camera = cameraFromRoom(meta.rooms[roomIndex]);
  lastStamp = performance.now();
  updateHud(); sync(); renderNow(lastStamp / 1000, true);
  progress.firstElementChild.style.width = "0%";
  notify("start", { mode: "tour" });
}
function finishTour() {
  auto = false; paused = false;
  tourStopNow();
  live = true;
  sync(); updateHud();
  hint("Tur selesai. Anda dapat melanjutkan dengan berjalan bebas.", 4200);
  dirty = true;
}
function updateTour(dt) {
  tourElapsed = Math.min(tourTotal, tourElapsed + dt);
  if (pendingTour !== null) return;
  let step = tourStops.length - 1;
  while (step > 0 && tourElapsed < tourStarts[step]) step--;
  progress.firstElementChild.style.width = `${(100 * tourElapsed) / tourTotal}%`;
  if (step !== tourStep && pendingTour === null) {
    pendingTour = step;
    cut.classList.add("on");
    pendingTimer = setTimeout(() => {
      if (!auto || pendingTour !== step) {
        cut.classList.remove("on");
        pendingTour = null;
        return;
      }
      tourStep = step;
      const idx = tourStops[step];
      roomIndex = idx;
      currentFloor = meta.rooms[idx].floor;
      camera = cameraFromRoom(meta.rooms[idx]);
      applyTourCamera(step, tourElapsed - tourStarts[step]);
      updateHud();
      cut.classList.remove("on");
      pendingTour = null;
      dirty = true;
    }, reduce ? 0 : 190);
    return;
  }
  if (pendingTour === null) applyTourCamera(step, tourElapsed - tourStarts[step]);
  moving = dirty = true;
  if (tourElapsed >= tourTotal && pendingTour === null) finishTour();
}
function applyTourCamera(step, local) {
  const idx = tourStops[step], r = meta.rooms[idx], dur = tourDurations[step], base = cameraFromRoom(r);
  const u = clamp(local / dur, 0, 1);
  camera = {
    ...base,
    a: base.a + (u - 0.5) * (r.pan ?? 0.12),
    p: base.p + (u - 0.5) * 0.012,
    fov: base.fov - Math.sin(u * Math.PI) * 0.8,
  };
}
function jumpToRoom(i) {
  if (!meta || !meta.rooms[i]) return;
  auto = false; paused = false;
  tourStopNow();
  live = true;
  setCameraToRoom(i);
  updateHud(); sync();
  if (view) renderNow(performance.now() / 1000);
}
function jumpFloor(fi) {
  if (!live || !meta.floors[fi]) return;
  const list = roomsOnFloor(fi);
  if (!list.length) return;
  const prefer = list.find(([, r]) => r.id === meta.floors[fi].defaultRoom) || list[0];
  jumpToRoom(prefer[0]);
}
function endExplore() {
  tourStopNow();
  auto = false; paused = false; live = false;
  if (modal.open) modal.close();
  toggleSettings(false);
  if (meta) {
    setCameraToRoom(0);
    updateHud();
    sync();
    if (view) renderNow(3);
  }
}
function closeSettings() {
  if (!settings.hidden) toggleSettings(false);
}

// ---------------------------------------------------------------------------
// Free exploration
const blockHits = (x, z) => {
  const floor = meta.floors[currentFloor];
  const R = 0.16;
  const hits = [];
  (floor.blocks || []).forEach((q, i) => {
    if (x > q[0] - R && x < q[2] + R && z > q[1] - R && z < q[3] + R) hits.push(i);
  });
  return hits;
};
const insideBlock = (i, x, z) => {
  const q = meta.floors[currentFloor].blocks[i];
  const R = 0.16;
  return !!q && x > q[0] - R && x < q[2] + R && z > q[1] - R && z < q[3] + R;
};
const allowed = (x, z, level=currentFloor) => {
  const floor = meta.floors[level];
  const b = floor.bounds;
  const R = 0.16;
  if (x < b[0] + R || x > b[1] - R || z < b[2] + R || z > b[3] - R) return false;
  const blocks = floor.blocks || [];
  for (let i = 0; i < blocks.length; i++) {
    if (level===currentFloor && ghost.has(i)) continue;
    const q = blocks[i];
    if (x > q[0] - R && x < q[2] + R && z > q[1] - R && z < q[3] + R) return false;
  }
  return true;
};
function walkHeight(x,z) {
  return meta.id==="aksara" ? stairSurface(x,z,currentFloor,meta.floors[1].y) : meta.floors[currentFloor].y;
}
function stepTo(x,z) {
  const next=meta.id==="aksara" ? stairStep(camera,currentFloor,x,z,meta.floors[1].y) : currentFloor;
  if(next===null || !allowed(x,z,next)) return 0;
  const amount=Math.hypot(camera.x-x,camera.z-z);
  camera.x=x;
  camera.z=z;
  if(next!==currentFloor){
    currentFloor=next;
    ghost.clear();
    roomIndex=meta.rooms.findIndex(r=>r.id===(next?"kerja":"tamu"));
    updateHud();
  }
  return amount;
}
function move(dx, dz) {
  const n = Math.ceil(Math.hypot(dx, dz) / 0.04);
  if (!n) return 0;
  let length = 0;
  for (let j = 0; j < n; j++) {
    const x = camera.x + dx / n, z = camera.z + dz / n;
    length+=stepTo(x,camera.z);
    length+=stepTo(camera.x,z);
  }
  if (length > 0 && ghost.size) {
    ghost = new Set([...ghost].filter((i) => insideBlock(i, camera.x, camera.z)));
  }
  return length;
}
function trackRoom() {
  const plan = floorPlan(currentFloor);
  if (!plan) return false;
  let found = -1;
  for (const r of plan.rooms || []) {
    if (!r.roomId) continue;
    if (camera.x > r.x - r.w / 2 && camera.x < r.x + r.w / 2 && camera.z > r.z - r.d / 2 && camera.z < r.z + r.d / 2) {
      const idx = meta.rooms.findIndex((x) => x.id === r.roomId);
      if (idx >= 0) { found = idx; break; }
    }
  }
  if (found < 0 && currentFloor === 0) {
    const outside=camera.z<.06 || camera.z>5.99 || Math.abs(camera.x)>3;
    if(outside) found=0;
    else found=camera.x>.75 && camera.z>2.8 ? 2 : 1;
  }
  if(found<0 && currentFloor===1 && meta.id==="aksara")
    found=meta.rooms.findIndex(r=>r.id===(camera.x>.29 && camera.x<1.11?"baca":"kerja"));
  if (found >= 0 && found !== roomIndex) {
    roomIndex = found;
    updateHud();
    return true;
  }
  return false;
}
let stride=0;
function walk(dt) {
  if (!live || auto || failure) return false;
  const press = (k) => (keys.has(k) ? 1 : 0);
  let changed = false;
  const turn = press("ArrowRight") - press("ArrowLeft");
  if (turn) { camera.a += turn * 1.65 * dt; changed = true; }
  let f = press("KeyW") + press("ArrowUp") - press("KeyS") - press("ArrowDown") - jz;
  let s = press("KeyD") - press("KeyA") + jx;
  const manual = Math.abs(f) + Math.abs(s) > 0.08;
  if (manual) goal = null;
  if (Math.hypot(f, s) > 1) { const l = Math.hypot(f, s); f /= l; s /= l; }
  const exterior = meta.rooms[roomIndex]?.kind === "Eksterior";
  const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 2.6 : exterior ? 1.95 : 1.45;
  let dx = (Math.sin(camera.a) * f + Math.cos(camera.a) * s) * speed;
  let dz = (Math.cos(camera.a) * f - Math.sin(camera.a) * s) * speed;
  if (goal && !manual) {
    const gx = goal.x - camera.x, gz = goal.z - camera.z, l = Math.hypot(gx, gz);
    if (l < 0.1) goal = null;
    else { const k = Math.min(1.5, l * 5.2) / l; dx = gx * k; dz = gz * k; }
  }
  const k = 1 - Math.exp(-dt * 10);
  vx += (dx - vx) * k;
  vz += (dz - vz) * k;
  if (Math.abs(vx) + Math.abs(vz) < 0.012) { vx = vz = 0; return changed; }
  const moved = move(vx * dt, vz * dt);
  if (soundOn && (stride+=moved)>.58) {
    stride%=.58;
    sound.step(meta.rooms[roomIndex]?.kind==="Eksterior");
  }
  if (moved > 0.0001) {
    changed = true;
    if (goal && Math.hypot(goal.x - camera.x, goal.z - camera.z) < 0.1) goal = null;
    const street=clamp((-camera.z-2)/8.95,0,1);
    camera.y = walkHeight(camera.x,camera.z) + 1.58 + street*.27;
    const facade = cameraFromRoom(meta.rooms[0]);
    camera.shift=street*facade.shift;
    if(roomIndex===0) camera.fov=facade.fov*street + (1-street)*Math.max(69,facade.fov);
    if (!trackRoom() && $("#roomName").textContent!==(walkingZone()||meta.rooms[roomIndex].name)) updateHud();
  }
  return changed;
}
function clickToWalk(clientX, clientY) {
  if (!live || auto || failure) return;
  const cp = Math.cos(camera.p), sp = Math.sin(camera.p), ca = Math.cos(camera.a), sa = Math.sin(camera.a);
  const fwd = [sa * cp, sp, ca * cp], right = [ca, 0, -sa], up = [-sa * sp, cp, -ca * sp];
  const nx = (clientX / innerWidth) * 2 - 1, ny = 1 - (clientY / innerHeight) * 2 + 2*(camera.shift || 0);
  const th = Math.tan((camera.fov * DEG) / 2), asp = innerWidth / innerHeight;
  let dx = fwd[0] + right[0] * nx * asp * th + up[0] * ny * th;
  let dy = fwd[1] + right[1] * nx * asp * th + up[1] * ny * th;
  let dz = fwd[2] + right[2] * nx * asp * th + up[2] * ny * th;
  const l = Math.hypot(dx, dy, dz);
  dx /= l; dy /= l; dz /= l;
  // Intersect the incline as well as the flat floor, including taps
  // above the horizon on the higher treads of the return flight.
  if(meta.id==="aksara" && camera.x<.4 && camera.z>1.9 && camera.z<5.9){
    for(let r=.16;r<4;r+=.035){
      const x=camera.x+r*dx,z=camera.z+r*dz;
      if(x< -2.73 || x>-.575 || z<3.54 || z>5.72) continue;
      const height=walkHeight(x,z);
      // The two flights use different collision maps on either side of the turn.
      const landing=x< -1.984 && z<4.49 ? 1 : 0;
      if(camera.y+r*dy <= height+.06 && allowed(x,z,landing)){
        goal={x,z};
        return;
      }
    }
  }
  const planeY = walkHeight(camera.x,camera.z);
  if (Math.abs(dy) < 0.02) return;
  const t = (planeY - camera.y) / dy;
  if (t < 0.15 || t > 11) return;
  const gx = camera.x + dx * t, gz = camera.z + dz * t;
  if (!allowed(gx, gz)) {
    hint("Ada dinding atau perabot di arah itu. Coba titik lain.", 2100);
    return;
  }
  goal = { x: gx, z: gz };
  hint("Berjalan menuju titik yang dipilih…", 1700);
}

// ---------------------------------------------------------------------------
// Pointer, joystick and keyboard
world.addEventListener("pointerdown", (e) => {
  if (!live || auto || failure || modal.open || !settings.hidden || e.button !== 0) return;
  try { world.setPointerCapture(e.pointerId); } catch {}
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: camera.a, p: camera.p, moved: false };
});
world.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 5) drag.moved = true;
  const k = (e.pointerType === "mouse" ? 3.0 : 3.35) / Math.max(innerWidth, innerHeight * 0.72);
  camera.a = drag.a - dx * k;
  camera.p = clamp(drag.p + dy * k, -1.03, 1.12);
  moving = dirty = true;
});
world.addEventListener("pointerup", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const wasMoved = drag.moved;
  drag = null;
  if (!wasMoved) clickToWalk(e.clientX, e.clientY);
});
world.addEventListener("pointercancel", () => { drag = null; });

function joystick(e) {
  if (joyId !== e.pointerId) return;
  const b = joy.getBoundingClientRect();
  const x = e.clientX - b.left - b.width / 2, z = e.clientY - b.top - b.height / 2;
  const r = b.width * 0.32, m = Math.max(Math.hypot(x, z), r);
  jx = x / m; jz = z / m;
  joy.firstElementChild.style.transform = `translate(${jx * r}px, ${jz * r}px)`;
}
joy.addEventListener("pointerdown", (e) => {
  if (auto || failure) return;
  joyId = e.pointerId;
  try { joy.setPointerCapture(e.pointerId); } catch {}
  goal = null;
  joystick(e);
});
joy.addEventListener("pointermove", joystick);
const endJoy = () => {
  joyId = null; jx = jz = 0;
  if (joy.firstElementChild) joy.firstElementChild.style.transform = "none";
};
joy.addEventListener("pointerup", endJoy);
joy.addEventListener("pointercancel", endJoy);

const MOVE_KEYS = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"];
addEventListener("keydown", (e) => {
  if (modal.open || !meta) return;
  if (e.code === "Escape") {
    if (!settings.hidden) { toggleSettings(false); return; }
    if (auto) { switchToFree(); return; }
    if (live) endExplore();
    return;
  }
  if (e.code === "Space" && auto && !e.repeat) { e.preventDefault(); paused = !paused; sync(); return; }
  if (!MOVE_KEYS.includes(e.code) || auto || !live || failure) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  keys.add(e.code);
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => { keys.clear(); drag = null; endJoy(); });
document.addEventListener("visibilitychange", () => {
  soundLevel();
  if (document.hidden) { keys.clear(); endJoy(); } else lastStamp = performance.now();
});

// ---------------------------------------------------------------------------
// Dialog content
function openInfo() {
  closeSettings();
  const spec = [
    [meta.area, "m² bangunan"], [meta.land, "m² tanah"], [meta.beds, "kamar tidur"],
    [meta.baths, "kamar mandi"], [meta.floors.length, "lantai"], [meta.interiorStyle, "gaya interior"],
  ];
  modalContent.innerHTML = `<div class="modal-body">
    <p class="micro modal-kicker">${esc(meta.kicker || meta.category)}</p>
    <h2>${esc(meta.name)}</h2>
    <p class="modal-lead">${esc(meta.description || meta.tagline)}</p>
    <div class="spec-grid">${spec.map(([v, t]) => `<div><small>${esc(t)}</small><strong>${esc(v)}</strong></div>`).join("")}</div>
    <div class="info-cols">
      <section>
        <p class="micro modal-kicker">Ide ruang</p>
        <h3>Disusun untuk hidup sehari-hari</h3>
        <ul class="check-list">${(meta.concept || []).map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      </section>
      <section>
        <p class="micro modal-kicker">Interior · ${esc(meta.interiorStyle)}</p>
        <h3>Bahan &amp; suasana</h3>
        <p>${esc(meta.interior)}</p>
        <div class="palette-row">${(meta.palette || []).map(([c, n]) => `<span><i style="background:${esc(c)}"></i>${esc(n)}</span>`).join("")}</div>
      </section>
    </div>
    <h3>Cara menjelajah</h3>
    <ul class="help-list">
      <li><b>Berjalan</b>W A S D atau tombol panah. Di layar sentuh, gunakan joystick di kiri bawah.</li>
      <li><b>Melihat sekitar</b>Seret layar atau gerakkan tetikus. Ketuk lantai untuk berjalan ke titik yang diizinkan.</li>
      <li><b>Suasana</b>Tombol waktu di kanan atas mengubah cahaya pagi, siang, sore, malam, dan lampu rumah.</li>
      <li><b>Naik tangga</b>Dari ruang tamu, cari tangga di sebelah pintu kamar mandi. Belok kiri dua kali di bordes untuk mencapai lantai atas.</li>
      <li><b>Keliling rumah</b>Pintu kamar mandi bergeser saat Anda mendekat. Dari carport, ikuti jalan setapak di samping rumah menuju taman belakang.</li>
      <li><b>Pindah ruang</b>Pilih ruangan di denah atau gunakan tombol lantai.</li>
      <li><b>Tur otomatis</b>Tekan tombol tur untuk berkeliling otomatis. Tekan spasi untuk menjeda, lalu ambil alih kapan pun.</li>
      <li><b>Kembali</b>Esc menutup pengaturan, keluar dari tur otomatis, lalu kembali ke sampul. Pilih Katalog untuk rumah lain.</li>
    </ul>
    <div class="modal-actions">
      <button class="btn dark" type="button" data-action="plan">${icon("map")} Buka denah</button>
      <button class="btn outline" type="button" data-action="close">Kembali ke rumah</button>
    </div>
    <p class="info-disclaimer">${esc(meta.disclaimer || "Konsep desain ilustratif WUUS.")}</p>
  </div>`;
  modal.setAttribute("aria-label", `Info ${meta.name}`);
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function openPlan(fi = currentFloor) {
  closeSettings();
  const floors = meta.floors || [];
  const list = roomsOnFloor(fi);
  const tabs = floors.length > 1
    ? `<div class="plan-tabs" role="tablist" aria-label="Pilih lantai">${floors.map((f, i) => `<button type="button" role="tab" data-plan-floor="${i}" aria-pressed="${i === fi}">${esc(f.short || f.label)}</button>`).join("")}</div>`
    : "";
  modalContent.innerHTML = `<div class="modal-body">
    <p class="micro modal-kicker">${esc(meta.kicker || meta.category)}</p>
    <h2>${esc(meta.planTitle || "Denah " + meta.name)}</h2>
    <p class="modal-lead">Pilih ruang pada denah atau daftar untuk berpindah ke sana.</p>
    ${tabs}
    <div class="plan-frame">${planSvg(fi, { mini: false, here: live ? roomIndex : -1 }) || "<p>Denah lantai ini belum tersedia.</p>"}</div>
    <div class="roomlist">${list.map(([i, r]) => `<button type="button" data-room="${i}" class="${i === roomIndex ? "current" : ""}"><span>${pad2(list.findIndex(([j]) => j === i) + 1)}</span>${esc(r.name)}</button>`).join("")}</div>
    <p class="plan-note">Denah ilustratif, tidak untuk gambar kerja. Pintu ditandai sebagai celah pada garis dinding.</p>
  </div>`;
  modal.setAttribute("aria-label", meta.planTitle || "Denah " + meta.name);
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
modalContent.addEventListener("click", (e) => {
  const f = e.target.closest("[data-plan-floor]");
  if (f) { openPlan(+f.dataset.planFloor); return; }
  const r = e.target.closest("[data-room]");
  if (r) { modal.close(); jumpToRoom(+r.dataset.room); return; }
  const a = e.target.closest("[data-action]");
  if (a) {
    if (a.dataset.action === "plan") openPlan(currentFloor);
    else if (a.dataset.action === "close") modal.close();
  }
});
modalContent.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.closest?.("[data-room]")) {
    e.preventDefault();
    e.target.closest("[data-room]").click();
  }
});
$("#modalClose").addEventListener("click", () => modal.close());
modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });

// ---------------------------------------------------------------------------
function soundLevel() {
  if (soundOn) sound(document.hidden ? 0 : meta?.rooms[roomIndex]?.kind === "Eksterior" ? .35 : .14);
}

// Event wiring
$("#enter").addEventListener("click", () => startFree(true));
$("#tourStart").addEventListener("click", startTour);
$("#explore").addEventListener("click", () => {
  if (failure) { hint("Mode foto: pilih ruang lewat denah.", 2600); return; }
  if (auto) switchToFree();
  else if (!live) startFree(true);
  else hint(touch ? "Gunakan joystick di kiri bawah untuk berjalan." : "W A S D untuk berjalan · Seret untuk melihat sekitar · Klik lantai untuk mendekat.", 3000);
});
$("#tour").addEventListener("click", () => {
  if (failure) { startTour(); return; }
  if (!auto) startTour();
  else { paused = !paused; sync(); if (!paused) hint("", 1); }
});
$("#prev").addEventListener("click", () => {
  const list = roomsOnFloor(currentFloor), pos = list.findIndex(([i]) => i === roomIndex);
  if (list.length) jumpToRoom(list[(pos - 1 + list.length) % list.length][0]);
});
$("#next").addEventListener("click", () => {
  const list = roomsOnFloor(currentFloor), pos = list.findIndex(([i]) => i === roomIndex);
  if (list.length) jumpToRoom(list[(pos + 1) % list.length][0]);
});
$("#dots").addEventListener("click", (e) => {
  const b = e.target.closest("[data-room]");
  if (b) jumpToRoom(+b.dataset.room);
});
$("#floors").addEventListener("click", (e) => {
  const b = e.target.closest("[data-floor]");
  if (b) jumpFloor(+b.dataset.floor);
});
$("#planBtn").addEventListener("click", () => openPlan(currentFloor));
$("#miniBtn").addEventListener("click", () => openPlan(currentFloor));
$("#infoBtn").addEventListener("click", openInfo);
$("#mood").addEventListener("click", () => toggleSettings(settings.hidden));
$("#fold").addEventListener("click", () => toggleSettings(false));
document.addEventListener("pointerdown", (e) => {
  if (!settings.hidden && !settings.contains(e.target) && !$("#mood").contains(e.target)) toggleSettings(false);
}, true);
$$("[data-time]").forEach((b) => b.addEventListener("click", () => setMood(+b.dataset.time)));
$("#lamps").addEventListener("click", toggleLamps);
$("#sound").addEventListener("click", () => {
  try {
    if (!sound) sound = makeAmbience();
    soundOn = !soundOn;
    sound.mood(mood);
    sound(soundOn ? 0.1 : 0);
    if (soundOn) soundLevel();
    sync();
  } catch { hint("Audio tidak tersedia di browser ini.", 2400); }
});
$("#full").addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (app.requestFullscreen) await app.requestFullscreen();
    else throw Error("no");
  } catch { hint("Layar penuh tidak tersedia di browser ini.", 2400); }
});
document.addEventListener("fullscreenchange", () => {
  const on = !!document.fullscreenElement;
  $("#full").innerHTML = icon(on ? "exit" : "full");
  $("#full").setAttribute("aria-label", on ? "Keluar layar penuh" : "Layar penuh");
});
$("#reload").addEventListener("click", () => location.reload());
$("#failImg").addEventListener("error", () => { const f = $("#failImg"); if (f.dataset.fallback) return; f.dataset.fallback = "1"; f.src = `./${id}.webp`; });
addEventListener("resize", () => {
  if (meta && !live) setCameraToRoom(0);
  dirty = true;
});

// ---------------------------------------------------------------------------
// Boot and frame loop
async function boot() {
  app.classList.add("loading");
  try {
    if (!ORDER.includes(id)) throw Error("Rumah tidak ditemukan");
    const r = await fetch(`./p${id}.json`);
    if (!r.ok) throw Error("Rumah tidak ditemukan");
    meta = await r.json();
    if (!meta.plans && meta.plan) meta.plans = [meta.plan];
    const preset=["pagi","siang","sore","malam"].indexOf(params.get("suasana"));
    if (preset>=0) setMood(preset);
    applyMeta();
    app.classList.add("has-cover");
  } catch {
    $("#load").innerHTML = "<strong style='font-size:18px;font-family:var(--display);font-weight:500'>Rumah belum ditemukan</strong><span>Periksa tautan atau kembali ke katalog.</span>";
    return;
  }
  try {
    const [h, v] = await Promise.all([fetchHouse(id, meta), createRenderer({ scale, houseId:id, invalidate:()=>{dirty=true;} })]);
    house = h; view = v;
    if (house.plan && !meta.plans) meta.plans = [meta.plan];
    view.load(house, mood, lamps);
    setCameraToRoom(0);
    renderNow(3);
  } catch (e) {
    console.warn("Mode foto", e);
    failure = true;
    app.classList.add("failure");
    live = true;
  }
  loading = false;
  $(".poster-actions").inert = false;
  app.classList.remove("loading");
  if (!failure) {
    const initial = meta.rooms.findIndex(r => r.id === params.get("room"));
    // A direct room preview stays silent and leaves the standard entry route intact.
    live = initial > 0;
    setCameraToRoom(live ? initial : 0);
    if (live) {
      renderNow(3);
    }
  }
  updateHud();
  sync();
  window.__koleksi.ready = true;
  window.__koleksi.meta = meta;
  notify(failure ? "error" : "ready");
  lastStamp = performance.now();
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!meta || loading || failure || !view || document.hidden) return;
  const delta = Math.max(0, (now - lastStamp) / 1000);
  lastStamp = now;
  if (live && !modal.open && settings.hidden) {
    if (auto && !paused) updateTour(Math.min(delta, .42));
    else if (!auto && (keys.size || jx || jz || goal || vx || vz) && walk(Math.min(delta, .1))) moving = dirty = true;
  }
  if (dirty) {
    if (!moving || pacing.ready(now)) renderNow(now / 1000, moving);
  } else if (settleAt && now >= settleAt && pendingTour === null) {
    renderNow(now / 1000);
  } else if (!lightDevice && live && !reduce && view.gpu && !modal.open && !auto &&
             (camera.z < .6 || Math.abs(camera.x) > 3 || camera.z > 6) && now - lastPaint > 74) {
    renderNow(now / 1000);
  }
}

window.__koleksi = {
  ready: false,
  meta: null,
  async go(i, opt = {}) {
    if (!meta || !meta.rooms[i]) return null;
    if (opt.mood !== undefined && opt.mood !== mood) { mood = opt.mood; sound?.mood(mood); if (view && house) view.load(house, mood, lamps); }
    if (opt.lamps !== undefined) { lamps = !!opt.lamps; if (view && house) view.load(house, mood, lamps); }
    if (opt.ui === false) document.body.classList.add("capture");
    else if (opt.ui === true) document.body.classList.remove("capture");
    auto = false; paused = false; tourStopNow();
    if (opt.poster) {
      live = false; setCameraToRoom(0); updateHud(); sync();
      document.body.classList.remove("capture");
      if (view) renderNow(opt.time ?? 3);
      return camera;
    }
    live = true;
    setCameraToRoom(i);
    updateHud(); sync();
    if (view) renderNow(opt.time ?? 3.2);
    return camera;
  },
  setMood(i) { if ([0, 1, 2, 3].includes(i)) { setMood(i); sync(); } },
  health() { return { ready: this.ready, failure, view: !!view, gpu: !!view?.gpu, rooms: meta?.rooms.length || 0, floor: currentFloor, room: roomIndex, camera }; },
};

requestAnimationFrame(frame);
boot();
