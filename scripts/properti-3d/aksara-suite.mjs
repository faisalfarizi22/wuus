import { BoxGeometry, V, M, S, mat, box, bar, mesh, lamp, fillLamp, glow, cyl, torus } from "./kit.mjs";
import { bed, nightstand } from "./furniture.mjs";

const { sin, cos, PI, abs, max, min, exp } = Math;
const walnut = mat(2, "d5ad8f", 1.06, true);
const sand = mat(9, "e2cfb4", .39);
const trim = mat(2, "684b3e", 1.12);
const drape = mat(9, "e4daca", .53);
const ivory = mat(9, "ffffff", .55);

// Deform the cloth before baking so lighting follows the folds. Keep original
// fabric coordinates on the underside and across the edge of the bed.
export function textile(x, y, z, w, h, d, nx, nz, material, deform, pattern = 0) {
  const g = new BoxGeometry(w, h, d, nx, 1, nz);
  const points = g.attributes.position;
  // Identify the lining while the sheet is still flat. At the hem even
  // outward-facing triangles can point down after the fabric is folded.
  const backing = Array.from({length: points.count},(_,i)=>g.attributes.normal.getY(i)<0);
  // Reserve whole-tile offsets beyond the range of the world-space fabric UVs.
  const uv = [];
  for (let i = 0; i < points.count; i++) {
    const p = new V().fromBufferAttribute(points, i);
    uv.push([p.x / material.s + pattern * 64, p.z / material.s]);
    deform(p);
    points.setXYZ(i, p.x, p.y, p.z);
  }
  g.computeVertexNormals();
  const start = S.vs.length;
  mesh(g, x, y, z, material);
  uv.forEach(([u,v],i) => {
    const vertex = S.vs[start+i];
    vertex.u = u;
    vertex.v = v;
    if (backing[i]) vertex.lining = true;
  });
}

// A grid follows each rounded corner and continues across the broad faces.
// The same vertex normals drive the light bake and the real-time shading.
export function upholstery(x,y,z,w,h,d,m,radius,pattern,rx=0) {
  const pad=pattern===6;
  const steps=4;
  const middle=pad ? [4,8,1] : [6,2,8];
  const dims=[w,h,d];
  const sections=middle.map(n=>n+2*steps);
  const g=new BoxGeometry(w,h,d,...sections);
  const pos=g.attributes.position, norm=g.attributes.normal;
  const local=new V(), core=new V(), delta=new V();
  const uv=[];
  for(let i=0;i<pos.count;i++) {
    local.fromBufferAttribute(pos,i);
    for(let k=0;k<3;k++) {
      const t=local.getComponent(k), half=dims[k]/2, flat=half-radius;
      const j=Math.round((.5-Math.abs(t)/dims[k])*sections[k]);
      const edge=Math.sign(t)*flat;
      const c=j<steps ? edge : edge*(1-2*(j-steps)/middle[k]);
      core.setComponent(k,c);
      delta.setComponent(k,Math.sign(t)*Math.max(0,1-j/steps));
    }
    delta.normalize();
    local.copy(core).addScaledVector(delta,radius);
    if(pad && delta.z<0) {
      // A lightly crowned face on each upholstered panel.
      const u=local.x/(w*.5), v=local.y/(h*.5);
      const a=.013*(1-u*u)*(1-v*v);
      local.z+=a*delta.z;
      delta.x+=.052*u*(1-v*v)*(-delta.z)/w;
      delta.y+=.052*v*(1-u*u)*(-delta.z)/h;
      delta.normalize();
    }
    pos.setXYZ(i,local.x,local.y,local.z);
    norm.setXYZ(i,delta.x,delta.y,delta.z);
    uv.push([pattern*64+local.x, pad ? local.y : local.z]);
  }
  const start=S.vs.length;
  mesh(g,x,y,z,m,0,rx);
  uv.forEach(([u,v],i)=>{S.vs[start+i].u=u; S.vs[start+i].v=v;});
}

