// Procedural modelling, lighting capture and export toolkit for the 2026
// WUUS house collection. Geometry conventions match the existing tours:
// +z runs from the street into the house, +x is to the right when facing it.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import {
  Vector3 as V,
  Euler,
  Quaternion,
  BoxGeometry,
  SphereGeometry,
  CylinderGeometry,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import sharp from "sharp";

export { V, Euler, Quaternion, BoxGeometry, SphereGeometry, CylinderGeometry, TorusGeometry };

export const S = {
  vs: [],
  ids: [],
  shadow: [],
  charts: [],
  lamps: [],
  blocks: [],
  density: 27,
  lighting: 0,
  cast: true,
  isDoor: false,
  H: 3.02,
  seed: 13,
  xf: [{ x: 0, z: 0, a: 0 }],
  areaMin: 0.022,
  minDim: 0.05,
};

const { abs, sin, cos, PI, sqrt, max, min, pow, hypot, atan2 } = Math;
const rad = (deg) => (deg * PI) / 180;
export const rnd = () => {
  S.seed = (Math.imul(S.seed, 1664525) + 1013904223) >>> 0;
  return S.seed / 4294967296;
};
export const pick = (a) => a[Math.floor(rnd() * a.length)];
export const setSeed = (n) => (S.seed = n);

export function initScene({ H = 3.02, density = 27, seed = 13, areaMin = 0.022, minDim = 0.05 } = {}) {
  S.vs = [];
  S.portals = [];
  S.ids = [];
  S.shadow = [];
  S.charts = [];
  S.lamps = [];
  S.blocks = [];
  S.density = density;
  S.lighting = 0;
  S.cast = true;
  S.isDoor = false;
  S.H = H;
  S.seed = seed;
  S.xf = [{ x: 0, z: 0, a: 0 }];
  S.areaMin = areaMin;
  S.minDim = minDim;
}

