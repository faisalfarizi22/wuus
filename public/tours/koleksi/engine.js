import { slidePosition } from "./walk.mjs";
import { foliagePixels,filterSurface,finish,solar,vertexFinish,fragmentStart,fragmentFinish,detailRatio,lightDevice } from "../finish.js";
// Small WebGL2 renderer with a CPU/WebAssembly fallback. The vertex layout,
// gzip payload and lightmap channels follow the original WUUS tour engine;
// this build uses the collection's own atlas, detail layers and generic camera.
import { relight } from "./lighting.js";

const images = new Map();
const houses = new Map();
const file = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw Error("Tidak dapat membuka " + url);
  return response;
};
function imageBytes(url, w, h) {
  const key = url + ":" + w + "x" + h;
  if (!images.has(key)) {
    images.set(key, (async () => {
      const im = new Image();
      im.src = url;
      await im.decode();
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(im, 0, 0, w, h);
      return new Uint8Array(ctx.getImageData(0, 0, w, h).data.buffer);
    })().catch((e) => { images.delete(key); throw e; }));
  }
  return images.get(key);
}
export function fetchHouse(id, plan) {
  if (!houses.has(id)) {
    const base = "./";
    houses.set(id, Promise.all([
      file(base + "h" + id + ".bin").then((r) => new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),
      plan ?? file(base + "p" + id + ".json").then((r) => r.json()),
      imageBytes(base + "l" + id + ".webp", 2048, 2048),
      imageBytes(base + "atlas-koleksi.webp", 256, 5376),
      imageBytes(base + "sky.webp", 2048, 1024),
      imageBytes(base + "detail-koleksi.webp", 512, 2048),
      imageBytes(base + "garden.webp", 384, 3456),
    ]).then(([mesh, plan, lm, mat, sky, detail, garden]) => ({ mesh, plan, lm, mat, sky, detail, garden }))
      .catch((e) => { houses.delete(id); throw e; }));
  }
  return houses.get(id);
}

// Move only the door vertices. CPU and GPU share the same hinge and clearances.
function entryMotion(plan, vb, upload) {
  const hinge = plan.entry;
  if (!hinge) return;
  const {first,count,x,z}=hinge;
  const closed=vb.slice(first*11,(first+count)*11);
  const open=closed.slice();
  let previous=0;
  const sliders=hinge.sliders || [];
  const offsets=sliders.map(()=>0);
  return (camera)=>{
    const distance=Math.hypot(camera.x-x-.46,camera.z-z);
    const t=camera.y<3 ? Math.max(0,Math.min(1,(2.25-distance)/1.1)) : 0;
    let changed=t!==previous;
    for(const [j,d] of sliders.entries()){
      const shift=slidePosition(camera,d);
      if(offsets[j]===shift) continue;
      offsets[j]=shift;
      changed=true;
      for(let k=d.offset*11;k<(d.offset+d.count)*11;k+=11)open[k]=closed[k]+shift;
    }
    if (!changed) return;
    previous=t;
    const angle=t*t*(3-2*t)*Math.PI*.5;
    const cos=Math.cos(angle),sin=Math.sin(angle);
    for(let i=0;i<(hinge.frontCount??count)*11;i+=11){
      const dx=closed[i]-x,dz=closed[i+2]-z;
      open[i]=x+dx*cos-dz*sin;
      open[i+2]=z+dx*sin+dz*cos;
    }
    upload(first*44,open);
  };
}

