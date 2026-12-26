// Reconstruct a small footprint of the Cycles RGB-D grid at the visible
// surface. The mesh owns silhouette and visibility, so foreground splats
// cannot leak into a background pixel or onto the wrong side of an object.
export const surfaceDetail=`
uniform highp usampler2D depthGrid;
uniform sampler2D colourGrid;
uniform mat3 captureAxes;
uniform vec3 captureOrigin;
uniform float captureLens;
uniform bool captureReady;

vec3 refineSurface(vec3 base) {
  if (!captureReady || options.w>.5 || layer>=21) return base;
  vec3 point=(world-captureOrigin)*captureAxes;
  if (point.z<.1) return base;
  vec2 size=vec2(textureSize(depthGrid,0));
  vec2 px=.5*size+captureLens*point.xy*vec2(1.,-1.)/point.z;
  vec2 margin=min(px,size-px);
  if (min(margin.x,margin.y)<2.) return base;
  vec2 uv=px/size;
  vec2 center=floor(px-.5);
  float sum=0., detail=0.;
  // Keep fine contrast, discarding the captured afternoon white balance
  // and exposure. Lighting comes from the actual time and lamp controls.
  const vec3 luma=vec3(.2126,.7152,.0722);
  float average=dot(textureLod(colourGrid,uv,2.7).rgb,luma);
  float tolerance=.003+.004*point.z;
  for(int y=0;y<2;y++)for(int x=0;x<2;x++) {
    ivec2 cell=ivec2(center)+ivec2(x,y);
    float z=float(texelFetch(depthGrid,cell,0).r)/2048.;
    float dz=abs(point.z-z);
    vec2 delta=vec2(cell)+.5-px;
    float weight=exp(-2.25*dot(delta,delta))*(1.-smoothstep(tolerance,2.*tolerance,dz));
    float lum=dot(texelFetch(colourGrid,cell,0).rgb,luma);
    detail+=weight*(lum-average);
    sum+=weight;
  }
  // Reject discontinuities, including the antialiased fringe of a silhouette.
  float validity=smoothstep(.91,1.03,sum)*smoothstep(2.,22.,min(margin.x,margin.y));
  float contrast=clamp(detail/max(1.,sum),-.105,.105);
  return base*(1.+contrast*validity*(layer==9?.24:.58));
}
`;

// Columns: right, up, forward. The web camera looks along positive Z.
function axes(a,p){
  const s=Math.sin(a),c=Math.cos(a),u=Math.sin(p),v=Math.cos(p);
  return [c,0,-s,-s*u,v,-c*u,s*v,u,c*v];
}
async function source(name){
  const url=new URL('./aksara-'+name,import.meta.url).href;
  const [raw,img]=await Promise.all([fetch(url+'.wgs'),fetch(url+'.webp')]);
  if(!raw.ok || !img.ok) throw Error('Capture unavailable');
  const bytes=await new Response(raw.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const header=new DataView(bytes),w=header.getUint16(4,true),h=header.getUint16(6,true);
  if(header.getUint32(0,false)!==0x57475331 || w*h>2100000 || bytes.byteLength!==32+w*h*2) throw Error('Invalid capture');
  const distances=new Uint16Array(bytes,32);
  for(let i=0;i<distances.length;i+=w){
    for(let j=1;j<w;j++) distances[i+j]+=distances[i+j-1];
  }
  const image=await createImageBitmap(await img.blob());
  if(image.width!==w || image.height!==h){image.close();throw Error('Size mismatch');}
  const [x,y,z,a,p,lens]=new Float32Array(bytes,8,6);
  return {w,h,origin:[x,y,z],basis:axes(a,p),lens,image,distances};
}
// Only Aksara needs the additional texture pair. Bind complete, compatible
// textures before the first draw, even if a capture never loads.
export function bindCapture(gl,program,compact,invalidate) {
  const uniform=name=>gl.getUniformLocation(program,name);
  const colour=gl.createTexture(), depth=gl.createTexture();
  const ready=uniform('captureReady');
  gl.uniform1i(uniform('colourGrid'),8);
  gl.uniform1i(uniform('depthGrid'),9);
  function upload(data) {
    const previous=gl.getParameter(gl.ACTIVE_TEXTURE);
    gl.activeTexture(gl.TEXTURE8);
    gl.bindTexture(gl.TEXTURE_2D,colour);
    if(data) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data.image);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE9);
    gl.bindTexture(gl.TEXTURE_2D,depth);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R16UI,data?.w??1,data?.h??1,0,gl.RED_INTEGER,gl.UNSIGNED_SHORT,data?.distances??null);
    gl.activeTexture(previous);
    if(data) {
      gl.uniform3fv(uniform('captureOrigin'),data.origin);
      gl.uniformMatrix3fv(uniform('captureAxes'),false,data.basis);
      gl.uniform1f(uniform('captureLens'),data.lens);
    }
  }
  upload(null);
  // Keep only one colour/depth pair resident. An obsolete load must never
  // overwrite the current room when switching floors or skipping tour stops.
  let active=null, wanted=null, loading=false, failed=null;
  async function refresh() {
    if(loading || !wanted || wanted===active || wanted===failed) return;
    const key=wanted;
    loading=true;
    try {
      const data=await source(key);
      try {
        if(wanted===key) {
          upload(data);
          active=key;
          invalidate();
        }
      } finally { data.image.close(); }
    } catch {
      failed=key;
    } finally {
      loading=false;
      if(wanted!==key) refresh();
    }
  }
  return room=>{
    wanted=room==="kamar-utama" ? (compact?"compact":"full") : room;
    if(!wanted)failed=null;
    if(wanted!==active)refresh();
    gl.uniform1i(ready,wanted && active===wanted ? 1 : 0);
  };
}
