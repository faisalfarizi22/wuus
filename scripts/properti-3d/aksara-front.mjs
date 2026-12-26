// Aksara • elevations in metres. Street faces -Z, plot 8 × 15 m.
import { S, M, mat, flat, box, block, lamp, glow, noShadow, shrub, bar,
  frangipani, bigTree, palm, rnd } from "./kit.mjs";

import { leaf } from "./furniture.mjs";
const iron = flat("292723");
const timber = ["ddaa76","ce9567","d9a170","d59c6a"].map(c => mat(2,c,1.6,true));
const slab=(x,y,z,w,h,d,m,density=0)=>box(x,y,z,w,h,d,m,0,0,0,density);

function downlight(x,y,z,p) {
  slab(x,y-.008,z,.115,.02,.115,iron);
  glow(()=>slab(x,y-.019,z,.081,.005,.081,M.glowWarm));
  lamp(x,y-.085,z,p,.39,1);
}

function elevation() {
  // Continuous shadow joint below the coping and deep reveal around the suite.
  slab(0,6.337,-.44,6.22,.21,1.02,M.exteriorWhite,29);
  slab(0,6.472,2.58,6.25,.062,7.1,iron);
  slab(-1.15,6.126,-.43,3.92,.216,.99,M.exteriorWhite,32);
  for (const x of [-2.976,.676]) slab(x,4.73,-.42,.268,2.65,1.01,M.exteriorWhite,31);
  slab(-1.15,3.347,-.43,3.92,.58,1.02,M.exteriorWhite,33);
  slab(-1.15,3.64,-.542,3.4,.025,.57,M.soil);
  slab(-1.15,5.998,-.45,3.385,.046,.91,M.walnut,26);
  for(let j=0;j<35;j++) slab(-2.795+j*.0965,5.968,-.453,.092,.018,.90,timber[j%4]);
  for (const x of [-2.07,-.23]) downlight(x,5.96,-.56,.39);
  // Full-height sun screen backed by recessed bronze rails, open at the window.
  for(const x of [.871,2.995]) slab(x,4.655,-.347,.132,3.174,.76,iron,19);
  for (const y of [3.165,3.94,4.818,5.68,6.182]) slab(1.95,y,-.665,2.25,.043,.063,iron);
  for(let i=0;i<26;i++) {
    const x=.862+i*.087;
    slab(x,4.654,-.755,.046,3.15,.141,timber[(i*7)%4],19);
  }
  noShadow(()=>{
    for(let i=0;i<14;i++) {
      const x=-2.68+i*.237;
      shrub(x,3.64,-.642,.315,.31+.045*Math.sin(i),1,.84);
      const drop=.126+.284*(.5+.5*Math.cos(i*1.44));
      bar(x,3.716,-.77,x,3.68,-.968,.005,M.olive);
      bar(x,3.68,-.968,x,3.68-drop,-.996,.004,M.olive);
      for(let j=0;j<7;j++)leaf(x,3.68-j*drop/7,-.97-j*.004,Math.PI+(j%2?1:-1),.086,.031,-.075,j%3?M.olive:flat("728247"));
    }
  });
  // Limestone end pier, staggered joints and stone lintel over the entrance.
  slab(-2.566,1.47,-.038,1.024,3.18,.085,M.cementDark,20);
  for(let j=0;j<12;j++) {
    const cut=j%2===0?.30:.73;
    for (const [start,end] of [[0,cut],[cut,1]]) {
      slab(-3.076+(end+start)/2,.001+j*.265,-.102,end-start-.004,.261,.051,M.limestone,30);
    }
  }
  slab(-1.244,2.787,-.085,1.628,.521,.17,M.limestone,24);
  downlight(-2.59,3.055,-.295,.65);
  // Shaded carport. Posts stay outside the glazing and the clear parking width.
  slab(1.681,3.03,-2.26,4.28,.129,4.63,iron,19);
  slab(1.68,3.102,-2.277,4.34,.042,4.681,M.charcoal);
  slab(1.68,2.952,-2.25,4.16,.042,4.51,M.walnut,24);
  for(let i=0;i<34;i++) slab(1.68,2.922,-.085-i*.132,4.13,.023,.129,timber[i%4],13);
  for(const x of [.334,3.034]) for(const z of [-1.19,-3.73]) downlight(x,2.911,z,.55);
  for(const z of [-4.31,-.22]) {
    slab(3.635,1.34,z,.118,3.17,.118,iron,18);
    block(3.635,z,.118,.118);
  }
  slab(3.635,2.81,-2.223,.115,.221,4.335,iron);
  slab(-.471,1.373,-.068,.168,3.326,.191,M.exteriorWhite,25);
}