// ---------------------------------------------------------------------------
// Materials. Layers 0..20 are the original atlas-koleksi.webp; 21 is the sky
// dome; 22..25 use the shared detail atlas; 26..34 use the shared garden atlas.
const parseHex = (col) => {
  if (Array.isArray(col)) return col;
  const c = parseInt(col.replace("#", ""), 16);
  return [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((t) => t / 255);
};
export function mat(tile, col = "ffffff", s = 1, rot = false) {
  return { tile, rgb: parseHex(col), s, rot };
}
export const flat = (c) => mat(15, c);

export const M = {
  plaster: mat(0, "fffaf2", 1.5),
  warm: mat(0, "f8eedf", 1.4),
  clayWall: mat(0, "e8cdb5", 1.3),
  lining: mat(0, "f2e8da", 1.6),
  exteriorWhite: mat(0, "f4efe7", 1.2),
  exteriorSand: mat(0, "d8c4aa", 1.2),
  concrete: mat(14, "cbc0b3", 1.2),
  concreteDark: mat(14, "77736c", 1.2),
  cement: mat(3, "ded4c8", 1.15),
  cementWall: mat(3, "e8e0d4", 1.5),
  cementDark: mat(3, "aaa298", 1.3),
  oak: mat(1, "f1ddc6", 1.65),
  oakLight: mat(1, "fff0de", 1.8),
  oakDark: mat(1, "d1ac88", 1.5),
  teak: mat(2, "e2c3a2", 1.34),
  teakLight: mat(2, "f6dcbd", 1.5),
  walnut: mat(2, "b38b6b", 1.1),
  rosewood: mat(2, "976452", 1.2),
  terrazzo: mat(4, "ffffff", 1.1),
  terrazzoWarm: mat(4, "fff4e2", 1.2),
  terracottaFloor: mat(5, "fff3e8", 1.05),
  terracottaWall: mat(5, "f7d7bf", 1.3),
  travertine: mat(6, "fff8ed", 1.1),
  limestone: mat(6, "eee2cf", 1.4),
  rattan: mat(7, "fff0d8", 0.27),
  rattanDark: mat(7, "d4ac7a", 0.27),
  patternedTile: mat(8, "ffffff", 0.62),
  linen: mat(9, "fff8ec", 0.56),
  linenWhite: mat(9, "ffffff", 0.5),
  linenSand: mat(9, "e4cfad", 0.55),
  linenSage: mat(9, "aebba0", 0.55),
  linenTerracotta: mat(9, "c78062", 0.55),
  linenBlue: mat(9, "78919a", 0.56),
  linenCharcoal: mat(9, "6a6a66", 0.6),
  bamboo: mat(10, "fff4dd", 0.9),
  bambooDark: mat(10, "bd976a", 0.9),
  marble: mat(11, "ffffff", 1.15),
  marbleWarm: mat(11, "fff3dd", 1.1),
  sageTile: mat(12, "ffffff", 0.9),
  sageTileDeep: mat(12, "9eafa8", 0.9),
  whiteTile: mat(12, "ecebe3", 0.9),
  paving: mat(13, "fff9ed", 1.25),
  pavingWarm: mat(13, "e9dac1", 1.35),
  asphalt: mat(14, "88888a", 0.78),
  roadLine: flat("dad4bd"),
  grass: mat(15, "8d9c77"),
  soil: flat("6a5847"),
  white: flat("fffdf8"),
  warmWhite: flat("f5ebd9"),
  ink: flat("202426"),
  black: flat("242425"),
  charcoal: flat("34383a"),
  slate: flat("596367"),
  bronze: flat("9a744d"),
  brass: flat("c79c61"),
  gold: flat("c69a5d"),
  steel: flat("939a9b"),
  chrome: flat("c6ccca"),
  glowWarm: flat("ffe4b5"),
  glowWhite: flat("fff6df"),
  sage: flat("7c927d"),
  sageDeep: flat("536b5c"),
  olive: flat("7b805a"),
  moss: flat("647458"),
  terracotta: flat("b86b4d"),
  terracottaDeep: flat("8b4c3c"),
  sun: flat("d79443"),
  cream: flat("ede0c9"),
  sand: flat("d2bb9c"),
  water: mat(23, "e9f5f3", 0.72),
  roofClay: mat(22, "e9e5dd", 1.15),
  roofClayWarm: mat(22, "d7b59a", 1.15),
  roofMetal: mat(20, "ffffff", 1.4),
  roofDark: mat(20, "d0d0d0", 1.3),
  curtain: mat(24, "ffffff", 1),
  ikat: mat(25, "ffffff", 1),
  artSun: mat(16, "ffffff", 1),
  artTropical: mat(17, "ffffff", 1),
  artHills: mat(18, "ffffff", 1),
  artForms: mat(19, "ffffff", 1),
};

// ---------------------------------------------------------------------------
// Transform stack. Every high-level primitive below is group-aware; raw
// functions only write final world-space data.
const xf = () => S.xf[S.xf.length - 1];
export function withGroup(x, z, a, fn) {
  const p = xf();
  const nx = p.x + x * cos(p.a) + z * sin(p.a);
  const nz = p.z - x * sin(p.a) + z * cos(p.a);
  S.xf.push({ x: nx, z: nz, a: p.a + a });
  try {
    return fn();
  } finally {
    S.xf.pop();
  }
}
const wpos = (x, z, p = xf()) => [p.x + x * cos(p.a) + z * sin(p.a), p.z - x * sin(p.a) + z * cos(p.a)];
const wvec = (v, a) => new V(v.x * cos(a) + v.z * sin(a), v.y, -v.x * sin(a) + v.z * cos(a));

// ---------------------------------------------------------------------------
// Mesh construction
export function vertex(p, n, u, v, m, chart) {
  const i = S.vs.length;
  S.vs.push({
    p,
    n,
    u: (m.rot ? v : u) / m.s,
    v: (m.rot ? u : v) / m.s,
    m,
    chart,
    lu: 0,
    lv: 0,
    lit: S.lighting,
  });
  return i;
}
export function tri(a, b, c) {
  S.ids.push(a, b, c);
  if (S.cast && !S.isDoor) S.shadow.push(a, b, c);
}

function faceRaw(p, d, e, m, scale = S.density, flip = 1) {
  const w = d.length(), h = e.length();
  if (w * h < 0.0000001 || w < 0.00001 || h < 0.00001) return;
  const n = d.clone().cross(e).normalize().multiplyScalar(flip);
  let ch = null;
  if (scale > 0 && w * h > S.areaMin && min(w, h) > S.minDim) {
    ch = {
      i: S.vs.length,
      p: p.clone(),
      d: d.clone(),
      e: e.clone(),
      n,
      w: Math.ceil(w * scale) + 1,
      h: Math.ceil(h * scale) + 1,
      lit: S.lighting,
    };
    S.charts.push(ch);
  }
  const i = S.vs.length;
  let u0 = rnd() * 0.75, v0 = rnd() * 0.75;
  if (m.tile >= 17) u0 = v0 = 0;
  for (let b = 0; b < 2; b++)
    for (let a = 0; a < 2; a++)
      vertex(p.clone().addScaledVector(d, a).addScaledVector(e, b), n, u0 + w * a, v0 + h * b, m, ch);
  tri(i, i + 1, i + 2);
  tri(i + 1, i + 3, i + 2);
}
export function face(p, d, e, m, scale = S.density, flip = 1) {
  const p0 = xf();
  const origin = wvec(p, p0.a).add(new V(p0.x, 0, p0.z));
  faceRaw(origin, wvec(d, p0.a), wvec(e, p0.a), m, scale, flip);
}
function boxRaw(x, y, z, w, h, d, m = M.plaster, ry = 0, rx = 0, rz = 0, scale = S.density) {
  if (min(w, h, d) < 0.0001) return;
  const center = new V(x, y, z);
  const rot = new Euler(rx, ry, rz, "YXZ");
  function side(u, v, k) {
    const origin = center
      .clone()
      .add(k.clone().applyEuler(rot))
      .addScaledVector(u.clone().applyEuler(rot), -0.5)
      .addScaledVector(v.clone().applyEuler(rot), -0.5);
    faceRaw(origin, u.clone().applyEuler(rot), v.clone().applyEuler(rot), m, scale);
  }
  for (const t of [-1, 1]) {
    side(new V(w * t, 0, 0), new V(0, h, 0), new V(0, 0, (t * d) / 2));
    side(new V(0, 0, -d * t), new V(0, h, 0), new V((w * t) / 2, 0, 0));
    side(new V(w, 0, 0), new V(0, 0, -d * t), new V(0, (t * h) / 2, 0));
  }
}
export function box(x, y, z, w, h, d, m = M.plaster, ry = 0, rx = 0, rz = 0, scale = S.density) {
  if (min(w, h, d) < 0.0001) return;
  const p = xf();
  const [wx, wz] = wpos(x, z, p);
  boxRaw(wx, y, wz, w, h, d, m, ry + p.a, rx, rz, scale);
}
export function mesh(g, x, y, z, m, ry = 0, rx = 0, rz = 0, warp = null, q = null) {
  const { position: P, normal: N, uv: U } = g.attributes;
  const base = S.vs.length;
  const r = new Euler(rx, ry, rz, "YXZ");
  const p = xf();
  for (let i = 0; i < P.count; i++) {
    const pos = new V().fromBufferAttribute(P, i);
    const nor = new V().fromBufferAttribute(N, i);
    if (warp) warp(pos, nor);
    if (q) {
      pos.applyQuaternion(q);
      nor.applyQuaternion(q);
    } else {
      pos.applyEuler(r);
      nor.applyEuler(r);
    }
    pos.x += x;
    pos.y += y;
    pos.z += z;
    const [wx, wz] = wpos(pos.x, pos.z, p);
    pos.x = wx;
    pos.z = wz;
    nor.copy(wvec(nor, p.a)).normalize();
    let u = U.getX(i), v = U.getY(i);
    if (m.tile < 16) {
      u = pos.x + pos.z * 0.55;
      v = pos.y + pos.z * 0.72;
    }
    vertex(pos, nor, u, v, m, null);
  }
  const count = g.index ? g.index.count : P.count;
  for (let j = 0; j < count; j += 3) {
    if (g.index) tri(base + g.index.getX(j), base + g.index.getX(j + 1), base + g.index.getX(j + 2));
    else tri(base + j, base + j + 1, base + j + 2);
  }
}
export function soft(x, y, z, w, h, d, m, r = 0.035, ry = 0, rx = 0, rz = 0, warp = null) {
  mesh(new RoundedBoxGeometry(w, h, d, r > 0.055 ? 2 : 1, r), x, y, z, m, ry, rx, rz, warp);
}
export function ball(x, y, z, w, h, d, m, a = 0, b = 0, c = 0, N = 10) {
  mesh(new SphereGeometry(1, N, Math.ceil(N * 0.7)).scale(w, h, d), x, y, z, m, a, b, c);
}
export function cyl(x, y, z, r, h, m, top = r, N = 16, rx = 0, rz = 0) {
  mesh(new CylinderGeometry(top, r, h, N), x, y, z, m, 0, rx, rz);
}
export function torus(x, y, z, R, tube, m, rx = PI / 2, ry = 0, rz = 0, N = 20) {
  mesh(new TorusGeometry(R, tube, 7, N), x, y, z, m, ry, rx, rz);
}
export function bar(x, y, z, X, Y, Z, r, m, t = r, N = 7) {
  const a = new V(x, y, z), b = new V(X, Y, Z);
  const l = a.distanceTo(b);
  if (l < 0.0001) return;
  const q = new Quaternion().setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize());
  mesh(new CylinderGeometry(t, r, l, N, 1, true), (x + X) / 2, (y + Y) / 2, (z + Z) / 2, m, 0, 0, 0, null, q);
}

