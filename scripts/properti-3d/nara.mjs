import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import {
  Vector3 as V, Vector2, LatheGeometry, TubeGeometry, CatmullRomCurve3,
  Euler,
  Quaternion,
  BoxGeometry,
  SphereGeometry,
  CylinderGeometry,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import sharp from "sharp";
import { dressBed, finishLighting } from "./soft-finish.mjs";
import { compactMesh } from "./compact-mesh.mjs";
import assert from "node:assert/strict";
import path from "node:path";

const type = Number(process.argv[2] || 72);
assert([30, 36, 72].includes(type), "Choose 30, 36 or 72");
const nara = type === 72,
  big = type !== 30,
  D = big ? 6 : 5,
  H = big ? 3.12 : 2.86,
  B = D / 2,
  Y = D - 1.84,
  level = 3.3;
const { sin, cos, PI, sqrt, max, min, pow } = Math;
let seed = 13;
const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const vs = [],
  ids = [],
  shadow = [],
  charts = [],
  lamps = [],
  blocks = [];
let density = nara ? 39 : 51,
  lighting = 0,
  cast = true,
  isDoor = false;
function mat(tile, col = "ffffff", s = 1, rot = false) {
  let c = parseInt(col, 16);
  return { tile, rgb: [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((t) => t / 255), s, rot };
}
const flat = (c) => mat(16, c),
  plaster = mat(3, "fffef9", 1.1),
  cream = mat(3, "fff6e7"),
  clay = mat(3, "e5dbc7"),
  white = flat("fffdf7"),
  black = flat("20201f"),
  dark = flat("39332d"),
  gold = flat("cb9850"),
  green = flat("475635"),
  oak = mat(1, "f7e9d8"),
  teak = mat(0, "ecdcce"),
  walnut = mat(0, "bdada0", 0.8),
  woodV = mat(1, "e0cbb4", 1.7, true),
  linen = mat(4, "fffef9", 0.52),
  ash = mat(7, "ddd3c3"),
  marble = mat(6),
  moss = mat(4, "7e896a", 0.48),
  rust = mat(4, "c57349", 0.6),
  rug = mat(5, "fff3e1", 1),
  slate = mat(8, "b6ad9f"),
  dirt = mat(9, "977766"),
  grass = mat(10, "cdbcab"),
  roof = mat(11, "b9bccc", 0.75);
function vertex(p, n, u, v, m, chart) {
  let idx = vs.length;
  vs.push({
    p,
    n,
    u: (m.rot ? v : u) / m.s,
    v: (m.rot ? u : v) / m.s,
    m,
    chart,
    lu: 0,
    lv: 0,
    lit: lighting,
    door: isDoor,
  });
  return idx;
}
function tri(a, b, c) {
  ids.push(a, b, c);
  if (cast && !isDoor) shadow.push(a, b, c);
}
function face(p, d, e, m, scale = density, flip = 1) {
  let w = d.length(),
    h = e.length(),
    n = d.clone().cross(e).normalize().multiplyScalar(flip);
  if (w * h < 0.000001) return;
  let ch =
    scale > 0 && w * h > 0.012 && min(w, h) > 0.032
      ? { i: vs.length, p, d, e, n, w: Math.ceil(w * scale) + 1, h: Math.ceil(h * scale) + 1, lit: lighting }
      : null;
  if (ch) charts.push(ch);
  let i = vs.length,
    u0 = rnd() * 0.75,
    v0 = rnd() * 0.75;
  if (m.tile >= 17) {
    u0 = v0 = 0;
  }
  for (let b = 0; b < 2; b++)
    for (let a = 0; a < 2; a++)
      vertex(p.clone().addScaledVector(d, a).addScaledVector(e, b), n, u0 + w * a, v0 + h * b, m, ch);
  tri(i, i + 1, i + 2);
  tri(i + 1, i + 3, i + 2);
}
function box(x, y, z, w, h, d, m = plaster, ry = 0, rx = 0, rz = 0, scale = density) {
  if (min(w, h, d) < 0.0001) return;
  let center = new V(x, y, z),
    rot = new Euler(rx, ry, rz, "YXZ");
  function side(u, v, k) {
    let origin = center
      .clone()
      .add(k.applyEuler(rot))
      .addScaledVector(u.applyEuler(rot), -0.5)
      .addScaledVector(v.applyEuler(rot), -0.5);
    face(origin, u, v, m, scale);
  }
  for (let t of [-1, 1]) {
    side(new V(w * t, 0, 0), new V(0, h, 0), new V(0, 0, (t * d) / 2));
    side(new V(0, 0, -d * t), new V(0, h, 0), new V((w * t) / 2, 0, 0));
    side(new V(w, 0, 0), new V(0, 0, -d * t), new V(0, (t * h) / 2, 0));
  }
}
function mesh(g, x, y, z, m, ry = 0, rx = 0, rz = 0, warp = null, q = null) {
  let { position: P, normal: N, uv: U } = g.attributes,
    base = vs.length,
    r = new Euler(rx, ry, rz, "YXZ");
  for (let i = 0; i < P.count; i++) {
    let p = new V().fromBufferAttribute(P, i),
      n = new V().fromBufferAttribute(N, i);
    if (warp) warp(p, n);
    if (q) {
      p.applyQuaternion(q);
      n.applyQuaternion(q);
    } else {
      p.applyEuler(r);
      n.applyEuler(r);
    }
    let u = U.getX(i),
      v = U.getY(i);
    if (m.tile < 16) {
      u = p.x + p.z * 0.55;
      v = p.y + p.z * 0.72;
    }
    vertex(p.add(new V(x, y, z)), n.normalize(), u, v, m, null);
  }
  for (let j = 0; j < (g.index ? g.index.count : P.count); j += 3) {
    if (g.index) tri(base + g.index.getX(j), base + g.index.getX(j + 1), base + g.index.getX(j + 2));
    else tri(base + j, base + j + 1, base + j + 2);
  }
}
function soft(x, y, z, w, h, d, m, r = 0.035, ry = 0, rx = 0, rz = 0, warp = null) {
  if (m.tile === 4 || m === white) {
    // Duplicate-free grids across each face let the light follow the contour
    // between the rounded edges, even on a long upholstered cushion.
    const dims = [w, h, d],
      radius = min(r, min(...dims) * 0.48);
    const cuts = dims.map((l) => Math.ceil(l * (m === white ? 3 : 4)) * 2 + 6);
    const g = new BoxGeometry(w, h, d, ...cuts);
    const pos = g.attributes.position,
      norm = g.attributes.normal;
    const core = new V(),
      delta = new V();
    for (let i = 0; i < pos.count; i++) {
      const p = new V().fromBufferAttribute(pos, i);
      for (let axis = 0; axis < 3; axis++) {
        const v = p.getComponent(axis),
          half = dims[axis] * 0.5;
        const t = Math.round((v / (half * 2) + 0.5) * cuts[axis]);
        const flat = half - radius;
        core.setComponent(axis, flat * max(-1, min(1, (2 * t - cuts[axis]) / (cuts[axis] - 6))));
        delta.setComponent(axis, Math.sign(v) * max(0, 1 - min(t, cuts[axis] - t) / 3));
      }
      delta.normalize();
      p.copy(core).addScaledVector(delta, radius);
      if (m.tile === 4) {
        // Gentle loft on seat tops and back faces.
        const a = (2 * p.x) / w,
          b = (2 * p.y) / h,
          c = (2 * p.z) / d;
        const crown = 0.014 * (1 - c * c);
        p.y += max(0, delta.y) * crown * (1 - a * a);
        p.x += min(0, delta.x) * crown * (1 - b * b);
      }
      pos.setXYZ(i, p.x, p.y, p.z);
      norm.setXYZ(i, delta.x, delta.y, delta.z);
    }
    mesh(g, x, y, z, m, ry, rx, rz, warp);
  } else mesh(new RoundedBoxGeometry(w, h, d, 1, r), x, y, z, m, ry, rx, rz, warp);
}
function ball(x, y, z, w, h, d, m, a = 0, b = 0, c = 0, N = 10) {
  mesh(new SphereGeometry(1, N, Math.ceil(N * 0.7)).scale(w, h, d), x, y, z, m, a, b, c);
}
function cyl(x, y, z, r, h, m, top = r, N = 16, rx = 0, rz = 0) {
  mesh(new CylinderGeometry(top, r, h, N), x, y, z, m, 0, rx, rz);
}
function bar(x, y, z, X, Y, Z, r, m, t = r, N = 7) {
  let a = new V(x, y, z),
    b = new V(X, Y, Z),
    l = a.distanceTo(b),
    q = new Quaternion().setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize());
  mesh(new CylinderGeometry(t, r, l, N, 1, true), (x + X) / 2, (y + Y) / 2, (z + Z) / 2, m, 0, 0, 0, null, q);
}
function glow(fn) {
  let orig = lighting,
    c = cast;
  lighting = 4;
  cast = false;
  fn();
  lighting = orig;
  cast = c;
}
function lamp(x, y, z, p = 1.4, r = 0.36, mode = 1, col = [1, 0.81, 0.6]) {
  lamps.push(x, y, z, ...col, p, r, mode);
}
function spot(x, z, p = 1.3, y = H) {
  cyl(x, y - 0.01, z, 0.082, 0.018, white);
  glow(() => cyl(x, y - 0.021, z, 0.062, 0.008, flat("ffe7bd")));
  lamp(x, y - 0.08, z, p);
}
function block(x, z, w, d) {
  blocks.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2].map((a) => +a.toFixed(4)));
}
function solid(x, z, w, d, m = plaster, h = H, y = 0) {
  box(x, y + h / 2, z, w, h, d, m);
  if (y < 1.6) block(x, z, w, d);
}
function wall(a, b, z, m = plaster, h = H, y = 0, t = 0.12) {
  solid((a + b) / 2, z, b - a, t, m, h, y);
}
function partition(x, a, b, m = plaster, h = H, y = 0, t = 0.12) {
  solid(x, (a + b) / 2, t, b - a, m, h, y);
}
function pane(a, b, z, sill, top, m, curt, main = false) {
  let w = b - a,
    x = (a + b) / 2,
    y = (sill + top) / 2,
    h = top - sill;
  wall(a, b, z, m, sill);
  wall(a, b, z, m, H - top, top);
  block(x, z, w, 0.12);
  for (let v of [a, b, x]) box(v, y, z, 0.049, h, 0.113, black);
  for (let v of [sill, top]) box(x, v, z, w, 0.05, 0.113, black);
  if (main) box(x, top - 0.2, z, w, 0.036, 0.101, black);
  box(x, sill - 0.032, z, w + 0.075, 0.048, 0.19, marble);
  for (let px of [a + 0.038, x - 0.038, x + 0.038, b - 0.038]) box(px, y, z, 0.019, h - 0.046, 0.084, dark);
  for (let yy of [sill + 0.036, top - 0.036]) box(x, yy, z, w - 0.046, 0.023, 0.084, dark);
  for (let offset of [-0.051, 0.051]) box(x, sill + 0.027, z + offset, w, 0.009, 0.009, ash);
  if (!curt) return;
  let s = z === 0 ? 1 : -1;
  bar(a - 0.15, top + 0.14, z + s * 0.155, b + 0.15, top + 0.14, z + s * 0.155, 0.016, dark);
  for (let hand of [-1, 1]) {
    let count = 40,
      extent = w * (main ? 0.285 : 0.325);
    let start = hand > 0 ? b + 0.1 : a - 0.1;
    for (let k = 0; k <= count; k++) {
      let t = k / count,
        f = t * PI * 10,
        xx = start - hand * extent * t;
      for (let j = 0; j <= 5; j++) {
        let f2 = f + j * 0.12 * sin(f * 0.5),
          v = j / 5;
        let p = new V(
          xx - hand * (1 - v) * t * 0.07,
          0.045 + v * (top + 0.06) + 0.013 * cos(f2),
          z + s * (0.17 + 0.047 * cos(f2)),
        );
        let n = new V(hand * 0.7 * sin(f2), 0, s).normalize();
        let i = vertex(p, n, t, v * 4, linen, null);
        if (k && j) {
          tri(i - 7, i - 6, i);
          tri(i - 7, i, i - 1);
        }
      }
    }
  }
}
function passage(x, a, b) {
  let m = walnut,
    h = 2.19,
    z = (a + b) / 2;
  partition(x, a, b, cream, H - h, h);
  for (let t of [a, b]) box(x, h / 2, t, 0.16, h, 0.055, m);
  box(x, h, z, 0.16, 0.06, b - a + 0.06, m);
  for (let f of [-1, 1]) {
    for (let t of [a - 0.044, b + 0.044]) box(x + 0.074 * f, h / 2, t, 0.026, h, 0.061, woodV);
    box(x + 0.074 * f, h + 0.031, z, 0.026, 0.081, b - a + 0.151, teak);
  }
}
let dL = big ? 0.09 : 0.065,
  dR = big ? 1.045 : 0.955,
  door = (dL + dR) / 2;
