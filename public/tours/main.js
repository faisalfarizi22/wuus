import { lightDevice, pacing } from "./finish.js";
import { fetchHouse, renderer } from "./view.js";
import { icon, $, names as baseRooms, naraRooms, plan, content, ambience, typeLabel } from "./ui.js";
const app = $("#app"),
  photo = $("#photo"),
  world = $("#world"),
  modal = $("#modal"),
  mini = $("#mini"),
  joy = $("#joy");
const { sin, cos, hypot, min, max, PI, abs } = Math,
  clamp = (x, a, b) => min(b, max(a, x)),
  ease = (x) => x * x * (3 - 2 * x),
  angle = (x) => Math.atan2(sin(x), cos(x));
let t = Number(app.dataset.initialType),
  pos = 0,
  live = false,
  auto = false,
  paused = false,
  elapsed = 0,
  camera = {},
  house,
  view,
  engine,
  loading = false,
  fly = null;
let keys = new Set(),
  vx = 0,
  vz = 0,
  drag = null,
  thumb = null,
  jx = 0,
  jz = 0,
  walkTime = 0,
  goal = null,
  dirty = false,
  refine = 0,
  opening = 0,
  slide = 0;
let stoodAt = null,
  queuedType = 0;
let model,
  day = 2,
  lights = true,
  windowOpen = false,
  windowSlide = 0,
  lastPaint = 0,
  lastStep = 0,
  pending = null;
const settings = $("#settings");
let sound = null,
  audible = false,
  manualHint = true,
  hintTimer,
  route = [],
  duration = 0;
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
const touch = matchMedia("(pointer:coarse)").matches;
const el = (s, fn) => $(s).addEventListener("click", fn);
const hud = (sel, id, txt) => {
  $(sel).innerHTML = icon(id) + "<span>" + txt + "</span>";
  $(sel).setAttribute("aria-label", txt);
};
document.querySelectorAll("i[data-icon]").forEach((i) => (i.outerHTML = icon(i.dataset.icon)));
const query = new URLSearchParams(location.search);
let enhanced = query.get("detail")==="tinggi";
const studio = $("#studio");
studio.setAttribute("aria-checked",String(enhanced));
studio.addEventListener("click", () => {
  enhanced=!enhanced;
  studio.setAttribute("aria-checked",String(enhanced));
  if (view && model && !loading) render(false);
});
const offer = document.body.classList.contains("story");
const names = t === 72 ? naraRooms : baseRooms;
$("#dots").innerHTML = names
  .map((n, i) => '<button data-spot="' + i + '" aria-label="' + n + '"></button>')
  .join("");
