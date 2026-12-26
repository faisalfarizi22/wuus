// Original material atlas for the 2026 WUUS house collection.
// All patterns are generated here so the new homes do not depend on
// stock texture licences. Run from webuntukusaha: node scripts/properti-3d/make-atlas.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SIZE = 256;
const LAYERS = 21;
const out = path.resolve("public/tours/koleksi");
fs.mkdirSync(out, { recursive: true });

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash = (x, y, s = 0) => {
  let n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453123;
  return n - Math.floor(n);
};
const mod = (a, n) => ((a % n) + n) % n;
const pnoise = (x, y, per, s = 0) => {
  const X = Math.floor(x), Y = Math.floor(y);
  const fx = x - X, fy = y - Y;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash(mod(a, per), mod(b, per), s);
  return lerp(
    lerp(h(X, Y), h(X + 1, Y), ux),
    lerp(h(X, Y + 1), h(X + 1, Y + 1), ux),
    uy,
  );
};
const fbm = (u, v, base, s = 1, oct = 4) => {
  let value = 0, amp = 1, total = 0, freq = base;
  for (let i = 0; i < oct; i++) {
    value += pnoise(u * freq, v * freq, freq, s + i * 13) * amp;
    total += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return value / total;
};
const rgb = (r, g, b) => [clamp(Math.round(r), 0, 255), clamp(Math.round(g), 0, 255), clamp(Math.round(b), 0, 255)];
const mix = (a, b, t) => rgb(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
const hex = (s) => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];

function wood(u, v, { dark = 0, seam = 4, frequency = 18, seed = 1 } = {}) {
  const plank = Math.floor(v * seam);
  const seamDistance = Math.abs((v * seam) % 1 - 0.5);
  const offset = hash(plank, frequency, seed);
  const warp = fbm(u, v, 3, seed, 3) - 0.5;
  const cut = v + warp * 0.045 + offset;
  const fibre = pnoise(u * 6, cut * 96, 6, seed + 4);
  const grain = Math.sin((cut * frequency + fibre * 0.16) * Math.PI * 2);
  const pore = hash(Math.floor(u * 128), Math.floor(v * 256), seed);
  const value = 0.84 + (offset - 0.5) * 0.09 + grain * (0.025 + 0.028 * dark)
    + (fibre - 0.5) * 0.146 + warp * 0.10 + (pore - 0.5) * 0.056
    - smooth(0.487, 0.5, seamDistance) * 0.135;
  return rgb(249 * value, 238 * value, 217 * value);
}

const terrazzoChips = [
  [94, 91, 85], [162, 103, 80], [183, 167, 141], [66, 76, 70], [204, 164, 94], [228, 219, 203],
];
function terrazzo(u, v, seed = 4) {
  const n = 6;
  let x = u * n, y = v * n;
  const cx = Math.floor(x), cy = Math.floor(y);
  let best = 1e9, chip = null;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const gx = mod(cx + i, n), gy = mod(cy + j, n);
      const px = cx + i + 0.2 + hash(gx, gy, seed) * 0.6;
      const py = cy + j + 0.2 + hash(gx, gy, seed + 3) * 0.6;
      const d = Math.hypot(x - px, y - py);
      const radius = 0.045 + hash(gx, gy, seed + 8) * 0.124;
      const ratio = d / radius;
      if (ratio < 1 && ratio < best) {
        best = ratio;
        chip = terrazzoChips[Math.floor(hash(gx, gy, seed + 12) * terrazzoChips.length)];
      }
    }
  const base = hex("eee7da");
  const grain = (pnoise(u * 80, v * 80, 80, 4) - 0.5) * 10;
  const bg = rgb(base[0] + grain, base[1] + grain, base[2] + grain);
  if (!chip) return bg;
  const alpha = 1 - smooth(0.84, 1, best);
  return mix(bg, rgb(...chip), alpha);
}

