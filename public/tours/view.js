import { surfaceLayers } from "./surface-layers.js";
import { clothVertex, linenFinish } from "./linen.js";
import { walnutTexture, surfaceSelector, houseSurface } from "./house-materials.js";
import { foliagePixels,filterSurface,finish,solar,vertexFinish,fragmentStart,fragmentFinish,detailRatio,lightDevice } from "./finish.js";
import {relight} from './lighting.js'
const images=new Map(),cache=new Map()
const file=async url=>{let response=await fetch(url);if(!response.ok)throw Error('Tidak dapat membuka '+url);return response}
function img(name,w,h){
 if(!images.has(name))images.set(name,(async()=>{
  const im=new Image();im.src=name+'.webp';await im.decode()
  const c=document.createElement('canvas');c.width=w;c.height=h
  const ctx=c.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(im,0,0,w,h);const pixels=new Uint8Array(ctx.getImageData(0,0,w,h).data.buffer)
  c.width=c.height=0
  return pixels
 })().catch(e=>{images.delete(name);throw e}))
 return images.get(name)
}
export function fetchHouse(t){
 // An inactive house retains two full 2048px atlases plus its lit mesh.
 if(lightDevice && !cache.has(t)){
   for(const key of cache.keys())images.delete('l'+key)
   cache.clear()
 }
 if(!cache.has(t))cache.set(t,Promise.all([
  file('h'+t+'.bin').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),
  file('p'+t+'.json').then(r=>r.json()),img('l'+t,2048,2048),img('mat',256,5376),img('sky',2048,1024),img('detail',512,2048),img('garden',384,3456)
 ]).then(([mesh,plan,lm,mat,sky,detail,garden])=>({mesh,plan,lm,mat,sky,detail,garden})).catch(e=>{cache.delete(t);throw e}))
 return cache.get(t)
}

