import { buildRanges, visibleRanges } from "./visibility.mjs";
import { motionBudget } from "./motion.mjs";
// Shared finish for the two tour renderers. Distance and height are in metres.
const coarse = matchMedia("(pointer:coarse)").matches;
const small = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
export const lightDevice = coarse || small;
export const pacing = motionBudget(lightDevice, small);
export const budget = small ? 740000 : coarse ? 1180000 : 3300000;
export function detailRatio(width,height,scale,enhanced,moving) {
  const limit=enhanced ? (small ? 1120000 : coarse ? 1850000 : 5800000) : budget;
  const nativeRatio=(devicePixelRatio||1)*scale;
  const ratio=enhanced ? Math.max(nativeRatio,lightDevice ? 2.25 : 1.5) : nativeRatio;
  const pixels=moving ? pacing.pixels(performance.now(),enhanced) : limit;
  return Math.min(ratio,Math.sqrt(Math.min(limit,pixels)*(lightDevice?1:scale*scale)/(width*height)));
}

const shadowSize = small ? 0 : coarse ? 1024 : 2048;
// Sample the same material over a wider footprint at oblique views.
// Skip anisotropy on the low-memory tier and skip light/shadow buffers.
export function filterSurface(gl, target) {
  if (small) return;
  const ext=gl.getExtension('EXT_texture_filter_anisotropic');
  if (!ext) return;
  gl.texParameterf(target,ext.TEXTURE_MAX_ANISOTROPY_EXT,
    Math.min(coarse ? 2 : 4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
}

// The garden cutouts were matted against white. Remove the pale fringe
// and premultiply before mip generation so distant leaves retain their colour.
// Keep the original atlas intact for the software rasterizer.
export function foliagePixels(source) {
  const pixels=source.slice();
  for(let i=0;i<pixels.length;i+=4) {
    const a=pixels[i+3]/255;
    if(a===1)continue;
    const edge=Math.min(1, (1-a)*1.58);
    for(let c=0;c<3;c++){
      const v=pixels[i+c];
      const leaf=Math.max(0,v-(c===2?134:174)*edge);
      pixels[i+c]=Math.round(leaf*a);
    }
  }
  return pixels;
}

const suns = [[.325,.53,-.91], [.19,1,-.24], [-.58,.49,-.83], [-.58,.49,-.83]];

// Pack slope xy, perceptual roughness and a tileable noise field. All are
// derived from the same decoded source as albedo, once per context.
function surfaceAtlas(gl, source, detail, collection) {
  const size = small ? 64 : coarse ? 128 : 256, plane = size * size;
  const output = new Uint8Array(plane * 23 * 4);
  const height = new Float32Array(plane);
  const rough = collection
    ? [.94,.49,.55,.83,.44,.53,.48,.83,.54,.89,.64,.31,.39,.82,.86,.82,.75,.7,.76,.71,.59,.8,.73]
    : [.54,.49,.73,.93,.87,.69,.38,.72,.65,.83,.88,.67,.84,.9,.74,.88,.77,.39,.47,.8,.75,.8,.68];
  let seed = 5239;
  for (let layer=0;layer<23;layer++) {
    if (layer === 21) continue; // sky is separate from the 21 material layers
    const tile = layer === 22 ? detail : source;
    const width = layer === 22 ? 512 : 256, start = layer === 22 ? 0 : layer*width*width;
    const stride = width / size;
    for(let j=0;j<plane;j++){
      const offset = start + (Math.floor(j/size)*width+j%size)*stride;
      let sum = 0;
      for(let a=0;a<stride;a++) for(let b=0;b<stride;b++){
        const k=(offset+a*width+b)*4;
        sum += tile[k]+2*tile[k+1]+tile[k+2];
      }
      height[j]=sum/(1020*stride*stride);
    }
    for(let j=0;j<plane;j++){
      const x=j%size, k=(layer*plane+j)*4;
      const dx=height[x===0?j+size-1:j-1]-height[x===size-1?j-size+1:j+1];
      const dy=height[(j+plane-size)%plane]-height[(j+size)%plane];
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=(seed>>>24)/255;
      const slope = layer===22 || layer===20 ? 115 : 84;
      output[k]=Math.min(185,Math.max(71,128+slope*dx+3*noise-1.5));
      output[k+1]=Math.min(185,Math.max(71,128+slope*dy-3*noise+1.5));
      output[k+2]=Math.min(255,255*(rough[layer]+.15*(.55-height[j])+.05*(noise-.5)));
      output[k+3]=seed>>>24;
    }
  }
  gl.activeTexture(gl.TEXTURE6);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,gl.createTexture());
  gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,size,size,23,0,gl.RGBA,gl.UNSIGNED_BYTE,output);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  filterSurface(gl,gl.TEXTURE_2D_ARRAY);
}