function structure() {
  let old = density;
  // Structural planes and ceramic flooring
  face(new V(-3, 0, 0), new V(6, 0, 0), new V(0, 0, D), mat(17, "fffdfb", nara ? 0.8 : 0.4), 76, -1);
  if (!nara) face(new V(-3, H, D), new V(6, 0, 0), new V(0, 0, -D), plaster, 32, -1);

  partition(-2.94, 0, D);
  partition(2.94, 0, D);
  wall(-3, -0.99, 0);
  pane(-0.99, -0.22, 0, 0.74, 2.19, big ? mat(24, "f6e3d2", 1.41) : cream, true);
  wall(-0.22, dL, 0, big ? mat(24, "f6e3d2", 1.41) : cream);
  if (big) {
    box(-1.17, 1.563, -0.071, 0.36, 3.126, 0.03, mat(24, "f6e3d2", 1.41));
  }
  wall(dL, dR, 0, plaster, H - 2.23, 2.23);
  wall(dR, 1.32, 0);
  pane(1.32, 2.57, 0, 0.29, 2.33, plaster, true, true);
  wall(2.57, 3, 0);
  for (let x of [dL, dR]) box(x, 1.12, 0, 0.066, 2.24, 0.165, walnut);
  box(door, 2.23, 0, dR - dL, 0.065, 0.165, walnut);
  // Rebate behind the head of the leaf. Overlap the closed door without obstructing its outward swing.
  box(door, 2.191, 0.052, dR - dL - 0.061, 0.042, 0.018, walnut);
  for (let side of [-1, 1]) {
    for (let x of [dL - 0.049, dR + 0.049]) box(x, 1.118, side * 0.081, 0.06, 2.236, 0.03, woodV);
    box(door, 2.265, side * 0.081, dR - dL + 0.165, 0.084, 0.029, teak);
  }
  wall(-3, -2.35, D);
  pane(-2.35, -1.08, D, nara ? 0.91 : 0.82, 2.24, plaster, !nara);
  wall(-1.08, 0.12, D);
  pane(0.12, 1.35, D, 1.11, 2.36, plaster, false);
  wall(1.35, 2.02, D);
  pane(2.02, 2.72, D, 2, 2.48, plaster, false);
  wall(2.72, 3, D);

  if (nara) partition(-0.035, 0.91, 2.91, cream);
  else {
    const mid = big ? -0.035 : -0.095;
    wall(-2.88, mid, B, clay);
    partition(mid, 0, B - 1.18);
    passage(mid, B - 1.18, B - 0.23);
    partition(mid, B - 0.23, B + 0.23);
    passage(mid, B + 0.23, B + 1.18);
    partition(mid, B + 1.18, D);
  }
  partition(1.56, Y, D);
  wall(1.56, 1.705, Y);
  wall(1.705, 2.54, Y, plaster, H - 2.17, 2.17);
  wall(2.54, 2.94, Y);
  for (let x of [1.705, 2.54]) box(x, 1.08, Y, 0.046, 2.17, 0.155, oak);
  box(2.12, 2.17, Y, 0.87, 0.06, 0.155, oak);
  // trim
  for (let x of [-2.873, 2.873]) box(x, 0.047, D * 0.5, 0.019, 0.094, D, ash);
  for (let z of nara ? [0.068, D - 0.068] : [0.068, B - 0.069, B + 0.069, D - 0.068])
    box(-1.48, 0.05, z, 2.79, 0.1, 0.017, ash);
  box(2.02, 0.05, 0.069, 1.83, 0.1, 0.016, ash);
  for (let x of [-1.38, 1.46]) for (let z of [B * 0.49, B * 1.51]) spot(x, z, 1.56);
  spot(1.52, 0.53, 0.6);
  spot(2.23, D - 0.92, 2.06);
  lamp(2.22, 1.81, D - 1.04, 0.28, 0.62, 0, [1, 0.945, 0.85]);
  // daylight inside
  for (let [x, z, p] of [
    [2, 0.32, 1.06],
    [-0.62, 0.28, 0.77],
    [-1.66, D - 0.32, 0.96],
    [0.62, D - 0.3, 0.87],
  ])
    lamp(x, 1.74, z, p, 1.35, 0, [0.83, 0.91, 1.05]);
  density = old;
}