async function glEngine(canvas, gl, suite, invalidate) {
  const program = gl.createProgram();
  function shader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, "#version 300 es\n" + src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  }
  shader(gl.VERTEX_SHADER, `
    precision highp float;
    const bool collection=true;
    uniform float frontPlane;
    ${solar}
    layout(location=0) in vec3 pos;layout(location=1) in vec2 uv;layout(location=2) in vec2 lum;
    layout(location=3) in vec3 shade;layout(location=4) in float material;
    uniform vec3 eye;uniform vec4 cameraTurn;uniform vec2 focal;uniform vec4 options;
    ${suite?.clothVertex ?? ""}
    out vec3 world;out vec2 texuv;out vec2 mapuv;out vec3 tint;flat out int layer;
    void main(){
      ${suite ? "clothNormal=lum.x<-.5 ? decodeCloth(lum) : vec3(0.,1.,0.);" : ""}
      vec3 a=pos;
      layer=int(mod(material,64.));
      if(layer>=26 && layer<=34){float t=options.z+pos.x*.54+pos.z*.37;a.x+=.018*(1.-uv.y)*(sin(1.44*t)+.42*sin(2.7*t));}
      world=a;
    ${vertexFinish}
      a-=eye;
      vec3 q=vec3(dot(a.xz,vec2(cameraTurn.x,-cameraTurn.y)),a.y,dot(a.xz,cameraTurn.yx));
      q.yz=mat2(cameraTurn.z,cameraTurn.w,-cameraTurn.w,cameraTurn.z)*q.yz;
      gl_Position=vec4(q.xy*focal-vec2(0.,2.*options.x*q.z),1.0006*q.z-.066,q.z);
      gl_PointSize=clamp(90.*focal.y/max(.01,q.z),5.,106.);
    texuv=uv;mapuv=lum;tint=shade;
    }
  `);
  shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    const bool collection=true;precision highp sampler2DArray;
    in vec2 texuv;in vec2 mapuv;in vec3 tint;flat in int layer;in vec3 world;
    uniform sampler2DArray atlas,detail,garden;uniform sampler2D lightmap,sky;
    uniform vec3 eye; uniform sampler2D mirror; uniform vec2 viewport; uniform vec4 options; out vec4 col;
    ${solar}
    ${suite?.linenSelector ?? ""}
    ${fragmentFinish}
    ${suite?.suiteMaterials ?? ""}
    ${suite?.surfaceDetail ?? ""}
    void main(){
    ${fragmentStart}

      vec3 view=normalize(world-eye);
      vec3 albedo;
      if(layer==21) albedo=texture(sky,texuv).rgb;
      else if(layer>=26){
        vec4 plant=texture(garden,vec3(texuv,float(layer-26)));
        if(plant.a<.5)discard;
        albedo=plant.rgb/plant.a;
      }
      else if(layer>=22){
        albedo=texture(detail,vec3(texuv,float(layer-22))).rgb;
        if(layer==23){
          vec2 coord=vec2(.5+atan(view.x,view.z)*.434,.54-asin(clamp(view.y,-1.,1.))*.38);
          vec3 reflection=texture(sky,coord).rgb;
          float fres=pow(clamp(1.-abs(view.y),0.,1.),2.4);
          albedo=mix(albedo,reflection,.17+.38*fres);
        }
      } else albedo=texture(atlas,vec3(texuv,float(layer))).rgb;
      vec3 L=mapuv.x>0.?texture(lightmap,mapuv).rgb*1.77083333:vec3(1.);
      vec3 rgb=${suite ? "suiteSurface(L,albedo,view)" : "albedo*L*tint"};
      vec3 colour=film(rgb,view,L);
      col=vec4(${suite ? "refineSurface(colour)" : "colour"},1.);
    }
  `);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const eye = uniform("eye"), turn = uniform("cameraTurn"), focal = uniform("focal");
  const vbo = gl.createBuffer(), ibo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  let offset = 0;
  [3, 2, 2, 3, 1].forEach((n, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, offset);
    offset += n * 4;
  });
  const textures = Array.from({ length: 6 }, () => gl.createTexture());
  function tex(i, data, w, h, depth = 0) {
    gl.activeTexture(gl.TEXTURE0 + i);
    if (depth) {
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, textures[i]);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, w, h, depth, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      if(data && i!==4)filterSurface(gl,gl.TEXTURE_2D_ARRAY);
    } else {
      gl.bindTexture(gl.TEXTURE_2D, textures[i]);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      const wrap = i === 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    }
  }
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  tex(0, null, 256, 256, 21);
  tex(3, null, 512, 512, 4);
  tex(4, null, 384, 384, 9);
  tex(1, null, 2048, 2048);
  tex(2, null, 2048, 1024);
  gl.uniform1i(uniform("atlas"), 0);
  gl.uniform1i(uniform("lightmap"), 1);
  gl.uniform1i(uniform("sky"), 2);
  gl.uniform1i(uniform("detail"), 3);
  gl.uniform1i(uniform("garden"), 4);
  if (suite) await suite.surfaceLayers(gl,program,lightDevice,filterSurface);
  const capture=suite?.bindCapture(gl,program,lightDevice,invalidate);
  const finishPass=finish(gl,program,true);
  let count = 0, current = null, moveEntry;
  return {
    gpu: true,
    load(h, idx, lights) {
      const { mesh, mat, detail, garden } = h;
      const { light, skyOut, vb } = relight(h, idx, lights,true);
      const [vertices, indices] = new Uint32Array(mesh, 0, 2);
      count = indices;
      finishPass.load(h,vb,idx,lights);
      moveEntry=entryMotion(h.plan,vb,(offset,part)=>gl.bufferSubData(gl.ARRAY_BUFFER,offset,part));
      if (current !== mesh) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(mesh, 8 + vertices * 44, indices), gl.STATIC_DRAW);
      if (!current) {
        tex(0, mat, 256, 256, 21);
        tex(3, detail, 512, 512, 4);
        tex(4, foliagePixels(garden), 384, 384, 9);
      }
      current = mesh;
      tex(1, light, 2048, 2048);
      tex(2, skyOut, 2048, 1024);
    },
    draw(w, h, f, c, time) {
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.79, 0.86, 0.92, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(eye, c.x, c.y, c.z);
      gl.uniform4f(turn, Math.cos(c.a), Math.sin(c.a), Math.cos(c.p), Math.sin(c.p));
      gl.uniform2f(focal, f * 2 / w, f * 2 / h);
      capture?.(c.studio ? c.detailRoom : null);
      moveEntry?.(c);
      finishPass.draw(w,h,c,time || 0,count);
    },
  };
}

async function softEngine(canvas) {
  const response = await file("./raster.wasm");
  const { instance: { exports: { draw, memory } } } = await WebAssembly.instantiate(await response.arrayBuffer(), {
    env: { abort() { throw Error("Memori grafis tidak cukup"); } },
  });
  const b = new Uint8Array(memory.buffer);
  const {floorMesh}=await import("./floor-mesh.mjs");
  const floors=new Map();
  let data,moveEntry,active,level,house,mode,on;
  function select(floor) {
    if (active && floor===level) return;
    if(!floors.has(floor)) {
      const part=floorMesh(house.mesh,floor,house.plan.entry);
      floors.set(floor,{...house,mesh:part.mesh,plan:{...house.plan,entry:part.entry},result:null});
    }
    active=floors.get(floor);
    level=floor;
    const {light,skyOut,vb}=relight(active,mode,on);
    b.set(new Uint8Array(active.mesh),65536);
    b.set(new Uint8Array(vb.buffer),65544);
    moveEntry=entryMotion(active.plan,vb,(offset,part)=>b.set(new Uint8Array(part.buffer),65544+offset));
    b.set(light,11000000);
    b.set(skyOut,34500000);
  }
  return {
    gpu: false,
    load(h, idx, lights) {
      if(h!==house){
        floors.clear();
        b.set(h.mat,28000000);
        b.set(h.detail,72000000);
        b.set(h.garden,77000000);
      }
      house=h;
      mode=idx;
      on=lights;
      active=null;
    },
    draw(w, h, f, c) {
      select(c.floor??0);
      moveEntry?.(c);
      const start = draw(w, h, f, c.x, c.y, c.z, c.a, c.p, 0, 0, 0, c.shift || 0, 0);
      if (!data || data.width !== w || data.height !== h) data = new ImageData(new Uint8ClampedArray(memory.buffer, start, w * h * 4), w, h);
      canvas.getContext("2d").putImageData(data, 0, 0);
    },
  };
}

export async function renderer(options = {}) {
  let canvas = document.createElement("canvas");
  let engine;
  try {
    const gl = canvas.getContext("webgl2", { antialias: !lightDevice, alpha: false, powerPreference: "high-performance" });
    if (gl) {
      if(options.houseId==="aksara"){
        try {
          engine=await glEngine(canvas,gl,await import("./aksara-materials.js"),options.invalidate);
        } catch (e) {
          console.warn("Material kamar tidak tersedia",e);
        }
      }
      if(!engine)engine=await glEngine(canvas,gl);
    }
  } catch (e) {
    console.warn(e);
  }
  if (!engine) { canvas = document.createElement("canvas"); engine = await softEngine(canvas); }
  document.querySelector("#world").appendChild(canvas);
  const scale = options.scale || 1;
  let q = 475_000;
  return {
    gpu: engine.gpu,
    load: engine.load,
    draw(c, fov, motion, time) {
      const ratio = engine.gpu ? detailRatio(innerWidth, innerHeight, scale, c.studio)
        : Math.min((devicePixelRatio || 1) * scale, Math.sqrt((motion ? q : 1_830_000) / (innerWidth * innerHeight)));
      const w = Math.max(1, Math.round(innerWidth * ratio)), h = Math.max(1, Math.round(innerHeight * ratio));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const start = performance.now();
      // Viewer metadata stores the field of view in degrees.
      engine.draw(w, h, h / (2 * Math.tan((fov * Math.PI) / 360)), c, time);
      if (!engine.gpu && motion) {
        const elapsed = performance.now() - start;
        if (elapsed > 46) q = Math.max(q * 0.8, 142000);
        else if (elapsed < 24) q = Math.min(q * 1.07, 650000);
      }
    },
  };
}