export const solar = `
 uniform vec3 sunlight;
 uniform vec4 wallMirror; // x plane, inward normal, centre height, centre z
 vec3 sunSpace(vec3 point){
   vec3 p=point-vec3(0.,2.,3.);
   vec3 u=normalize(cross(vec3(0,1,0),sunlight));
   vec3 v=cross(sunlight,u);
   return vec3(dot(p,u)/16.,dot(p,v)/16.,-dot(p,sunlight)/36.);
 }
`;

export const vertexFinish = `
 if(options.w>2.5 && options.w<3.5){
   bool opaqueSurface=layer!=21 && layer<26 && !(layer==23 && !collection);
   gl_Position=opaqueSurface ? vec4(sunSpace(pos),1.) : vec4(3.,3.,3.,1.);
   return;
 }
 if(layer==36) a+=normalize(eye-a)*.095;
 if(options.w>3.5) a.x=2.*wallMirror.x-a.x;
 else if(options.w>1.5) a.z=2.*frontPlane-a.z;
 else if(options.w>.5) a.y=-a.y;
`;
export const fragmentFinish = `
 uniform sampler2DArray surfaces;
 uniform highp sampler2DShadow sunMap;
 uniform vec4 grade; // time of day, lamps, high quality, shadow texel
 uniform bool enhanced, inMotion;
 uniform float frontPlane;
 float directLight(vec3 n){
   float cosine=dot(n,sunlight);
   vec3 q=sunSpace(world+n*.023)*.5+.5;
   if(cosine<.001 || any(lessThan(q,vec3(.001))) || any(greaterThan(q,vec3(.999))))return 0.;
   // The depth texture already has linear comparison filtering.
   if(inMotion) return cosine*texture(sunMap,vec3(q.xy,q.z-.00035));
   float vis=0.;
   vec2 spread=vec2(1.65*grade.w);
   int taps=enhanced ? 2 : 1;
   for(int j=-taps;j<=taps;j++)for(int i=-taps;i<=taps;i++)
     vis+=texture(sunMap,vec3(q.xy+spread*vec2(i,j)/float(taps),q.z-.00035));
   return cosine*vis/float((2*taps+1)*(2*taps+1));
 }
 // Attenuate detail above the pixel sampling limit, including in reflections.
 float fibres(vec2 uv, vec2 freq){
   vec2 cycles=uv*freq;
   vec2 mask=1.-smoothstep(vec2(.18),vec2(.47),fwidth(cycles));
   vec2 yarn=cos(cycles*6.2831853);
   return dot(yarn,mask)*.5;
 }
 float weave(vec2 uv, bool runner, bool rug){
   if(runner || rug){
     float freq=runner ? 17. : 9.;
     vec2 p=uv*freq;
     // Ribbed wool and alternating broken twill on the rug.
     float chevron=abs(fract(p.x)-.5);
     float shift=runner ? chevron*1.18 : chevron;
     float rows=p.y-shift;
     float relief=cos(rows*6.2831853);
     float visible=1.-smoothstep(.22,.48,fwidth(rows));
     float twine=fibres(vec2(p.x,rows),vec2(5.,3.));
     float selvage=runner ? smoothstep(.473,.49,abs(uv.y)) : 0.;
     float border=mix(relief,cos(p.y*6.2831853),selvage);
     return (runner ? .019 : .059)*visible*border+.046*twine-.035*selvage;
   }
   return .024*fibres(uv,vec2(102.,115.));
 }
 float pores(vec2 uv) {
   float bend=sin(12.56637*uv.x + 6.28318*uv.y)*.0019 + .004*sin(6.28318*uv.x);
   vec2 p=vec2(uv.x,uv.y+bend);
   float cuts=texture(surfaces,vec3(p*vec2(.2,2.),0.)).a-.5;
   float rings=fibres(p,vec2(13.,114.));
   return .018*rings+.065*cuts;
 }
 vec3 film(vec3 rgb, vec3 view, vec3 illumination){
   if(layer==21)return rgb;
   float distanceToEye=length(world-eye);
   vec3 n=normalize(cross(dFdx(world),dFdy(world)));
   // The tour projects +Z forward. Orient the normal towards the viewer on either side.
   if(dot(n,view)>0.)n=-n;
   #if defined(HOUSE_NORMALS)
   if(mapuv.x<-.5){
     n=normalize(clothNormal);
     if(dot(n,view)>0.)n=-n;
   }
   #elif defined(CUSTOM_CLOTH)
   if(fineLinen()){
     n=normalize(clothNormal);
     if(dot(n,view)>0.)n=-n;
   }
   #endif
   float grazing=pow(clamp(1.-abs(dot(n,view)),0.,1.),3.);
   bool stone=collection?(layer==4||layer==5||layer==6||layer==11||layer==12):(layer==17||layer==6||layer==18);
   bool wood=collection?(layer==1||layer==2||layer==10):(layer==0||layer==1);
   bool leaves=layer>=26 && layer<=34;
   bool water=collection && layer==23 && abs(n.y)>.9;
   bool receivesSun=mapuv.x>0. || (collection && layer==9);
   #ifdef HOUSE_NORMALS
   receivesSun=receivesSun || mapuv.x<-.5;
   #endif
   if(grade.w>0. && layer<21 && receivesSun){
     // Replace only the direct channel. Diffuse occlusion and lamps stay baked.
     vec3 beam=grade.x<.5 ? vec3(1.15,1.,.78) : vec3(1.22,1.17,1.06);
     float hit=directLight(n);
     // Vertex-lit fabrics store the base colour and light together in tint.
     // Use a bounded diffuse reference for them to retain creases in sunlight.
     vec3 diffuse=mapuv.x>0. ? illumination*illumination : vec3(.45);
     vec3 ratio=sqrt(1.+beam*hit*.91/max(diffuse,vec3(.12)));
     rgb*=min(ratio,vec3(2.25));
   }
   if(layer<=22){
     vec4 surf=texture(surfaces,vec3(texuv,float(layer)));
     vec2 slopes=(surf.xy-.502)*.93;
     // Keep the normal in the actual grain direction, including rotated panels.
     vec3 dpX=dFdx(world),dpY=dFdy(world);
     vec2 dtX=dFdx(texuv),dtY=dFdy(texuv);
     vec3 tangent=cross(dpY,n)*dtX.x+cross(n,dpX)*dtY.x;
     vec3 bitangent=cross(dpY,n)*dtX.y+cross(n,dpX)*dtY.y;
     float inv=inversesqrt(max(1.e-18,max(dot(tangent,tangent),dot(bitangent,bitangent))));
     vec3 t=tangent*inv;
     bool fabric=collection?layer==9:(layer==4||layer==15);
     #ifdef CUSTOM_CLOTH
     bool tailored=fineLinen();
     #else
     const bool tailored=false;
     #endif
     #ifdef HOUSE_NORMALS
     if(layer==3 || layer==5 || layer==18)slopes*=.46;
     #endif
     if(tailored)slopes=vec2(0.);
     else if(fabric){
       // In the collection a whole-tile UV offset distinguishes the two special
       // linen weaves. Software rendering simply repeats the base linen texture.
       float pattern=collection?floor(texuv.x/64.+.5):0.;
       rgb*=1.+weave(texuv,pattern==1.,pattern==2.);
     } else if(wood && !inMotion)rgb*=1.+pores(texuv);
     vec3 perturbed=normalize(n+t*slopes.x+bitangent*inv*slopes.y);
     float rough=tailored?.92:surf.z;
     vec3 key=normalize(sunlight+vec3(0,.22,0));
     float spec=pow(max(0.,dot(reflect(view,perturbed),key)),mix(68.,7.,rough));
     rgb*=1.+clamp(dot(perturbed-n,key)*.51,-.085,.085);
     vec3 incident=min(illumination,vec3(1.15));
     rgb+=incident*(vec3(1.,.935,.84)*spec*(1.-rough)*.21+grazing*(wood?.032:.016));
     if(!inMotion && !(stone||wood||tailored)){
       vec2 coords=world.xz+world.y*vec2(.42,.85);
       float variation=texture(surfaces,vec3(coords*.026,0.)).a-.5;
       rgb*=1.+.024*variation+.009*(surf.a-.5);
     }
     if(wallMirror.y==0. && grade.z>.5 && options.w<.5 && eye.z>0. && abs(world.y)<.029 && n.y>.98 && (stone||wood)){
       vec2 uv=gl_FragCoord.xy/viewport+slopes*.014;
       vec3 bounce=textureLod(mirror,uv,1.25+3.3*rough).rgb;
       rgb=mix(rgb,bounce,(.064+.16*grazing)*(1.-.66*rough)*smoothstep(0.,.6,eye.z));
     }
   } else if(leaves && grade.z>.5 && grade.x<2.5){
     rgb+=rgb*vec3(.24,.25,.09)*pow(max(0.,dot(view,sunlight)),3.);
   } else if(water && grade.x<2.5){
     vec2 p=world.xz*12.;
     float ripple=sin(p.x+sin(p.y+options.z))+sin(p.y*1.3+sin(p.x-options.z*.58));
     rgb+=vec3(.072,.103,.089)*pow(max(0.,1.-abs(ripple)),6.);
   }
   // Analytic integral of a shallow layer of haze, no ray-marching.
   if(grade.x==0.||grade.x==2.){
     float dy=(world.y-eye.y)*.19;
     float density=exp(-.19*eye.y)*(abs(dy)<.001 ? 1. : (1.-exp(-dy))/dy);
     float fog=1.-exp(-.0048*max(distanceToEye-4.,0.)*density);
     rgb=mix(rgb,grade.x==0.?vec3(.88,.91,.94):vec3(1.,.84,.68),min(fog,.12));
   }
   // Keep outdoor greens from clipping and preserve the warm midtones.
   if(leaves)rgb=mix(rgb,vec3(dot(rgb,vec3(.213,.715,.072))),.19);
   vec3 x=rgb*rgb*.91;
   vec3 aces=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
   return mix(min(rgb,vec3(1.)),sqrt(aces),.61);
 }
`;
export const fragmentStart = `
 if(options.w>3.5){
   if((world.x-wallMirror.x)*wallMirror.y<.002 && layer!=21) discard;
 } else if(options.w>2.5){col=vec4(1.);return;}
 if(options.w<.5 && wallMirror.y!=0. && abs(world.x-wallMirror.x)<.00065 &&
    (collection ? (abs(world.y-wallMirror.z)<.406 && abs(world.z-wallMirror.w)<(wallMirror.y>0.?.281:.271))
                : distance(world.yz,wallMirror.zw)<.263)){
   col=vec4(textureLod(mirror,gl_FragCoord.xy/viewport,0.).rgb*vec3(.956,.98,.972),1.);
   return;
 }
 if(options.w>1.5 && options.w<2.5 && world.z>frontPlane-.01 && layer!=21)discard;
 if(options.w>.5 && options.w<1.5 && world.y<.028 && layer!=21)discard;
 if(layer==36){
   vec2 uv=gl_PointCoord-.5;
   float d=dot(uv,uv);
   col=vec4(vec3(1.,.68,.32)*(.16*exp(-35.*d)+.042*exp(-16.*d)),1.);
   return;
 }
 if(layer==35){
   vec3 v=normalize(world-eye);
   vec3 tintSky=texture(sky,vec2(.5+atan(v.x,-v.z)*.434,.54-asin(v.y)*.38)).rgb;
   if(grade.z>.5 && eye.z<-.08) tintSky=mix(tintSky,textureLod(mirror,gl_FragCoord.xy/viewport,1.).rgb,.69);
   float reflectance=collection && eye.z<-.08 ? .38 : .105;
   col=vec4(tintSky,reflectance+.36*pow(1.-abs(v.z),3.));
   return;
 }
`;