function encaustic(u, v) {
  const cells = 2, x = (u * cells) % 1, y = (v * cells) % 1;
  const gx = (x + y) / Math.SQRT2, gy = (x - y) / Math.SQRT2;
  const px = x - 0.5, py = y - 0.5;
  if (x < 0.032 || y < 0.032 || x > 0.968 || y > 0.968) return rgb(126, 117, 102);
  const tile = Math.floor(u * cells) + 2 * Math.floor(v * cells);
  const cream = rgb(232, 222, 204), sage = rgb(95, 117, 98), clay = rgb(173, 103, 75), ink = rgb(49, 65, 58);
  const n = (pnoise(u * 70, v * 70, 70, 9) - 0.5) * 10;
  let c = cream;
  const r = Math.hypot(px, py);
  const petal = Math.abs(Math.sin(Math.atan2(py, px) * 4));
  if (Math.abs(px) + Math.abs(py) < 0.43) c = ink;
  if (Math.abs(px) + Math.abs(py) < 0.38) c = clay;
  if (r < 0.36) c = sage;
  if (r < 0.25) c = cream;
  if (r < 0.22 && petal > 0.72) c = clay;
  if (r < 0.13) c = ink;
  if (r < 0.075) c = cream;
  if (Math.abs(gx) < 0.035 && Math.abs(gy) > 0.26 && Math.abs(gy) < 0.44) c = ink;
  if (Math.abs(px) > 0.42 || Math.abs(py) > 0.42) {
    if (Math.abs(px) > 0.43 && Math.abs(py) > 0.43) c = sage;
    if (Math.abs(Math.abs(px) - Math.abs(py)) < 0.028) c = clay;
  }
  return rgb(c[0] + n + (tile % 3 - 1) * 2, c[1] + n, c[2] + n);
}

function artSun(u, v) {
  let c = hex("e9deca");
  const grain = (pnoise(u * 70, v * 70, 70, 7) - 0.5) * 7;
  c = rgb(c[0] + grain, c[1] + grain, c[2] + grain);
  const sun = Math.hypot((u - 0.66) * 0.9, (v - 0.29) * 1.45);
  if (sun < 0.19) c = hex("bd6746");
  if (v > 0.62) c = hex("c7b091");
  if (v > 0.72 && v < 0.84) {
    const arch = Math.abs(u - 0.36) < 0.22 && v > 0.735 + 0.075 * Math.pow((u - 0.36) / 0.22, 2);
    if (arch) c = hex("6f7f6b");
  }
  if (v > 0.81) c = hex("4d5d50");
  const line = Math.abs(v - 0.59 - 0.06 * Math.sin(u * 8)) < 0.008;
  if (line) c = hex("344c42");
  return c;
}

function leafMask(x, y, cx, cy, ang, length, width, cut = 0) {
  const dx = x - cx, dy = y - cy;
  const lx = dx * Math.cos(ang) - dy * Math.sin(ang);
  const ly = dx * Math.sin(ang) + dy * Math.cos(ang);
  const t = (lx + length) / (2 * length);
  if (t < 0 || t > 1) return false;
  const profile = Math.sin(t * Math.PI) ** 0.78 * width;
  let wl = Math.abs(ly);
  if (cut) wl -= cut * Math.max(0, Math.sin(t * Math.PI * 7)) * 0.02 * (Math.abs(ly) / (profile + 0.0001));
  return wl < profile;
}
function artTropical(u, v) {
  let c = hex("1e3931");
  const noise = (pnoise(u * 90, v * 90, 90, 2) - 0.5) * 9;
  if (u > 0.58 && v < 0.37 && Math.hypot(u - 0.75, v - 0.17) < 0.105) c = hex("d9a35d");
  const leaves = [
    [0.55, 0.63, -0.62, 0.36, 0.17, 0, "6f8966"],
    [0.51, 0.86, -1.02, 0.41, 0.14, 0.4, "a9b48b"],
    [0.72, 0.93, -0.23, 0.35, 0.145, 0.4, "dfd1b2"],
    [0.39, 0.52, -1.22, 0.3, 0.105, 0.3, "9ca77f"],
    [0.3, 0.94, -1.55, 0.34, 0.105, 0.3, "d6c7a8"],
    [0.84, 0.61, 0.56, 0.31, 0.125, 0.2, "597462"],
  ];
  for (const [cx, cy, ang, len, wid, cut, col] of leaves)
    if (leafMask(u, v, cx, cy, ang, len, wid, cut)) c = mix(c, hex(col), 0.94);
  if (Math.abs((u - 0.55) * 0.65 + (v - 0.82)) < 0.011 && v > 0.38 && v < 0.93) c = hex("d0b78f");
  return rgb(c[0] + noise, c[1] + noise, c[2] + noise);
}

