export async function walnutTexture(gl,program,compact,filter) {
  let source;
  try {
    const board=new Image();
    board.src=new URL('./koleksi/aksara-walnut.webp',import.meta.url).href;
    await board.decode();
    const size=compact?768:1536;
    source=await createImageBitmap(board,{resizeWidth:size,resizeHeight:size,resizeQuality:'high'});
  } catch {
    // A missing board texture should never disable the linens or the tour.
    source=null;
  }
  gl.activeTexture(gl.TEXTURE10);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  if (source) {
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    source.close();
  } else {
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([215,201,184,255]));
  }
  gl.uniform1i(gl.getUniformLocation(program,"useWalnut"),source?1:0);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  filter(gl,gl.TEXTURE_2D);
  gl.uniform1i(gl.getUniformLocation(program,"walnut"),10);
  gl.activeTexture(gl.TEXTURE0);
}

// Sela and Nara use layer 4 for textiles. Negative chart coordinates
// carry a baked smooth normal. Lightmapped faces keep the original UVs.
export const surfaceSelector = `
#define CUSTOM_CLOTH
#define HOUSE_NORMALS
in vec3 clothNormal;
bool fineLinen(){return layer==4 && mapuv.x<-.5;}
`;

export const houseSurface = `
uniform sampler2D walnut;
uniform bool useWalnut;
uniform highp sampler2DArray finishTiles;
uniform bool hasFinish;
vec3 houseSurface(vec3 lit, vec3 albedo, vec3 view){
  vec3 face=normalize(cross(dFdx(world),dFdy(world)));
  vec3 n=mapuv.x<-.5 ? normalize(clothNormal) : face;
  float rim=pow(clamp(1.-abs(dot(n,view)),0.,1.),3.);
  vec2 plane=abs(n.y)>.7 ? world.xz : vec2(abs(n.x)>.7 ? world.z:world.x,world.y);
  if(fineLinen()){
    if(texuv.x>32.)return pressedCotton(lit*vec3(.954,.951,.944),n,view);
    // Drapes, upholstery and cushions keep their original dye.
    float nap=fibres(texuv,vec2(178.,213.));
    float yarn=hasFinish?texture(finishTiles,vec3(plane*3.4,3.)).g-.82:0.;
    return lit*vec3(.917,.901,.875)*(1.+.038*nap+.085*rim+.48*yarn);
  }
  if(useWalnut && (layer==0 || layer==1)){
    // UV.x runs along the board (also on turned vertical joinery).
    // Sampling the continuous wood in object space keeps doors stable.
    vec2 uv=texuv.yx*vec2(1.83,1.13);
    vec3 grain=texture(walnut,uv).rgb/vec3(.844,.79,.72);
    vec3 colour=mix(albedo,layer==0 ? vec3(.715,.506,.361) : vec3(.817,.656,.485),.46);
    return lit*colour*(mix(vec3(1.),grain,.94)+rim*.034);
  }
  if(layer==3 || layer==7 || layer==8){
    // Matte lime plaster, fine sand in the render and the edge of the plinth.
    float sand=texture(surfaces,vec3(texuv*1.64,3.)).a-.5;
    vec3 base=layer==3 ? mix(albedo,vec3(.934,.922,.895),.69) : albedo;
    if(hasFinish && layer==3) {
      vec3 plaster=texture(finishTiles,vec3(plane*.69,2.)).rgb;
      base=mix(base,plaster*vec3(1.,1.043,1.105),.75);
    }
    return lit*base*(1.+.026*sand);
  }
  if(layer==5){
    vec2 st=world.xz*1.26;
    float yarn=hasFinish ? texture(finishTiles,vec3(st*2.2,3.)).g-.82 : 0.;
    return lit*mix(albedo,vec3(.773,.693,.604),.86)*(1.+weave(st,false,true)+.57*yarn);
  }
  if(layer==6 || layer==17 || layer==18){
    // Keep the original grout layout while softening the cloudy atlas.
    vec2 p=texuv*vec2(1.,.93);
    float sand=texture(surfaces,vec3(p*.34,6.)).a-.5;
    vec3 base=layer==18 ? mix(albedo,vec3(.869,.844,.799),.42) : albedo;
    if(hasFinish) {
      vec3 grain=texture(finishTiles,vec3(plane*.65,1.)).rgb;
      base*=1.+(grain-vec3(.872,.834,.778))*(layer==6?.86:.61);
    }
    return lit*base*(1.+.024*sand);
  }
  if(layer==16){
    // Keep dark metal dark, with a narrow edge on the tap and frames.
    float luma=dot(tint,vec3(.25,.60,.15));
    float edge=(.018+.064*rim)*(1.-smoothstep(.22,.55,luma));
    return lit+min(lit*1.3,vec3(edge));
  }
  return lit*albedo;
}
`;
