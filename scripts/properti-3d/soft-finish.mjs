// The Sela & Nara files use a different atlas from the collection. Adapt
// the upholstered pieces before baking. Normals are packed after the final
// floor transform, so the same pattern works on either side of the house.
import { S, initScene, mat, withGroup } from "./kit.mjs";
import { linenPillow } from "./furniture.mjs";
import { upholstery, linens, storeClothNormal, filterInteriorLight } from "./aksara-suite.mjs";

export function dressBed(vs, tri, width, z, secondary) {
  const scale = width / 1.42;
  const cotton = mat(9, "ffffff", 0.55),
    accent = mat(9, secondary ? "b4b69e" : "deccb3", 0.45);
  const runner = mat(9, secondary ? "929a77" : "b69373", 0.42);
  const pad = mat(9, "c4a286", 0.47);
  initScene();
  withGroup(-1.712, z, -Math.PI / 2, () => {
    upholstery(0, 0.425, 0, 1.42, 0.234, 1.89, cotton, 0.084, 7);
    linens(0.107, 0.63, runner);
    const panels = width < 1.2 ? 3 : 4;
    const pitch = (1.42 + 0.135 / scale) / panels;
    for (let i = 0; i < panels; i++)
      upholstery((i - (panels - 1) / 2) * pitch, 0.727, 0.975, pitch - 0.009, 0.69, 0.154, pad, 0.056, 6);
    const pair = width >= 1.2;
    for (const side of pair ? [-1, 1] : [0]) {
      const pw = pair ? 0.643 : 1.04;
      linenPillow(side * 0.343, 0.764, 0.737, pw, 0.442, 0.195, cotton, side * 0.025, 0.24, 22, 16);
      linenPillow(side * 0.323, 0.721, 0.56, pw * 0.955, 0.332, 0.186, cotton, -side * 0.032, 0.32, 22, 16);
    }
    if (pair) linenPillow(0, 0.748, 0.386, 0.61, 0.218, 0.147, accent, 0, 0.24, 20, 14);
  });
  // Quilt, cuff and runner rest on another surface. Retain the entire top
  // and edge stitches, skip only the backing hidden against the next layer.
  const remap = new Map();
  const used = [];
  for (let j = 0; j < S.ids.length; j += 3) {
    const triangle = S.ids.slice(j, j + 3);
    if (S.vs[triangle[0]].lining) continue;
    for (const index of triangle) {
      if (!remap.has(index)) remap.set(index, vs.length + remap.size);
      used.push(remap.get(index));
    }
  }
  const atlas = new Map();
  for (const index of remap.keys()) {
    const v = S.vs[index];
    v.p.z = z + (v.p.z - z) * scale;
    v.n.z /= scale;
    v.n.normalize();
    if (Math.abs(v.u) < 32) v.u += 320;
    v.door = false;
    if (!atlas.has(v.m)) atlas.set(v.m, { ...v.m, tile: 4 });
    v.m = atlas.get(v.m);
    vs.push(v);
  }
  for (let j = 0; j < used.length; j += 3) tri(used[j], used[j + 1], used[j + 2]);
}

export function finishLighting(light, first, charts, vs, ids) {
  const selected = new Set();
  vs.forEach((v, index) => {
    if (v.chart || v.lit || v.door || !v.n.lengthSq()) return;
    // Curved ceramic, metal, upholstery and curtains. Unwrap in the shader
    // before interpolation so lighting never reveals a low-poly grid.
    if ([0, 1, 3, 4, 7, 16].includes(v.m.tile)) {
      storeClothNormal(v);
      selected.add(index);
    }
  });
  filterInteriorLight(
    light,
    first,
    charts,
    { vs, ids },
    selected,
    ({ m }) => m.tile <= 8 || [16, 17, 18, 20, 24].includes(m.tile),
  );
}
