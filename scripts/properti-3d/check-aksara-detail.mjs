// Check that all optional captures still match the current room and lens.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { compactMesh } from './compact-mesh.mjs';

const read = name => readFileSync(new URL('../../public/tours/koleksi/' + name, import.meta.url));
const plan = JSON.parse(read('paksara.json'));
const room = plan.rooms.find(r => r.id === 'kamar-utama');
assert.ok(room);
const finish = await sharp(read('aksara-surfaces.webp')).metadata();
assert.equal(finish.width,600);
assert.equal(finish.height,2400);
// The software viewer must be able to process the same compact house.
const house = gunzipSync(read('haksara.bin'));
assert.ok(house.equals(compactMesh(house,[{...plan.entry}])), 'Rebuild Aksara with compactMesh');
const {floorMesh}=await import('../../public/tours/koleksi/floor-mesh.mjs');
for(const floor of [0,1]) {
  const {mesh,entry}=floorMesh(house.buffer.slice(house.byteOffset,house.byteOffset+house.byteLength),floor,plan.entry);
  const [count,len]=new Uint32Array(mesh,0,2);
  const indices=new Uint32Array(mesh,8+count*44,len);
  assert.equal(len%3,0);
  assert.ok(indices.every(v=>v<count));
  assert.ok(entry.first+entry.count<=count);
  assert.ok(65544+count*44+len*4<=6000000 && 6000000+count*44<=11000000);
  console.log("Mode hemat",floor+1,count,"vertices",len/3,"triangles");
}
const nv = house.readUInt32LE(0);
const cloth = new Set();
for (let i=0; i<nv; i++) {
  const at=8+i*44;
  if (house.readFloatLE(at+40)!==9) continue;
  const panel=Math.round(house.readFloatLE(at+12)/64);
  cloth.add(panel);
  if ([1,3,4,5,6,7].includes(panel)) {
    const u=house.readFloatLE(at+20),v=house.readFloatLE(at+24);
    assert.ok(u>=-3 && u<=-1 && Math.abs(v)<=1,'Invalid fabric normal');
  }
}
for (const panel of [1,2,3,4,5,6,7]) assert.ok(cloth.has(panel),'Missing textile '+panel);

const near = (a,b) => assert.ok(Math.abs(a-b)<.0001, String(a)+' != '+String(b));
for (const [key, width, offset, fov, target=room] of [
  ['full',1920,0,room.fov], ['compact',960,0,room.fov],
  ['left',1280,-.2,84], ['right',1280,.2,84],
  ...plan.rooms.filter(r=>r.kind==='Interior' && r!==room).map(r=>[r.id,1024,0,r.fov,r]),
]) {
  const base = 'aksara-' + key;
  const color = read(base + '.webp'), compressed = read(base + '.wgs');
  const grid = gunzipSync(compressed);
  const height = width * 9/16;
  const meta = await sharp(color).metadata();
  assert.equal(grid.subarray(0,4).toString(),'WGS1');
  assert.equal(grid.length,32+width*height*2);
  assert.equal(meta.width,width);
  assert.equal(meta.height,height);
  assert.equal(grid.readUInt16LE(4),width);
  assert.equal(grid.readUInt16LE(6),height);
  near(grid.readFloatLE(8),target.x+offset*Math.cos(target.yaw));
  near(grid.readFloatLE(12),target.y);
  near(grid.readFloatLE(16),target.z-offset*Math.sin(target.yaw));
  near(grid.readFloatLE(20),target.yaw);
  near(grid.readFloatLE(24),target.pitch);
  near(grid.readFloatLE(28),height*.5/Math.tan(fov*Math.PI/360));
  let points=0, z=0;
  for(let i=0;i<width*height;i++) {
    z=((i%width===0?0:z)+grid.readUInt16LE(32+2*i))&65535;
    if(z!==0) {
      assert.ok(z>=163 && z<=11264);
      points++;
    }
  }
  assert.ok(points>width*height*.5);
  console.log(key,points,'titik',color.length+compressed.length,'byte');
}