// The two unused lightmap coordinates on vertex-lit linen store the normal
// in octahedral form. A negative first coordinate cannot address a lightmap.
export function storeClothNormal(vertex) {
  const {x,y,z}=vertex.n;
  const length=abs(x)+abs(y)+abs(z);
  if(!length)return;
  const u=x/length, v=y/length;
  const fold=(a,b)=>(1-abs(b))*(a<0?-1:1);
  vertex.lu=-2+Math.round((z<0?fold(u,v):u)*1024)/1024;
  vertex.lv=Math.round((z<0?fold(v,u):v)*1024)/1024;
}

export function linens(y, density=1, runner=mat(9,"af9070",.42)) {
  const div=n=>2*Math.round(density*n/2);
  const fall = (p, edge, radius) => {
    const s = Math.sign(p.x), extra = max(0, abs(p.x) - edge);
    if (!extra) return;
    const angle = min(PI/2, extra / radius);
    const drop = max(0, extra - radius * PI/2);
    const r = radius + p.y;
    p.x = s * (edge + sin(angle) * r);
    p.y = cos(angle) * r - radius - drop;
  };
  // Drape a single stitched linen shell over a rounded rectangle. The
  // distance beyond the top follows a quarter-circle then falls vertically.
  // Compress the extra fabric in each corner into a pair of soft pleats.
  const quiltTop = (x,z) => .009*(1-x*x)+.0016*cos(12*x+1.6*z)+.0012*sin(17*x-3*z)
    +.003*exp(-((z-.115+.19*x)**2)*160)*sin(x*6.2);
  const span=1.038, foot=1.268, head=.48;
  // Stagger the two end folds. Each crease tapers as it approaches the top.
  const pressed = (u, depth, scale) => scale * (exp(-((u-.035)**2)*880)
    -.45*exp(-(u*u)*1370)) * min(1,depth);
  textile(0,y+.524,0,2*span,.008,foot+head,div(86),div(62),ivory,p=>{
    const x=p.x, z=p.z-(foot-head)/2, side=Math.sign(x);
    const dx=max(0,abs(x)-.559), dz=max(0,-z-.769);
    const d=Math.hypot(dx,dz), extra=max(0,d-.075);
    p.z=z;
    if (extra>0) {
      const nx=dx/d, nz=dz/d, corner=2*nx*nz;
      const radius=.164, arc=radius*PI/2;
      const t=min(PI/2,extra/radius);
      const end=min((span-.559)/max(.0001,nx),(foot-.769)/max(.0001,nz))-.075;
      const hang=max(0,extra-arc)/(end-arc);
      const around=Math.atan2(nz,nx);
      const hem=exp(-((hang-.786)**2)*175);
      const edge=exp(-((hang-.938)**2)*310);
      const lift=sin(t)**2;
      const fallLength=.092+.058*nz**6-.012*corner+.002*cos(14*x+7*z)+.001*cos(34*x-13*z);
      const gathers=.008*corner*sin(around*13+side*.6+hang*.69)
        +.004*sin(24*x+9*z+hang*.64)+.002*cos(44*x-28*z+hang);
      const crease=nz*(
        pressed(x-.495+.027*hang,extra*5,.016)
        +pressed(-x-.475+.028*hang,extra*4,.013)
        +pressed(x+.188-.049*hang,extra*3,.008)
        +pressed(x-.291-.036*hang,extra*3.5,.006));
      const r=sin(t)*(radius+p.y)+lift*((.3+.7*hang)*gathers+crease-.0024*hem+.002*edge);
      p.x=x+side*nx*(r-extra);
      p.z=z-nz*(r-extra);
      p.y=cos(t)*(radius+p.y)-radius-hang*fallLength;
    }
    p.y+=quiltTop(x,z);
    p.z+=.0016*sin(9*x);
  });
  textile(0,y+.531,.344,2.068,.010,.22,div(68),div(14),ivory,p=>{
    const {x,z}=p;
    // Pressed turn-back: round the folded lip and recess the double hem.
    const lip=exp(-((z+.101)**2)*5500);
    p.z+=.003*lip;
    fall(p,.634,.172);
    p.y+=quiltTop(x,z+.344)+.0032*lip-.0016*exp(-((z+.083)**2)*9400);
    p.z+=.002*sin(x*7);
  },3);
  // A folded runner lies on the linen with its bound edges on the flat top.
  textile(0,y+.533,-.58,2.018,.010,.404,div(70),div(24),runner,p=>{
    const {x,z}=p;
    fall(p,.634,.174);
    p.y+=quiltTop(x,z-.58)+.001*cos(10*z)-.0014*exp(-((abs(z)-.184)**2)*14500);
    p.z+=.0025*sin(x*6);
  },1);
}