// Extra vertices are rendered independently of the walk mesh and never
// participate in collision detection or the baked light charts.
function effects(h,collection){
  const extra=[];
  const add=(x,y,z,layer)=>extra.push(x,y,z,0,0,0,0,1,1,1,layer);
  if(collection){
    for(const {kind,axis,at,a,b,y0,y1} of h.plan.portals||[]){
      if(kind!=="window" || axis!=="z" || Math.abs(at)>.16)continue;
      for(const [x,y] of [[a,y0],[b,y0],[a,y1],[b,y0],[a,y1],[b,y1]])add(x,y,at,35);
    }
  }
  const glass=extra.length/11;
  const [n,ni]=new Uint32Array(h.mesh,0,2);
  const positions=new Float32Array(h.mesh,8,n*11);
  const aux=new Uint8Array(h.mesh,8+n*44+ni*4);
  const lamps=new Map();
  for(let i=0;i<n;i++){
    if(aux[3*i]!==58 || aux[3*i+1]!==0 || aux[3*i+2]!==210)continue;
    const p=positions.subarray(i*11,i*11+3);
    const key=Array.from(p,x=>Math.round(x*4)).join(":");
    const sum=lamps.get(key)||[0,0,0,0];
    sum[0]+=p[0];sum[1]+=p[1];sum[2]+=p[2];sum[3]++;
    lamps.set(key,sum);
  }
  if(!small)for(const [x,y,z,num] of lamps.values()) if(num>=4)add(x/num,y/num,z/num,36);
  return {glass,data:new Float32Array(extra)};
}

