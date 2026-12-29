// Bounds in metres for contiguous ranges of the original index buffer.
// Leave the source order intact (including cutouts). Moving doors can travel
// beyond their starting bounds, so their ranges are always submitted.
const batch = 192 * 3;
export function buildRanges({mesh, plan}) {
  const [n, count] = new Uint32Array(mesh, 0, 2);
  const v = new Float32Array(mesh, 8, n * 11);
  const faces = new Uint32Array(mesh, 8 + n * 44, count);
  const moving = plan.entry?.first ?? plan.bedroomDoors?.[0]?.first ?? n;
  const ranges = [];
  for (let start = 0; start < count; start += batch) {
    const end = Math.min(start + batch, count);
    let x0=Infinity, y0=Infinity, z0=Infinity, x1=-Infinity, y1=-Infinity, z1=-Infinity;
    let dynamic = false;
    for (let i = start; i < end; i++) {
      const k = faces[i] * 11;
      if (faces[i] >= moving || v[k+10] >= 64) dynamic = true;
      x0=Math.min(x0,v[k]); y0=Math.min(y0,v[k+1]); z0=Math.min(z0,v[k+2]);
      x1=Math.max(x1,v[k]); y1=Math.max(y1,v[k+1]); z1=Math.max(z1,v[k+2]);
    }
    // Allow for swaying leaves and the 9.5 cm shift of layer 36.
    const radius = dynamic ? Infinity : .10 + .5 * Math.hypot(x1-x0,y1-y0,z1-z0);
    ranges.push({start,end,radius,x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2});
  }
  return ranges;
}

// Match both vertex shaders, including the off-axis vertical lens shift.
// Merge short gaps to bound the number of WebGL calls on slower drivers.
export function visibleRanges(ranges,c,w,h,f,submit) {
  const ca=Math.cos(c.a), sa=Math.sin(c.a), cp=Math.cos(c.p), sp=Math.sin(c.p);
  const u=w/(2*f), t=h/(2*f), s=2*(c.shift || 0);
  const top=t*(1+s), bottom=t*(1-s);
  const sideN=Math.hypot(1,u), topN=Math.hypot(1,top), bottomN=Math.hypot(1,bottom);
  let first=-1, last=0;
  for (const b of ranges) {
    const x=b.x-c.x, y=b.y-c.y, z=b.z-c.z, r=b.radius;
    const d=sa*x+ca*z, depth=sp*y+cp*d, up=cp*y-sp*d;
    if (depth < -r || Math.abs(ca*x-sa*z) > depth*u+r*sideN ||
        up > depth*top+r*topN || -up > depth*bottom+r*bottomN) continue;
    if (first !== -1 && b.start-last >= 3*batch) {
      submit(last-first, first*4);
      first=-1;
    }
    if (first === -1) first=b.start;
    last=b.end;
  }
  if (first !== -1) submit(last-first,first*4);
}