function pleat(x, width, y, side) {
  const g = new BoxGeometry(width, 2.49, .014, 46, 8, 1);
  const points = g.attributes.position;
  for (let i=0;i<points.count;i++) {
    const u=points.getX(i)/width, v=points.getY(i)/2.49;
    const a=2*PI*(5*u+.045*sin(8*u+v*3));
    points.setXYZ(i, u*width*(1.04-.1*v)+side*.038*v,
      v*2.49+.007*cos(a),points.getZ(i)+.046*sin(a)+.009*cos(a*2));
  }
  g.computeVertexNormals();
  mesh(g,x,y+1.3,.272,drape);
}

export function aksaraSuite(y) {
  // Narrow operable sidelights flank one uninterrupted picture window.
  for(const x of [-2.075,-.615]) {
    box(x,y+1.512,.061,.061,1.892,.157,M.ink);
    box(x,y+1.512,.148,.046,1.885,.016,M.charcoal);
  }
  // Wall backing clears the clerestory at 2.54 m. Match grain to each panel.
  box(-2.869,y+1.245,1.58,.018,2.48,2.88,trim);
  for (let i=0;i<12;i++) {
    const z=.26+i*.24;
    const wood=mat(2,["dfb494","d3a786","cfa180","d9ad88"][i%4],1.65,true);
    box(-2.846,y+1.245,z,.024,2.47,.235,wood,0,0,0,35);
  }
  // A batten needs more than corner lighting to pick up the reading lamp.
  const minDim = S.minDim;
  S.minDim = .04;
  for (let i=0;i<9;i++) {
    for (const z of [.155+i*.066,3.003-i*.066])
      box(-2.821,y+1.243,z,.036,2.472,.044,walnut,0,0,0,24);
  }
  S.minDim = minDim;
  // Bake the recessed lighting into the timber instead of adding lights per frame.
  box(-2.83,y+2.498,1.58,.096,.046,2.88,trim);
  for (let j=0;j<4;j++) lamp(-2.69,y+2.47,.47+.73*j,.15,.41,1);
  box(-1.37,y+2.58,.272,2.995,.13,.324,M.lining);
  // Recessed curtain rail, low skirting and longitudinal timber flooring.
  box(-1.37,y+2.512,.433,2.99,.014,.014,M.bronze);
  box(-1.366,y+.036,.133,2.99,.07,.019,M.walnut);
  box(.126,y+.036,1.58,.022,.07,2.87,M.walnut);
  bar(-2.72,y+2.55,.274,-.101,y+2.55,.274,.016,M.bronze);

  pleat(-2.52,.345,y,1);
  pleat(-.191,.337,y,-1);
  // A short woven rug extends beyond the bed but stays clear of the door.
  textile(-1.282,y+.011,1.56,1.94,.019,2.17,33,32,sand,()=>{},2);
  for (let s of [-1,1]) {
    box(-1.282,y+.021,1.56+s*1.054,1.884,.003,.009,M.walnut);
    box(-1.282+s*.942,y+.021,1.56,.009,.003,2.118,M.walnut);
  }
  const firstLinen=S.vs.length;
  bed(-1.74,1.56,-PI/2,{y,w:1.42,d:1.88,sheet:ivory,accent:sand,
    loft:true,frame:M.walnut,headStyle:"upholstered",headMat:mat(9,"b49172",.47),headH:.81,
    covers:linens,upholstery});
  // Pattern 5 tags the fitted sheet and duvet without capturing the headboard.
  for (const v of S.vs.slice(firstLinen)) {
    if(v.m===ivory && Math.abs(v.u)<32)v.u+=320;
    if(v.m.tile===9 && !v.chart)storeClothNormal(v);
  }
  for(const [z,base] of [[.56,M.rattan],[2.68,M.rattan]]) {
    nightstand(-2.48,z,-PI/2,{y,w:.35,d:.4,h:.48,body:M.walnut,top:M.travertine,lampOn:false});
    const x=-2.504;
    cyl(x,y+.524,z,.085,.018,M.bronze);
    for(let i=0;i<10;i++) {
      const radius=.071+.014*sin((i+1)*PI/11);
      cyl(x,y+.544+i*.017,z,radius,.017,base,radius-.002,24);
    }
    cyl(x,y+.75,z,.012,.124,M.brass);
    glow(()=>cyl(x,y+.88,z,.132,.17,ivory,.122,36));
    for(const h of [.795,.965]) torus(x,y+h,z,h<.88?.132:.122,.0036,M.bronze,PI/2,0,0,32);
    lamp(x,y+.857,z,.26,.22,0);
    lamp(x-.117,y+.979,z,.22,.105,0);
  }
  // Daylight enters from the front. The sky channel fades automatically at night.
  fillLamp(-1.71,y+1.7,.25,1.72,.96);
  fillLamp(-1.52,y+1.11,.29,.44,.61);
  planter(-.413,y,.489);
  fillLamp(-.58,y+1.96,2.32,.19,1.04);
  // Soft ceiling bounce from the two bedside lights, in the switchable
  // fixture channel only. Preserve the ambient level when the lamps are off.
  lamp(-1.47,y+2.48,1.50,.49,1.45,1);
}