export function finish(gl,program,collection){
  const uniform=name=>gl.getUniformLocation(program,name);
  const u=Object.fromEntries(["wallMirror","grade","sunlight","options","frontPlane","viewport","enhanced","inMotion"].map(k=>[k,uniform(k)]));
  for(const [key,unit] of [["mirror",5],["surfaces",6],["sunMap",7]])gl.uniform1i(uniform(key),unit);
  gl.uniform1f(u.frontPlane,collection?.07:0);
  const mirror=gl.createTexture(), depth=gl.createRenderbuffer(), reflection=gl.createFramebuffer();
  const sun=gl.createTexture(), shadow=gl.createFramebuffer();
  const configure=()=>{
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  };
  gl.activeTexture(gl.TEXTURE7);
  gl.bindTexture(gl.TEXTURE_2D,sun);
  configure();
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,shadowSize||1,shadowSize||1,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadow);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,sun,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_2D,mirror);
  configure();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  const submit=(length,offset)=>gl.drawElements(gl.TRIANGLES,length,gl.UNSIGNED_INT,offset);
  let ranges,previous,extras,base,idx,lamps,dirty,mw,mh,aksara,basinZ;
  return {
    load(h,vb,mode,on){
      aksara=collection && h.plan.id==="aksara";
      basinZ=collection ? 0 : h.plan.Y+.432;
      dirty=h.mesh!==previous||idx!==mode;
      if(!previous)surfaceAtlas(gl,h.mat,h.detail,collection);
      if(h.mesh!==previous){
        extras=effects(h,collection);
        if(lightDevice)ranges=buildRanges(h);
      }
      idx=mode;lamps=on;previous=h.mesh;base=vb.length/11;
      gl.bufferData(gl.ARRAY_BUFFER,vb.byteLength+extras.data.byteLength,gl.DYNAMIC_DRAW);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,vb);
      if(extras.data.length)gl.bufferSubData(gl.ARRAY_BUFFER,vb.byteLength,extras.data);
      const s=suns[idx],length=Math.hypot(...s);
      gl.uniform3f(u.sunlight,s[0]/length,s[1]/length,s[2]/length);
      gl.uniform4f(u.grade,idx,Number(on),lightDevice?0:1,idx<2 && shadowSize?1/shadowSize:0);
    },
    draw(w,h,c,time,count,motion,focal){
      gl.uniform1i(u.inMotion,lightDevice && motion ? 1 : 0);
      gl.uniform1i(u.enhanced,c.studio ? 1 : 0);
      const pass=(kind, camera=c)=>{
        gl.uniform4f(u.options,c.shift||0,c.win||0,time,kind);
        if(ranges && (kind===0 || kind===4))visibleRanges(ranges,camera,w,h,focal,submit);
        else submit(count,0);
      };
      gl.uniform2f(u.viewport,w,h);
      if(dirty && shadowSize && idx<2){
        gl.activeTexture(gl.TEXTURE7);
        gl.bindTexture(gl.TEXTURE_2D,null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,shadow);
        gl.viewport(0,0,shadowSize,shadowSize);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        pass(3);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.bindTexture(gl.TEXTURE_2D,sun);
      }
      dirty=false;
      // Reuse the reflection target, never pay for two reflection passes.
      const roundMirror=!collection && c.y<2.96 && c.x>1.56 && c.x<2.813 &&
        c.z>basinZ-.54 && c.z<basinZ+1.413;
      const bath=roundMirror || (aksara && c.z>3.64 && c.z<5.94 &&
        (c.floor===0 ? c.x>-.234 && c.x<.71 : c.x>1.17 && c.x<2.806 && c.z>4.16));
      const planeX=roundMirror ? 2.813 : c.floor===0 ? -.234 : 2.806;
      if(roundMirror)gl.uniform4f(u.wallMirror,planeX,-1,1.61,basinZ);
      else if(bath && c.floor===0)gl.uniform4f(u.wallMirror,planeX,1,1.51,4.9);
      else if(bath)gl.uniform4f(u.wallMirror,planeX,-1,4.76,4.77);
      else gl.uniform4f(u.wallMirror,0,0,0,0);
      if(!lightDevice || bath){
        gl.activeTexture(gl.TEXTURE5);
        const divisor=bath ? (lightDevice?(motion?3:2):1.25) : c.studio ? 3 : 4;
        const width=Math.max(1,Math.floor(w/divisor)),height=Math.max(1,Math.floor(h/divisor));
        if(mw!==width || mh!==height){
          mw=width;mh=height;
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,mw,mh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,lightDevice ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
          gl.bindFramebuffer(gl.FRAMEBUFFER,reflection);
          gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirror,0);
          gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
          gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,mw,mh);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
        }
        gl.bindTexture(gl.TEXTURE_2D,null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,reflection);
        gl.viewport(0,0,mw,mh);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        // Looking at mirrored geometry equals looking from the reflected eye.
        if(bath && ranges) pass(4,{...c,x:2*planeX-c.x,a:-c.a});
        else pass(bath?4:c.z<0?2:1);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.bindTexture(gl.TEXTURE_2D,mirror);
        if(!lightDevice)gl.generateMipmap(gl.TEXTURE_2D);
      }
      gl.viewport(0,0,w,h);
      pass(0);
      gl.depthMask(false);gl.enable(gl.BLEND);
      if(extras.glass){
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArrays(gl.TRIANGLES,base,extras.glass);
      }
      if(lamps && idx>=2 && extras.data.length/11>extras.glass){
        gl.blendFunc(gl.ONE,gl.ONE);
        gl.drawArrays(gl.POINTS,base+extras.glass,extras.data.length/11-extras.glass);
      }
      gl.disable(gl.BLEND);gl.depthMask(true);
    }
  };
}

export const dynamicSun = shadowSize > 0;
