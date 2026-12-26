// Weld only identical records after lighting has been baked. A UV seam,
// contact shadow or change in material must retain its own vertex.
export function compactMesh(input, moving = [], prune = false) {
  const count = input.readUInt32LE(0),
    length = input.readUInt32LE(4);
  const indices = 8 + 44 * count,
    lights = indices + length * 4;
  if (lights + count * 3 !== input.length) throw Error("Unexpected tour mesh size");
  const seen = new Map(),
    remap = new Uint32Array(count);
  const positions = Buffer.alloc(44 * count),
    irradiance = Buffer.alloc(3 * count);
  const used = prune && new Uint8Array(count);
  if (used) for(let i=0;i<length;i++) used[input.readUInt32LE(indices+4*i)]=1;
  const reserved = new Uint8Array(count);
  for (const { first, count: size } of moving) reserved.fill(1, first, first + size);
  for (let i = 0; i < count; i++) {
    if (used && !used[i] && !reserved[i]) continue;
    const p = 8 + 44 * i,
      c = lights + 3 * i;
    const key = reserved[i] ? i : input.toString("latin1", p, p + 44) + input.toString("latin1", c, c + 3);
    if (!seen.has(key)) {
      const j = seen.size;
      seen.set(key, j);
      input.copy(positions, j * 44, p, p + 44);
      input.copy(irradiance, j * 3, c, c + 3);
    }
    remap[i] = seen.get(key);
  }
  for (const section of moving) section.first = remap[section.first];
  const header = Buffer.alloc(8),
    faces = Buffer.alloc(length * 4);
  header.writeUInt32LE(seen.size, 0);
  header.writeUInt32LE(length, 4);
  for (let i = 0; i < length; i++) {
    const original = input.readUInt32LE(indices + i * 4);
    if (original >= count) throw Error("Invalid tour vertex index");
    faces.writeUInt32LE(remap[original], i * 4);
  }
  return Buffer.concat([
    header,
    positions.subarray(0, seen.size * 44),
    faces,
    irradiance.subarray(0, seen.size * 3),
  ]);
}
