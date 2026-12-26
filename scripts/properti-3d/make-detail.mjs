// Four original detail layers for the 2026 collection:
// 22 roof tile, 23 water/gloss, 24 sheer curtain, 25 woven ikat.
import path from "node:path";
import sharp from "sharp";
const N = 512, L = 4;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const mod = (a, n) => ((a % n) + n) % n;
const pn = (x, y, p, s = 0) => {
  const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash(mod(a, p), mod(b, p), s);
  const a = h(X, Y) * (1 - ux) + h(X + 1, Y) * ux;
  const b = h(X, Y + 1) * (1 - ux) + h(X + 1, Y + 1) * ux;
  return a * (1 - uy) + b * uy;
};
const fbm = (u, v, f, s) => {
  let val = 0, amp = 1, tot = 0, freq = f;
  for (let i = 0; i < 4; i++) { val += pn(u * freq, v * freq, freq, s + i * 11) * amp; tot += amp; amp *= 0.5; freq *= 2; }
  return val / tot;
};
const rgb = (r, g, b) => [clamp(Math.round(r), 0, 255), clamp(Math.round(g), 0, 255), clamp(Math.round(b), 0, 255)];

function roof(u, v) {
  const rows = 8, cols = 8;
  const ry = v * rows;
  const row = Math.floor(ry), fy = ry - row;
  const rx = u * cols + (row % 2 ? 0.5 : 0) + 0.04 * Math.sin(row * 2.1);
  const col = Math.floor(rx), fx = rx - col;
  const curve = 0.82 + 0.105 * Math.sin(fx * Math.PI);
  let shade = 102 + 22 * Math.sin(fx * Math.PI) + 18 * (1 - fy);
  // shadow under the overlapping row and a highlight on the lip
  shade -= 56 * smooth(curve - 0.135, curve, fy);
  shade += 25 * Math.exp(-Math.pow((fy - curve + 0.035) / 0.022, 2));
  if (fy > curve) shade *= 0.56;
  shade -= 28 * smooth(0.035, 0, Math.min(fx, 1 - fx));
  const id = hash(col, row, 4);
  shade *= 0.88 + id * 0.22;
  const patina = (pn(u * 54, v * 54, 54, 3) - 0.5) * 17 + (fbm(u, v, 5, 1) - 0.5) * 20;
  const warm = 7 * (pn(u * 9, v * 7, 9, 8) - 0.5);
  return rgb(shade + warm + patina + 2, shade + warm + patina, shade + patina - 2);
}
function water(u, v) {
  const warp = fbm(u, v, 4, 6) - 0.5;
  const a = Math.sin((u * 6 + v * 4 + warp * 2.8) * Math.PI * 2);
  const b = Math.sin((u * 10 - v * 7 + warp * 4.5) * Math.PI * 2 + 1.3);
  const c = Math.sin((u * 17 + v * 14 + warp * 6) * Math.PI * 2);
  const light = 0.5 + 0.25 * a + 0.16 * b + 0.07 * c;
  const glow = Math.pow(clamp(light), 3.2) * 0.62;
  const cloud = fbm(u, v, 5, 11) - 0.5;
  const r = 66 + 70 * light + cloud * 22 + 135 * glow;
  const g = 139 + 78 * light + cloud * 26 + 100 * glow;
  const bl = 144 + 86 * light + cloud * 28 + 84 * glow;
  return rgb(r, g, bl);
}
function curtain(u, v) {
  const folds = 0.5 + 0.5 * Math.cos(u * Math.PI * 2 * 16 + 0.35 * Math.sin(v * 10));
  const fine = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 105 + 0.1 * Math.sin(v * 7));
  const weave = (pn(u * 140, v * 140, 140, 2) - 0.5) * 6;
  let shade = 190 + 28 * folds + fine * 6 + weave;
  const leaf = (x, y, cx, cy, ang, len, wid) => {
    const dx = x - cx, dy = y - cy;
    const lx = dx * Math.cos(ang) - dy * Math.sin(ang), ly = dx * Math.sin(ang) + dy * Math.cos(ang);
    const t = (lx + len) / (2 * len);
    if (t < 0 || t > 1) return 0;
    const w = Math.sin(t * Math.PI) ** 0.8 * wid;
    return 1 - smooth(w * 0.8, w, Math.abs(ly));
  };
  let shadow = 0;
  shadow = Math.max(shadow, leaf(u, v, 0.52, 0.5, -0.62, 0.42, 0.12));
  shadow = Math.max(shadow, leaf(u, v, 0.8, 0.72, 0.42, 0.37, 0.1));
  shadow = Math.max(shadow, leaf(u, v, 0.7, 0.38, -1.05, 0.28, 0.08));
  shade -= shadow * (25 + 16 * (1 - folds)) + 5 * smooth(0.7, 1, shadow);
  const warm = 5 * (0.5 - v);
  return rgb(shade + 7 + warm, shade + warm, shade - 13);
}
function ikat(u, v) {
  // Woven band runner: rows of stepped diamonds in indigo, madder and ivory.
  const bands = 5;
  const fy = (v * bands) % 1, band = Math.floor(v * bands);
  const ym = fy - 0.5;
  const xm = ((u * 6 + (band % 2 ? 0.5 : 0)) % 1) - 0.5;
  const jag = 0.019 * Math.sin((u * 66 + v * 33) * Math.PI * 2);
  const d = Math.abs(xm) + Math.abs(ym) * 1.22 + jag;
  const palette = [["253f49", "343f40"], ["a75c43", "c7aa86"], ["d9ccb4", "c2b397"], ["637b70", "455b52"], ["c6a067", "9b6c43"]];
  const base = palette[band % palette.length];
  let outer = base[0];
  if (d < 0.42) outer = base[1];
  if (d < 0.3) outer = base[0];
  if (d < 0.18) outer = hexLike(band % 2 ? "e1d4bc" : "d29b57");
  if (d < 0.075) outer = hexLike("2a3d41");
  // stripes at band edges, and a fine weft grain
  if (Math.abs(ym) > 0.44) outer = hexLike(band % 2 ? "c7b18c" : "2b424b");
  const grain = (Math.sin(u * Math.PI * 2 * 180) * 0.5 + (hash(Math.floor(u * 512), Math.floor(v * 512), 7) - 0.5)) * 11;
  return rgb(outer[0] + grain, outer[1] + grain, outer[2] + grain);
}
const hexLike = (s) => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
const fns = [roof, water, curtain, ikat];
const buf = Buffer.alloc(N * N * L * 3);
let k = 0;
for (let l = 0; l < L; l++)
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const c = fns[l]((x + 0.5) / N, (y + 0.5) / N);
      buf[k++] = c[0]; buf[k++] = c[1]; buf[k++] = c[2];
    }
const out = path.resolve("public/tours/koleksi/detail-koleksi.webp");
await sharp(buf, { raw: { width: N, height: N * L, channels: 3 } }).webp({ quality: 94, effort: 5 }).toFile(out);
console.log("Wrote", out);