function artHills(u, v) {
  let c = mix(hex("ead6b0"), hex("f1c496"), smooth(0.12, 0.72, v));
  const sun = Math.hypot(u - 0.67, (v - 0.23) * 1.04);
  if (sun < 0.13) c = hex("bd6744");
  const bands = [
    [0.43, 0.045, 0.3, "9e9b82"], [0.52, 0.07, 0.2, "788876"],
    [0.61, 0.08, 1.3, "536e63"], [0.71, 0.075, 0.7, "3c584f"], [0.82, 0.06, 2.0, "29433e"],
  ];
  for (const [base, amp, ph, col] of bands) {
    const ridge = base + amp * (0.55 * Math.sin(u * 6.2 + ph) + 0.3 * Math.sin(u * 13 + ph * 2) + 0.15 * Math.cos(u * 24 + ph));
    if (v > ridge) {
      const fog = 0.16 * (1 - smooth(0, 0.13, v - ridge));
      c = mix(hex(col), hex("ded7bf"), fog);
      if (Math.abs(((v - ridge) * 33 + u * 2.5) % 1) < 0.075 && v - ridge > 0.035) c = mix(c, hex("c4bfa3"), 0.32);
    }
  }
  if (v > 0.9) {
    const edge = 0.89 + 0.025 * Math.sin(u * 25) + 0.015 * Math.sin(u * 47);
    if (v > edge) c = hex("1d3833");
  }
  const grain = (pnoise(u * 74, v * 74, 74, 5) - 0.5) * 6;
  return rgb(c[0] + grain, c[1] + grain, c[2] + grain);
}

function artForms(u, v) {
  let c = hex("eee4d1");
  if (u > 0.12 && u < 0.61 && v > 0.14 && v < 0.68) {
    const dx = (u - 0.36) / 0.24, dy = (v - 0.6) / 0.31;
    if (dx * dx + dy * dy < 1) c = hex("273f4d");
  }
  if (u > 0.48 && u < 0.78 && v > 0.16 && v < 0.38) c = hex("d29f56");
  if (v > 0.58 && v < 0.86 && u > 0.58) {
    const dx = (u - 0.75) / 0.21, dy = (v - 0.84) / 0.27;
    if (dx * dx + dy * dy < 1) c = hex("92705f");
  }
  if (v > 0.78 && v < 0.9 && u > 0.12 && u < 0.58) c = hex("7f8c73");
  if (Math.abs(u - 0.72) < 0.021 && v > 0.43 && v < 0.89) c = hex("1e363b");
  const grain = (pnoise(u * 80, v * 80, 80, 12) - 0.5) * 8;
  return rgb(c[0] + grain, c[1] + grain, c[2] + grain);
}