// ---------------------------------------------------------------------------
// Collision and helpers
export function block(x, z, w, d) {
  const p = xf();
  const pts = [
    [x - w / 2, z - d / 2], [x + w / 2, z - d / 2],
    [x - w / 2, z + d / 2], [x + w / 2, z + d / 2],
  ].map(([lx, lz]) => wpos(lx, lz, p));
  const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[1]);
  S.blocks.push([min(...xs), min(...zs), max(...xs), max(...zs)].map((n) => +n.toFixed(4)));
}
export function takeBlocks() {
  return S.blocks.splice(0);
}
export function glow(fn) {
  const o = S.lighting, c = S.cast;
  S.lighting = 4;
  S.cast = false;
  try {
    fn();
  } finally {
    S.lighting = o;
    S.cast = c;
  }
}
export function noShadow(fn) {
  const c = S.cast;
  S.cast = false;
  try {
    fn();
  } finally {
    S.cast = c;
  }
}
export function lamp(x, y, z, p = 1.4, r = 0.36, mode = 1, col = [1, 0.81, 0.6]) {
  const [wx, wz] = wpos(x, z, xf());
  S.lamps.push(wx, y, wz, ...col, p, r, mode);
}
export function spot(x, z, p = 1.35, y = S.H) {
  cyl(x, y - 0.012, z, 0.076, 0.018, M.white);
  glow(() => cyl(x, y - 0.024, z, 0.058, 0.008, M.glowWarm));
  lamp(x, y - 0.085, z, p, 0.34, 1);
}
export function fillLamp(x, y, z, p = 1, r = 1.3) {
  lamp(x, y, z, p, r, 0, [0.85, 0.92, 1.05]);
}
export function pendant(x, y, z, drop, shadeMat = M.rattan, power = 0.85, radius = 0.2) {
  bar(x, y, z, x, y - drop, z, 0.006, M.black);
  const top = y - drop, r = radius, base = top - 1.12 * r;
  cyl(x, top, z, 0.034, 0.064, M.brass, 0.034, 12);
  for (let i = 0; i < 26; i++) {
    const a = i * Math.PI / 13, dx = Math.cos(a) * r, dz = Math.sin(a) * r;
    bar(x + dx * 0.45, top, z + dz * 0.45, x + dx, base, z + dz, 0.005, shadeMat, 0.005, 5);
  }
  for (const t of [0, 0.91, 1])
    torus(x, top - 1.12 * r * t, z, r * (0.45 + 0.55 * t), 0.007, M.teak, Math.PI / 2, 0, 0, 26);
  cyl(x, top, z, r * 0.46, 0.02, shadeMat, r * 0.46, 26);
  glow(() => ball(x, top - 0.51 * r, z, 0.056, 0.094, 0.056, M.glowWarm, 0, 0, 0, 14));
  lamp(x, y - drop - 0.14, z, power, radius * 0.95, 1);
  return y - drop - 0.1;
}
export function wallSconce(x, y, z, dir = "z-", warm = true) {
  if (dir === "z-") {
    box(x, y, z, 0.16, 0.12, 0.035, M.brass);
    glow(() => ball(x, y, z - 0.055, 0.058, 0.085, 0.058, warm ? M.glowWarm : M.glowWhite, 0, 0, 0, 12));
  } else if (dir === "z+") {
    box(x, y, z, 0.16, 0.12, 0.035, M.brass);
    glow(() => ball(x, y, z + 0.055, 0.058, 0.085, 0.058, warm ? M.glowWarm : M.glowWhite, 0, 0, 0, 12));
  } else if (dir === "x-") {
    box(x, y, z, 0.035, 0.12, 0.16, M.brass);
    glow(() => ball(x - 0.055, y, z, 0.058, 0.085, 0.058, warm ? M.glowWarm : M.glowWhite, 0, 0, 0, 12));
  } else {
    box(x, y, z, 0.035, 0.12, 0.16, M.brass);
    glow(() => ball(x + 0.055, y, z, 0.058, 0.085, 0.058, warm ? M.glowWarm : M.glowWhite, 0, 0, 0, 12));
  }
  lamp(x, y + 0.03, z, 0.52, 0.24, 1);
}