function hint(msg, delay = 3700) {
  clearTimeout(hintTimer);
  $("#hint").textContent = msg;
  $("#hint").classList.toggle("visible", !!msg);
  if (msg) hintTimer = setTimeout(() => $("#hint").classList.remove("visible"), delay);
}
function cover() {
  if (app.classList.contains("failure")) {
    still(pos);
    return;
  }
  const portrait = innerWidth / innerHeight < 0.984;
  const next = offer
    ? (portrait ? "fasad-malam-ponsel.webp" : "fasad-malam.webp")
    : (portrait ? "m" : "") + t + ".webp";
  if (photo.getAttribute("src") !== next) photo.src = next;
  if (t === 72) {
    $("#enter").style.left = "52%";
    $("#enter").style.top = innerWidth > innerHeight ? "73%" : "59%";
    return;
  }
  const f = innerHeight / (2 * Math.tan(fov(-8.28) * 0.5)),
    door = t !== 30 ? 0.5675 : 0.51;
  $("#enter").style.left = innerWidth / 2 + (f * (door - 0.155)) / 8.28 + "px";
  $("#enter").style.top = innerHeight / 2 + f * ((t !== 30 ? 0.085 : 0.05) + 0.256 / 8.28) + "px";
}
function marker() {
  const D = t !== 30 ? 6 : 5,
    x = live || (story && house) ? clamp(camera.x + 3, 0.2, 5.8) : 3.54,
    z = live || (story && house) ? clamp(camera.z, camera.y > 3 ? -1.75 : -0.93, D) : -0.95;
  $("#marker")?.setAttribute(
    "transform",
    "translate(" +
      x +
      " " +
      (D - z) +
      ") rotate(" +
      (live || (story && house) ? (camera.a * 180) / PI : 0) +
      ")",
  );
}
function roomLabel(i) {
  if (t !== 72 || camera.x >= 0 || !(camera.z > 0) || app.classList.contains("failure")) return names[i];
  if (i === 4) return names[i];
  if (camera.x < -1.65 && camera.z <= 4.86) return "Tangga";
  return "Selasar";
}
function place(i) {
  app.classList.toggle("exterior", i === 0);
  pos = i;
  $("#kind").textContent = i === 0 ? "Eksterior" : "Interior";
  $("#room").textContent = roomLabel(i);
  document
    .querySelectorAll("[data-spot]")
    .forEach((e, j) => e.setAttribute("aria-current", j === i ? "true" : "false"));
  if (t === 72) {
    mini.innerHTML = plan(t, true, i);
    marker();
    $("#kind").textContent = i === 0 ? "Eksterior" : i === 2 || i === 3 || i === 6 ? "Lantai 2" : "Lantai 1";
  }
  if (audible) sound(i === 0 || i === 6 ? 0.57 : 0.21);
}
let fadeTimer;
function showControls() {
  clearTimeout(fadeTimer);
  app.classList.remove("quiet");
  if (auto && !paused && !reduce)
    fadeTimer = setTimeout(() => {
      if (auto && !paused && settings.hidden && !modal.open) app.classList.add("quiet");
    }, 2650);
}
for (const event of ["pointerdown", "pointermove", "keydown", "focusin"]) {
  document.addEventListener(
    event,
    () => {
      if (auto && !story) showControls();
    },
    { passive: true },
  );
}
function sync() {
  showControls();
  app.classList.toggle("playing", live);
  app.classList.toggle("auto", auto);
  hud(
    "#explore",
    auto ? "walk" : live ? "home" : "walk",
    auto ? "Jelajahi sendiri" : live ? "Tampilan Awal" : "Jelajahi 3D",
  );
  hud("#tour", auto && !paused ? "pause" : "play", auto ? (paused ? "Lanjutkan" : "Jeda") : "Tur Otomatis");
  $("#progress div").style.width = "0%";
}
function floor(z) {
  return 1.556 - 0.18 * ease(clamp((-z - 0.13) / 1.03, 0, 1));
}
function fov(z) {
  const aspect = innerWidth / innerHeight;
  if (t === 72) {
    const far = clamp(aspect * 1.27, 0.52, 0.927);
    return (
      2 *
      Math.atan(
        0.5 /
          (0.54 +
            0.1 * clamp(aspect - 0.65, 0, 1) +
            (far - 0.54 - 0.1 * clamp(aspect - 0.65, 0, 1)) * ease(clamp((-z - 1.2) / 8.74, 0, 1))),
      )
    );
  }
  const near = 0.701 - 0.19 * ease(clamp((1.37 - aspect) / 0.72, 0, 1)),
    far = clamp(aspect * 1.1, 0.525, 1.06);
  return 2 * Math.atan(0.5 / (near + (far - near) * ease(clamp((-z - 1.24) / 7.04, 0, 1))));
}
function at(x, z, a, p = -0.14) {
  return { x, z, a, p, y: floor(z), fov: fov(z) };
}
function spot(i) {
  const { B, D, door } = house;
  if (t === 72) {
    if (i === 2 || i === 3)
      return { ...(i === 2 ? at(0.32, 2.32, 2.16, -0.24) : at(0.37, 3.66, 1, -0.275)), y: 4.856 };
    if (i === 6) return { ...at(0.965, -0.34, 2.21, -0.43), y: 4.856 };
    if (i === 4) return at(1.02, 3.346, -0.323, -0.158);
    if (i === 0) return at(0.37, -9.94, 0, 0);
  }
  return [
    at(0.155, -8.28, 0, 0),
    at(door + 0.035, 0.309, 0.847, -0.267),
    at(-0.421, B - 0.429, -2.204, -0.309),
    at(-0.421, B + 0.438, -0.983, -0.303),
    at(1.004, D - 1.864, -0.177, -0.193),
    at(2.125, D - 1.627, 0.014, -0.441),
  ][i];
}
function room() {
  const { x, z } = camera,
    { B, Y } = house;
  if (z < 0) return t === 72 && camera.y > 3 ? 6 : 0;
  if (t === 72 && camera.y > 3) return z < B ? 2 : 3;
  if (t !== 72 && x < -0.07) return z < B ? 2 : 3;
  if (x > 1.56 && z > Y) return 5;
  if (t === 72 && x > -1.65 && x < 1.56 && z > 3.23) return 4;
  if (t !== 72 && x < 1.56 && x > 0.03 && z > Y - 0.03) return 4;
  return 1;
}
function resetInput() {
  vx = vz = jx = jz = 0;
  drag = thumb = goal = null;
  keys.clear();
  joy.firstElementChild.style.transform = "none";
}
function end() {
  if (document.pointerLockElement) document.exitPointerLock();
  live = auto = paused = false;
  fly = null;
  stoodAt = null;
  resetInput();
  place(0);
  marker();
  hint("");
  sync();
  if (house) {
    camera = spot(0);
    opening = slide = 0;
    dirty = true;
  }
}
function release() {
  if (auto) {
    auto = paused = false;
    sync();
    hint("");
  }
  fly = null;
  goal = null;
  dirty = true;
}
function toggleSettings(open) {
  settings.hidden = !open;
  $("#mood").setAttribute("aria-expanded", String(open));
  if (open) resetInput();
  showControls();
}
el("#mood", () => toggleSettings(settings.hidden));
el("#fold", () => toggleSettings(false));
document.addEventListener(
  "pointerdown",
  (e) => {
    if (!settings.hidden && !settings.contains(e.target) && !$("#mood").contains(e.target))
      toggleSettings(false);
  },
  true,
);
function updateLight() {
  if (model && !loading) {
    view.load(model, day, lights);
    dirty = false;
    render(false);
    stamp = performance.now();
  }
}
document.querySelectorAll("[data-time]").forEach(
  (btn) =>
    (btn.onclick = () => {
      const i = Number(btn.dataset.time);
      if (i === day) return;
      day = i;
      sound?.mood(day);
      document
        .querySelectorAll("[data-time]")
        .forEach((e) => e.setAttribute("aria-pressed", String(e === btn)));
      $("#mood").innerHTML = icon(["sunrise", "sun", "sunset", "moon"][i]);
      updateLight();
    }),
);
el("#lights", () => {
  lights = !lights;
  $("#lights").setAttribute("aria-checked", String(lights));
  updateLight();
});
el("#window", () => {
  windowOpen = !windowOpen;
  sound?.fx("window");
  $("#window").setAttribute("aria-checked", String(windowOpen));
  dirty = true;
});
function panel(which) {
  toggleSettings(false);
  resetInput();
  $("#content").innerHTML = content(which, t, pos);
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $("#got")?.addEventListener("click", () => modal.close());
  $("#showplan")?.addEventListener("click", () => panel("map"));
  document.querySelectorAll("[data-room]").forEach(
    (el) =>
      (el.onclick = () => {
        modal.close();
        jump(+el.dataset.room);
      }),
  );
}
el("#close", () => modal.close());
modal.addEventListener("close", showControls);
modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    let b = modal.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) modal.close();
  }
});
el("#info", () => panel("info"));
el("#map", () => panel("map"));
el("#mapMobile", () => panel("map"));
el("#help", () => panel("help"));
el("#full", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (app.requestFullscreen) await app.requestFullscreen();
    else if (app.webkitRequestFullscreen) app.webkitRequestFullscreen();
    else throw Error();
  } catch {
    hint("Layar penuh tidak tersedia di browser ini.");
  }
});
document.addEventListener("fullscreenchange", () => {
  let e = $("#full");
  e.innerHTML = icon(document.fullscreenElement ? "exit" : "full");
  e.title = document.fullscreenElement ? "Keluar layar penuh" : "Layar penuh";
  e.setAttribute("aria-label", e.title);
});
el("#sound", () => {
  try {
    if (!sound) sound = ambience();
    audible = !audible;
    sound.mood(day);
    sound(audible ? (pos && pos !== 6 ? 0.21 : 0.57) : 0);
    let el = $("#sound");
    el.innerHTML = icon(audible ? "sound" : "mute");
    el.title = audible ? "Matikan suara" : "Aktifkan suara";
    el.setAttribute("aria-label", el.title);
    el.setAttribute("aria-pressed", audible);
  } catch {
    hint("Audio tidak tersedia di browser ini.");
  }
});
function setType(n) {
  t = n;
  document
    .querySelectorAll("[data-type]")
    .forEach((e) => e.setAttribute("aria-pressed", String(Number(e.dataset.type) === t)));
  document.body.classList.toggle("nara", t === 72);
  $("#residence").textContent = typeLabel(t);
  photo.alt = "Fasad " + typeLabel(t);
  mini.innerHTML = plan(t, true);
  marker();
  cover();
}
document.querySelectorAll("[data-type]").forEach(
  (e) =>
    (e.onclick = async () => {
      if (loading) {
        queuedType = +e.dataset.type;
        return;
      }
      if (t === +e.dataset.type) return;
      const old = t,
        i = pos;
      setType(+e.dataset.type);
      if (!live && day === 2 && lights && !windowOpen) {
        photo.hidden = false;
      }
      const ok = await start(live ? "spot" : "preview", i);
      if (ok) notify("change");
      if (!ok) {
        setType(old);
        photo.hidden = !!model;
      }
    }),
);
function prepare() {
  const data = fetchHouse(t);
  if (!engine)
    engine = renderer().catch((e) => {
      engine = null;
      throw e;
    });
  return Promise.all([engine, data]);
}
async function start(kind, i = 0) {
  if (loading) {
    pending = [kind, i];
    return;
  }
  loading = true;
  const spin = kind === "preview" ? null : setTimeout(() => app.classList.add("loading"), 270);
  try {
    const [v, h] = await prepare();
    if (h !== model || h.result?.idx !== day || h.result?.lights !== lights) {
      v.load(h, day, lights);
      model = h;
      house = h.plan;
    }
    view = v;
    studio.hidden=!view.gpu;
    resetInput();
    stoodAt = null;
    hint("");
    fly = null;
    auto = kind === "tour";
    paused = false;
    live = kind !== "preview";
    camera = spot(i);
    opening = doorTarget();
    slide = slideTarget();
    if (kind === "enter") {
      fly = { from: { ...camera }, to: spot(1), time: 0, dur: reduce ? 0.01 : 5.72 };
      opening = 0;
    }
    if (offer) {
      buildTour();
      frame();
    }
    if (auto) {
      elapsed = 0;
      buildTour();
      camera = pathAt(0);
      opening = 0;
    }
    if ((kind === "free" || kind === "enter") && manualHint) {
      hint(
        touch
          ? "Geser joystick untuk berjalan. Usap layar untuk melihat sekitar."
          : "W A S D untuk berjalan · Seret untuk melihat sekitar",
        4800,
      );
      manualHint = false;
    }
    place(room());
    marker();
    sync();
    render(Boolean((fly || auto) && lightDevice));
    photo.hidden = true;
    dirty = false;
    refine = 0;
    stamp = performance.now();
    if (kind !== "preview" && kind !== "spot") notify("start", { mode: kind });
    app.classList.remove("failure");
    notify("ready");
    return true;
  } catch {
    end();
    if (!model) {
      app.classList.add("failure");
      still(0);
      notify("error");
    } else hint("Tipe belum termuat. Pilih kembali untuk mencoba lagi.", 3400);
    return false;
  } finally {
    clearTimeout(spin);
    app.classList.remove("loading");
    loading = false;
    if (queuedType && queuedType !== t) {
      const newType = queuedType;
      queuedType = 0;
      queueMicrotask(() => document.querySelector('[data-type="' + newType + '"]').click());
    } else if (pending) {
      queuedType = 0;
      let next = pending;
      pending = null;
      start(...next);
    } else queuedType = 0;
  }
}
function jump(i) {
  if (app.classList.contains("failure")) {
    still(i);
    return;
  }
  const first = !live && i > 0;
  if (live && !reduce) world.animate([{ opacity: 0.33 }, { opacity: 1 }], { duration: 395 });
  start("spot", i).then((ok) => {
    if (ok && first) notify("start", { mode: "room" });
  });
}
el("#enter", () => start("enter"));
el("#explore", () => {
  if (auto) release();
  else if (live) end();
  else start("free");
});
el("#tour", () => {
  if (!auto) start("tour");
  else {
    paused = !paused;
    sync();
    $("#progress div").style.width = (100 * elapsed) / duration + "%";
    dirty = true;
  }
});
el("#back", end);
el("#prev", () => jump((pos + names.length - 1) % names.length));
el("#next", () => jump((pos + 1) % names.length));
document.querySelectorAll("[data-spot]").forEach((e) => (e.onclick = () => jump(+e.dataset.spot)));
function buildTour() {
  const { B, D, door, Y } = house;
  route = [];
  duration = 0;
  function key(dt, x, z, a, p) {
    let c = at(x, z, a, p);
    if (route.length) {
      let prev = route.at(-1);
      c.a = prev.a + angle(a - prev.a);
    }
    duration += dt;
    route.push({ ...c, t: duration });
  }
  if (t === 72) {
    // Seconds measured along one continuous track. Dwell at each destination.
    const stops = [
      [0, 0.37, -9.94, 0, 0],
      [3.2, 0.54, -3.35, 0, 0.014],
      [5.6, 0.568, -0.66, 0, -0.07],
      [7.1, 0.568, 0.33, 0.47, -0.21],
      [9, 0.59, 0.53, 0.94, -0.26],
      [10, 0.59, 0.53, 0.94, -0.26],
      [12, 0.32, 0.55, -1.47, -0.14],
      [14, -1.89, 0.53, -1.2, 0.11],
      [15.4, -2.28, 0.76, 0, 0.38],
      [19.5, -2.28, 5.37, 0.24, -0.08],
      [21, -0.73, 5.37, 2.72, -0.13],
      [23, -0.66, 2.37, 2.18, -0.12],
      [25, 0.32, 2.32, 2.16, -0.24],
      [26.8, 0.36, 2.32, 2.16, -0.24],
      [28.7, -0.64, 2.37, 0.47, -0.14],
      [30, -0.64, 3.66, 0.95, -0.12],
      [32, 0.37, 3.66, 1, -0.275],
      [34, 0.37, 3.66, 1, -0.275],
      [36, -0.68, 3.66, 0.22, -0.15],
      [38, -0.75, 5.39, -1.49, -0.21],
      [39.5, -2.27, 5.36, -3.14, -0.54],
      [43.5, -2.27, 0.58, -3.65, -0.26],
      [45, 0.5, 0.55, -4.85, -0.16],
      [46.3, 0.67, 0.88, -6.17, -0.23],
      [49, 1.02, 3.346, -6.606, -0.158],
      [50.7, 0.76, 3.56, -6.79, -0.189],
      [53, 1.1, 3.59, -4.95, -0.21],
      [54.4, 2.12, 3.64, -5.92, -0.28],
      [56, 2.12, 4.38, -6.27, -0.38],
      [57.1, 2.12, 3.62, -5.17, -0.31],
      [58.25, 1.03, 3.38, -3.97, -0.24],
      [59.408, 0.73, 2.57, -3.97, -0.24],
    ];
    for (const [sec, x, z, a, p] of stops) key(sec - duration, x, z, a, p);
    return;
  }
  key(0, 0.155, -8.28, 0, 0);
  key(4.1, door, -3.31, 0.011, 0.042);
  key(2.95, door, -0.75, 0, -0.02);
  key(2.19, door + 0.059, 0.409, 0.79, -0.211);
  key(2.09, 0.848, 1.036, 1.216, -0.24);
  key(2.34, 0.813, B - 0.33, 2.237, -0.23);
  key(2.07, 0.454, B - 0.624, 3.958, -0.204);
  key(2.27, -0.38, B - 0.595, -2.256, -0.282);
  key(2.86, -0.48, B - 0.357, -1.999, -0.32);
  key(2.23, 0.418, B - 0.654, -1.267, -0.096);
  key(1.682, 0.411, B + 0.629, -1.535, -0.173);
  key(2.174, -0.377, B + 0.529, -1.064, -0.29);
  key(2.67, -0.516, B + 0.338, -0.91, -0.286);
  key(2.58, 0.499, B + 0.637, -0.334, -0.18);
  key(2.74, 1.038, D - 2.2, -0.16, -0.131);
  key(1.815, 0.876, D - 1.479, -0.14, -0.137);
  key(2.501, 1.061, Y - 0.525, 0.707, -0.203);
  key(2.389, 2.101, Y - 0.388, 0.19, -0.214);
  key(2.287, 2.11, Y + 0.284, -0.193, -0.312);
  key(2.42, 2.079, Y + 0.226, 0.298, -0.396);
  key(2.38, 2.107, Y - 0.434, -0.817, -0.178);
  key(2.31, 1.148, Y - 0.513, -1.81, -0.182);
  key(2.82, 0.781, B + 0.382, -3.09, -0.232);
  key(3.64, 0.603, B + 0.12, -4.073, -0.24);
  key(1.9, 0.623, B + 0.09, -4.111, -0.241);
}
function pathAt(sec) {
  let i = 1;
  while (i < route.length - 1 && route[i].t < sec) i++;
  const l = route[i - 1],
    r = route[i],
    a = route[max(0, i - 2)],
    b = route[min(i + 1, route.length - 1)];
  const u = clamp((sec - l.t) / (r.t - l.t), 0, 1),
    v = 1 - u,
    result = {};
  for (let k of ["x", "z", "a", "p"]) {
    let s = l[k] - a[k],
      m = r[k] - l[k],
      e = b[k] - r[k];
    const tan = (x, y) => (x * y <= 0 ? 0 : (2 * x * y) / (x + y));
    result[k] = l[k] + m * ease(u) + u * v * (v * tan(s, m) - u * tan(e, m));
  }
  const c = at(result.x, result.z, result.a, result.p);
  if (t === 72) {
    c.y += storey(c.x, c.z, sec >= 17 && sec <= 42 ? 4.856 : 1.556);
  }
  return c;
}
function slideTarget() {
  if (camera.y > 3) return 0;
  return 0.924 * ease(clamp((1.74 - hypot(camera.x - 2.122, camera.z - house.Y)) / 0.98, 0, 1));
}
function doorTarget() {
  if (stoodAt || camera.y > 3) return 0;
  return -PI * 0.5 * ease(clamp((2.58 - hypot(camera.x - house.door, camera.z)) / 1.14, 0, 1));
}
function allowed(x, z) {
  if (x < -2.693 || x > 2.672 || z < (t === 72 ? -10.1 : -8.47) || z > house.D - 0.203) return false;
  const up = t === 72 && camera.y > 3;
  if (up && z < 0 && (x < 0.52 || x > 2.54 || z < -1.6)) return false;
  if (t === 72 && x < -1.67 && ((up && z < 0.96) || (z > 4.86 && !up))) return false;
  return !(up ? house.upper : house.blocks).some(([a, b, c, d]) => {
    let dx = x - clamp(x, a, c),
      dz = z - clamp(z, b, d);
    return dx * dx + dz * dz < 0.177 * 0.177;
  });
}
function move(dx, dz) {
  const n = Math.ceil(hypot(dx, dz) / 0.045),
    c = camera;
  let length = 0;
  for (let j = 0; j < n; j++) {
    let x = c.x + dx / n,
      z = c.z + dz / n;
    if (allowed(x, c.z)) {
      length += abs(x - c.x);
      c.x = x;
    }
    if (allowed(c.x, z)) {
      length += abs(z - c.z);
      c.z = z;
    }
  }
  return length;
}
function seatLabel() {
  return stoodAt ? "Berdiri" : pos === 6 ? "Duduk di balkon" : "Duduk di sofa";
}
function seat() {
  if (camera.x < 0 || (pos !== 1 && pos !== 6) || auto || loading || fly) return;
  resetInput();
  sound?.fx("seat");
  if (stoodAt) {
    camera = stoodAt;
    stoodAt = null;
  } else {
    stoodAt = { ...camera };
    camera =
      pos === 6
        ? { ...at(2.103, -0.693, PI + 0.214, -0.108), y: 4.501 }
        : { ...at(2.393, t !== 30 ? 1.499 : 1.288, -1.734, -0.103), y: 1.196 };
  }
  hud("#sit", stoodAt ? "walk" : "sofa", seatLabel());
  if (!reduce) world.animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: 320 });
  render(false);
}
el("#sit", seat);
function walk(dt) {
  let c = camera;
  const press = (...key) => (key.some((k) => keys.has(k)) ? 1 : 0);
  let turn = press("ArrowRight") - press("ArrowLeft");
  if (turn) {
    c.a += turn * dt * 1.65;
    dirty = true;
  }
  let f = press("KeyW", "ArrowUp") - press("KeyS", "ArrowDown") - jz;
  let s = press("KeyD") - press("KeyA") + jx;
  if (stoodAt) {
    if (!s && !f && !goal) return;
    camera = stoodAt;
    c = camera;
    stoodAt = null;
    goal = null;
    dirty = true;
  }
  let speed = (keys.has("ShiftLeft") ? 2.45 : c.z < 0 ? 1.63 : 1.234) / max(1, hypot(f, s));
  let dx = (sin(c.a) * f + cos(c.a) * s) * speed,
    dz = (cos(c.a) * f - sin(c.a) * s) * speed;
  if (goal) {
    let x = goal.x - c.x,
      z = goal.z - c.z,
      l = hypot(x, z);
    if (l < 0.076) goal = null;
    else {
      let g = min(1.56, l * 5.75) / l;
      dx = x * g;
      dz = z * g;
    }
  }
  // Ease a straight approach towards the centre of the entrance.
  if (
    !goal &&
    f > 0.21 &&
    abs(s) < 0.04 &&
    abs(sin(c.a)) < 0.05 &&
    c.y < 3 &&
    cos(c.a) > 0 &&
    c.z < -0.25 &&
    c.z > -6.3 &&
    abs(c.x - house.door) < 0.58
  ) {
    dx += (house.door - c.x) * min(1.8, 3.5 / max(1, -c.z)) * min(1, f);
  }
  let k = 1 - Math.exp(-dt * (dx || dz ? 9.5 : 13.5));
  vx += (dx - vx) * k;
  vz += (dz - vz) * k;
  if (abs(vx) + abs(vz) < 0.009) {
    vx = vz = 0;
  }
  let l = move(vx * dt, vz * dt);
  if (goal && l < 0.001) goal = null;
  const h = floor(c.y > 3 ? 0 : c.z) + storey(c.x, c.z, c.y);
  if (l || abs(c.y - h) > 0.0005) {
    walkTime += l;
    dirty = true;
  }
  if (walkTime - lastStep > 0.695) {
    lastStep = walkTime;
    if (audible && sound) sound.step(c.z < 0);
  }
  c.y = h + (reduce ? 0 : 0.011 * sin(walkTime * 8.8) * min(1, hypot(vx, vz)));
}
function render(motion) {
  camera.fov = fov(camera.z);
  camera.shift =
    ((t !== 30 ? 0.085 : 0.05) * ease(clamp((-camera.z - 1.24) / 7.04, 0, 1))) /
    (2 * Math.tan(camera.fov * 0.5));
  if (t === 72)
    camera.shift = (innerWidth < innerHeight ? 0.085 : 0.182) * ease(clamp((-camera.z - 1.6) / 8.34, 0, 1));
  camera.win = windowSlide;
  camera.studio = Boolean(enhanced && view.gpu);
  if (!motion) refine = 0;
  lastPaint = performance.now();
  view.draw(camera, opening, house.dL + 0.032, motion, slide);
  marker();
  let i = room();
  if (i !== pos || $("#room").textContent !== roomLabel(i)) place(i);
}
let stamp = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  let wallDelta = (now - stamp) / 1000,
    dt = clamp(wallDelta, 0.001, 0.18);
  stamp = now;
  if (!model || loading || document.hidden) return;
  if (story && progress >= 0.784 && progress <= 0.8 && !dirty && !refine) return;
  if (auto && modal.open) app.classList.remove("quiet");
  const sit = $("#sit");
  const visible =
    live &&
    !auto &&
    !fly &&
    (pos === 1 || pos === 6) &&
    camera.x > 0 &&
    !$("#hint").classList.contains("visible") &&
    !drag &&
    settings.hidden;
  if (sit.hidden === visible) sit.hidden = !visible;
  if (visible && sit.getAttribute("aria-label") !== seatLabel())
    hud("#sit", stoodAt ? "walk" : "sofa", seatLabel());
  if (live && !modal.open && settings.hidden) {
    if (auto && !paused) {
      elapsed = min(duration, elapsed + min(0.42, max(0.001, wallDelta)));
      camera = pathAt(elapsed);
      dirty = true;
      $("#progress div").style.width = (100 * elapsed) / duration + "%";
      if (elapsed === duration) {
        release();
        hint("Tur selesai. Anda bisa melanjutkan dengan berjalan bebas.");
      }
    } else if (fly) {
      fly.time += min(0.32, max(0.001, wallDelta));
      let t = clamp(fly.time / fly.dur, 0, 1);
      for (let k of ["x", "z", "a", "p"]) {
        let u =
          k === "a"
            ? ease(clamp((t - 0.759) / 0.241, 0, 1))
            : k === "p"
              ? ease(clamp((t - 0.64) / 0.36, 0, 1))
              : t + 0.067 * sin((2 * t - 1) * PI);
        camera[k] = fly.from[k] + (fly.to[k] - fly.from[k]) * u;
      }
      camera.y = floor(camera.z);
      dirty = true;
      if (t === 1) fly = null;
    } else if (!auto && (keys.size || jx || jz || goal || vx || vz)) walk(dt);
  }
  let dw = Number(windowOpen) - windowSlide;
  if (abs(dw) > 0.001) {
    windowSlide += reduce ? dw : clamp(dw, -dt * 1.54, dt * 1.54);
    dirty = true;
  }
  let delta = doorTarget() - opening,
    shift = slideTarget() - slide;
  if (abs(shift) > 0.002) {
    const wasOpen = slide > .22;
    slide += clamp(shift, -dt * 2.35, dt * 2.35);
    if (wasOpen !== (slide > .22)) sound?.fx("window");
    dirty = true;
  }
  if (abs(delta) > 0.002) {
    const wasOpen = opening > .22;
    opening += clamp(delta, -dt * 4.5, dt * 4.5);
    if (wasOpen !== (opening > .22)) sound?.fx("door");
    dirty = true;
  }
  if (dirty) {
    if (!pacing.ready(now)) return;
    render(true);
    dirty = false;
    refine = now + 155;
  } else if (refine && now > refine) {
    render(false);
    refine = 0;
  } else if (!lightDevice && view.gpu && !reduce && !auto && !modal.open && camera.z < 0.6 && now - lastPaint > 65)
    render(false);
}
function gotoFloor(e) {
  const c = camera,
    coef = (2 * Math.tan(fov(c.z) / 2)) / innerHeight;
  let u = (e.clientX - innerWidth * 0.5) * coef,
    v = (innerHeight * (0.5 + c.shift) - e.clientY) * coef;
  let a = sin(c.p) + v * cos(c.p),
    b = cos(c.p) - v * sin(c.p);
  if (stoodAt) {
    seat();
    return;
  }
  const dx = b * sin(c.a) + u * cos(c.a),
    dz = b * cos(c.a) - u * sin(c.a);
  if (pos === 6 && a < -0.01) {
    // Intersect the seat surface, not the railing or the table behind it.
    const distance = (3.75 - c.y) / a;
    if (abs(c.x + dx * distance - 2.103) < 0.39 && abs(c.z + dz * distance + 0.61) < 0.39) {
      seat();
      return;
    }
  }
  if (pos === 1 && dx > 0.001 && c.x < 2.66) {
    const s = (2.33 - c.x) / dx,
      cy = c.y + s * a,
      cz = c.z + s * dz;
    if (s > 0 && cy > 0.061 && cy < 1.063 && cz > (t !== 30 ? 0.56 : 0.46) && cz < (t !== 30 ? 2.72 : 2.38)) {
      seat();
      return;
    }
  }
  // Measure a tap from the surface under the visitor, including upstairs.
  const eyeHeight = c.y - storey(c.x, c.z, c.y);
  const factor = min(3.76, eyeHeight / max(0.08, -a));
  goal = { x: c.x + (b * sin(c.a) + u * cos(c.a)) * factor, z: c.z + (b * cos(c.a) - u * sin(c.a)) * factor };
}
world.onpointerdown = (e) => {
  if (modal.open || loading || document.pointerLockElement) return;
  if (!model) {
    start("free");
    return;
  }
  if (!live) {
    live = true;
    notify("start", { mode: "free" });
    sync();
  }
  release();
  world.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: camera.a, p: camera.p, moved: false };
};
world.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y,
    k = (e.pointerType === "mouse" ? 3.14 : 3.48) / max(innerWidth, innerHeight * 0.75);
  if (hypot(dx, dy) > 4) drag.moved = true;
  camera.a = drag.a - dx * k;
  camera.p = clamp(drag.p + dy * k, -1.303, 1.214);
  dirty = true;
};
world.onpointerup = (e) => {
  if (drag?.id === e.pointerId) {
    if (!drag.moved) gotoFloor(e);
    drag = null;
  }
};
world.onpointercancel = () => (drag = null);
document.addEventListener("pointerlockchange", () => {
  const active = document.pointerLockElement === world;
  app.classList.toggle("focused", active);
  if (!active) resetInput();
});
document.addEventListener("pointerlockerror", () =>
  hint("Gunakan seret untuk melihat sekitar di browser ini."),
);
document.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement !== world) return;
  camera.a += e.movementX * 0.0022;
  camera.p = clamp(camera.p - e.movementY * 0.0022, -1.303, 1.214);
  dirty = true;
});
joy.onpointerdown = (e) => {
  release();
  joy.setPointerCapture(e.pointerId);
  thumb = e.pointerId;
  joystick(e);
};
function joystick(e) {
  if (thumb !== e.pointerId) return;
  let b = joy.getBoundingClientRect(),
    x = e.clientX - b.x - b.width / 2,
    z = e.clientY - b.y - b.height / 2;
  const r = b.width * 0.331,
    m = max(hypot(x, z), r);
  jx = x / m;
  jz = z / m;
  joy.firstElementChild.style.transform = "translate(" + jx * r + "px," + jz * r + "px)";
}
joy.onpointermove = joystick;
joy.onpointerup = joy.onpointercancel = () => {
  thumb = null;
  jx = jz = 0;
  joy.firstElementChild.style.transform = "none";
};
addEventListener("keydown", async (e) => {
  if (story || e.metaKey || e.ctrlKey || e.altKey || modal.open || loading) return;
  if (offer && !live && e.code === "Escape") {
    notify("exit");
    return;
  }
  if (!settings.hidden) {
    if (e.code === "Escape") toggleSettings(false);
    return;
  }
  if (e.code === "KeyE" && !e.repeat && (pos === 1 || pos === 6) && !auto) {
    seat();
    return;
  }
  if (e.code === "KeyF" && !e.repeat && model) {
    if (document.pointerLockElement) {
      document.exitPointerLock();
      return;
    }
    release();
    live = true;
    sync();
    resetInput();
    try {
      await world.requestPointerLock();
      hint("W A S D untuk berjalan · Esc untuk melepas kursor");
    } catch {
      hint("Seret untuk melihat sekitar di browser ini.");
    }
    return;
  }
  if (e.code === "Escape" && live) {
    if (stoodAt) seat();
    else if (offer) notify("exit");
    else end();
    return;
  }
  if (e.code === "Space" && auto && !e.repeat) {
    e.preventDefault();
    $("#tour").click();
    return;
  }
  if (
    ![
      "KeyW",
      "KeyS",
      "KeyA",
      "KeyD",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ShiftLeft",
    ].includes(e.code)
  )
    return;
  e.preventDefault();
  if (!live) {
    if (e.code === "ShiftLeft") return;
    if (!model) {
      start("free");
      return;
    }
    live = true;
    notify("start", { mode: "free" });
    sync();
  }
  release();
  keys.add(e.code);
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", resetInput);
addEventListener("resize", () => {
  cover();
  if (story) frame();
  dirty = true;
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    resetInput();
    if (audible) sound(0);
  } else {
    stamp = performance.now();
    if (audible) sound(pos && pos !== 6 ? 0.21 : 0.57);
    dirty = true;
  }
});

function still(i) {
  place(i);
  photo.hidden = false;
  if (i === 0 && offer) {
    photo.src = innerWidth / innerHeight < 0.984 ? "fasad-malam-ponsel.webp" : "fasad-malam.webp";
  } else {
    photo.src = i ? "room-" + t + "-" + i + ".webp" : (innerWidth < innerHeight ? "m" : "") + t + ".webp";
  }
  photo.alt = names[i] + " · Contoh desain";
}
const notify = (name, details = {}) => {
  if (parent !== window) parent.postMessage({ tour: name, type: t, ...details }, location.origin);
};
let story = offer,
  progress = 0,
  sitting = false,
  started = false;
document.body.classList.toggle("story", story);
function storey(x, z, prev) {
  if (t !== 72) return 0;
  if (x < -1.66 && z >= 0.96 && z <= 4.88 && !(prev < 3 && z > 4.86))
    return 3.3 * clamp((z - 1) / 3.86, 0, 1);
  return prev > 3 ? 3.3 : 0;
}
function frame() {
  if (app.classList.contains("failure")) {
    const i =
      progress < 0.21
        ? 0
        : progress < 0.37
          ? 1
          : progress < 0.44
            ? 2
            : progress < 0.49
              ? 3
              : progress < 0.59
                ? 4
                : progress < 0.715
                  ? 5
                  : 0;
    if (pos !== i) still(i);
    return;
  }
  if (!house || !story || !route.length) return;
  const poses = [
    [0, 0],
    [0.06, 0.4],
    [0.13, 3.2],
    [0.22, 7.1],
    [0.25, 9],
    [0.32, 9],
    [0.332, 11],
    [0.354, 15.4],
    [0.365, 15.7],
    [0.386, 19.5],
    [0.409, 24.6],
    [0.421, 25],
    [0.458, 32],
    [0.47, 34],
    [0.53, 49],
    [0.575, 50],
    [0.645, 56],
    [0.714, 56.15],
    [0.735, 59.408],
    [1, 59.408],
  ];
  const j = poses.findIndex((v) => v[0] >= progress);
  const [a, x] = poses[max(0, j - 1)],
    [b, y] = poses[max(0, j)];
  camera = pathAt(x + (y - x) * (b === a ? 0 : (progress - a) / (b - a)));
  if (progress >= 0.715) camera = spot(0);
  if (progress < 0.13 || progress >= 0.715) {
    const wide = innerWidth / innerHeight > 1.12;
    camera.a -= wide
      ? (progress >= 0.715
          ? ease(clamp((progress - 0.8) / 0.155, 0, 1))
          : 1 - ease(clamp(progress / 0.13, 0, 1))) * 0.245
      : 0;
  }
  if (sitting) {
    camera = at(2.393, 1.499, -1.734, -0.103);
    camera.y = 1.196;
  }
  opening = doorTarget();
  slide = slideTarget();
  dirty = true;
}
addEventListener("message", ({ source, origin, data }) => {
  if (source !== parent || origin !== location.origin || !data) return;
  const { action, value } = data;
  if (action === "status") {
    if (model) notify("ready");
    else if (app.classList.contains("failure")) notify("error");
    return;
  }
  if (!offer) return;
  if (action === "progress" && Number.isFinite(value)) {
    if (story && !started && value > 0.12 && value < 0.66 && model) {
      started = true;
      notify("start", { mode: "story" });
    }
    if (Math.abs(progress - value) > 0.00001) sitting = false;
    progress = clamp(value, 0, 1);
    frame();
  } else if (action === "seat") {
    sitting = !!value;
    frame();
  } else if (action === "window") {
    if (windowOpen !== value) $("#window").click();
  } else if (action === "time" && [0, 1, 2, 3].includes(value))
    document.querySelector('[data-time="' + value + '"]').click();
  else if (action === "lights") {
    if (lights !== value) $("#lights").click();
  } else if (action === "story") {
    if (modal.open) modal.close();
    if (audible) $("#sound").click();
    toggleSettings(false);
    end();
    story = true;
    document.body.classList.add("story");
    frame();
    notify("settings", { day, lights, windowOpen });
  } else if (["enter", "tour", "plan", "free", "balcony"].includes(action)) {
    story = false;
    document.body.classList.remove("story");
    if (action === "balcony") jump(6);
    else if (action === "plan") {
      live = true;
      sync();
      panel("map");
    } else start(action);
  }
});
if (offer) document.querySelector('[data-time="3"]').click();
setType(t);
place(0);
sync();
requestAnimationFrame(loop);
start("preview");