function books(x, y, z, count = 3) {
  for (let j = 0; j < count; j++) {
    let m = flat(pick(["d9b993", "fcf7e2", "5c6151", "764837", "45453d"])),
      a = rnd() * 0.29 - 0.14;
    // The text block is inset from both cloth covers, with a raised spine.
    for(const h of [.002,.033])box(x,y+h,z,.194,.004,.257,m,a);
    box(x,y+.0175,z,.182,.027,.245,cream,a);
    const sx=x-.094*cos(a),sz=z+.094*sin(a);
    box(sx,y+.0175,sz,.007,.031,.254,m,a);
    for(const line of [-.092,.092])
      box(sx-.004*cos(a)+line*sin(a),y+.0175,sz+.004*sin(a)+line*cos(a),.002,.027,.003,gold,a);
    box(x,y+.0354,z,.058,.001,.121,mat(3,"e4d6ba"),a);
    for (let k=-1;k<2;k++)
      box(x+.009*k*cos(a),y+.036,z-.009*k*sin(a),.002,.001,k===1?.04:.074,dark,a);
    y += 0.035;
  }
}
function vase(x, y, z, s, m = cream) {
  const profile=[[.053,0],[.066,.008],[.085,.038],[.093,.073],[.088,.10],[.074,.12],
    [.043,.143],[.031,.161],[.033,.186],[.035,.19],[.026,.19],[.025,.155]];
  mesh(new LatheGeometry(profile.map(([r,h])=>new Vector2(r*s,h*s)),20),x,y,z,m);
  cyl(x,y+.154*s,z,.025*s,.002,dark);
}
// Flat ink and leaves need a silhouette, not a hidden second ellipsoid.
function oval(x, y, z, ry, rz, roll, m, s = 1) {
  const normal = new V(s, 0, 0);
  const center = vertex(new V(x, y, z), normal, 0, 0, m, null);
  for (let j = 0; j < 32; j++) {
    const t = (j * PI) / 16;
    const p = new V(0, ry * cos(t), rz * sin(t)).applyAxisAngle(new V(1, 0, 0), roll);
    vertex(p.add(new V(x, y, z)), normal, 0, 0, m, null);
    tri(center, center + j + 1, center + 1 + ((j + 1) % 32));
  }
}
function leaf(x, y, z, s, angle, m) {
  const direction = new V(sin(angle), 0, cos(angle));
  const across = new V(cos(angle), 0, -sin(angle));
  const normal = new V(-0.35 * direction.x, 1, -0.35 * direction.z).normalize();
  const base = vs.length;
  for (const [along, side] of [
    [0, 0],
    [0.27, -1],
    [0.27, 1],
    [0.66, -.94],
    [0.66, .94],
    [1, 0],
  ]) {
    const p = new V(x, y, z)
      .addScaledVector(direction, along * 0.142 * s)
      .addScaledVector(across, 0.036 * side * s);
    p.y += s * (along * .048 + .022 * sin(PI * along) - .008*Math.abs(side));
    vertex(
      p,
      normal
        .clone()
        .addScaledVector(across, side * 0.38)
        .normalize(),
      along,
      side,
      m,
      null,
    );
  }
  for (const [a, b, c] of [
    [0, 1, 2],
    [1, 3, 2],
    [3, 4, 2],
    [3, 5, 4],
  ])
    tri(base + a, base + b, base + c);
}
function sprig(x, y, z, s, lim = 12) {
  for (let i = 0; i < lim; i++) {
    let a = i * 2.4,
      r = (0.075 + 0.16 * rnd()) * s,
      h = (0.14 + rnd() * 0.32) * s;
    let X = x + r * cos(a),
      Z = z + r * sin(a);
    bar(x, y, z, X, y + h, Z, 0.002 * s, green, 0.001 * s, 4);
    for (let j = 0; j < 3; j++) {
      let t = (j + 2) / 4,
        ang = a + j * 1.5;
      leaf(
        x + (X - x) * t,
        y + t * h,
        z + (Z - z) * t,
        s,
        ang,
        flat(pick(["7e8c61", "405138", "5c693d", "acac73"])),
      );
    }
  }
}
function plant(x, y, z, s) {
  cyl(x, y + s * 0.145, z, s * 0.127, s * 0.29, clay, 0.156 * s);
  cyl(x, y + s * 0.28, z, 0.162 * s, 0.027 * s, white);
  cyl(x, y + 0.298 * s, z, 0.148 * s, 0.009, dirt);
  sprig(x, y + 0.27 * s, z, s * 1.25, 16);
}
function art(x, y, z, w, h, s, version) {
  box(x, y, z, 0.043, h, w, walnut);
  box(x + s * 0.022, y, z, 0.007, h - 0.035, w - 0.035, white);
  let base = x + s * 0.027;
  if (!version) {
    patch(
      new V(base + s * 0.007, y - h * 0.409, z + s * w * 0.412),
      new V(0, 0, -s * w * 0.824),
      new V(0, h * 0.818, 0),
      mat(25, "fffaf5"),
    );
    return;
  }
  box(base, y, z, 0.006, h * 0.82, w * 0.81, flat(version ? "d5c9b3" : "eadac0"));
  const prev = cast;
  cast = false;
  oval(base + s * 0.005, y + 0.14 * h, z - w * 0.125, 0.16 * w, 0.16 * w, 0, flat("f4dcc0"), s);
  for (let j = 0; j < 3; j++) {
    const u = (j % 2 ? -0.115 : 0.105) * w;
    oval(
      base + s * (0.007 + j * 0.002),
      y + (0.01 - j * 0.11) * h,
      z + u,
      h * 0.158,
      w * 0.261,
      0.5 - j * 0.25,
      flat(["ba7246", "944d2f", "473d32"][j]),
      s,
    );
  }
  cast = prev;
}
// A stitched envelope: two curved faces meet on a narrow welt. Metric UVs
// follow the fabric rather than the world axes, including on tilted cushions.
function clothGrid(nx, nz, sample, material, flip = false) {
  const base = vs.length;
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / nz;
      const [p, s, t] = sample(u, v);
      const normal = sample(u, min(1, v + 0.001))[0]
        .sub(sample(u, max(0, v - 0.001))[0])
        .cross(sample(min(1, u + 0.001), v)[0].sub(sample(max(0, u - 0.001), v)[0]))
        .normalize();
      const a = vertex(p, flip ? normal.negate() : normal, s, t, material, null);
      if (!i || !j) continue;
      const b = a - nx - 1;
      if (flip) {
        tri(b - 1, b, a);
        tri(b - 1, a, a - 1);
      } else {
        tri(b - 1, a, b);
        tri(b - 1, a - 1, a);
      }
    }
  return base;
}
function pillow(x, y, z, w, h, d, m, ry = 0, rx = 0, rz = 0) {
  const r = new Euler(rx, ry, rz, "YXZ"),
    origin = new V(x, y, z);
  const points = (side) => (u, v) => {
    const a = u * 2 - 1,
      b = v * 2 - 1;
    const belly = pow(max(0, (1 - a * a) * (1 - b * b)), 0.43);
    const fold = 0.004 * sin(10 * a + 3 * b) * b ** 8 + 0.004 * cos(9 * b - 4 * a) * a ** 8;
    const p = new V(
      a * h * 0.5 * (1 - 0.06 * b ** 6),
      b * d * 0.5 * (1 - 0.06 * a ** 6),
      side * w * 0.5 * (0.04 + 0.96 * belly) + fold,
    );
    return [new V(-p.z, p.x, p.y).applyEuler(r).add(origin), h * u, d * v];
  };
  // Join the actual two edges with a narrow welt, sharing the original
  // perimeter instead of instancing 56 separate low-poly cylinders.
  const side = 14,
    span = side + 1;
  const front = clothGrid(side, side, points(1), m);
  const rear = clothGrid(side, side, points(-1), m, true);
  const seam = mat(4, m === linen ? "ddd1bb" : "b89c75", 0.5);
  for (const index of [(i) => i, (i) => side * span + i, (i) => i * span, (i) => side + i * span]) {
    const first = vs.length;
    for (let j = 0; j <= side; j++) {
      for (const start of [front, rear]) {
        const v = vs[start + index(j)];
        vertex(v.p.clone(), v.n.clone(), v.u, v.v, seam, null);
      }
      const k = first + j * 2;
      if (j) {
        tri(k - 2, k - 1, k);
        tri(k - 1, k, k + 1);
      }
    }
  }
}
function living() {
  let c = big ? 1.65 : 1.4,
    w = big ? 2.12 : 1.89;
  block(2.435, c, 0.819, w);
  box(2.434, 0.134, c, 0.77, 0.115, w - 0.064, walnut);
  soft(2.437, 0.25, c, 0.855, 0.235, w, linen, 0.065);
  soft(2.78, 0.568, c, 0.17, 0.7, w, linen, 0.052);
  for (let s of [-1, 1]) {
    soft(2.42, 0.473, c + s * (w / 2 - 0.078), 0.86, 0.35, 0.156, linen, 0.058);
    soft(2.342, 0.43, c + (s * (w - 0.32)) / 4, 0.694, 0.195, (w - 0.337) / 2, mat(4, "fff9ed", 0.6), 0.075);
    soft(2.627, 0.744, c + (s * (w - 0.32)) / 4, 0.215, 0.527, (w - 0.34) / 2, linen, 0.095, 0, 0, -0.17);
    pillow(
      2.45,
      0.724,
      c + s * (w / 2 - 0.397),
      0.225,
      0.435,
      0.45,
      s === 1 ? rust : moss,
      0.133 * s,
      0.21 * s,
      -0.34,
    );
    for (let x of [2.111, 2.777]) cyl(x, 0.06, c + s * (w / 2 - 0.125), 0.031, 0.119, walnut, 0.047);
    const centre = c + (s * (w - 0.32)) / 4;
    for (let y of [0.385, 0.479])
      bar(
        1.996,
        y,
        centre - (w - 0.337) * 0.21,
        1.996,
        y,
        centre + (w - 0.337) * 0.21,
        0.005,
        mat(4, "c6af90"),
      );
    for (let a of [-1, 1]) ball(2.517, 0.751, centre + a * 0.161, 0.008, 0.016, 0.016, mat(4, "e1d4bd"));
    art(2.852, 1.84, c + s * 0.398, 0.67, 0.88, -1, s === 1);
  }
  pillow(2.317, 0.656, c + 0.366, 0.17, 0.287, 0.482, mat(4, "e5d5ac", 0.51), 0.21, -0.15, -0.32);
  box(1.655, 0.009, c, 1.56, 0.016, w + 0.025, rug);
  for (let i of [-1, 1]) {
    box(1.655, 0.019, c + i * (w / 2 - 0.063), 1.49, 0.004, 0.016, walnut);
    box(1.655 + i * 0.739, 0.019, c, 0.014, 0.004, w - 0.112, walnut);
  }
  let tx = 1.508;
  block(tx, c, 0.59, 0.777);
  cyl(tx, 0.19, c, 0.223, 0.34, walnut, 0.194, 32);
  for (let j = 0; j < 27; j++) {
    let a = (j * 2 * PI) / 27;
    bar(tx + 0.22 * cos(a), 0.022, c + 0.22 * sin(a), tx + 0.2 * cos(a), 0.36, c + 0.2 * sin(a), 0.012, teak);
  }
  const rim=[[.001,0],[.357,0],[.367,.004],[.37,.012],[.37,.033],[.366,.041],
    [.358,.045],[.29,.045],[.21,.045],[.13,.045],[.056,.045],[.001,.045]];
  mesh(new LatheGeometry(rim.map(p=>new Vector2(...p)),40),tx,.345,c,marble);
  books(tx, 0.39, c - 0.11, 2);
  vase(tx, 0.39, c + 0.133, 0.84, flat("5c5a47"));
  sprig(tx, 0.53, c + 0.133, 0.69, 7);
  let t = nara ? 1.93 : (B - 1.12) / 2,
    L = nara ? 1.7 : B - 1.3;
  box(0.052, 1.35, t, 0.037, 2.7, L, woodV);
  for (let j = 0; j < 9; j++) box(0.085, 1.35, (nara ? 1.113 : 0.113) + j * 0.043, 0.032, 2.7, 0.022, oak);
  box(0.17, 0.311, t, 0.296, 0.264, L, oak);
  block(0.174, t, 0.29, L);
  for (let j = 0; j < 3; j++)
    box(0.325, 0.313, t + (L * (j - 1)) / 3, 0.023, 0.255, L / 3 - 0.01, j === 2 ? teak : woodV);
  box(0.118, 1.22, t, 0.068, 0.664, 1.17, black);
  box(0.154, 1.222, t, 0.009, 0.629, 1.135, mat(19, "ffffff", 1.14));
  box(0.23, 0.493, t, 0.11, 0.083, 0.69, black);
  plant(0.192, 0.45, t + L * 0.397, 0.44);
  // Switch on the entrance wall, between the right jamb and the window.
  box(1.19, 1.18, 0.07, 0.118, 0.119, 0.022, white);
  box(1.19, 1.18, 0.085, 0.09, 0.093, 0.012, clay);
  if (big) {
    plant(2.54, 0.01, 3.142, 1.22);
    block(2.54, 3.142, 0.349, 0.349);
  }
}
function bedding(x, z, i) {
  let w = big ? (i ? 1.37 : 1.59) : i ? 1.02 : 1.34;
  let s = i ? -1 : 1;
  block(-1.794, z, 2.1, w);
  box(-1.772, 0.177, z, 2.035, 0.268, w + 0.022, oak);
  box(-2.785, 0.56, z, 0.115, 1.11, w + 0.25, woodV);
  dressBed(vs, tri, w, z, Boolean(i));
  art(-2.846, 1.78, z, 0.91, 0.705, 1, !i);
  let a = z + s * (w / 2 + 0.27);
  box(-2.5, 0.25, a, 0.477, 0.48, 0.408, woodV);
  block(-2.5, a, 0.477, 0.407);
  for (let q of [0.17, 0.38]) {
    box(-2.258, q, a, 0.027, 0.197, 0.395, oak);
    cyl(-2.231, q, a, 0.019, 0.043, gold, 0.019, 8, 0, PI / 2);
  }
  // Turned lamp base and a rolled lip along each edge of the shade.
  cyl(-2.51, 0.505, a, 0.094, 0.025, walnut, 0.094, 24);
  for (let j = 0; j < 8; j++) {
    const r = 0.069 + 0.016 * sin((PI * j) / 8);
    bar(-2.51, 0.517 + j * 0.018, a, -2.51, 0.535 + j * 0.018, a, r, oak, r - 0.002, 20);
  }
  cyl(-2.51, 0.662, a, 0.069, 0.009, oak, 0.069, 20);
  cyl(-2.51, 0.691, a, 0.013, 0.092, gold);
  glow(() => cyl(-2.51, 0.798, a, 0.137, 0.169, linen, 0.117, 36));
  for (const [height, radius] of [
    [0.714, 0.137],
    [0.882, 0.117],
  ])
    bar(-2.51, height - 0.003, a, -2.51, height + 0.003, a, radius, walnut, radius, 32);
  lamp(-1.57, 2.63, z, 0.39, 1.28, 1);
  lamp(-2.37, 0.831, a, 0.218, 0.23, 0, [1, 0.62, 0.31]);
  box(-1.48, 0.008, z, 2.21, 0.015, w + 0.396, rug);
  if (nara && i) return; // Keep the balcony access clear.
  // Tall cabinet beside the bedroom door
  let zc = i ? D - 0.55 : 0.55,
    X = big ? -0.299 : -0.37,
    L = big ? 0.91 : 0.855;
  block(X, zc, 0.408, L);
  box(X, 1.132, zc, 0.408, 2.264, L, oak);
  for (let j of [-1, 1]) {
    box(X - 0.21, 1.134, zc + j * L * 0.249, 0.028, 2.23, L * 0.49, woodV);
    box(X - 0.247, 1.109, zc + j * 0.048, 0.026, 0.322, 0.019, dark);
  }
}
function kitchen() {
  let z = D - 0.348;
  block(0.82, z, 1.49, 0.6);
  box(0.792, 0.379, z, 1.473, 0.752, 0.55, woodV);
  for (let j = 0; j < 4; j++) {
    box(0.235 + j * 0.365, 0.414, z - 0.29, 0.355, 0.706, 0.037, j < 2 ? mat(3, "99a28a") : woodV);
    const x=.235+j*.365,front=j<2?mat(3,"99a28a"):woodV;
    for(const side of [-1,1]){
      box(x+side*.156,.414,z-.312,.037,.706,.012,front);
      box(x,.414+side*.333,z-.312,.275,.04,.012,front);
      bar(x+side*.073,.714,z-.31,x+side*.073,.714,z-.342,.006,dark);
    }
    bar(x-.09,.714,z-.342,x+.09,.714,z-.342,.008,dark);
  }
  // Cut out the sink instead of drawing a stack of flat plates on the worktop.
  const steel = flat("888985"),
    rim = flat("b9b8b0");
  for (const [a, b] of [
    [0.019, 0.215],
    [0.697, 1.545],
  ])
    box((a + b) / 2, 0.813, z, b - a, 0.08, 0.628, marble);
  for (const side of [-1, 1]) {
    box(0.456, 0.813, z + side * 0.239, 0.482, 0.08, 0.15, marble);
    box(0.456, 0.815, z + side * 0.162, 0.482, 0.08, 0.006, steel);
    box(0.456 + side * 0.238, 0.815, z, 0.006, 0.08, 0.326, steel);
    box(0.456, 0.855, z + side * 0.168, 0.51, 0.006, 0.017, rim);
    box(0.456 + side * 0.246, 0.855, z, 0.018, 0.006, 0.319, rim);
  }
  box(0.456, 0.774, z, 0.482, 0.006, 0.329, steel);
  cyl(0.456, 0.779, z + 0.061, 0.037, 0.004, rim, 0.037, 24);
  cyl(0.456, 0.782, z + 0.061, 0.027, 0.003, dark, 0.027, 24);
  for (let j = 0; j < 4; j++) box(0.456, 0.784, z + 0.046 + j * 0.01, 0.044, 0.002, 0.003, rim);
  cyl(0.448, 0.861, z + 0.223, 0.028, 0.016, dark);
  bar(0.448, 0.94, z + 0.223, 0.51, 0.991, z + 0.223, 0.008, black);
  box(0.782, 2.354, D - 0.246, 1.36, 0.016, 0.047, dark);
  glow(() => box(0.782, 2.344, D - 0.246, 1.322, 0.006, 0.031, flat("fff1cd")));
  lamp(0.8, 2.298, D - 0.311, 0.52, 1.02, 1);
  const curve = new CatmullRomCurve3([[.863,.223],[1.08,.223],[1.166,.19],[1.191,.121],
    [1.155,.054],[1.087,.035]].map(([y,dz])=>new V(.448,y,z+dz)));
  mesh(new TubeGeometry(curve,18,.014,8),0,0,0,black);
  cyl(.448,1.077,z+.035,.018,.036,black);
  cyl(.448,1.056,z+.035,.016,.007,rim);
  box(1.127, 0.865, z, 0.628, 0.035, 0.393, black);
  for (let x of [0.987, 1.268]) {
    cyl(x, 0.89, z, 0.11, 0.013, flat("696964"));
    cyl(x, 0.899, z, 0.095, 0.012, black);
    cyl(x, 0.901, z - 0.157, 0.027, 0.033, ash);
  }
  const enamel=[[.088,.905],[.103,.912],[.11,.929],[.116,1.034],[.119,1.042]];
  mesh(new LatheGeometry(enamel.map(([r,h])=>new Vector2(r,h)),26),1.261,0,z,cream);
  cyl(1.261,1.04,z,.121,.009,rim,.121,28);
  cyl(1.261, 1.05, z, 0.124, 0.021, walnut);
  cyl(1.261, 1.076, z, 0.04, 0.039, dark);
  for (let e of [-1, 1]) box(1.261 + e * 0.134, 1.03, z, 0.072, 0.021, 0.041, dark);
  box(0.782, 2.556, D - 0.18, 1.485, 0.391, 0.28, oak);
  for (let j = 0; j < 3; j++) box(0.292 + j * 0.492, 2.559, D - 0.331, 0.483, 0.374, 0.025, mat(3, "c9c5af"));

  if (!nara) {
    // Anchor the end of each shelf to the kitchen partition.
    for (let h of [1.42, 1.88]) {
      box(0.113, h, D - 0.64, 0.272, 0.039, 0.774, teak);
      for (const at of [D - 0.93, D - 0.35]) {
        const back = big ? 0.03 : -0.03;
        box(back, h - 0.092, at, 0.017, 0.165, 0.029, dark);
        bar(back, h - 0.168, at, 0.188, h - 0.025, at, 0.008, dark);
      }
      for (let j = 0; j < 3; j++) {
        cyl(0.141, h + 0.105, D - 0.41 - j * 0.158, 0.059, 0.16, cream);
        cyl(0.141, h + 0.193, D - 0.41 - j * 0.158, 0.06, 0.021, walnut);
      }
    }
    plant(0.14, 1.9, D - 0.92, 0.43);
    return;
  }
  // Wall bay between the two rear windows. Both shelves bear on metal angles.
  const centre = -0.48;
  for (const h of [1.382, 1.85]) {
    box(centre, h, 5.802, 1.058, 0.04, 0.286, oak);
    for (const x of [centre - 0.424, centre + 0.424]) {
      box(x, h - 0.105, 5.927, 0.026, 0.188, 0.025, black);
      box(x, h - 0.031, 5.811, 0.026, 0.022, 0.242, black);
      bar(x, h - 0.177, 5.92, x, h - 0.039, 5.716, 0.009, black);
    }
    for (let j = 0; j < 3; j++) {
      const x = centre + 0.344 - j * 0.184,
        height = 0.196 - 0.028 * j;
      cyl(x, h + 0.02 + height / 2, 5.783, 0.07, height, cream);
      cyl(x, h + 0.031 + height, 5.783, 0.071, 0.022, walnut);
    }
  }
  plant(-0.774, 1.87, 5.77, 0.51);
  for (let j = 0; j < 4; j++) cyl(-0.769, 1.42 + j * 0.029, 5.793, 0.078, 0.036, ash, 0.113);
  breakfast();
}