// ---------------------------------------------------------------------------
// Architecture
export function floorFinish(x0, x1, z0, z1, y, m, uvScale = S.density) {
  faceRaw(new V(x0, y, z1), new V(x1 - x0, 0, 0), new V(0, 0, z0 - z1), m, uvScale, 1);
}
export function slab(x0, x1, z0, z1, y, m = M.plaster, thick = 0.16, top = null) {
  box((x0 + x1) / 2, y - thick / 2, (z0 + z1) / 2, x1 - x0, thick, z1 - z0, m, 0, 0, 0, 0);
  if (top) floorFinish(x0, x1, z0, z1, y + 0.002, top, 0);
}
export function solid(x, z, w, d, m = M.plaster, h = S.H, y = 0, blockIt = true) {
  box(x, y + h / 2, z, w, h, d, m);
  if (blockIt && y < 1.6) block(x, z, w, d);
}
export function wall(a, b, z, m = M.plaster, h = S.H, y = 0, t = 0.12) {
  solid((a + b) / 2, z, b - a, t, m, h, y);
}
export function partition(x, a, b, m = M.plaster, h = S.H, y = 0, t = 0.12) {
  solid(x, (a + b) / 2, t, b - a, m, h, y);
}
function wallPiece(axis, at, a, b, y0, y1, thick, m, blk, scale = S.density) {
  if (b - a < 0.002 || y1 - y0 < 0.002) return;
  const y = (y0 + y1) / 2, h = y1 - y0, c = (a + b) / 2;
  if (axis === "z") {
    box(c, y, at, b - a, h, thick, m, 0, 0, 0, scale);
    if (blk) block(c, at, b - a, thick);
  } else {
    box(at, y, c, thick, h, b - a, m, 0, 0, 0, scale);
    if (blk) block(at, c, thick, b - a);
  }
}
function wallBox(axis, at, center, span, y, h, depth, m) {
  if (axis === "z") box(center, y, at, span, h, depth, m);
  else box(at, y, center, depth, h, span, m);
}

// wallRun: builds a wall with genuine openings, frames, sills and collision.
// axis "z": wall runs along x at z=at. axis "x": runs along z at x=at.
export function wallRun(axis, at, from, to, opts = {}) {
  const {
    y0 = 0, y1 = S.H, thick = 0.12, m = M.plaster,
    openings = [], blockIt = true, frameMat = null,
  } = opts;
  const ops = [...openings].sort((a, b) => a.a - b.a);
  let cursor = from;
  for (const op of ops) {
    const a = max(from, op.a), b = min(to, op.b);
    if (b <= a) continue;
    wallPiece(axis, at, cursor, a, y0, y1, thick, m, blockIt);
    const oy0 = op.y0 ?? 0, oy1 = op.y1 ?? y1 - y0;
    const kind = op.kind || "window";
    if (kind === "pass" || kind === "open") {
      // clean opening
    } else {
      if (oy0 > 0.02) wallPiece(axis, at, a, b, y0, y0 + oy0, thick, m, false);
      if (y0 + oy1 < y1 - 0.01) wallPiece(axis, at, a, b, y0 + oy1, y1, thick, m, false);
    }
    if (blockIt) {
      if (kind === "pass" || kind === "open") {
        // no wall below; nothing blocks the passage
      }
      if (kind !== "pass" && kind !== "open" && oy0 > 0.3) {
        if (axis === "z") block((a + b) / 2, at, b - a, thick);
        else block(at, (a + b) / 2, thick, b - a);
      }
    }
    if (!["pass", "open"].includes(kind)) {
      const fm = frameMat || op.frameMat || (kind === "door" && op.style === "timber" ? M.teak : M.black);
      const fw = op.fw ?? 0.045;
      const depth = thick + 0.036;
      const ay0 = y0 + oy0, ay1 = y0 + oy1;
      S.portals.push({axis,at,a,b,y0:ay0,y1:ay1,kind});
      // jambs and head
      wallBox(axis, at, a + fw / 2, fw, (ay0 + ay1) / 2, ay1 - ay0, depth, fm);
      wallBox(axis, at, b - fw / 2, fw, (ay0 + ay1) / 2, ay1 - ay0, depth, fm);
      wallBox(axis, at, (a + b) / 2, b - a, ay1 - fw / 2, fw, depth, fm);
      if (oy0 > 0.015) wallBox(axis, at, (a + b) / 2, b - a, ay0 + fw / 2, fw, depth, fm);
      if (kind === "window") {
        const panes = op.panes ?? (b - a > 1.65 ? 3 : 2);
        for (let i = 1; i < panes; i++)
          wallBox(axis, at, a + ((b - a) * i) / panes, 0.032, (ay0 + ay1) / 2, ay1 - ay0 - fw, depth - 0.008, fm);
        if (op.transom) {
          const ty = ay0 + (ay1 - ay0) * op.transom;
          wallBox(axis, at, (a + b) / 2, b - a, ty, 0.034, depth - 0.006, fm);
        }
        if (op.sill !== false) {
          const sm = op.sillMat || M.travertine;
          wallBox(axis, at, (a + b) / 2, b - a + 0.09, ay0 - 0.022, 0.045, thick + 0.14, sm);
        }
        if (op.curtain) {
          const cside = op.curtainSide ?? -1;
          curtain(axis, at + cside * (thick / 2 + 0.075), a, b, ay0, ay1, cside, op.curtainMat || M.curtain, op.curtainAmount ?? 0.22);
        }
      } else if (kind === "slider") {
        const panels = op.panels ?? 3;
        for (let i = 1; i < panels; i++)
          wallBox(axis, at, a + ((b - a) * i) / panels, 0.038, (ay0 + ay1) / 2, ay1 - ay0 - fw, depth + 0.006, fm);
        wallBox(axis, at, (a + b) / 2, b - a + 0.12, ay1 + 0.002, 0.034, depth + 0.05, fm);
        // slim pull handles on the two centre leaves
        for (const t of [0.47, 0.53]) {
          wallBox(axis, at + (t < 0.5 ? -0.035 : 0.035), a + (b - a) * t, 0.018, ay0 + 1.06, 0.3, depth + 0.055, M.brass);
        }
        if (op.curtain) {
          const cside = op.curtainSide ?? -1;
          curtain(axis, at + cside * (thick / 2 + 0.08), a, b, ay0, ay1, cside, op.curtainMat || M.curtain, 0.17);
        }
      } else if (kind === "door") {
        // architrave + threshold. Door leaf is modelled separately, generally open.
        const trim = op.trimMat || fm;
        wallBox(axis, at, a - 0.035, 0.05, (ay0 + ay1) / 2 + 0.02, ay1 - ay0 + 0.07, thick + 0.085, trim);
        wallBox(axis, at, b + 0.035, 0.05, (ay0 + ay1) / 2 + 0.02, ay1 - ay0 + 0.07, thick + 0.085, trim);
        wallBox(axis, at, (a + b) / 2, b - a + 0.14, ay1 + 0.035, 0.06, thick + 0.085, trim);
        if (op.threshold !== false) wallBox(axis, at, (a + b) / 2, b - a, ay0 + 0.012, 0.026, thick + 0.05, op.thresholdMat || M.travertine);
        if (op.transom) wallBox(axis, at, (a + b) / 2, b - a, ay0 + (ay1 - ay0) * 0.78, 0.05, depth, fm);
      }
      if (op.handle) {
        const hx = op.handle;
        wallBox(axis, at + 0.095, a + (b - a) * hx, 0.027, ay0 + 1.04, 0.25, 0.03, M.brass);
      }
    }
    cursor = b;
  }
  wallPiece(axis, at, cursor, to, y0, y1, thick, m, blockIt);
}