function garden() {
  slab(0,-.407,4,58,.25,45,M.grass);
  slab(0,-.357,-8.45,50,.16,6.3,M.asphalt);
  slab(0,-.276,-5.125,50,.103,.492,M.paving);
  slab(0,-.136,3,6.08,.255,6.06,M.cement,21);
  slab(.94,-.245,-2.442,5.997,.076,4.9,M.cementDark,15);
  for(let i=0;i<6;i++) for(let j=0;j<6;j++) {
    slab(-.027+i*.698,-.175,-.405-j*.813,.693,.073,.808,j%4===0?M.cement:M.cementWall,23);
  }
  slab(1.778,-.204,-4.893,4.318,.068,.138,M.concrete);
  for(let j=0;j<6;j++) slab(-1.246,-.222,-1.69-j*.58,1.566,.076,.525,M.travertine,21);
  for(let j=0;j<3;j++) slab(-1.246,-.048-j*.066,-.477-j*.329,1.66,.09,.956,M.travertine,25);
  slab(-3.041,.018,-2.339,1.918,.50,4.68,M.limestone,25);
  slab(-3.035,.275,-2.274,1.77,.033,4.50,M.soil);
  block(-3.041,-2.339,1.918,4.68);
  for(const side of [-1,1]) {
    const x=side*4;
    slab(x,.648,2.60,.17,1.85,15,M.exteriorWhite,14);
    slab(x,1.58,2.6,.19,.042,15,M.limestone);
    block(x,2.60,.17,15);
    block(side*7.42,2.6,6.75,15);
    // Quiet adjoining volumes, set back behind the garden boundary.
    slab(side*8,2.48,3.57,6.48,5.49,6.4,M.exteriorWhite,11);
    slab(side*8,5.25,3.48,6.84,.22,6.94,M.limestone,11);
    slab(side*8,5.39,3.48,6.86,.07,6.96,iron);
    for(let i=0;i<2;i++) {
      const cx=side*(6.03+3*i);
      slab(cx,3.83,.315,1.78,2,.16,M.charcoal);
      slab(cx,3.83,.225,1.64,1.875,.025,flat("5d6059"));
      slab(cx,3.83,.197,.044,1.91,.032,iron);
    }
  }
  slab(0,.68,10.1,8.05,1.95,.16,M.exteriorWhite,14);
  block(0,10.1,8,.17);
  noShadow(()=>{
    frangipani(-3.16,-2.69,1.18,.29);
    for(let j=0;j<7;j++){
      const z=-4.21+j*.635;
      shrub(-3.587,.28,z,.695,.739+.037*rnd(),1,.78);
      shrub(-2.567,.28,z,.568,.337+.04*rnd(),5,.91);
    }
    slab(3.77,-.016,-2.254,.262,.30,3.749,M.limestone);
    slab(3.77,.134,-2.254,.222,.011,3.698,M.soil);
    block(3.77,-2.254,.262,3.749);
    for(let i=0;i<8;i++){
      for(let j=0;j<11;j++){
        const a=j*2.4+.7*i;
        leaf(3.77,.136,-3.87+i*.459,a,.148-.008*j,.034,.137+.026*j+.028*Math.sin(i+j),j%2?M.olive:flat("658048"));
      }
    }
    for(let j=0;j<11;j++){
      const x=-3.47+j*.694;
      shrub(x,-.26,9.412,.99,1.27+.07*rnd(),1,.81);
      shrub(x,-.26,8.91,.703,.619+.042*rnd(),3,.9);
    }
    for(let j=0;j<13;j++)slab(3.417,-.254,-.021+j*.598,.621,.071,.535,M.paving);
    for(let j=0;j<9;j++)slab(3.393-j*.601,-.254,7.94,.547,.071,.57,M.paving);
    block(0,9.375,7.9,1.52);
    block(1.91,7.05,2.15,.84);
    slab(0,-.238,-12.26,47,.12,1.31,M.paving);
    slab(0,.171,-14.1,47,.907,.23,M.limestone);
    for(const side of [-1,1]){
      slab(side*13.6,-.217,-2.427,18.93,.119,4.894,M.cementWall);
      for(const x of [5.4,10.8,16.2]){
        slab(side*x,.116,-3.04,1.84,.655,1.55,M.limestone);
        slab(side*x,.454,-3.04,1.71,.027,1.42,M.soil);
        for(const offset of [-.51,0,.51])shrub(side*x+offset,.466,-3.13,.71,.65,5,.92);
        bigTree(side*x,-3,3.4,4.6,0,.44,side>0);
      }
      for(const x of [7.8,15.2]){
        slab(x*side,1.615,-11.985,.097,3.702,.097,iron);
        slab(x*side,3.437,-11.62,.102,.085,.812,iron);
        glow(()=>slab(x*side,3.399,-11.428,.075,.017,.321,M.glowWarm));
      }
    }
    for(let j=-16;j<=16;j++)shrub(j,-.26,-13.691,1.18,1.41+.073*rnd(),1,.78);
    for (const x of [-13,-9,9,13])bigTree(x,-14.5,6.1,7.9,0,.12,x>0);
    bigTree(-2.8,9.7,3.4,4.2,0,.12,false);
    palm(2.87,9.34,1.24,2,true);
    // The trees across the street also appear in the glass.
    slab(0,-.155,-13.16,37,.22,.474,M.soil);
    for(const x of [-3.7,.7,4.2]) bigTree(x,-13.1,5.4,7.1,8,.03,x<0);
    for(const side of [-1,1]){
      palm(side*5.3,7.7,1.34,2,true);

    }
  });
}

export function aksaraFront() {
  elevation();
  garden();
}

export function entrance() {
  const first=S.vs.length;
  noShadow(()=>{
    slab(-1.12,1.239,.059,.922,2.459,.064,M.walnut);
    for(let j=0;j<9;j++) slab(-1.526+j*.1015,1.24,.018,.1,2.453,.024,timber[j%4]);
    for (const z of [-.062,.176]) {
      slab(-.814,1.23,z,.027,1.29,.032,iron);
      for(const y of [.677,1.784]) slab(-.814,y,(z+.06)/2,.028,.026,.108,iron);
    }
  });
  return {first,count:S.vs.length-first,x:-1.581,z:.059};
}