function breakfast() {
  // Continue the stone worktop to a two-seat oak bar facing the garden.
  box(-0.197, 0.386, 5.65, 0.499, 0.763, 0.557, woodV);
  box(-0.208, 0.813, 5.652, 0.455, 0.08, 0.628, marble);
  for (let j = 0; j < 3; j++) {
    box(-0.2, 0.182 + j * 0.236, 5.346, 0.487, 0.228, 0.04, mat(3, "99a28a"));
    box(-0.2, 0.25 + j * 0.236, 5.311, 0.176, 0.018, 0.031, dark);
  }
  box(-1.657, 0.82, 5.622, 2.435, 0.065, 0.639, oak);
  box(-2.837, 0.395, 5.621, 0.06, 0.79, 0.6, woodV);
  box(-1.657, 0.72, 5.898, 2.435, 0.142, 0.076, walnut);
  block(-1.208, 5.62, 2.164, 0.637);
  for (let j = 0; j < 5; j++) box(-1.715, 2.265 - j * 0.044, 5.898, 1.369, 0.035, 0.068, oak, 0, -0.31);
  plant(-2.573, 0.853, 5.616, 0.82);
  for (const x of [-1.392, -0.799]) {
    const z = 5.052;
    block(x, z, 0.385, 0.391);
    for (const u of [-1, 1]) {
      for (const v of [-1, 1])
        bar(x + u * 0.156, 0, z + v * 0.155, x + u * 0.12, 0.49, z + v * 0.12, 0.021, walnut, 0.028);
      bar(x - 0.14, 0.182, z + u * 0.142, x + 0.14, 0.182, z + u * 0.142, 0.014, gold);
    }
    cyl(x, 0.489, z, 0.191, 0.048, oak, 0.191, 24);
    cyl(x, 0.54, z, 0.178, 0.059, moss, 0.175, 24);
    cyl(x, 0.859, 5.525, 0.094, 0.013, cream);
    cyl(x, 0.908, 5.525, 0.042, 0.091, white, 0.055);
    cyl(x, 0.954, 5.525, 0.049, 0.003, walnut);
    mesh(new TorusGeometry(0.029, 0.007, 5, 14), x + 0.053, 0.912, 5.525, white);
  }
  cyl(-1.627, H - 0.022, 5.34, 0.068, 0.046, black);
  bar(-1.627, H, 5.34, -1.627, 2.2, 5.34, 0.006, black);
  cyl(-1.627, 2.18, 5.34, 0.041, 0.123, gold);
  cyl(-1.627, 2.092, 5.34, 0.172, 0.136, flat("55604d"), 0.061, 30);
  glow(() => cyl(-1.627, 2.023, 5.34, 0.159, 0.01, white, 0.159, 30));
  lamp(-1.627, 1.988, 5.34, 0.79, 0.176);
}
function bathroom() {
  let tile = mat(18, "ded7ce", 0.25),
    g = mat(18, "bdbbb0", 0.25);
  box(2.236, 0.012, D - 0.915, 1.345, 0.022, 1.801, g);
  for (let x of [1.631, 2.87]) box(x, 1.174, D - 0.92, 0.018, 2.344, 1.702, tile);
  box(2.233, 0.993, D - 0.069, 1.343, 1.99, 0.018, mat(18, "e1d4bc", 0.25));
  // Rain shower, brushed trim, floor drain and the vertical joint at the cistern.
  for (const height of [0.84, 2.08]) cyl(1.647, height, D - 0.61, 0.039, 0.033, dark, 0.039, 20, 0, PI / 2);
  cyl(1.936, 2.109, D - 0.61, 0.107, 0.006, ash, 0.107, 28);
  for (let i = 0; i < 12; i++)
    cyl(
      1.936 + 0.078 * cos((i * PI) / 6),
      2.105,
      D - 0.61 + 0.078 * sin((i * PI) / 6),
      0.004,
      0.004,
      black,
      0.004,
      6,
    );
  box(1.98, 0.026, D - 0.27, 0.33, 0.005, 0.066, black);
  for (let i = 0; i < 16; i++) box(1.83 + i * 0.02, 0.03, D - 0.27, 0.014, 0.004, 0.061, ash);
  box(2.558, 0.828, D - 0.205, 0.39, 0.009, 0.221, ash);
  // shower
  bar(1.667, 0.841, D - 0.61, 1.667, 2.16, D - 0.61, 0.015, black);
  bar(1.667, 2.16, D - 0.61, 1.936, 2.16, D - 0.61, 0.015, black);
  cyl(1.936, 2.131, D - 0.61, 0.118, 0.04, black);
  box(1.69, 0.933, D - 0.61, 0.074, 0.069, 0.26, dark);
  box(1.708, 1.289, D - 0.272, 0.167, 0.041, 0.359, teak);
  for (let i = 0; i < 2; i++) {
    cyl(1.718, 1.39, D - 0.196 - i * 0.151, 0.037, 0.162, i ? white : green);
    cyl(1.718, 1.482, D - 0.196 - i * 0.151, 0.021, 0.025, black);
  }
  soft(2.558, 0.535, D - 0.205, 0.397, 0.674, 0.22, white, 0.052);
  cyl(2.558, 0.876, D - 0.204, 0.035, 0.01, ash);
  ball(2.558, 0.263, D - 0.427, 0.219, 0.182, 0.307, white, 0, 0, 0, 24);
  soft(2.558, 0.408, D - 0.45, 0.442, 0.022, 0.531, ash, 0.011, 0, 0, 0, (p) => {
    const u = max(0, (-p.z - 0.08) / 0.192);
    p.x *= sqrt(max(0.015, 1 - u * u * 0.986));
  });
  cyl(2.558, 0.151, D - 0.398, 0.14, 0.268, white, 0.166);
  soft(2.558, 0.444, D - 0.45, 0.463, 0.058, 0.546, white, 0.029, 0, 0, 0, (p) => {
    const u = max(0, (-p.z - 0.08) / 0.194);
    p.x *= sqrt(max(0.015, 1 - u * u * 0.986));
  });
  block(2.558, D - 0.411, 0.453, 0.676);
  // washbasin and mirror
  box(2.701, 0.611, Y + 0.432, 0.333, 0.398, 0.502, woodV);
  block(2.7, Y + 0.432, 0.326, 0.5);
  const basinZ = Y + 0.432;
  soft(2.68,.819,basinZ,.414,.038,.515,marble,.012);
  const china=[[.001,0],[.075,0],[.104,.012],[.129,.037],[.141,.076],[.143,.103],
    [.142,.112],[.132,.112],[.124,.076],[.108,.048],[.082,.028],[.023,.017],[.001,.017]];
  mesh(new LatheGeometry(china.map(p=>new Vector2(...p)),36),2.646,.838,basinZ,white);
  cyl(2.646,.857,basinZ,.022,.005,ash,.022,18);
  for (const height of [0.534, 0.711]) box(2.526, height, basinZ, 0.018, 0.164, 0.49, oak);
  bar(2.502, 0.746, basinZ - 0.11, 2.502, 0.746, basinZ + 0.11, 0.009, gold);
  for (const s of [-1, 1])
    bar(2.502, 0.746, basinZ + 0.105 * s, 2.527, 0.746, basinZ + 0.105 * s, 0.006, gold);
  const spout=new CatmullRomCurve3([[2.826,.844],[2.826,1.027],[2.814,1.094],
    [2.755,1.12],[2.695,1.104],[2.67,1.049]].map(([x,y])=>new V(x,y,basinZ)));
  mesh(new TubeGeometry(spout,16,.012,8),0,0,0,gold);
  cyl(2.826,.848,basinZ,.024,.021,gold);
  cyl(2.669,1.044,basinZ,.015,.023,gold);
  bar(2.826,.959,basinZ,2.826,.959,basinZ+.036,.011,gold);
  bar(2.826,.956,basinZ+.034,2.81,1.022,basinZ+.034,.006,gold);
  // Task light above the mirror, shielded toward the viewer.
  box(2.808,1.974,basinZ,.124,.027,.392,dark);
  glow(()=>box(2.789,1.958,basinZ,.063,.007,.357,white));
  lamp(2.726,1.911,basinZ,.25,.46,1);
  cyl(2.843, 1.61, Y + 0.432, 0.278, 0.031, black, 0.278, 32, 0, PI / 2);
  cyl(2.822, 1.61, Y + 0.432, 0.263, 0.018, flat("b2beb9"), 0.263, 32, 0, PI / 2);
}