// Sheer curtain, folded. Layer 24 maps to the third detail tile.
export function curtain(axis, at, a, b, y0, y1, side = -1, m = M.curtain, amount = 0.24, folds = 18) {
  const w = b - a;
  const fullFrom = a + w * (1 - amount) * (side < 0 ? 1 : 0);
  const fullTo = side < 0 ? b : a + w * amount;
  const n = folds;
  const base = S.vs.length;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const along = fullFrom + (fullTo - fullFrom) * u;
    const amp = 0.036;
    const dep = at + side * (0.025 + amp * Math.sin(u * PI * 2 * 5) + amp * 0.4 * Math.sin(u * PI * 2 * 11));
    for (let j = 0; j <= 2; j++) {
      const y = y0 + (y1 - y0) * (j / 2);
      const p = axis === "z" ? new V(along, y, dep) : new V(dep, y, along);
      const nrm = axis === "z" ? new V(0, 0, side) : new V(side, 0, 0);
      vertex(p, nrm, u, j / 2, m, null);
    }
    if (i) {
      tri(base + (i - 1) * 3, base + (i - 1) * 3 + 1, base + i * 3);
      tri(base + (i - 1) * 3 + 1, base + i * 3 + 1, base + i * 3);
      tri(base + (i - 1) * 3 + 1, base + (i - 1) * 3 + 2, base + i * 3 + 1);
      tri(base + (i - 1) * 3 + 2, base + i * 3 + 2, base + i * 3 + 1);
    }
  }
}

// Pitched clay-tile roof. The ceiling is closed separately below the roof.
export function gableRoof({
  x0, x1, z0, z1, eaveY, ridgeY, axis = "z", overhang = 0.38,
  m = M.roofClay, gableMat = M.exteriorWhite, thickness = 0.12, ridgeMat = M.charcoal,
  gableEnds = [true, true], gableBaseY = null,
}) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (axis === "z") {
    const half = (x1 - x0) / 2 + overhang;
    const rise = ridgeY - eaveY;
    const len = hypot(half, rise);
    const ang = atan2(rise, half);
    const zc = cz, depth = z1 - z0 + overhang * 2;
    // left plane, rising towards the ridge
    box(cx - half / 2, ridgeY - rise / 2 + thickness, zc, len, thickness, depth, m, 0, 0, ang);
    box(cx + half / 2, ridgeY - rise / 2 + thickness, zc, len, thickness, depth, m, 0, 0, -ang);
    box(cx, ridgeY + thickness + 0.035, zc, 0.16, 0.075, depth + 0.04, ridgeMat);
    for (const [z, on] of [[z0, gableEnds[0]], [z1, gableEnds[1]]]) {
      if (!on) continue;
      const baseY = gableBaseY ?? (eaveY + (rise * overhang) / half);
      triFace(
        [new V(x0 - 0.02, baseY, z), new V(x1 + 0.02, baseY, z), new V(cx, ridgeY, z)],
        new V(0, 0, z === z0 ? -1 : 1),
        gableMat, 0,
      );
    }
    // eaves boards
    box(cx - half + 0.05, eaveY + 0.01, zc, 0.07, 0.17, depth, gableMat);
    box(cx + half - 0.05, eaveY + 0.01, zc, 0.07, 0.17, depth, gableMat);
  } else {
    const half = (z1 - z0) / 2 + overhang;
    const rise = ridgeY - eaveY;
    const len = hypot(half, rise);
    const ang = atan2(rise, half);
    const depth = x1 - x0 + overhang * 2;
    box(cx, ridgeY - rise / 2 + thickness, cz - half / 2, depth, thickness, len, m, 0, -ang, 0);
    box(cx, ridgeY - rise / 2 + thickness, cz + half / 2, depth, thickness, len, m, 0, ang, 0);
    box(cx, ridgeY + thickness + 0.035, cz, depth + 0.04, 0.075, 0.16, ridgeMat);
    for (const [x, on] of [[x0, gableEnds[0]], [x1, gableEnds[1]]]) {
      if (!on) continue;
      const baseY = gableBaseY ?? (eaveY + (rise * overhang) / half);
      triFace(
        [new V(x, baseY, z0 - 0.02), new V(x, baseY, z1 + 0.02), new V(x, ridgeY, cz)],
        new V(x === x0 ? -1 : 1, 0, 0),
        gableMat, 0,
      );
    }
  }
}
export function triFace(points, n, m, lit = S.lighting) {
  const a = [], b = [], c = [];
  points[0].toArray(a);
  points[1].toArray(b);
  points[2].toArray(c);
  const uv = points.map((p) => [p.x + p.z * 0.37, p.y + p.z * 0.23]);
  const base = S.vs.length;
  for (let i = 0; i < 3; i++) {
    S.vs.push({
      p: points[i].clone(), n: n.clone().normalize(), u: uv[i][0] / m.s, v: uv[i][1] / m.s,
      m, chart: null, lu: 0, lv: 0, lit,
    });
  }
  tri(base, base + 1, base + 2);
}
export function flatRoof({ x0, x1, z0, z1, y, m = M.roofMetal, slabMat = M.plaster, thickness = 0.2, parapet = 0.32, inside = true }) {
  // roof surface (top) and structural slab underside
  box((x0 + x1) / 2, y + thickness / 2, (z0 + z1) / 2, x1 - x0, thickness, z1 - z0, slabMat, 0, 0, 0, 0);
  if (!inside) floorFinish(x0, x1, z0, z1, y + thickness + 0.004, m, 12);
  if (parapet > 0) {
    const e = 0.13, h = parapet, yy = y + thickness + h / 2;
    box(x0 + e / 2, yy, (z0 + z1) / 2, e, h, z1 - z0, slabMat);
    box(x1 - e / 2, yy, (z0 + z1) / 2, e, h, z1 - z0, slabMat);
    box((x0 + x1) / 2, yy, z0 + e / 2, x1 - x0 - 2 * e, h, e, slabMat);
    box((x0 + x1) / 2, yy, z1 - e / 2, x1 - x0 - 2 * e, h, e, slabMat);
    // metal capping
    box(x0 + e / 2, yy + h / 2 + 0.025, (z0 + z1) / 2, e + 0.05, 0.045, z1 - z0 + 0.05, m);
    box(x1 - e / 2, yy + h / 2 + 0.025, (z0 + z1) / 2, e + 0.05, 0.045, z1 - z0 + 0.05, m);
    box((x0 + x1) / 2, yy + h / 2 + 0.025, z0 + e / 2, x1 - x0, 0.045, e + 0.05, m);
    box((x0 + x1) / 2, yy + h / 2 + 0.025, z1 - e / 2, x1 - x0, 0.045, e + 0.05, m);
  }
  return { x0: x0 + 0.14, x1: x1 - 0.14, z0: z0 + 0.14, z1: z1 - 0.14, y: y + thickness + 0.008 };
}

