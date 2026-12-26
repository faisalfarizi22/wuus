import { linenFinish } from '../linen.js';
export { clothVertex } from '../linen.js';
export { surfaceDetail, bindCapture } from "./gaussian.js";
export { surfaceLayers } from "../surface-layers.js";

export const linenSelector = `
#define CUSTOM_CLOTH
in vec3 clothNormal;
bool fineLinen() {
  return layer==9 && mapuv.x<-.5;
}
`;

export const suiteMaterials = `
uniform highp sampler2DArray finishTiles;
uniform bool hasFinish;
${linenFinish}
vec3 veneer(vec2 coord){
  vec3 grain=texture(finishTiles,vec3(coord,0.)).rgb;
  return vec3(.804,.693,.589)+.84*(grain-vec3(.637,.389,.198));
}
// Keep mortar sub-centimetre and antialiased at grazing angles.
float joint(vec2 metres,vec2 spacing){
  vec2 d=abs(fract(metres/spacing+.5)-.5)*spacing;
  vec2 aa=max(fwidth(metres),vec2(.0001));
  vec2 edge=1.-smoothstep(vec2(.0),.0025+aa,d);
  return max(edge.x*.0025/(.0025+aa.x),edge.y*.0025/(.0025+aa.y));
}
vec3 suiteSurface(vec3 light,vec3 albedo,vec3 view) {
  vec3 lit=light*tint;
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  if(dot(n,view)>0.)n=-n;
  // The lawn used the same white swatch as flat paint. Keep this treatment
  // on the ground only. Reuse the existing filtered noise at three scales.
  if(layer==15 && abs(world.y+.282)<.001 && n.y>.9) {
    vec2 p=world.xz;
    float tufts=texture(surfaces,vec3(p*vec2(.34,.59),15.)).a-.5;
    float variation=texture(surfaces,vec3(p*.043,15.)).a-.5;
    float patches=texture(surfaces,vec3(p*.007,15.)).a-.5;
    float edge=min(3.92-abs(p.x),min(8.99-p.y,p.y-6.02));
    float shade=.72+.28*smoothstep(0.,.69,edge);
    return lit*vec3(.68,.728,.561)*shade*(1.+.48*tufts+.19*variation+.085*patches);
  }
  if (fineLinen()) {
    if(texuv.x>96. && texuv.x<160.){
      vec2 wool=world.xz*1.18;
      return lit*vec3(.928,.915,.902)*(1.+weave(wool,false,true));
    }
    vec3 cotton=pressedCotton(lit*vec3(.954,.951,.944),normalize(clothNormal),view);
    if(hasFinish){
      // Use restrained detail on white linen, more relief on the foot runner.
      float weave=texture(finishTiles,vec3(texuv*2.3,3.)).g-.82;
      cotton*=1.+weave*(texuv.x<100.?.36:.105);
    }
    return cotton;
  }
  if(hasFinish) {
    vec2 plane=abs(n.y)>.7 ? world.xz : vec2(abs(n.x)>.7?world.z:world.x,world.y);
    if(layer==0) {
      vec3 plaster=texture(finishTiles,vec3(plane*.66,2.)).rgb;
      return lit*mix(albedo,plaster*vec3(1.,1.043,1.105),.86);
    }
    if(layer==1 || layer==2) {
      bool vertical=abs(n.y)<.5;
      vec2 grain=vertical ? plane*vec2(1.12,.64) : plane.yx*vec2(1.45,.68);
      grain+=texuv*.045;
      vec3 wood=veneer(grain);
      if(layer==1)wood=mix(wood,albedo,.46);
      float grazing=pow(clamp(1.-abs(dot(view,n)),0.,1.),3.);
      return lit*wood+lit*vec3(1.,.87,.65)*.031*grazing;
    }
    if(layer==6 || layer==4 || layer==3) {
      vec3 stone=texture(finishTiles,vec3(plane*.62,1.)).rgb;
      vec3 finish=mix(vec3(.909,.882,.849),stone*vec3(1.,1.039,1.112),layer==3?.28:.63);
      if(n.y>.9 && abs(world.y-.004)<.001 && layer==6)
        finish*=1.-joint(world.xz,vec2(.75))*.42;
      return lit*finish;
    }
    if(layer==9) {
      vec3 linen=texture(finishTiles,vec3(texuv*1.55,3.)).rgb;
      return lit*(vec3(.954,.94,.91)+(linen-vec3(.86,.82,.78))*.47);
    }
  }
  return lit*albedo;
}
`;