// Plants use layered cutouts attached to curved surfaces. The trunk is modelled separately.
function patch(p, u, v, m, repeatX = 1, repeatY = 1, bend = 0, N = 1, flip = false) {
  const n = u.clone().cross(v).normalize();
  for (let y = 0; y <= 1; y++)
    for (let i = 0; i <= N; i++) {
      let q = i / N,
        at = p
          .clone()
          .addScaledVector(u, q)
          .addScaledVector(v, y)
          .addScaledVector(n, 4 * q * (q - 1) * bend);
      let a = vertex(
        at,
        n,
        (flip ? 1 - q : q) * repeatX * 0.999 + 0.0005,
        (1 - y) * repeatY * 0.999 + 0.0005,
        m,
        null,
      );
      if (y && i) {
        tri(a - N - 2, a - N - 1, a);
        tri(a - N - 2, a, a - 1);
      }
    }
}
function plantLayer(x, y, z, w, h, id, ang = 0, l = 1, flip = false) {
  const width = new V(w * cos(ang), 0, w * sin(ang));
  let m = mat(26 + id);
  m.rgb = [l, l, l];
  patch(
    new V(x, y, z).addScaledVector(width, -0.5),
    width,
    new V(0.014, h, 0.02),
    m,
    1,
    1,
    w * 0.109,
    w < 1.25 ? 3 : 5,
    flip,
  );
}
function shrub(x, y, z, w, h, id, light = 1) {
  let r = rnd() * 0.65 - 0.28;
  plantLayer(x, y, z, w, h, id, r, light, rnd() > 0.5);
  plantLayer(x, y, z, w * 0.93, h * 0.9, id, r + PI * 0.42, light * 0.92, rnd() > 0.5);
  plantLayer(x, y, z, w * 0.97, h * 0.85, id, r - PI * 0.37, light * 0.86, rnd() > 0.5);
}
function frangipani(x, z, s) {
  let bark = mat(12, "ae9473", 1.28),
    xyz = [
      [0, 0, 0],
      [-0.064, 0.46, 0],
      [-0.036, 1, 0.028],
      [-0.13, 1.46, 0.019],
      [0.04, 1.91, 0],
    ];
  function limb(a, b, r, t) {
    bar(x + s * a[0], s * a[1], z + s * a[2], x + s * b[0], s * b[1], z + s * b[2], r * s, bark, t * s, 9);
  }
  for (let i = 0; i < 4; i++) limb(xyz[i], xyz[i + 1], 0.069 - 0.009 * i, 0.062 - 0.009 * i);
  for (let j = 0; j < 9; j++) {
    let a = 2.4 * j,
      d = 0.46 + rnd() * 0.62,
      tx = d * cos(a),
      ty = 2.06 + 0.87 * rnd(),
      tz = d * sin(a);
    let p = xyz[3 + (j % 2)],
      mid = [tx * 0.62, ty - 0.36, tz * 0.62];
    limb(p, mid, 0.027, 0.018);
    limb(mid, [tx, ty, tz], 0.019, 0.011);
    for (let k = 0; k < 3; k++) {
      let b = k * 2.01 + a,
        r = 0.22 * sqrt(rnd()),
        ix = tx + r * cos(b),
        iz = tz + r * sin(b);
      let top = [ix, ty + 0.14, iz];
      limb([tx, ty - 0.013, tz], top, 0.012, 0.008);
      let id = k === 1 && j % 3 !== 1 ? 6 : 8,
        size = (id === 6 ? 0.59 : 0.81) * s;
      plantLayer(
        x + ix * s,
        (ty - 0.026) * s,
        z + iz * s,
        size,
        size * 0.86,
        id,
        k * 1.17 + 0.24 * j,
        id === 6 ? 0.91 : 0.82,
        k === 1,
      );
    }
  }
}
function landscaping(A) {
  let c = cast,
    lt = lighting;
  lighting = 3;
  cast = false;
  for (let j = 0; j < 11; j++) {
    let z = -0.35 - (j * (A - 0.91)) / 10;
    shrub(2.65, 0.02, z, 0.82, 0.81 + 0.34 * rnd(), j % 4 === 1 ? 4 : 1, 0.71);
    shrub(1.93, 0.03, z, 0.86, 0.41 + 0.33 * rnd(), j % 3 === 0 ? 7 : 3, 0.86);
    shrub(1.534, 0.017, z, 0.49, 0.31 + 0.15 * rnd(), j % 3 === 1 ? 7 : 5, 0.9);
  }
  for (let j = 0; j < 6; j++)
    shrub(1.56 + j * 0.25, 0.037, -A + 0.33, 0.475, 0.31 + 0.178 * rnd(), j % 3 === 0 ? 7 : 5, 0.92);
  for (let h of [-1, 1]) {
    let x = h * 3.28;
    for (let j = 0; j < 5; j++) {
      shrub(x, -0.25, -0.68 - 0.76 * j, 1 + 0.24 * rnd(), 1.16 + rnd() * 0.45, j === 2 ? 4 : 7, 0.78);
      shrub(x + h * 0.49, -0.21, -0.64 - 0.79 * j, 1.24, 1.73 + rnd() * 0.83, 1, 0.74);
    }
    plantLayer(h * 3.994, -0.3, -0.97, 3.09, 4.65, 0, 0.07 * h, 0.86, h === 1);
    plantLayer(h * (nara ? 5.42 : 4.57), -0.34, 2.68, 4.53, 8.9, 2, -0.04, 0.96, h === -1);
    plantLayer(h * 4.46, -0.32, -3.35, 3.61, 4.12, 0, -0.16, 0.75, h === 1);
    plantLayer(h * (nara ? 5.36 : 4.51), 0.86, 1.26, 4.29, 5.22, 8, 0.06, 0.79, h === -1);
    plantLayer(h * 3.77, -0.26, -11.095, 3.64, 5.45, 0, 0.06, 0.8, h === -1);
    plantLayer(h * 6.61, -0.26, -11.41, 5.41, 9.23, 2, 0.09, 0.87);
    for (let j = 0; j < 7; j++) shrub(h * (j * 0.748 + 0.32), -0.18, -11.398, 1.15, 0.93, 1, 0.75);
    for (let j = 0; j < 4; j++)
      shrub(h * (j * 0.85 + 0.2), -0.12, D + 1.04, 1.12, 1.43 + rnd() * 0.75, 7, 0.81);
  }
  plantLayer(-1.41, 0.03, D + 1.585, 3.24, 4.114, 0, 0, 0.95);
  lighting = lt;
  cast = c;
  frangipani(2.395, -2.33, big ? 1 : 0.884);
}
function panes() {
  let c = cast,
    lt = lighting;
  cast = false;
  lighting = 3;
  function glass(a, b, sill, top, z, open = false) {
    let x = (a + b) / 2;
    for (let j = 0; j < 2; j++) {
      let l = j ? x : a,
        r = j ? b : x;
      if (open && j === 0) isDoor = 3;
      patch(
        new V(l + 0.014, sill, z - 0.008 * j),
        new V(r - l - 0.028, 0, 0),
        new V(0, top - sill, 0),
        mat(23, "ffffff"),
        1,
        1,
        0,
        1,
        j === 0,
      );
      if (isDoor === 3) {
        box(l + 0.019, (top + sill) * 0.5, z, 0.036, top - sill, 0.06, black);
        box(l + 0.062, (top + sill) * 0.5, z, 0.022, 0.144, 0.095, black);
        isDoor = 0;
      }
    }
  }
  glass(1.32, 2.57, 0.31, 2.314, -0.041, true);
  glass(-0.99, -0.22, 0.76, 2.175, -0.04);
  if (nara) glass(1.56, 2.55, 3.32, 5.84, -0.046);
  else if (big) glass(1.34, 2.549, 2.54, 4.099, -0.152);
  for (let x of [-6.085, 6.085]) {
    for (let h of [-1, 1]) {
      let xx = x + h * 1.359;
      glass(xx - 0.511, xx + 0.511, 0.276, 2.118, -0.13);
      box(xx, 1.19, -0.145, 0.051, 1.967, 0.041, black);
    }
  }
  lighting = lt;
  cast = c;
}

