// Decode before interpolation. Interpolating the octahedral coordinates
// directly would flip normals at the fold on the back of the pillow.
export const clothVertex=`
out vec3 clothNormal;
vec3 decodeCloth(vec2 data) {
  vec2 uv=data+vec2(2.,0.);
  vec3 n=vec3(uv,1.-abs(uv.x)-abs(uv.y));
  if(n.z<0.)n.xy=(1.-abs(n.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),n.xy));
  return normalize(n);
}
`;

export const linenFinish = `
float linenLine(float d,float r){
  float aa=max(fwidth(d)*.65,.0001);
  return 1.-smoothstep(max(0.,r-aa),r+aa,abs(d));
}
float doubleHem(float edge,float lengthwise){
  float width=max(.00055,fwidth(edge));
  float contrast=1.-smoothstep(.002,.008,width);
  float seam=linenLine(edge,.00083)+.62*linenLine(edge-.003,.00061);
  float thread=.5+.5*fibres(vec2(lengthwise),vec2(316.));
  return contrast*(.056*linenLine(edge+.00145,.00086)-seam*(.092+.075*thread));
}
vec3 pressedCotton(vec3 lit,vec3 n,vec3 view) {
  float pattern=floor(texuv.x/64.+.5);
  vec2 uv=texuv-vec2(64.*pattern,0.);
  bool pillow=pattern==4., runner=pattern==1., fold=pattern==3.;
  vec2 cloth=uv*(pillow?vec2(.635,.393):runner?vec2(.42):vec2(.55));
  float nap=fibres(cloth,vec2(626.,674.));
  if(pattern==6.) {
    // Brushed upholstery with a soft nap and no printed checker pattern.
    float sheen=pow(clamp(1.-abs(dot(view,n)),0.,1.),2.);
    float fleck=fibres(vec2(uv.x+.003*sin(73.*uv.y),uv.y),vec2(371.,478.));
    return lit*vec3(.91,.885,.86)*(1.+.078*sheen+.016*fleck);
  }
  float glint=pow(1.-abs(dot(n,view)),2.);
  float seam=0.;
  if(pillow){
    vec2 edge=(.5-abs(uv))*vec2(.635,.393);
    float hem=min(edge.x,edge.y);
    seam=doubleHem(hem-.018,cloth.x+cloth.y);
    seam+=.039*(1.-smoothstep(.012,.019,hem));
  } else if(fold) {
    seam=doubleHem(.11+cloth.y-.021,cloth.x);
  } else if(runner) {
    seam=doubleHem(.202-abs(cloth.y)-.014,cloth.x);
    seam+=.018*weave(uv,true,false)*12.;
  } else if (pattern==5.) {
    seam=doubleHem(1.268+cloth.y-.033,cloth.x);
  }
  // A broad satin stripe is mostly visible at grazing angles. Yarn-scale
  // highlights are band limited so the white stays clean from the doorway.
  float stripe=cos((cloth.x+.0007*sin(cloth.y*27.))*174.533);
  float satin=(runner || pillow || pattern==7. ? 0. : .008+.009*glint)*smoothstep(-.21,.21,stripe);
  float tone=dot(lit,vec3(.25,.6,.15));
  if (!runner) {
    float neutral=grade.x==3. && grade.y>.5 ? .52 : .26;
    lit=mix(lit,vec3(tone),neutral);
  }
  float gain=(grade.x==3. && grade.y>.5) ? 1.065 : 1.;
  return lit*(gain+seam+nap*.026+satin+.042*glint);
}
`;
