import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import sharp from "sharp";
import { compactMesh } from "./compact-mesh.mjs";

const read = (name) => readFileSync(new URL("../../public/tours/" + name, import.meta.url));

for (const type of [72, 36, 30]) {
  const plan = JSON.parse(read("p" + type + ".json"));
  const doors = plan.bedroomDoors ?? [];
  assert.equal(type, plan.type);
  assert.equal(doors.length, type === 72 ? 2 : 0);

  const data = gunzipSync(read("h" + type + ".bin"));
  const count = data.readUInt32LE(0);
  const indices = data.readUInt32LE(4);
  const lights = 8 + count * 44 + indices * 4;
  assert.equal(indices % 3, 0);
  assert.equal(data.length, lights + count * 3);
  assert.ok(65536 + lights <= 6000000 && 6000000 + count * 44 <= 11000000, "Software buffers overlap");
  assert.ok(compactMesh(data, structuredClone(doors)).equals(data), "Mesh or indices not compacted");
  const vertices = new Float32Array(data.buffer, data.byteOffset + 8, count * 11);
  assert.ok(vertices.every(Number.isFinite), "Non-finite vertex attribute");
  // The two bedrooms have separate lighting and assemblies, including the single bed.
  const panels = [new Set(), new Set()];
  for (let i = 0; i < vertices.length; i += 11) {
    const u = vertices[i + 5],
      v = vertices[i + 6];
    if (u >= 0) continue;
    assert.ok(u >= -3 && u <= -1 && Math.abs(v) <= 1, "Malformed packed normal");
    if (vertices[i + 10] !== 4 || vertices[i + 3] <= 32) continue;
    const pattern = Math.round(vertices[i + 3] / 64);
    if (type === 72) assert.ok(vertices[i + 1] > plan.level, "Bed below upper floor");
    panels[Number(vertices[i + 2] > plan.B)].add(pattern);
  }
  for (const room of panels) {
    assert.deepEqual([...room].sort(), [1, 3, 4, 5, 6, 7], "Missing bed detail");
  }
  let priorEnd = 0;
  for (const { first, count: n, z, travel } of doors) {
    assert.ok(first >= priorEnd && first + n <= count && n > 0);
    priorEnd = first + n;
    let min = Infinity,
      max = -Infinity;
    for (let i = first * 11; i < priorEnd * 11; i += 11) {
      assert.ok(Math.abs(vertices[i]) < 0.05 && vertices[i + 1] >= plan.level, "Door range displaced");
      min = Math.min(min, vertices[i + 2]);
      max = Math.max(max, vertices[i + 2]);
    }
    assert.ok(
      Math.abs((min + max) * 0.5 - z) < 0.0001 && max - min < Math.abs(travel),
      "Door cannot clear opening",
    );
  }
  const atlas = await sharp(read("l" + type + ".webp")).metadata();
  assert.equal(atlas.width, 2048);
  assert.equal(atlas.height, 2048);
  const previews = [type, "m" + type];
  if (type === 72) previews.push("fasad-malam", "fasad-malam-ponsel");
  for (let i = 1; i <= (type === 72 ? 6 : 5); i++) previews.push("room-" + type + "-" + i);
  for (const name of previews) {
    const meta = await sharp(read(name + ".webp")).metadata();
    assert.ok(meta.width >= 720 && meta.height >= 580, "Incomplete preview " + name);
  }
  console.log(type, count, "vertices,", indices / 3, "triangles,", previews.length, "previews");
}