// Straight stair flight. Local +z is the climbing direction; a = 0 -> +z.
export function stairFlight({
  x, z, a = 0, y = 0, width = 0.95, run = 3.2, rise = 3.02, steps = 16,
  railSide = -1, mat = M.oak, riser = null, blockIt = true, open = false,
}) {
  withGroup(x, z, a, () => {
    const going = run / steps;
    for (let i = 0; i < steps; i++) {
      const top = y + ((i + 1) * rise) / steps;
      const zc = (i + 0.5) * going;
      if (open) {
        box(0, top - 0.04, zc, width, 0.075, going + 0.03, mat);
        box(0, top - 0.065, zc + going - 0.03, width, 0.045, 0.025, riser || mat);
      } else {
        box(0, y + ((i + 0.5) * rise) / steps / 2, zc, width, top - y, going + 0.012, riser || mat);
        box(0, top + 0.005, zc - 0.006, width + 0.035, 0.036, going + 0.022, mat);
      }
    }
    // two stringers or a central spine
    const L = hypot(run, rise), ang = atan2(rise, run);
    if (open) {
      box(0, y + rise / 2 - 0.02, run / 2, width * 0.28, 0.22, L, M.ink, 0, -ang, 0);
    } else {
      for (const s of [-1, 1])
        box(s * (width / 2 + 0.035), y + rise / 2 - 0.07, run / 2, 0.06, 0.26, L + 0.05, M.teak, 0, -ang, 0);
    }
    if (railSide) {
      const rx = railSide * (width / 2 - 0.025);
      for (let k = 0; k <= 4; k++) {
        const t = k / 4;
        const pz = t * run, py = y + t * rise;
        box(rx, py + 0.49, pz, 0.036, 0.96, 0.036, M.black);
      }
      bar(rx, y + 0.95, 0, rx, y + rise + 0.95, run, 0.028, M.teak);
      bar(rx, y + 0.52, 0, rx, y + rise + 0.52, run, 0.012, M.black);
    }
    if (blockIt) {
      block(0, run / 2, width + 0.16, run + 0.18);
      if (open) block(0, run / 2, 0.34, run + 0.12);
    }
  });
}

// Vertical timber / metal fins on a facade plane.
export function fins(axis, at, a, b, y0, y1, count, m = M.teak, w = 0.055, depth = 0.13, angle = 0) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const p = a + (b - a) * t;
    if (axis === "z") {
      box(p, (y0 + y1) / 2, at, w, y1 - y0, depth, m, angle);
    } else {
      box(at, (y0 + y1) / 2, p, depth, y1 - y0, w, m, angle);
    }
  }
}

// Breeze-block / roster screen: openwork concrete grid with diagonal motifs.
export function breezeScreen(axis, at, a, b, y0, y1, cols, rows, m = M.exteriorWhite, t = 0.11) {
  const dx = (b - a) / cols, dy = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = a + (c + 0.5) * dx, cy = y0 + (r + 0.5) * dy;
      const add = (x, y, along, across, rx = 0, rz = 0) => {
        if (axis === "z") box(x, y, at, along, across, t, m, 0, rx, rz);
        else box(at, y, x, t, across, along, m, 0, rz, rx);
      };
      add(cx, y0 + r * dy + 0.035, dx, 0.07);
      add(cx, y0 + (r + 1) * dy - 0.035, dx, 0.07);
      add(a + c * dx + 0.035, cy, 0.07, dy);
      add(a + (c + 1) * dx - 0.035, cy, 0.07, dy);
      // diagonal cross inside each cell
      const diag = hypot(dx, dy) * 0.8;
      const ang = atan2(dy, dx);
      if (axis === "z") {
        box(cx, cy, at, diag, 0.035, t, m, 0, 0, ang);
        box(cx, cy, at, diag, 0.035, t, m, 0, 0, -ang);
      } else {
        box(at, cy, cx, t, 0.035, diag, m, 0, ang, 0);
        box(at, cy, cx, t, 0.035, diag, m, 0, -ang, 0);
      }
    }
  }
}