// Pocket doors are small contiguous sections of the model. Keep the baked
// vertices intact and upload only the leaves that actually moved. This also
// keeps reverse scrolling, room shortcuts and the software renderer in sync.
function bedroomMotion(plan, vertices, upload){
 const stride=11
 const doors=(plan.bedroomDoors||[]).map(({first,count,z,travel})=>{
   const offset=first*stride
   const rest=vertices.subarray(offset,offset+count*stride)
   return {offset,rest,moving:rest.slice(),z,travel,shift:0}
 })
 return camera=>{
   for(const door of doors){
     const distance=Math.hypot(camera.x,camera.z-door.z)
     const t=camera.y>plan.level ? Math.max(0,Math.min(1,(1.16-distance)/.56)) : 0
     const shift=door.travel*t*t*(3-2*t)
     if(shift===door.shift)continue
     for(let k=2;k<door.moving.length;k+=stride)door.moving[k]=door.rest[k]+shift
     upload(door.offset,door.moving)
     door.shift=shift
   }
 }
}
async function glEngine(canvas,gl){
 const program=gl.createProgram()
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,`
 precision highp float;
    const bool collection=false;
 uniform float frontPlane;
    ${solar}
    layout(location=0) in vec3 pos;layout(location=1) in vec2 uv;layout(location=2) in vec2 lum;
 layout(location=3) in vec3 shade;layout(location=4) in float material;
 uniform vec3 eye;uniform vec4 rot;uniform vec2 focal;uniform vec4 hinge;uniform vec4 options;
 out vec3 world;
 out vec2 texuv;out vec2 mapuv;out vec3 tint;flat out int layer;
 ${clothVertex}
 void main(){
   clothNormal=lum.x<-.5 ? decodeCloth(lum) : vec3(0.,1.,0.);
   vec3 a=pos;
   layer=int(mod(material,64.));
   if(material>=192.)a.x+=.582*options.y;else if(material>=128.) a.x+=hinge.w;else if(material>=64.){a.x-=hinge.x;a.xz=mat2(hinge.y,hinge.z,-hinge.z,hinge.y)*a.xz;a.x+=hinge.x;}
   if(layer>=26 && layer<=34) {
    float t=options.z+pos.x*.54+pos.z*.37;
    a.x+=.018*(1.-uv.y)*(sin(1.44*t)+.42*sin(2.7*t));
   }
   world=a;
    ${vertexFinish}

   a-=eye;
   vec3 q=vec3(dot(a.xz,vec2(rot.x,-rot.y)),a.y,dot(a.xz,rot.yx));
   q.yz=mat2(rot.z,rot.w,-rot.w,rot.z)*q.yz;
   gl_Position=vec4(q.xy*focal-vec2(0.,2.*options.x*q.z),1.0006*q.z-.066,q.z);
   gl_PointSize=clamp(90.*focal.y/max(.01,q.z),5.,106.);
    texuv=uv;mapuv=lum;tint=shade;
 }`)
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
    const bool collection=false;precision highp sampler2DArray;
 in vec2 texuv;in vec2 mapuv;in vec3 tint;flat in int layer;
 uniform sampler2DArray atlas,detail,garden;uniform sampler2D lightmap,sky,mirror;
 uniform vec3 eye;uniform vec4 options;uniform vec2 viewport;
 in vec3 world;
 out vec4 col;
 ${solar}
    ${surfaceSelector}
    ${fragmentFinish}
    ${linenFinish}
    ${houseSurface}
    void main(){
    ${fragmentStart}


  vec3 albedo,view=normalize(world-eye);
  if(layer==21)albedo=texture(sky,texuv).rgb;
  else if(layer>=26 && layer<=34){
    vec4 plant=texture(garden,vec3(texuv,float(layer-26)));
    if(plant.a<.5)discard;
    albedo=plant.rgb/plant.a;
  }else if(layer>=22){
    albedo=texture(detail,vec3(texuv,float(layer-22))).rgb;
    if(layer==23){
      if(eye.z>-.025)discard;
      vec2 coord=vec2(.5+atan(view.x,view.z)*.434,.54-asin(view.y)*.42);
      vec3 reflection=texture(sky,coord).rgb;
      if(options.w<.5 && grade.z>.5)reflection=mix(reflection,textureLod(mirror,gl_FragCoord.xy/viewport,1.).rgb,.56);
      float fresnel=pow(1.-abs(view.z),3.);
      albedo=mix(albedo,reflection,.219+.142*(1.-texuv.y)+.46*fresnel);
    }
  }else if(layer==16)albedo=vec3(1.);
  else albedo=texture(atlas,vec3(texuv,float(layer))).rgb;
  vec3 L=mapuv.x>0.?texture(lightmap,mapuv).rgb*1.77083333:vec3(1.);
  vec3 rgb=houseSurface(L*tint,albedo,view);
  col=vec4(film(rgb,view,L),1.);
 }`)
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 const uniform=name=>gl.getUniformLocation(program,name)
 let eye=uniform('eye'),rot=uniform('rot'),focal=uniform('focal'),hinge=uniform('hinge')
 let vbo=gl.createBuffer(),ibo=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
 let offset=0;[3,2,2,3,1].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,44,offset);offset+=n*4})
 const textures=Array.from({length:6},()=>gl.createTexture())
 function texture(i,name,data,w,h,arr=0){
  const target=arr?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(target,textures[i])
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,arr?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
  if(arr){gl.texImage3D(target,0,gl.RGBA8,w,h,arr,0,gl.RGBA,gl.UNSIGNED_BYTE,data);gl.generateMipmap(target);if(data&&i!==4)filterSurface(gl,target)}
  else gl.texImage2D(target,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
  gl.uniform1i(uniform(name),i)
 }
 await Promise.all([walnutTexture(gl,program,lightDevice,filterSurface),
   surfaceLayers(gl,program,lightDevice,filterSurface,11)])
 const finishPass=finish(gl,program,false)
 const motionOK=!matchMedia('(prefers-reduced-motion:reduce)').matches
 let count=0,current=null,moveBedrooms
 return {gpu:true,load(h,idx,lights){
  const {mesh,mat,garden,detail}=h,{light,skyOut,vb}=relight(h,idx,lights,true)
  const [vertices,indices]=new Uint32Array(mesh,0,2);count=indices
  finishPass.load(h,vb,idx,lights)
  moveBedrooms=bedroomMotion(h.plan,vb,(offset,data)=>gl.bufferSubData(gl.ARRAY_BUFFER,offset*4,data))
  if(current!==mesh)gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(mesh,8+vertices*44,indices),gl.STATIC_DRAW)
  if(!current){
   texture(0,'atlas',mat,256,256,21);texture(3,'detail',detail,512,512,4);texture(4,'garden',foliagePixels(garden),384,384,9)
  }
  current=mesh
  texture(1,'lightmap',light,2048,2048);texture(2,'sky',skyOut,2048,1024)
 },draw(w,h,f,c,d,p,slide,motion){
  moveBedrooms(c)
  gl.viewport(0,0,w,h);gl.clearColor(.8,.86,.92,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform3f(eye,c.x,c.y,c.z);gl.uniform4f(rot,Math.cos(c.a),Math.sin(c.a),Math.cos(c.p),Math.sin(c.p))
  gl.uniform2f(focal,f*2/w,f*2/h);gl.uniform4f(hinge,p,Math.cos(d),Math.sin(d),slide)
  const sec=motionOK?performance.now()*.001:0
  finishPass.draw(w,h,c,sec,count,motion,f)
 }}
}
async function softEngine(canvas){
 const response=await file('raster.wasm')
 const {instance:{exports:{draw,memory}}}=await WebAssembly.instantiate(await response.arrayBuffer(),{env:{abort(){throw Error('Memori grafis tidak cukup')}}})
 const b=new Uint8Array(memory.buffer),ctx=canvas.getContext('2d',{alpha:false})
 let data,moveBedrooms
 return {gpu:false,load(h,idx,lights){
   const {light,skyOut,vb}=relight(h,idx,lights)
   // raster.wasm transforms vertices at 6 MB, just before the 11 MB atlas.
   // Lighting bytes were already consumed by relight, so copy only mesh + indices.
   const [vertices,indices]=new Uint32Array(h.mesh,0,2)
   const size=8+44*vertices+4*indices
   if(65536+size>6000000 || 6000000+vertices*44>11000000)throw Error("Model terlalu besar untuk mode hemat.")
   b.set(new Uint8Array(h.mesh,0,size),65536);b.set(new Uint8Array(vb.buffer),65544)
   const positions=new Float32Array(memory.buffer,65544,vb.length)
   moveBedrooms=bedroomMotion(h.plan,vb,(offset,data)=>positions.set(data,offset))
   b.set(light,11000000);b.set(h.mat,28000000);b.set(skyOut,34500000)
   b.set(h.detail,72000000);b.set(h.garden,77000000)
 },draw(w,h,f,c,d,p,slide){
  moveBedrooms(c)
  let start=draw(w,h,f,c.x,c.y,c.z,c.a,c.p,d,p,slide,c.shift||0,c.win||0)
  if(!data||data.width!==w||data.height!==h)data=new ImageData(new Uint8ClampedArray(memory.buffer,start,w*h*4),w,h)
  ctx.putImageData(data,0,0)
 }}
}
export async function renderer(){
 const canvas=document.createElement('canvas')
 let engine
 try{const gl=canvas.getContext('webgl2',{antialias:!lightDevice,alpha:false,failIfMajorPerformanceCaveat:true})
 if(gl)engine=await glEngine(canvas,gl)}catch(e){console.warn(e)}
 const el=engine?canvas:document.createElement('canvas')
 if(!engine)engine=await softEngine(el)
 document.querySelector('#world').appendChild(el)
 let q=475000
 return {gpu:engine.gpu,load:engine.load,draw(c,d,p,motion,slide){
  const ratio=engine.gpu ? detailRatio(innerWidth,innerHeight,1,c.studio,motion)
    : Math.min(devicePixelRatio||1,Math.sqrt((motion?q:1830000)/(innerWidth*innerHeight)))
  let w=Math.max(1,Math.round(innerWidth*ratio)),h=Math.max(1,Math.round(innerHeight*ratio))
  if(el.width!==w||el.height!==h){el.width=w;el.height=h}
  let t=performance.now()
  engine.draw(w,h,h/(2*Math.tan(c.fov*.5)),c,d,p,slide,motion)
  if(!engine.gpu&&motion){
   let elapsed=performance.now()-t
   if(elapsed>46)q=Math.max(q*.8,142000)
   else if(elapsed<24)q=Math.min(q*1.07,650000)
  }
 }}
}
