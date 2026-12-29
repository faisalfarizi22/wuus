// Run after baking the houses. Mirror the 16 cm clearance in viewer.js.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { slidePosition, stairStep, stairSurface } from "../../public/tours/koleksi/walk.mjs";

const base = new URL("../../public/tours/koleksi/", import.meta.url);
const radius = 0.16;
const perMeter = 20;

function clearance({bounds, blocks}) {
  const [left, right, front, back] = bounds;
  return (x,z) => {
    return x >= left + radius && x <= right - radius &&
      z >= front + radius && z <= back - radius &&
      !blocks.some(([x1, z1, x2, z2]) =>
        x > x1 - radius && x < x2 + radius && z > z1 - radius && z < z2 + radius);
  };
}

function checkFloor(label, floor, rooms, door) {
  const clear = clearance(floor);
  const [left, right, front] = floor.bounds;
  const start = door ? { x: (door.a + door.b) / 2, z: door.at - 0.45 } : rooms[0];
  assert(start, label + " tidak memiliki titik masuk");
  const stride = Math.ceil((right - left) * perMeter) + 2;
  const cell = ({ x, z }) =>
    Math.round((z - front) * perMeter) * stride + Math.round((x - left) * perMeter);
  const queue = [cell(start)];
  const visited = new Set();
  const reachable = new Set();
  while (queue.length) {
    const id = queue.pop();
    if (visited.has(id)) continue;
    visited.add(id);
    const x = left + (id % stride) / perMeter;
    const z = front + Math.floor(id / stride) / perMeter;
    if (!clear(x, z)) continue;
    reachable.add(id);
    queue.push(id - 1, id + 1, id - stride, id + stride);
  }
  for (const room of rooms) {
    assert(clear(room.x, room.z), label + " terhalang di " + room.name);
    assert(reachable.has(cell(room)), label + " tidak terhubung ke " + room.name);
  }
}

function route(meta, level, points, end) {
  const clear = meta.floors.map(clearance);
  const y = meta.floors[1].y;
  let [x,z] = points[0];
  for (const [tx,tz] of points.slice(1)) {
    const n = Math.ceil(Math.hypot(tx-x,tz-z) / .02);
    const dx = (tx-x)/n, dz = (tz-z)/n;
    for (let i=0; i<n; i++) {
      const next = stairStep({x,z},level,x+dx,z+dz,y);
      assert(next !== null && clear[next](x+dx,z+dz), "Terhalang di "+[x,z]);
      assert(Math.abs(stairSurface(x,z,level,y)-stairSurface(x+dx,z+dz,next,y)) <= .11);
      level = next;
      x += dx;
      z += dz;
    }
  }
  assert.equal(level,end);
  assert.equal(stairSurface(x,z,level,y),end*y);
}

function checkAksara(meta) {
  assert.equal(meta.beds,2);
  const entry = meta.entry;
  let start = entry.frontCount;
  assert.deepEqual(entry.sliders.map(d=>d.floor),[0,0,1]);
  // Both end stops and the closed position must fit on the supporting wall.
  for (const d of entry.sliders) {
    const [minX,maxX]=d.floor ? [1.17,2.88] : [-.41,.83];
    for (const centre of [d.centre,d.centre+d.slide]) {
      assert(centre-d.width/2>=minX && centre+d.width/2<=maxX);
    }
    assert(Math.abs(d.centre+d.slide-d.x)-d.width/2>radius);
  }
  for (const d of entry.sliders) {
    assert.equal(d.offset,start);
    start += d.count;
    assert.equal(slidePosition(d,d),d.slide);
    assert.equal(slidePosition({...d,floor:1-d.floor},d),0);
    assert.equal(Math.abs(slidePosition({...d,z:d.z-1.5},d)),0);
  }
  assert.equal(start,entry.count);
  const stairs = [[-.92,3.33],[-.92,5.35],[-2.4,5.35],[-2.4,3.55]];
  route(meta,0,stairs,1);
  route(meta,1,stairs.reverse(),0);
  // Keep right of the ground-floor basin after crossing the threshold.
  route(meta,0,[[.205,3.33],[.205,4.29],[.33,4.29],[.33,4.89]],0);
  route(meta,1,[[1.66,3.41],[1.66,4.66],[2.15,4.66]],1);
  route(meta,1,[[-.64,3.81],[.36,4.21],[.62,4.82]],1);
  assert.equal(stairStep({x:-1.395,z:4.678},0,-1.38,4.678,3.25),null);
  route(meta,0,[[1.4,-3],[1.4,-7],[6,-7],[3.272,-7],[3.272,7.94],[-1,7.94]],0);
}

for (const model of ["aksara"]) {
  const meta = JSON.parse(readFileSync(new URL("p" + model + ".json", base), "utf8"));
  if (model === "aksara") checkAksara(meta);
  const door = meta.portals.find(p => p.kind === "door" && p.axis === "z" &&
    Math.abs(p.at) < 0.2 && p.y0 === 0);
  assert(door, model + " tidak memiliki pintu depan");
  const points = meta.rooms.filter(r => r.id !== "fasad");
  for (const room of points) assert(meta.floors[room.floor], model + " lantai tidak valid");
  meta.floors.forEach((floor, i) => checkFloor(model + " lantai " + (i + 1),
    floor, points.filter(r => r.floor === i), i === 0 ? door : null));
  console.log(meta.name, points.length, "titik terhubung pada lantai masing-masing");
}