// Framed art. dir is the direction the picture faces.
export function artwork(x, y, z, w, h, dir, layerMat, frameMat = M.walnut, frame = 0.045) {
  const pad = 0.035;
  if (dir === "z-" || dir === "z+") {
    const s = dir === "z-" ? -1 : 1;
    withGroup(x, z, 0, () => {
      box(0, y, s * 0.012, w + frame * 2, h + frame * 2, 0.035, frameMat);
      box(0, y, s * 0.033, w, h, 0.012, M.white);
      const startV = S.vs.length;
      patch(
        new V(-w / 2 + pad, y - h / 2 + pad, s * 0.042),
        new V(w - 0.06, 0, 0), new V(0, h - 0.06, 0), layerMat, 1, 1, 0, 1, s < 0,
      );
      const want = new V(0, 0, s);
      if (S.vs[startV].n.dot(want) < 0) S.vs[startV].n.negate();
    });
  } else {
    const s = dir === "x-" ? -1 : 1;
    withGroup(x, z, 0, () => {
      box(s * 0.012, y, 0, 0.035, h + frame * 2, w + frame * 2, frameMat);
      box(s * 0.033, y, 0, 0.012, h, w, M.white);
      const startZ = s < 0 ? w / 2 - pad : -w / 2 + pad;
      const uz = s < 0 ? -(w - 0.06) : w - 0.06;
      const startV = S.vs.length;
      patch(new V(s * 0.042, y - h / 2 + pad, startZ), new V(0, 0, uz), new V(0, h - 0.06, 0), layerMat, 1, 1, 0, 1, false);
      const want = new V(s, 0, 0);
      if (S.vs[startV].n.dot(want) < 0) S.vs[startV].n.negate();
    });
  }
}
function patchRaw(p, u, v, m, repeatX = 1, repeatY = 1, bend = 0, N = 1, flip = false) {
  const base = S.vs.length;
  const n = u.clone().cross(v).normalize();
  for (let y = 0; y <= 1; y++) {
    for (let i = 0; i <= N; i++) {
      const q = i / N;
      const at = p.clone().addScaledVector(u, q).addScaledVector(v, y).addScaledVector(n, 4 * q * (q - 1) * bend);
      const a = vertex(at, n, (flip ? 1 - q : q) * repeatX * 0.999 + 0.0005, (1 - y) * repeatY * 0.999 + 0.0005, m, null);
      if (y && i) {
        tri(a - N - 2, a - N - 1, a);
        tri(a - N - 2, a, a - 1);
      }
    }
  }
  return base;
}
export function patch(p, u, v, m, repeatX = 1, repeatY = 1, bend = 0, N = 1, flip = false) {
  const p0 = xf();
  const P = wvec(p, p0.a).add(new V(p0.x, 0, p0.z));
  const U = wvec(u, p0.a), W = wvec(v, p0.a);
  patchRaw(P, U, W, m, repeatX, repeatY, bend, N, flip);
}

// ---------------------------------------------------------------------------
// Planting
export function plantLayer(x, y, z, w, h, id, ang = 0, l = 1, flip = false) {
  const width = new V(w * cos(ang), 0, w * sin(ang));
  const m = mat(26 + id);
  m.rgb = [l, l, l];
  patch(
    new V(x, y, z).addScaledVector(width, -0.5),
    width,
    new V(0.014, h, 0.02),
    m, 1, 1, w * 0.109, 5, flip,
  );
}
export function shrub(x, y, z, w, h, id, light = 1) {
  const r = rnd() * 0.65 - 0.28;
  plantLayer(x, y, z, w, h, id, r, light, rnd() > 0.5);
  plantLayer(x, y, z, w * 0.93, h * 0.9, id, r + PI * 0.42, light * 0.92, rnd() > 0.5);
  plantLayer(x, y, z, w * 0.97, h * 0.85, id, r - PI * 0.37, light * 0.86, rnd() > 0.5);
}
export function frangipani(x, z, s = 1, ry = 0) {
  withGroup(x, z, ry, () => {
    const bark = mat(2, "a8896a", 1.28);
    const xyz = [[0, 0, 0], [-0.064, 0.46, 0], [-0.036, 1, 0.028], [-0.13, 1.46, 0.019], [0.04, 1.91, 0]];
    const limb = (a, b, r, t) => bar(a[0] * s, a[1] * s, a[2] * s, b[0] * s, b[1] * s, b[2] * s, r * s, bark, t * s, 8);
    for (let i = 0; i < 4; i++) limb(xyz[i], xyz[i + 1], 0.069 - 0.009 * i, 0.062 - 0.009 * i);
    for (let j = 0; j < 9; j++) {
      const a = 2.4 * j, d = 0.46 + rnd() * 0.62;
      const tx = d * cos(a), ty = 2.06 + 0.87 * rnd(), tz = d * sin(a);
      const p = xyz[3 + (j % 2)], mid = [tx * 0.62, ty - 0.36, tz * 0.62];
      limb(p, mid, 0.027, 0.018);
      limb(mid, [tx, ty, tz], 0.019, 0.011);
      for (let k = 0; k < 3; k++) {
        const b = k * 2.01 + a, r = 0.22 * sqrt(rnd());
        const ix = tx + r * cos(b), iz = tz + r * sin(b), top = [ix, ty + 0.14, iz];
        limb([tx, ty - 0.013, tz], top, 0.012, 0.008);
        const id = k === 1 && j % 3 !== 1 ? 6 : 8, size = (id === 6 ? 0.59 : 0.81) * s;
        plantLayer(ix * s, (ty - 0.026) * s, iz * s, size, size * 0.86, id, k * 1.17 + 0.24 * j, id === 6 ? 0.91 : 0.82, k === 1);
      }
    }
  });
}
export function palm(x, z, s = 1, id = 2, flip = false) {
  plantLayer(x, -0.05, z, 2.55 * s, 5.1 * s, id, 0.08, 0.93, flip);
  plantLayer(x, -0.05, z, 2.3 * s, 4.9 * s, id, 2.03, 0.84, !flip);
}
export function bigTree(x, z, w = 4, h = 6, id = 0, ry = 0.2, flip = false) {
  plantLayer(x, -0.06, z, w, h, id, ry, 0.9, flip);
  plantLayer(x, -0.06, z, w * 0.92, h * 0.95, id, ry + 1.5, 0.8, !flip);
}
export function foliage(x, z, w, h, id, ry = 0, light = 0.9) {
  plantLayer(x, -0.08, z, w, h, id, ry, light, rnd() > 0.5);
  plantLayer(x, -0.08, z, w * 0.94, h * 0.93, id, ry + 1.2, light * 0.86, rnd() > 0.5);
}