function exterior() {
  let A = big ? 4.86 : 4.18;
  density = 39;
  box(0, -0.158, 0.02, 5.992, 0.313, 0.158, slate);
  box(-0.838, -0.351, -A / 2, 4.355, 0.119, A, mat(big ? 20 : 8, "ddd9d4", big ? 0.68 : 1.5));
  box(door, -0.075, -0.337, 1.134, 0.147, 0.751, ash);
  box(door, -0.216, -0.764, 1.144, 0.144, 0.492, slate);
  for (let q of [-2.99, 1.33, 2.991]) {
    let len = q === -2.99 ? A : A - 0.15;
    box(q, -0.137, -len / 2, 0.153, 0.424, len, plaster);
    block(q, -len / 2, 0.153, len);
  }
  box(2.16, -0.137, 0.15 - A, 1.736, 0.417, 0.163, plaster);
  block(2.16, -A / 2, 1.67, A);

  const slope = nara ? -0.45 : -0.602;
  if (nara) {
    // Deep opening around a recessed upstairs window, a timber screen and a floating canopy.
    box(0, 6.54, 2.8, 6.06, 0.26, 6.56, cream);
    box(-1.38, 4.85, -0.12, 3.21, 3.45, 0.105, slate);
    box(-1.38, 4.85, -0.195, 2.69, 3.45, 0.052, dark);
    for (let i = 0; i < 17; i++) box(-2.61 + 0.154 * i, 4.9, -0.27, 0.082, 3.35, 0.155, woodV, -0.18);
    for (let x of [0.2, 2.855]) box(x, 4.84, -0.56, 0.295, 3.62, 1.24, cream);
    box(1.52, 6.51, -0.585, 2.96, 0.33, 1.3, cream);
    box(1.52, 6.32, -0.53, 2.38, 0.05, 1.22, teak);
    for (let x of [0.63, 2.41]) spot(x, -0.5, 1.06, 6.27);
    box(-0.05, 2.81, -0.89, 5.9, 0.2, 1.72, dark);
    box(-0.05, 2.678, -0.89, 5.82, 0.07, 1.68, oak);
    box(-2.78, 1.24, -1.5, 0.26, 2.98, 0.35, cream);
    block(-2.78, -1.5, 0.3, 0.4);
    for (let x of [-2.34, -2, -1.66]) box(x, 1.32, -0.13, 0.27, 2.63, 0.12, woodV);
    for (let j = 0; j < 6; j++) box(0.53, -0.28, -1.31 - 0.55 * j, 1.07, 0.063, 0.493, ash);
    spot(0.55, -0.9, 1.3, 2.63);
    lamp(2.13, 0.55, -2.5, 0.9, 0.42, 0);
  } else {
    face(new V(1.33, 0.015, -A + 0.16), new V(1.67, 0, 0), new V(0, 0, A - 0.16), grass, 23, -1);
    // fascia, overhang and tall window
    if (big) {
      box(1.471, 3.648, 0, 2.965, 1.172, 0.126);
      box(1.937, 3.332, -0.079, 1.242, 1.67, 0.059, black);
      for (let x of [1.636, 2.235]) box(x, 3.326, -0.12, 0.545, 1.566, 0.043, mat(4, "a39280"));
      box(-0.719, 2.373, -0.258, 1.646, 0.129, 0.55);
      box(2.33, 3.65, 0.793, 1.336, 1.145, 1.474);
    } else {
      box(1.484, 2.715, -0.08, 1.041, 0.133, 0.081, black);
      box(2.713, 1.161, -0.788, 0.145, 2.382, 0.146);
      block(2.713, -0.788, 0.145, 0.146);
    }
    box(1.372, 2.425, -0.436, 2.954, 0.144, 0.915, plaster);
    spot(door, -0.347, 0.67, 2.347);
    lamp(2.18, 0.65, -2.012, 0.363, 0.315, 0);
    lamp(2.12, 0.48, -3.99, 0.25, 0.3, 0);
    for (let x of [-2.19, -1.653]) box(x, 1.505, -0.139, 0.272, 3.01, 0.228);
    for (let x of [-2.638, 2.785]) {
      box(x, 1.561, -0.158, 0.102, 0.247, 0.136, black);
      for (let dir of [-1, 1]) lamp(x, 1.561 + dir * 0.131, -0.17, 1.7, 0.051, 2, [1, 0.64, 0.234]);
      for (let s of [-1, 1])
        glow(() => box(x, 1.561 + s * 0.124, -0.155, 0.088, 0.022, 0.112, flat("ffe1a3")));
    }

    function pitch(x, y, w) {
      let mid = y + 1.18;
      box(x, mid - 0.09, 1.425, w, 0.181, 4.325, plaster, 0, slope);
      let d = new V(0, -sin(slope), cos(slope));
      for (let i = 0; i < 16; i++) {
        let k = (i - 7.5) * 0.271;
        let p = new V(x, mid + 0.047 - k * sin(slope), 1.425 + k * cos(slope));
        box(p.x, p.y, p.z, w + 0.024, 0.069, 0.291, roof, 0, slope - 0.077, 0, 10);
        let n = new V(0, cos(slope), sin(slope));
        let start = p
          .clone()
          .add(new V(-w / 2, 0, 0))
          .addScaledVector(n, 0.063)
          .addScaledVector(d, -0.136);
        let span = d.clone().multiplyScalar(0.273).addScaledVector(n, -0.019);
        let nn = span
          .clone()
          .cross(new V(1, 0, 0))
          .normalize();
        let v = vs.length;
        for (let a = 0; a < 2; a++)
          for (let b = 0; b < 2; b++)
            vertex(
              start
                .clone()
                .add(new V(b * w, 0, 0))
                .addScaledVector(span, a),
              nn,
              (b * w) / 2.04,
              (6 - (i % 7) + 1 - a) / 7,
              mat(22, "cececc"),
            );
        tri(v, v + 1, v + 2);
        tri(v + 1, v + 3, v + 2);
      }
    }
    box(0, H + 0.075, 0.2, 5.97, 0.22, 0.42, plaster);
    pitch(-1.402, H + 0.08, 3.26);
    pitch(1.515, big ? 4.23 : H + 0.216, 3.064);
    box(0, H + 0.432, D - 0.9, 5.95, 0.293, 3.46, roof, 0, 0.331);
    for (let i of [-1, 1]) {
      let F = i === -1 ? H + 0.08 : big ? 4.23 : H + 0.216;
      box(i * 2.978, F + 1.166, 1.445, 0.156, 0.654, 4.45, plaster, 0, slope);
      box(i * 2.94, H + 0.21, 1.993, 0.135, 1.063, 3.977);
    }
  }
  density = 0;
  landscaping(A);
  density = 10;
  box(0, -0.461, -8.27, 36, 0.3, 7.94, mat(9, "aaaeb3", 2));
  box(0, -0.42, -4.46, 34, 0.209, 1.05, ash);
  box(0, -0.528, 3.7, 37, 0.39, 33, grass);
  box(0, -0.235, -11.52, 31, 0.263, 1.99, mat(20, "dcdad3", 0.57));
  box(0, -0.206, -10.58, 31, 0.301, 0.176, plaster);
  for (let j = -2; j <= 2; j++) {
    let x = 5.9 * j + 0.74;
    box(x, 1.384, -14, 5.852, 3.1, 2, cream);
    box(x, 3.333, -14, 5.999, 0.271, 4, roof, 0, 0.41);
    box(x - 1.1, 0.905, -12.92, 1.472, 1.66, 0.17, flat("40525b"));
    for (let x0 of [-1.83, -1.1, -0.37]) box(x + x0, 0.905, -12.82, 0.052, 1.692, 0.04, dark);
    for (let y0 of [1.4, 1.735]) box(x - 1.1, y0, -12.82, 1.5, 0.055, 0.04, dark);
    box(x, 2.79, -12.915, 5.82, 0.27, 0.194, teak);
    box(x + 0.48, 0.905, -12.923, 0.901, 2.161, 0.166, teak);
    box(x, 2.201, -12.648, 5.671, 0.183, 1.098, plaster);
    box(x + 2.49, 0.94, -12.24, 0.36, 2.451, 0.371, plaster);
    box(x + 1.26, 0.301, -11.915, 2.694, 1.08, 0.632, mat(13, "9eaa84", 1.68));
  }
  for (let i of [-1, 1]) {
    let x = i * 6.085;
    box(x, 1.467, 2.957, 5.96, 3.426, 5.975, cream);
    box(x, 3.86, 1.51, 6.045, 0.231, 4.378, roof, 0, slope);
    box(x, 1.117, -0.065, 0.955, 2.446, 0.09, teak);
    for (let t of [-1, 1]) box(x + t * 1.359, 1.207, -0.076, 1.148, 1.94, 0.096, black);
    box(x, 2.486, -0.441, 4.44, 0.168, 1.036, plaster);
    box(x, -0.35, -A / 2, 6.142, 0.109, A, mat(20, "f2eeea", 0.72));
    box(x + 0.19, 0.135, -2.1, 1.682, 0.815, 3.718, mat(13, "b4ba81", 1.81));
    box(i * 4.134, 1.03, D + 1.511, 0.12, 2.634, 5.82, plaster);
  }
  box(0, 0.89, D + 1.827, 9, 2.376, 0.14, cream);
  box(0, 0.487, D + 1.339, 9, 1.679, 0.592, mat(13, "aaba84", 1.56));
  density = 0;
  panes();
  lighting = 3;
  cast = false;
  if (nara)
    for (let i = -6; i <= 6; i++) {
      plantLayer(
        i * 3.97,
        -0.24,
        -18.6 + cos(i * 4),
        6.7,
        7.65 + 1.6 * cos(i * 13.7),
        i % 2 === 0 ? 2 : 0,
        0,
        0.92,
        i % 3 === 0,
      );
    }
  let count = 48;
  for (let i = 0; i <= count; i++) {
    let t = i / count,
      a = t * 2 * PI + 1.5,
      b = vs.length;
    for (let y of [-23, 48])
      vertex(new V(39 * sin(a), y, 39 * cos(a)), new V(0, 1, 0), t * 2, (48 - y) / 71, mat(21));
    if (i) {
      tri(b - 2, b - 1, b);
      tri(b - 1, b, b + 1);
    }
  }
  face(new V(-60, 44, -60), new V(120, 0, 0), new V(0, 0, 120), flat("a6c4e7"), 0);
  // The active leaf is rotated by the player proximity controller

  isDoor = 2;
  density = 0;
  const sm = mat(1, "a68f78", 1.54, true);
  box(2.122, 1.075, Y + 0.105, 0.897, 2.15, 0.042, sm);
  for (let j = 0; j < 6; j++) box(1.754 + j * 0.148, 1.067, Y + 0.105, 0.145, 2.09, 0.05, sm);
  box(1.805, 1.101, Y + 0.074, 0.036, 0.238, 0.018, black);
  box(1.805, 1.101, Y + 0.137, 0.036, 0.238, 0.018, black);
  isDoor = 1;
  density = 0;
  const leafHeight = 2.195;
  box(door, leafHeight / 2, 0, dR - dL - 0.055, leafHeight, 0.065, walnut);
  for (let i = 0; i < 14; i++)
    box(door, 0.082 + i * 0.154, 0, dR - dL - 0.15, 0.149, 0.074, mat(0, "d1b095", 1.6));
  for (let e of [-1, 1])
    box(
      door + e * ((dR - dL) * 0.5 - 0.053),
      leafHeight / 2,
      0,
      0.05,
      leafHeight,
      0.082,
      mat(0, "ae8f73", 1.68, true),
    );
  for (let f of [-1, 1]) {
    cyl(dR - 0.128, 1.034, 0.077 * f, 0.017, 0.438, black);
    for (let h of [0.844, 1.224]) bar(dR - 0.128, h, 0.026 * f, dR - 0.128, h, 0.078 * f, 0.014, black);
  }
}

// Shallow timber fronts follow the slope of the stair stringer. The end at the
// kitchen is a full-height pantry. Reuse the stair footprint for collision.
function stairStorage(run, rise) {
  const first = 1 + 2 * run,
    width = 2 * run;
  const end = first + 8 * width;
  const slope = Math.atan2(rise, run);
  const height = (z) => ((z - 1) * rise) / run - 0.089;
  const doors = [mat(1, "e5cbb0", 1.6), mat(1, "edd7c1", 1.6)];
  box(-1.658, 0.046, (first + end) / 2, 0.069, 0.092, end - first, dark);
  for (let i = 0; i < 8; i++) {
    const a = first + i * width + 0.0035,
      b = a + width - 0.007;
    // Keep the wood grain vertical even where the top is cut on a slope.
    const base = new V(-1.604, 0.087, a);
    const up = new V(0, height(a) - 0.087, 0),
      across = new V(0, 0, b - a);
    const panel = vs.length;
    face(base, up, across, doors[i % 2]);
    vs[panel + 3].p.y = height(b);
    vs[panel + 3].u += (height(b) - height(a)) / doors[i % 2].s;
    const handle = min(1.043, height(b) - 0.146);
    for (const v of [-0.048, 0.048]) box(-1.586, handle + v, b - 0.046, 0.039, 0.012, 0.012, black);
    box(-1.566, handle, b - 0.046, 0.013, 0.158, 0.015, dark);
    box(-1.643, (height(a) + 0.087) / 2, a, 0.074, height(a) - 0.087, 0.01, walnut);
  }
  box(-1.648, H / 2, end, 0.088, H, 0.018, walnut);
  // A continuous sloped oak trim below the noses and shadow gaps between fronts.
  const span = end - first;
  box(
    -1.647,
    height((first + end) / 2) + 0.048,
    (first + end) / 2,
    0.104,
    0.084,
    span / cos(slope),
    oak,
    0,
    -slope,
  );
  block(-1.63, (first + end) / 2, 0.118, span);
}

// A sequence of framed botanical prints made from the same palette as the rooms.
function botanical(x, y, z, hand, side = 1) {
  const start = vs.length,
    firstChart = charts.length;
  const oldCast = cast;
  box(x, y, z, 0.041, 0.786, 0.548, walnut);
  box(x + 0.021, y, z, 0.009, 0.754, 0.516, cream);
  cast = false;
  box(x + 0.027, y, z, 0.006, 0.63, 0.418, flat(hand > 0 ? "cab899" : "e4d6c0"));
  oval(x + 0.033, y + 0.145, z - 0.071 * hand, 0.108, 0.108, 0, flat(hand > 0 ? "e2c896" : "bc724a"));
  const ink = flat(hand > 0 ? "44503b" : "6a7557");
  bar(x + 0.039, y - 0.31, z - 0.094 * hand, x + 0.039, y + 0.161, z + 0.103 * hand, 0.004, ink);
  for (let j = 0; j < 6; j++) {
    const sign = j % 2 ? -1 : 1,
      t = j * 0.061;
    const reach = 0.092 - j * 0.004;
    oval(
      x + 0.04 + j * 0.001,
      y - 0.28 + t + 0.56 * reach,
      z + hand * ((t + 0.03) * 0.42 - 0.094 + sign * 0.72 * reach),
      reach,
      0.032,
      hand * sign * 0.92,
      ink,
    );
  }
  cast = oldCast;
  if (side < 0) {
    for (const v of vs.slice(start)) {
      v.p.x = 2 * x - v.p.x;
      v.n.x *= -1;
    }
    for (const c of charts.slice(firstChart)) {
      c.p.x = 2 * x - c.p.x;
      for (const u of [c.n, c.e, c.d]) u.x *= -1;
    }
  }
}