// Folded, tapered leaves. Their raised central ribs catch light from the window.
function planter(x,y,z) {
  cyl(x,y+.163,z,.148,.326,M.rattan,.189,36);
  cyl(x,y+.318,z,.181,.014,M.soil,.181,32);
  for (const h of [.045,.069,.304,.321]) torus(x,y+h,z,.149+.125*h,.007,M.rattanDark,PI/2,0,0,32);
  const palette = ["496037","4e6733","658041","6c864a","3c592d"];
  for (let i=0;i<18;i++) {
    const a=i*2.399, r=.17+.103*sin(i*7.1), elevation=.4+i*.032+.075*cos(i*6.7);
    const dx=sin(a), dz=cos(a);
    const ax=x+dx*r*.42, ay=y+elevation, az=z+dz*r*.42;
    bar(x,y+.3,z,ax,ay,az,.005,M.olive,.003,5);
    const g=new BoxGeometry(.11,.004,.27,6,1,11), pos=g.attributes.position;
    for (let v=0;v<pos.count;v++){
      const u=min(1,max(0,pos.getZ(v)/.27+.5)), l=pos.getX(v)/.055;
      const breadth=sin(PI*u)**.69*(.049+.022*cos(i*1.7))+.001;
      const length=u*(.215+.072*sin(i*1.12));
      const lift=sin(u*2.83)*.079+u*(.012*i-.074)+.018*abs(l)*sin(PI*u)+.007*l*sin(u*8+i);
      pos.setXYZ(v,length*dx+l*breadth*dz,pos.getY(v)+lift,length*dz-l*breadth*dx);
    }
    g.computeVertexNormals();
    mesh(g,ax,ay,az,mat(15,palette[i%5]));
  }
}

