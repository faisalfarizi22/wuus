import { dynamicSun } from "../finish.js";
// Four moods, three baked irradiance channels: diffuse sky, direct sun and
// fixtures. Shared by the WebGL and software renderers.
const moods = [
  [[0.92, 1.04, 1.19], [1.15, 1.004, 0.778], [0.994, 1.045, 1.036], 0.72],
  [[1.12, 1.17, 1.26], [1.22, 1.17, 1.058], [1.04, 1.066, 1.065], 0.47],
  [[0.98, 0.946, 0.947], [1.53, 1.033, 0.539], [1.076, 0.973, 0.862], 0.89],
  [[0.056, 0.087, 0.193], [0.009, 0.013, 0.03], [0.179, 0.253, 0.45], 1.25],
];
const tables = new Map();

export function relight(h, idx = 2, lights = true, gpu=false) {
  if (h.result?.gpu===gpu && h.result?.idx === idx && h.result.lights === lights) return h.result;
  const { mesh, lm, sky } = h;
  const [env, sun, hue, level] = moods[idx];
  const fill = lights ? level : 0;
  const cols = [fill, fill * 0.713, fill * 0.416];
  const key = idx * 2 + Number(lights);
  if (!tables.has(key)) {
    const curve = new Uint8Array(65536);
    for (let i = 0; i < 65536; i++) {
      const v = Math.sqrt(i);
      curve[i] = Math.round(v < 143 ? v : 143 + 82 * (1 - Math.exp((143 - v) / 82)));
    }
    const t = [];
    for (let j = 0; j < 3; j++) {
      t.push([env[j], sun[j], cols[j]].map((x) => Float32Array.from({ length: 256 }, (_, i) => i * i * x)));
      t[j].push(curve);
    }
    tables.set(key, t);
  }
  const [a, b, c] = tables.get(key);
  const intensity = (l, u, v, w) => l[3][Math.min(65535, (l[0][u] + l[1][v] + l[2][w]) | 0)];
  const light = h.result?.light || new Uint8Array(lm.length);
  const skyOut = h.result?.skyOut || new Uint8Array(sky.length);
  for (let i = 0; i < lm.length; i += 4) {
    const u = lm[i], v = gpu && dynamicSun && idx < 2 ? 0 : lm[i + 1], w = lm[i + 2];
    light[i] = intensity(a, u, v, w);
    light[i + 1] = intensity(b, u, v, w);
    light[i + 2] = intensity(c, u, v, w);
    light[i + 3] = 255;
  }
  for (let i = 0; i < sky.length; i += 4) {
    skyOut[i] = Math.min(255, sky[i] * hue[0]);
    skyOut[i + 1] = Math.min(255, sky[i + 1] * hue[1]);
    skyOut[i + 2] = Math.min(255, sky[i + 2] * hue[2]);
    skyOut[i + 3] = 255;
  }
  const zenith = [94, 151, 222].map((v, j) => Math.round(v * hue[j]));
  for (let y = 0; y < 108; y++) {
    let u = Math.min(1, Math.max(0, (y - 37) / 71));
    u = u * u * (3 - 2 * u);
    for (let i = 8192 * y; i < 8192 * (y + 1); i += 4) {
      for (let j = 0; j < 3; j++) skyOut[i + j] = Math.round(zenith[j] * (1 - u) + skyOut[i + j] * u);
    }
  }
  const [n, ni] = new Uint32Array(mesh, 0, 2);
  const verts = new Float32Array(mesh, 8, n * 11);
  const aux = new Uint8Array(mesh, 8 + n * 44 + ni * 4);
  const vb = h.result?.vb || new Float32Array(n * 11);
  vb.set(verts);
  for (let i = 0; i < n; i++) {
    const k = i * 11, layer = verts[k + 10] % 64;
    if (verts[k + 5] > 0 || layer === 21) continue;
    const linen=h.plan.id==="aksara" && layer===9 && verts[k+5]<-.5;
    // The lightweight rasterizer has no cloth shader. Use a clean, neutral
    // albedo on the fitted linen, retaining vertex lighting and fabric tint.
    if (linen && !gpu) { vb[k+10]=15; vb[k+5]=vb[k+6]=0; }
    const u = aux[i * 3], v = gpu && dynamicSun && idx < 2 && layer === 9 ? 0 : aux[i * 3 + 1], w = aux[i * 3 + 2];
    for (let j = 0; j < 3; j++) {
      let factor = intensity([a, b, c][j], u, v, w) / 144;
      if (layer >= 26 && layer <= 34) {
        factor = (0.8 + 0.23 * (1 - verts[k + 4])) * (idx === 3 ? (lights ? [0.889, 0.72, 0.48][j] : [0.174, 0.226, 0.36][j]) : hue[j]);
      } else if (layer === 23) {
        factor = lights ? [1.14, 1.07, 0.93][j] : idx === 3 ? 0.16 : 0.64;
      } else if (layer === 22) {
        factor *= 0.93;
      } else if (layer === 15 && idx === 3 && lights) {
        factor *= 1.035;
      }
      // A little diffuse bounce under the turn-back and pillow welt. The
      // clipped lamp channel otherwise produces a black cut along thin hems.
      if (linen) {
        const hem=verts[k+3]<224;
        const reflected=(idx===3 ? lights ? .163 : .033 : .241)*(hem ? 1.63 : 1);
        factor=Math.hypot(factor,reflected);
      }
      vb[k + 7 + j] *= factor;
    }
    if (linen && !gpu && idx===3 && lights && verts[k+3]>160) {
      const value=.25*vb[k+7]+.6*vb[k+8]+.15*vb[k+9];
      for(let j=k+7;j<=k+9;j++) vb[j]=(vb[j]+value)*.5;
    }
  }
  h.result = { gpu, idx, lights, light, skyOut, vb };
  return h.result;
}