// Nara: two 6 x 6 m floors, rear stair landing, bedrooms along the east side.
function stairs() {
  box(-2.94, H + 0.09, 2.93, 0.12, 0.182, 3.87, plaster);
  box(-2.28, 3.82, 1.01, 1.2, 0.968, 0.126, cream);
  box(-2.28, 4.32, 1.01, 1.2, 0.05, 0.165, teak);

  const run = 3.86 / 18,
    rise = level / 18;
  for (let i = 0; i < 18; i++) {
    const z = 1 + (i + 0.5) * run,
      h = (i + 1) * rise;
    box(-2.27, (h - 0.048) / 2, z, 1.18, h - 0.048, 0.215, cream);
    box(-2.27, h - 0.024, z - 0.008, 1.21, 0.048, 0.231, teak);
    box(-2.27, h - 0.042, z - 0.124, 1.205, 0.009, 0.004, walnut);
    const edge = z - run / 2;
    box(-2.644, h - 0.089, edge - 0.004, 0.187, 0.04, 0.011, dark);
    glow(() => box(-2.644, h - 0.089, edge - 0.011, 0.154, 0.018, 0.006, flat("fff6d5")));
    lamp(-2.644, h - 0.082, edge - 0.048, 0.1, 0.104, 1);
    box(-1.684, h + 0.435, z, 0.027, 0.87, 0.027, black);
  }
  bar(-1.684, 0.956, 1, -1.684, level + 0.956, 4.86, 0.042, walnut, 0.042, 14);
  stairStorage(run, rise);
  for (let i = 0; i < 4; i++) {
    const z = 1.63 + i * 0.834;
    botanical(-2.86, 1.567 + ((z - 1) * rise) / run, z, i % 2 ? -1 : 1);
  }
  art(-0.116, 1.553, 1.896, 0.794, 1.036, -1, false);
  lamp(-0.51, 2.72, 1.89, 0.66, 0.25);
  block(-1.67, 2.93, 0.08, 3.86);
  for (let [a, b, c, d] of [
    [-3, -1.64, 0, 1],
    [-3, -1.64, 4.86, 6],
    [-1.64, 3, 0, 6],
  ])
    box((a + b) * 0.5, H + 0.09, (c + d) * 0.5, b - a, 0.18, d - c, plaster);
}
function balcony() {
  // The open half of the two-track slider lines up with the path past the bed.
  box(1.525, 3.147, -0.93, 2.95, 0.236, 1.89, cream);
  box(1.525, 3.27, -0.94, 2.86, 0.022, 1.87, dark);
  for (let i = 0; i < 15; i++)
    box(1.525, 3.288, -0.062 - i * 0.125, 2.85, 0.024, 0.121, i % 3 === 0 ? walnut : teak);
  for (let x of [0.46, 1.55, 2.55]) box(x, 4.57, 0, 0.062, 2.54, 0.154, black);
  box(1.51, 5.825, 0, 2.12, 0.072, 0.164, black);
  for (let z of [-0.056, 0.018, 0.059]) box(1.51, 3.31, z, 2.11, 0.018, 0.016, dark);
  for (let z of [-0.034, 0.036]) {
    for (let x of [1.605, 2.49]) box(x, 4.56, z, 0.042, 2.46, 0.05, dark);
    for (let y of [3.36, 5.77]) box(2.05, y, z, 0.93, 0.058, 0.05, dark);
  }
  for (let s of [-1, 1]) {
    for (let y of [4.23, 4.53]) bar(1.55, y, 0, 1.55, y, s * 0.138, 0.012, black);
    bar(1.55, 4.21, s * 0.138, 1.55, 4.55, s * 0.138, 0.014, gold);
  }
  block(2.05, 0, 1.055, 0.16);
  for (let x of [0.205, 2.845]) {
    block(x, -0.92, 0.296, 1.84);
    box(x, 4.31, -1.478, 0.085, 0.055, 0.7, walnut);
    for (let k = 0; k < 6; k++) box(x, 3.79, -1.21 - k * 0.115, 0.023, 1, 0.024, black);
  }
  block(1.52, -1.82, 2.72, 0.075);
  for (let y of [3.4, 4.27]) box(1.525, y, -1.82, 2.68, 0.041, 0.043, black);
  box(1.525, 4.318, -1.82, 2.734, 0.06, 0.09, teak);
  for (let i = 0; i <= 24; i++)
    box(0.205 + 0.11 * i, 3.79, -1.82, 0.019, i % 6 === 0 ? 1 : 0.945, 0.028, black);
  // Slatted lounge chair, turned legs, slip cushion and a side table.
  const cx = 2.103,
    cz = -0.61;
  block(cx, cz, 0.82, 0.796);
  for (let side of [-1, 1]) {
    const x = cx + side * 0.36;
    for (let f of [-1, 1]) bar(x, 3.3, cz + f * 0.36, x, 3.895, cz + f * 0.287, 0.025, walnut, 0.035);
    soft(x, 3.89, cz, 0.092, 0.064, 0.755, teak, 0.02);
    box(x, 3.58, cz, 0.06, 0.09, 0.75, walnut);
  }
  for (let i = 0; i < 6; i++) box(cx, 3.593, cz - 0.29 + i * 0.116, 0.702, 0.046, 0.097, teak);
  for (let i = -3; i <= 3; i++) box(cx + i * 0.097, 3.914, cz + 0.314, 0.068, 0.696, 0.036, teak, 0, 0.16);
  soft(cx, 3.676, cz - 0.03, 0.657, 0.152, 0.654, linen, 0.07);
  soft(cx, 3.971, cz + 0.212, 0.658, 0.58, 0.132, linen, 0.058, 0, 0.18);
  pillow(cx, 3.925, cz + 0.063, 0.166, 0.34, 0.502, moss, -PI / 2, 0.14);
  cyl(1.57, 3.32, -1.15, 0.168, 0.035, dark);
  cyl(1.57, 3.535, -1.15, 0.026, 0.411, black);
  cyl(1.57, 3.759, -1.15, 0.208, 0.04, teak, 0.208, 28);
  cyl(1.56, 3.791, -1.124, 0.093, 0.017, cream);
  cyl(1.56, 3.843, -1.124, 0.04, 0.092, white, 0.054);
  cyl(1.56, 3.888, -1.124, 0.048, 0.006, walnut, 0.048, 26);
  cyl(1.56, 3.892, -1.124, 0.053, 0.004, cream, 0.053, 26);
  cyl(1.56, 3.895, -1.124, 0.046, 0.002, flat("412417"), 0.046, 26);
  mesh(new TorusGeometry(0.029, 0.007, 5, 14), 1.61, 3.848, -1.124, cream);
  block(1.57, -1.15, 0.39, 0.39);
  for (let x of [0.47, 2.599]) {
    plant(x, level, -1.48, x < 1 ? 0.94 : 0.673);
    block(x, -1.48, 0.33, 0.33);
  }
}

const bedroomDoors = [];
function bedroomDoor(z, direction) {
  const first = vs.length,
    previousDensity = density,
    wasCasting = cast;
  // The same leaf can slide into the wall from either side of the landing.
  // Store contiguous vertex spans for both the GPU and software renderer.
  cast = false;
  density = 0;
  box(0, level + 1.086, z, 0.042, 2.158, 0.924, mat(1, "ffebcd", 1.32, true), 0, 0, 0, 22);
  for (const side of [-1, 1]) {
    for (const dz of [-0.367, 0.367]) box(0.022 * side, level + 1.086, z + dz, 0.004, 2.144, 0.007, walnut);
    for (const y of [0.231, 1.763]) box(0.022 * side, level + y, z, 0.004, 0.007, 0.73, walnut);
    const pull = z - direction * 0.314;
    box(side * 0.024, level + 1.054, pull, 0.008, 0.227, 0.049, black);
    box(side * 0.029, level + 1.054, pull, 0.005, 0.188, 0.027, gold);
  }
  cast = wasCasting;
  density = previousDensity;
  bedroomDoors.push({ first, count: vs.length - first, z, travel: direction * 0.956 });
}

function parquet() {
  // Continuous staggered oak boards, cut around the stair void. Only the
  // wear surface is visible, the structural slab already closes the floor.
  const shades = ["edd9c3", "f7e7d7", "f6dec6", "ead6c2", "e5cdb7"];
  for (const [lo, hi, left] of [
    [0, 1, -2.88],
    [1, 4.86, -1.64],
    [4.86, 6, -2.88],
  ])
    face(new V(left, level + 0.001, hi), new V(2.88 - left, 0, 0), new V(0, 0, lo - hi), walnut, 0);
  for (let row = 0; row < 30; row++) {
    const start = row * 0.2,
      end = start + 0.2;
    for (const [a, b, left] of [
      [start, min(end, 1), -2.88],
      [max(1, start), min(4.86, end), -1.64],
      [max(start, 4.86), end, -2.88],
    ]) {
      if (b - a < 0.001) continue;
      for (let x = -2.88 - (row % 3) * 0.516; x < 2.88; x += 1.548) {
        const lo = max(x, left),
          hi = min(x + 1.548, 2.88);
        if (hi - lo < 0.005) continue;
        face(
          new V(lo + 0.001, level + 0.004, b - 0.001),
          new V(hi - lo - 0.002, 0, 0),
          new V(0, 0, 0.002 + a - b),
          mat(1, pick(shades), 1.65),
          46,
        );
      }
    }
  }
  for (const x of [-0.071, 0.071]) {
    for (const [a, b] of [
      [0.06, 1.729],
      [2.86, 3.14],
      [4.271, 5.94],
    ])
      box(x, level + 0.046, (a + b) / 2, 0.022, 0.091, b - a, oak);
  }
  for (const z of [2.295, 3.705]) box(0, level + 0.006, z, 0.152, 0.009, 0.917, walnut);
}

function landing() {
  // The end of the gallery becomes a built-in reading bench and an illuminated print.
  const x = -0.84;
  block(x, 0.347, 1.482, 0.565);
  box(x, level + 0.208, 0.328, 1.476, 0.404, 0.525, walnut);
  for (let s of [-1, 1]) {
    box(x + s * 0.365, level + 0.236, 0.607, 0.717, 0.315, 0.034, oak);
    box(x + s * 0.365, level + 0.309, 0.633, 0.146, 0.014, 0.024, dark);
  }
  box(x, level + 1.446, 0.08, 1.47, 2.239, 0.043, clay);
  for (let i = 0; i < 6; i++) box(-1.55 + i * 0.06, level + 1.481, 0.115, 0.034, 2.17, 0.046, woodV);
  soft(x, level + 0.482, 0.36, 1.456, 0.145, 0.531, moss, 0.059);
  pillow(-1.311, level + 0.724, 0.296, 0.197, 0.386, 0.416, linen, PI / 2, 0.06, -0.32);
  pillow(-0.986, level + 0.706, 0.298, 0.174, 0.336, 0.354, rust, PI / 2, -0.08, -0.32);
  books(-0.344, level + 0.554, 0.387, 2);
  box(-0.697, level + 1.591, 0.116, 0.896, 1.11, 0.044, walnut);
  box(-0.697, level + 1.591, 0.139, 0.858, 1.072, 0.009, cream);
  patch(new V(-1.062, level + 1.135, 0.147), new V(0.73, 0, 0), new V(0, 0.911, 0), mat(25));
  box(-0.697, level + 2.297, 0.181, 0.045, 0.036, 0.168, gold);
  box(-0.697, level + 2.297, 0.267, 0.539, 0.039, 0.047, gold);
  glow(() => box(-0.697, level + 2.273, 0.267, 0.492, 0.009, 0.029, white));
  lamp(-0.697, level + 2.224, 0.337, 0.366, 0.173);
  // Oak rail, recessed panels, and a runner on the landing.
  for (let j = 0; j < 4; j++) {
    const z = 1.148 + j * 1.049;
    for (const e of [-1, 1]) {
      box(-1.622, level + 0.503, z + e * 0.469, 0.026, 0.76, 0.025, clay);
      box(-1.622, level + 0.503 + e * 0.368, z, 0.026, 0.025, 0.931, clay);
    }
  }
  box(x, level + 0.008, 2.798, 0.882, 0.007, 3.952, rug);
  for (const side of [-1, 1]) {
    box(x + 0.394 * side, level + 0.013, 2.798, 0.021, 0.003, 3.862, moss);
    box(x, level + 0.013, 2.798 + side * 1.924, 0.802, 0.003, 0.021, moss);
  }
  for (const z of [0.473, 5.516]) {
    const u = z < 1 ? -0.404 : -1.173;
    bar(u, level + 3.113, z, u, level + 2.461, z, 0.007, black);
    cyl(u, level + 3.092, z, 0.059, 0.052, dark);
    cyl(u, level + 2.465, z, 0.035, 0.134, gold);
    glow(() => ball(u, level + 2.299, z, 0.117, 0.122, 0.117, white, 0, 0, 0, 18));
    lamp(u, level + 2.244, z, 0.61, 0.19, 0);
  }
  // Slim console and brass-framed wall clock opposite the bench.
  box(-0.79, level + 1.358, 5.907, 1.406, 2.708, 0.071, mat(3, "aeb19a"));
  for (let j = 0; j < 8; j++) box(-1.534 - 0.061 * j, level + 1.358, 5.891, 0.034, 2.708, 0.105, woodV);
  cyl(-0.82, level + 1.693, 5.849, 0.44, 0.046, gold, 0.44, 48, PI / 2);
  cyl(-0.82, level + 1.693, 5.821, 0.416, 0.017, cream, 0.416, 48, PI / 2);
  for (let i = 0; i < 12; i++) {
    let a = (i * PI) / 6;
    box(-0.82 + 0.363 * sin(a), level + 1.693 + 0.363 * cos(a), 5.807, 0.013, 0.048, 0.011, dark, 0, 0, -a);
  }
  for (const [a, l] of [
    [-1.14, 0.209],
    [0.51, 0.304],
  ])
    bar(-0.82, level + 1.693, 5.79, -0.82 + l * sin(a), level + 1.693 + l * cos(a), 5.79, 0.01, dark);
  cyl(-0.82, level + 1.693, 5.78, 0.028, 0.018, gold, 0.028, 16, PI / 2);
  block(-0.794, 5.787, 1.36, 0.217);
  box(-0.794, level + 0.829, 5.755, 1.36, 0.062, 0.228, oak);
  for (const x of [-1.411, -0.179]) box(x, level + 0.405, 5.755, 0.057, 0.81, 0.221, woodV);
  vase(-1.26, level + 0.86, 5.753, 1.06);
  sprig(-1.26, level + 1.034, 5.753, 0.64, 7);
  vase(-0.383, level + 0.86, 5.758, 0.798, flat("87452c"));
  botanical(-0.079, level + 1.595, 4.951, -1, -1);
  lamp(-0.71, level + 2.432, 3, 0.535, 0.26);
}