const layers = [
  // 0 — limewash plaster
  (u, v) => {
    const cloud = fbm(u, v, 5, 2) - 0.5;
    const stroke = (pnoise(u * 38, v * 5, 38, 3) - 0.5) * 7;
    const v0 = 239 + cloud * 16 + stroke + (hash(u * 256, v * 256) - 0.5) * 3;
    return rgb(v0 + 1, v0 - 2, v0 - 9);
  },
  // 1 — pale oak
  (u, v) => wood(u, v, { dark: 0.16, seam: 4, frequency: 22, seed: 2 }),
  // 2 — teak
  (u, v) => wood(u, v, { dark: 0.55, seam: 5, frequency: 26, seed: 5 }),
  // 3 — microcement
  (u, v) => {
    const cloud = fbm(u, v, 4, 8) - 0.5;
    const trowel = Math.sin((v * 1.7 + cloud * 1.9) * Math.PI * 8) * 3;
    const fine = (pnoise(u * 92, v * 92, 92, 3) - 0.5) * 8;
    const g = 200 + cloud * 24 + trowel + fine;
    return rgb(g + 3, g, g - 7);
  },
  // 4 — terrazzo
  (u, v) => terrazzo(u, v, 4),
  // 5 — terracotta floor tiles
  (u, v) => {
    const n = 2, x = (u * n) % 1, y = (v * n) % 1;
    if (x < 0.018 || y < 0.018) return rgb(117, 92, 74);
    const id = Math.floor(u * n) + 3 * Math.floor(v * n);
    const cloud = fbm(u, v, 6, 6 + id) - 0.5;
    const shade = 1 + (hash(id, 4) - 0.5) * 0.08;
    const n0 = (pnoise(u * 110, v * 110, 110, 8 + id) - 0.5) * 11;
    return rgb((188 + cloud * 27 + n0) * shade, (111 + cloud * 20 + n0) * shade, (77 + cloud * 14 + n0) * shade);
  },
  // 6 — travertine
  (u, v) => {
    const band = fbm(u * 0.48, v, 4, 3, 4) - 0.5;
    const layer = Math.sin((v * 10 + band * 1.8) * Math.PI * 2) * 5;
    const pore = pnoise(u * 60, v * 130, 60, 2) < 0.115 ? -22 : 0;
    const g = 203 + band * 30 + layer + pore + (pnoise(u * 90, v * 90, 90, 9) - 0.5) * 7;
    return rgb(g + 5, g - 2, g - 17);
  },
  // 7 — woven rattan
  (u, v) => {
    const cells = 14, x = u * cells, y = v * cells;
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const horiz = (ix + iy) % 2 === 0;
    const along = horiz ? fx : fy, across = horiz ? fy : fx;
    const ridge = Math.sin(across * Math.PI) * 0.5 + 0.5;
    const grain = 0.5 + 0.5 * Math.sin(along * Math.PI * 2 + (horiz ? fy : fx) * 2.5);
    const gap = smooth(0.0, 0.14, across) * smooth(0.0, 0.14, 1 - across);
    const edge = smooth(0.03, 0.12, across) * smooth(0.03, 0.12, 1 - across);
    let val = (0.68 + 0.29 * ridge + 0.06 * grain) * (0.3 + 0.7 * edge);
    if (Math.min(fx, fy) < 0.045) val *= 0.42;
    val = 0.37 + 0.63 * lerp(val, 0.28, 1 - gap);
    return rgb(220 * val, 169 * val, 99 * val);
  },
  // 8 — patterned cement tile
  encaustic,
  // 9 — linen
  (u, v) => {
    const fx = u * 46, fy = v * 46;
    const warp = Math.sin(fx * Math.PI * 2) * 0.5 + 0.5;
    const weft = Math.sin(fy * Math.PI * 2) * 0.5 + 0.5;
    const interlace = ((Math.floor(fx) + Math.floor(fy)) & 1) ? warp : weft;
    const g = 221 + interlace * 14 + (pnoise(u * 10, v * 10, 10, 3) - 0.5) * 13 + (hash(u * 256, v * 256) - 0.5) * 4;
    return rgb(g + 3, g - 2, g - 12);
  },
  // 10 — bamboo slats
  (u, v) => {
    const n = 8, x = u * n, fx = x - Math.floor(x), id = Math.floor(x);
    const edge = smooth(0, 0.1, fx) * smooth(0, 0.1, 1 - fx);
    const node = Math.abs(((v + 0.13 * (id % 3)) * 3.2) % 1 - 0.5) < 0.023;
    const fibre = (Math.sin(fx * 94 + id) * 0.5 + 0.5) * 0.1;
    let val = (0.76 + 0.17 * edge + fibre + (pnoise(u * 9, v * 64, 9, id + 2) - 0.5) * 0.14) * (node ? 0.56 : 1);
    return rgb(218 * val, 176 * val, 109 * val);
  },
  // 11 — veined marble
  (u, v) => {
    const warp = fbm(u, v, 3, 10, 4) - 0.5;
    const a = Math.abs(Math.sin((u * 2.7 + v * 1.6 + warp * 2.02) * Math.PI));
    const b = Math.abs(Math.sin((u * 5.4 - v * 2.4 + warp * 4.4) * Math.PI));
    const vein = Math.pow(1 - Math.min(a, 1), 18) * 0.47 + Math.pow(1 - Math.min(b, 1), 30) * 0.24;
    const g = 241 - vein * 180 + (pnoise(u * 80, v * 80, 80, 6) - 0.5) * 5;
    return rgb(g, g - 1, g - 5);
  },
  // 12 — hand-glazed sage zellige
  (u, v) => {
    const n = 4, x = u * n, y = v * n, ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    if (fx < 0.019 || fy < 0.019) return rgb(147, 158, 147);
    const id = ix + 9 * iy;
    const cloud = fbm(u, v, 8, id + 1) - 0.5;
    const shade = 1 + (hash(id, 6) - 0.5) * 0.2;
    const lip = Math.sin(fx * Math.PI) * Math.sin(fy * Math.PI);
    const g = (0.92 + lip * 0.057 + cloud * 0.09) * shade;
    return rgb(135 * g, 157 * g, 143 * g);
  },
  // 13 — outdoor stone pavers
  (u, v) => {
    const n = 2, x = (u * n) % 1, y = (v * n) % 1;
    if (x < 0.018 || y < 0.018) return rgb(94, 93, 85);
    const id = Math.floor(u * n) + 3 * Math.floor(v * n);
    const cloud = fbm(u, v, 7, id + 20) - 0.5;
    const speck = (hash(Math.floor(u * 256), Math.floor(v * 256), 7) - 0.5) * 22;
    const g = 191 + cloud * 25 + speck * 0.35 + (hash(id, 11) - 0.5) * 12;
    return rgb(g + 4, g + 1, g - 6);
  },
  // 14 — dark fine concrete
  (u, v) => {
    const cloud = fbm(u, v, 5, 21) - 0.5;
    const fine = (pnoise(u * 105, v * 105, 105, 23) - 0.5) * 13;
    const g = 151 + cloud * 28 + fine;
    return rgb(g + 4, g + 2, g - 2);
  },
  // 15 — pure white for painted metal, ceramics and tinted flat colour
  () => [255, 255, 255],
  artSun,
  artTropical,
  artHills,
  artForms,
  // 20 — standing-seam roof metal
  (u, v) => {
    const seam = Math.abs(((u * 10) % 1) - 0.5) > 0.468;
    const fine = (pnoise(u * 96, v * 9, 96, 30) - 0.5) * 11;
    const cloud = fbm(u, v, 4, 31) - 0.5;
    let g = 73 + fine + cloud * 13 + 17 * (v - 0.5) - (seam ? 28 : 0);
    return rgb(g * 0.92, g * 0.96, g);
  },
];

if (layers.length !== LAYERS) throw Error("layer count");
const buf = Buffer.alloc(SIZE * SIZE * LAYERS * 3);
let cursor = 0;
for (let l = 0; l < LAYERS; l++) {
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const u = (x + 0.5) / SIZE, v = (y + 0.5) / SIZE;
      const c = layers[l](u, v);
      buf[cursor++] = c[0];
      buf[cursor++] = c[1];
      buf[cursor++] = c[2];
    }
  }
  console.log("layer", l, "done");
}
await sharp(buf, { raw: { width: SIZE, height: SIZE * LAYERS, channels: 3 } })
  .webp({ quality: 94, effort: 5 })
  .toFile(path.join(out, "atlas-koleksi.webp"));
console.log("Wrote", path.join(out, "atlas-koleksi.webp"));