// The bake samples each lamp independently. On linen the small Monte Carlo
// errors look like stains at night. Smooth irradiance on the material surface,
// never across silhouettes, opposite faces, pillow overlaps or different fabrics.
export function filterSuiteLight(light, first, charts) {
  const selected=new Set();
  S.vs.forEach(({p,m,chart,lit},i)=>{
    if(m.tile===9 && !chart && !lit && p.y<5.92 && p.z>0 && p.z<5.91) selected.add(i);
  });
  filterInteriorLight(light, first, charts, S, selected, ({p,m})=>
    [0,1,2,4,6,9,12].includes(m.tile) && Math.abs(p.x)<3.2 && p.z<6.1);
}

// The Sela/Nara exporter packs materials differently. Supply its own selection
// and scene rather than relying on the coordinates of one particular room.
export function filterInteriorLight(light, first, charts, scene, selected, includeChart) {
  const edges=new Map();
  function edge(a,b) {
    if(!selected.has(a) || !selected.has(b))return;
    const u=scene.vs[a],v=scene.vs[b];
    const agreement=u.n.dot(v.n);
    if(agreement<.45 || u.m!==v.m)return;
    const d=u.p.distanceToSquared(v.p);
    const weight=agreement**2 * exp(-d/.0036);
    if(weight<.001)return;
    if(!edges.has(a))edges.set(a,new Map());
    edges.get(a).set(b,weight);
  }
  for(let i=0;i<scene.ids.length;i+=3) {
    const a=scene.ids[i],b=scene.ids[i+1],c=scene.ids[i+2];
    if(!selected.has(a))continue;
    edge(a,b);edge(b,a);edge(b,c);edge(c,b);edge(a,c);edge(c,a);
  }
  const values=light.subarray(3*first);
  const buffer=new Float32Array(values.length);
  for(let step=0;step<6;step++){
    buffer.set(values);
    for(const [a,links] of edges) {
      for(const channel of [0,2]) {
        const i=a*3+channel, center=buffer[i];
        let sum=center*center*1.8,weight=1.8;
        for(const [b,w] of links) {
          const value=buffer[b*3+channel];
          const k=w/(1+((value-center)/.24)**2);
          sum+=value*value*k;weight+=k;
        }
        values[i]=Math.sqrt(sum/weight);
      }
    }
  }
  // A small spatial filter on wall light charts removes lamp noise without
  // averaging adjacent boards, mixing layers, or softening the actual wood.
  for(const {i,start,w,h} of charts) {
    if(w<3 || h<3 || !includeChart(scene.vs[i]))continue;
    const plane=light.subarray(start*3,(start+w*h)*3);
    const src=plane.slice();
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(const channel of [0,2]){
      let sum=0,weights=0;
      const a=(y*w+x)*3+channel;
      for(let t=max(0,y-2);t<=min(h-1,y+2);t++)for(let r=max(0,x-2);r<=min(w-1,x+2);r++){
        const b=(t*w+r)*3+channel;
        const weight=exp(-.34*((r-x)**2+(t-y)**2)-22*(src[b]-src[a])**2);
        sum+=weight*src[b];weights+=weight;
      }
      plane[a]=sum/weights;
    }
  }
}


// Scale the cover in the local bed axes. Do not stretch the pillows, the
// cushion radii or the height of the finished bed along with the room.
export function singleBed(x,z,angle,w,d,y,runner) {
  const start=S.vs.length;
  const covers=base=>{
    const from=S.vs.length;
    linens(base,.48,runner);
    const sx=w/1.42, sz=d/1.88;
    for(const {p,n} of S.vs.slice(from)) {
      const horizontal=angle===0;
      p.x=x+(p.x-x)*(horizontal?sx:sz);
      p.z=z+(p.z-z)*(horizontal?sz:sx);
      n.x/=horizontal?sx:sz;
      n.z/=horizontal?sz:sx;
      n.normalize();
    }
  };
  bed(x,z,angle,{w,d,y,sheet:ivory,accent:runner,headMat:sand,headH:.72,
    frame:M.walnut,loft:true,covers,upholstery,compactPillows:true});
  for(const v of S.vs.slice(start)) {
    if(v.m===ivory && Math.abs(v.u)<32)v.u+=320;
    if(v.m.tile===9 && !v.chart)storeClothNormal(v);
  }
}