function upstairs() {
  let vi = vs.length,
    ci = charts.length,
    li = lamps.length;
  // Build furnishings in local coordinates, then rotate the entire floor by a half turn.
  partition(-2.94, 0, D);
  partition(2.94, 0, D);
  wall(-3, -2.55, D);
  wall(-2.55, -0.46, D, plaster, H - 2.54, 2.54);
  wall(-0.46, 3, D);
  wall(-3, -2.5, 0);
  pane(-2.5, -0.88, 0, 0.65, 2.54, plaster, true);
  wall(-0.88, 3, 0);
  wall(-2.88, 0, B, clay);
  partition(0, 0, 1.82);
  passage(0, 1.82, 2.77);
  partition(0, 2.77, 3.23);
  passage(0, 3.23, 4.18);
  partition(0, 4.18, D);
  bedding(-1.7, B * 0.438, 0);
  bedding(-1.7, D - B * 0.48, 1);
  for (let z of [1.4, 4.6]) {
    spot(-1.47, z, 1.85);
    spot(0.88, z, 1.18);
  }
  for (let z of [0.31, 5.66]) lamp(-1.46, 1.67, z, 1.08, 1.18, 0, [0.86, 0.91, 1.04]);
  for (let v of vs.slice(vi)) {
    v.p = new V(-v.p.x, v.p.y + level, D - v.p.z);
    v.n = new V(-v.n.x, v.n.y, -v.n.z);
  }
  for (let c of charts.slice(ci)) {
    c.p = new V(-c.p.x, c.p.y + level, D - c.p.z);
    for (let k of ["d", "e", "n"]) c[k] = new V(-c[k].x, c[k].y, -c[k].z);
  }
  for (let k = li; k < lamps.length; k += 9) {
    lamps[k] *= -1;
    lamps[k + 1] += level;
    lamps[k + 2] = D - lamps[k + 2];
  }
  for (let b of blocks) b.splice(0, 4, -b[2], D - b[3], -b[0], D - b[1]);
  block(-1.67, 2.46, 0.09, 4.87);
  block(-2.3, 0.5, 1.34, 1);

  box(-1.67, 3.8, 2.44, 0.08, 1, 4.88, cream);
  box(-1.67, 4.32, 2.44, 0.13, 0.05, 4.88, teak);
  parquet();
  landing();
  bedroomDoor(2.295, -1);
  bedroomDoor(3.705, 1);
}
structure();
living();
if (!nara) {
  bedding(-1.7, B * 0.438, 0);
  bedding(-1.7, D - B * 0.431, 1);
}
kitchen();
bathroom();
let upper;
if (nara) {
  stairs();
  const lower = blocks.splice(0);
  upstairs();
  balcony();
  upper = blocks.splice(0);
  blocks.push(...lower);
}
exterior();
const plan = { type, D, H, B, Y, door, dL, dR, blocks, ...(nara ? { upper, level, bedroomDoors } : {}) };
const outDir = process.argv[3] && process.argv[3] !== "--check" ? process.argv[3] : "public/tours";
const filename = (file) => path.join(outDir, file);
function layout(p) {
  return { ...p, bedroomDoors: p.bedroomDoors?.map(({ count, z, travel }) => ({ count, z, travel })) };
}
// Furniture tessellation may move an index range but must not change a door,
// a collision volume, the balcony route or the building dimensions.
assert.deepEqual(
  layout(JSON.parse(JSON.stringify(plan))),
  layout(JSON.parse(fs.readFileSync("public/tours/p" + type + ".json"))),
);
const size = 2048;
let x = 0,
  y = 0,
  row = 0,
  n = 0;
charts.sort((a, b) => b.h - a.h);
for (let c of charts) {
  if (x + c.w + 2 >= size) {
    x = 0;
    y += row;
    row = 0;
  }
  c.x = x + 1;
  c.y = y + 1;
  c.start = n;
  for (let a = 0; a < 4; a++) {
    let v = vs[c.i + a];
    v.lu = (c.x + 0.5 + (c.w - 1) * (a % 2)) / size;
    v.lv = (c.y + 0.5 + (c.h - 1) * (a >> 1)) / size;
  }
  n += c.w * c.h;
  row = max(row, c.h + 2);
  x += c.w + 2;
}
console.log({ n, y, verts: vs.length, triangles: ids.length / 3 });
if (y + row >= size) throw Error("atlas overflow");

if (process.argv.includes("--check")) {
  const maxBytes = 65544 + 44 * vs.length + 4 * ids.length;
  console.log({ maxBytes, capacity: 6000000 });
  assert(maxBytes <= 6000000 && 6000000 + 44 * vs.length <= 11000000);
  process.exit(0);
}
const pts = new Float32Array((n + vs.length) * 7);
for (let c of charts) {
  let k = c.start * 7;
  for (let j = 0; j < c.h; j++)
    for (let i = 0; i < c.w; i++) {
      let u = (i + 0.13) / (c.w - 0.74),
        v = (j + 0.13) / (c.h - 0.74);
      for (let a of ["x", "y", "z"]) pts[k++] = c.p[a] + c.d[a] * u + c.e[a] * v;
      pts[k++] = c.n.x;
      pts[k++] = c.n.y;
      pts[k++] = c.n.z;
      pts[k++] = c.lit;
    }
}
const vec = new Float32Array(vs.length * 3);
vs.forEach((v, i) => {
  v.p.toArray(vec, i * 3);
  let k = 7 * (i + n);
  v.p.toArray(pts, k);
  v.n.toArray(pts, k + 3);
  pts[k + 6] = v.chart ? 3 : v.lit;
});
let data = [
  new Uint32Array([vs.length, shadow.length / 1, n + vs.length, lamps.length / 9]),
  vec,
  new Uint32Array(shadow),
  pts,
  new Float32Array(lamps),
];

const work = process.env.WUUS_BAKE_DIR || "../outputs/properti-3d/uji";
fs.mkdirSync(outDir, { recursive: true });
const scratch = fs.mkdtempSync(path.join(work, "finish-" + type + "-"));
const raw = path.basename(scratch);
fs.writeFileSync(scratch + "/raw.in", Buffer.concat(data.map((a) => Buffer.from(a.buffer))));
execFileSync(
  "wsl.exe",
  [
    "-d",
    "Ubuntu",
    "--exec",
    "bash",
    "-lc",
    "LD_LIBRARY_PATH=deps/usr/lib/x86_64-linux-gnu OMP_NUM_THREADS=6 ./bake 112 <" +
      raw +
      "/raw.in >" +
      raw +
      "/raw.out",
  ],
  { cwd: work, stdio: "inherit" },
);
const out = fs.readFileSync(scratch + "/raw.out"),
  l = new Float32Array(out.buffer, out.byteOffset, out.length / 4);
if (l.length !== (n + vs.length) * 3) throw Error("Invalid bake length");
finishLighting(l, n, charts, vs, ids);
let pix = Buffer.alloc(size * size * 3, 0);
for (let c of charts) {
  for (let j = -1; j <= c.h; j++)
    for (let i = -1; i <= c.w; i++) {
      let k = ((j + c.y) * size + i + c.x) * 3;
      let a = max(0, min(c.w - 1, i)),
        b = max(0, min(c.h - 1, j)),
        q = (b * c.w + a + c.start) * 3;
      for (let f = 0; f < 3; f++) {
        let val = l[q + f] * 4;
        for (let e of [-1, 1, -c.w, c.w]) {
          let t =
            (e === -1 && a === 0) ||
            (e === 1 && a === c.w - 1) ||
            (e === c.w && b === c.h - 1) ||
            (e === -c.w && b === 0)
              ? 0
              : e;
          val += l[q + t * 3 + f];
        }
        pix[k + f] = min(255, Math.round(val * 18));
      }
    }
}

await sharp(pix, { raw: { width: size, height: size, channels: 3 } })
  .webp({ lossless: true })
  .toFile(filename("l" + type + ".webp"));
const packed = new Float32Array(vs.length * 11);
vs.forEach((v, i) => {
  let k = i * 11;
  v.p.toArray(packed, k);
  packed[k + 3] = v.u;
  packed[k + 4] = v.v;
  packed[k + 5] = v.lu;
  packed[k + 6] = v.lv;
  for (let c = 0; c < 3; c++) packed[k + 7 + c] = Math.round(v.m.rgb[c] * 1024) / 1024;
  packed[k + 10] = v.m.tile + v.door * 64;
});
const lights = Buffer.alloc(vs.length * 3);
vs.forEach((v, i) => {
  for (let c = 0; c < 3; c++) lights[i * 3 + c] = min(255, Math.round(l[3 * (n + i) + c] * 144));
});
let buf = Buffer.concat([
  Buffer.from(new Uint32Array([vs.length, ids.length]).buffer),
  Buffer.from(packed.buffer),
  Buffer.from(new Uint32Array(ids).buffer),
  lights,
]);
// Retain contiguous spans for the two sliding doors. Weld only static geometry.
const optimized = compactMesh(buf, bedroomDoors);
const count = optimized.readUInt32LE(0);
assert(
  65544 + count * 44 + ids.length * 4 <= 6000000 && 6000000 + count * 44 <= 11000000,
  "Model overlaps the software transform buffer: " + count + " vertices / " + ids.length + " indices",
);
fs.writeFileSync(filename("h" + type + ".bin"), gzipSync(optimized, { level: 8 }));
fs.writeFileSync(filename("p" + type + ".json"), JSON.stringify(plan));
console.log("Done", type, optimized.readUInt32LE(0), "vertices");
for (const file of ["raw.in", "raw.out"]) fs.unlinkSync(path.join(scratch, file));
fs.rmdirSync(scratch);