// ---------------------------------------------------------------------------
// Export with baked lighting
export async function finish({
  id, meta, outDir = "public/tours/koleksi", workDir = process.env.WUUS_BAKE_DIR || "../outputs/properti-3d/uji",
  atlasSize = 2048, samples = 72, write = true, filterIrradiance, packMesh,
}) {
  const size = atlasSize;
  meta.portals = S.portals;
  let x = 0, y = 0, row = 0, n = 0;
  const charts = S.charts.slice().sort((a, b) => b.h - a.h);
  for (const c of charts) {
    if (c.w >= size - 2 || c.h >= size - 2) throw Error(`chart too large ${c.w}x${c.h}`);
    if (x + c.w + 2 >= size) {
      x = 0;
      y += row;
      row = 0;
    }
    c.x = x + 1;
    c.y = y + 1;
    c.start = n;
    for (let a = 0; a < 4; a++) {
      const v = S.vs[c.i + a];
      v.lu = (c.x + 0.5 + (c.w - 1) * (a % 2)) / size;
      v.lv = (c.y + 0.5 + (c.h - 1) * (a >> 1)) / size;
    }
    n += c.w * c.h;
    row = max(row, c.h + 2);
    x += c.w + 2;
  }
  console.log({
    id, verts: S.vs.length, triangles: S.ids.length / 3, charts: S.charts.length,
    lightmapPoints: n, bakePoints: n + S.vs.length, lightmapBottom: y + row, size,
    blocks: S.blocks.length, lamps: S.lamps.length / 9,
  });
  if (y + row >= size) throw Error(`lightmap atlas overflow: ${y + row} >= ${size}`);
  if (!write) return { n, charts };

  fs.mkdirSync(workDir, { recursive: true });
  fs.mkdirSync(outDir, { recursive: true });
  const total = n + S.vs.length;
  const pts = new Float32Array(total * 7);
  for (const c of charts) {
    let k = c.start * 7;
    for (let j = 0; j < c.h; j++)
      for (let i = 0; i < c.w; i++) {
        const u = (i + 0.13) / (c.w - 0.74), v = (j + 0.13) / (c.h - 0.74);
        for (const a of ["x", "y", "z"]) pts[k++] = c.p[a] + c.d[a] * u + c.e[a] * v;
        pts[k++] = c.n.x;
        pts[k++] = c.n.y;
        pts[k++] = c.n.z;
        pts[k++] = c.lit;
      }
  }
  const vec = new Float32Array(S.vs.length * 3);
  S.vs.forEach((v, i) => {
    v.p.toArray(vec, i * 3);
    const k = 7 * (i + n);
    v.p.toArray(pts, k);
    v.n.toArray(pts, k + 3);
    pts[k + 6] = v.chart ? 3 : v.lit;
  });
  const data = [
    new Uint32Array([S.vs.length, S.shadow.length, total, S.lamps.length / 9]),
    vec,
    new Uint32Array(S.shadow),
    pts,
    new Float32Array(S.lamps),
  ];
  fs.writeFileSync(path.join(workDir, "raw.in"), Buffer.concat(data.map((a) => Buffer.from(a.buffer))));
  const cmd = `LD_LIBRARY_PATH=deps/usr/lib/x86_64-linux-gnu OMP_NUM_THREADS=6 ./bake2 ${samples} <raw.in >raw.out`;
  execFileSync("wsl.exe", ["-d", "Ubuntu", "--exec", "bash", "-lc", cmd], { cwd: workDir, stdio: "inherit" });
  const out = fs.readFileSync(path.join(workDir, "raw.out"));
  const l = new Float32Array(out.buffer, out.byteOffset, out.length / 4);
  if (l.length !== total * 3) throw Error("Invalid bake length");
  filterIrradiance?.(l, n, charts);
  const pix = Buffer.alloc(size * size * 3, 0);
  for (const c of charts) {
    for (let j = -1; j <= c.h; j++)
      for (let i = -1; i <= c.w; i++) {
        const k = ((j + c.y) * size + i + c.x) * 3;
        const a = max(0, min(c.w - 1, i)), b = max(0, min(c.h - 1, j));
        const q = (b * c.w + a + c.start) * 3;
        for (let f = 0; f < 3; f++) {
          let val = l[q + f] * 4;
          for (const e of [-1, 1, -c.w, c.w]) {
            const t =
              (e === -1 && a === 0) || (e === 1 && a === c.w - 1) ||
              (e === c.w && b === c.h - 1) || (e === -c.w && b === 0) ? 0 : e;
            val += l[q + t * 3 + f];
          }
          pix[k + f] = min(255, Math.round(val * 18));
        }
      }
  }
  await sharp(pix, { raw: { width: size, height: size, channels: 3 } })
    .webp({ lossless: true, effort: 4 })
    .toFile(path.join(outDir, `l${id}.webp`));
  const packed = new Float32Array(S.vs.length * 11);
  S.vs.forEach((v, i) => {
    const k = i * 11;
    v.p.toArray(packed, k);
    packed[k + 3] = v.u;
    packed[k + 4] = v.v;
    packed[k + 5] = v.lu;
    packed[k + 6] = v.lv;
    for (let c = 0; c < 3; c++) packed[k + 7 + c] = Math.round(v.m.rgb[c] * 1024) / 1024;
    packed[k + 10] = v.m.tile + (S.isDoor ? 64 : 0);
  });
  const lights = Buffer.alloc(S.vs.length * 3);
  S.vs.forEach((v, i) => {
    for (let c = 0; c < 3; c++) lights[i * 3 + c] = min(255, Math.round(l[3 * (n + i) + c] * 144));
  });
  const buf = Buffer.concat([
    Buffer.from(new Uint32Array([S.vs.length, S.ids.length]).buffer),
    Buffer.from(packed.buffer),
    Buffer.from(new Uint32Array(S.ids).buffer),
    lights,
  ]);
  fs.writeFileSync(path.join(outDir, `h${id}.bin`), gzipSync(packMesh ? packMesh(buf) : buf, { level: 8 }));
  fs.writeFileSync(path.join(outDir, `p${id}.json`), JSON.stringify(meta));
  console.log("Wrote", id, {
    bin: fs.statSync(path.join(outDir, `h${id}.bin`)).size,
    lightmap: fs.statSync(path.join(outDir, `l${id}.webp`)).size,
  });
  return { n, charts };
}

export const util = { abs, sin, cos, PI, sqrt, max, min, pow, hypot, atan2, rad };
