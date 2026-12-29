// node scripts/properti-3d/check-mobile.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { motionBudget } from "../../public/tours/motion.mjs";
import { buildRanges, visibleRanges } from "../../public/tours/visibility.mjs";

for (const hz of [60, 90, 120]) {
  const phone = motionBudget(true, false);
  const desktop = motionBudget(false, false);
  let frames = 0;
  for (let tick = 0; tick < hz * 10; tick++) {
    const now = 2340 + tick * 1000 / hz;
    if (phone.ready(now)) frames++;
    assert(desktop.ready(now));
  }
  assert.equal(frames, 300);
}
for (const small of [false, true]) {
  const phone = motionBudget(true, small);
  let t = 1000;
  const initial = phone.pixels(t, false);
  assert.equal(initial, small ? 310000 : 520000);
  assert.equal(phone.pixels(t += 80, false), initial);
  assert.equal(phone.pixels(t += 1000, false), initial);
  for (let i = 0; i < 10; i++) phone.pixels(t += 55, false);
  assert.equal(phone.pixels(t += 33, false), small ? 165000 : 265000);
  for (let i = 0; i < 210; i++) phone.pixels(t += 33, false);
  assert.equal(phone.pixels(t += 33, true), initial * 1.4);
}

// Calculate independent clip codes from the two vertex shaders. A triangle
// can be skipped only when all three corners lie outside a common plane.
const root = new URL("../../public/tours/", import.meta.url);
for (const id of ["30","36","72","aksara"]) {
  const dir = id === "aksara" ? "koleksi/" : "";
  const bytes = gunzipSync(readFileSync(new URL(dir+"h"+id+".bin",root)));
  const mesh = bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length);
  const plan = JSON.parse(readFileSync(new URL(dir+"p"+id+".json",root)));
  const [n,count] = new Uint32Array(mesh,0,2);
  const xyz = new Float32Array(mesh,8,n*11);
  const indices = new Uint32Array(mesh,8+n*44,count);
  const moving = plan.entry?.first ?? plan.bedroomDoors?.[0]?.first ?? n;
  const ranges = buildRanges({mesh,plan});
  const codes = new Uint8Array(n);
  let saved = 0, maxCalls = 0;
  const cameras = Array.from({length:16},(_,i)=>({
    x:i%3-1,y:i%4===0 ? 4.67 : 1.63,z:i%6,a:i*Math.PI/4,p:.23*(i%5-2),shift:i%2 ? .12 : -.09
  }));
  for(const r of plan.rooms ?? []) cameras.push({...r,a:r.yaw,p:r.pitch,shift:r.shift||0});
  for(const [w,h] of [[320,568],[873,393]]) {
    for(const c of cameras) {
      const f=.5*h/Math.tan((c.fov||70)*Math.PI/360);
      const ca=Math.cos(c.a),sa=Math.sin(c.a),cp=Math.cos(c.p),sp=Math.sin(c.p);
      for(let i=0;i<n;i++) {
        const k=i*11;
        if(i>=moving||xyz[k+10]>=64) { codes[i]=0; continue; }
        const x=xyz[k]-c.x,y=xyz[k+1]-c.y,z=xyz[k+2]-c.z;
        const d=sa*x+ca*z, q=sp*y+cp*d;
        const u=(ca*x-sa*z)*2*f/w, v=(cp*y-sp*d)*2*f/h-2*c.shift*q;
        codes[i]=(q<0?1:0)|(u<-q?2:0)|(u>q?4:0)|(v<-q?8:0)|(v>q?16:0);
      }
      let end=0, calls=0;
      function checkGap(stop) {
        assert(stop>=end && stop<=count && stop%3===0);
        saved+=stop-end;
        for(let i=end;i<stop;i+=3) {
          assert(codes[indices[i]] & codes[indices[i+1]] & codes[indices[i+2]],"Visible or moving face dropped in "+id);
        }
      }
      visibleRanges(ranges,c,w,h,f,(length,offset)=>{
        checkGap(offset/4);
        end=offset/4+length;
        calls++;
      });
      checkGap(count);
      maxCalls=Math.max(maxCalls,calls);
    }
  }
  assert(saved>0);
  console.log(id,cameras.length*2,"views checked, max calls",maxCalls,"mean triangles skipped",Math.round(100*saved/count/cameras.length/2)+"%");
}
