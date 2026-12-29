import { aksaraFront, entrance } from "./aksara-front.mjs";
import { compactMesh } from "./compact-mesh.mjs";
import { aksaraSuite, singleBed, filterSuiteLight, textile, upholstery, storeClothNormal } from "./aksara-suite.mjs";
import { living, table, study } from "./interiors.mjs";
// Rumah Aksara — 72/120 two-storey family home, Mid-Century Modern Tropis.
import {
  initScene, M, mat, flat, box, soft, cyl, bar, block,
  wallRun, floorFinish, curtain, artwork, spot, fillLamp, wallSconce,
  lamp, glow, noShadow, shrub,
  takeBlocks, finish, S, V,
} from "./kit.mjs";
import {
  kitchenRun,
  vase, sprig, books, shelfBooks, vanity, toilet, mirrorPanel,
} from "./furniture.mjs";
const PI = Math.PI;
initScene({ H: 3.05, density: 39, seed: 3004, areaMin: 0.027, minDim: 0.058 });
const T = "aksara", H1 = 3.05, Y2 = 3.25, H2 = 2.95;

// ---------------------------------------------------------------------------
// Ground floor
floorFinish(-2.98, 2.98, -0.02, 5.98, 0.004, M.travertine);
floorFinish(-.34, .74, 4.3, 5.94, 0.011, M.travertine);

wallRun("z", .06, -3, 3, {
  thick:.12, m:M.exteriorWhite, y1:H1, frameMat:M.ink,
  openings:[
    {a:-2.08,b:-1.64,y0:.05,y1:2.52,kind:"window",panes:1},
    {a:-1.62,b:-.62,y0:0,y1:2.52,kind:"door",threshold:false,fw:.038},
    {a:-.34,b:2.79,y0:.15,y1:2.52,kind:"window",panes:4,curtain:true,curtainSide:1,curtainAmount:.12,curtainMat:M.linen},
  ],
});
block(-1.86,.06,.44,.12);
block(1.225,.06,3.13,.12);
wallRun("z", 5.94, -3.0, 3.0, {
  thick: 0.12, m: M.exteriorWhite, y1: H1, frameMat: M.ink,
  openings: [
    { a: 1.04, b: 2.65, y0: 1.18, y1: 1.89, kind: "window", panes: 1, curtain: false },
    { a: -0.12, b: 0.48, y0: 1.92, y1: 2.4, kind: "window", panes: 1, fw: 0.03 },
  ],
});
wallRun("x", -2.94, 0.0, 6.0, { thick: 0.12, m: M.exteriorWhite, y1: H1 });
wallRun("x", 2.94, 0.0, 6.0, {
  thick: 0.12, m: M.exteriorWhite, y1: H1, frameMat: M.ink,
  openings: [{ a: 3.98, b: 4.92, y0: 2.34, y1: 2.81, kind: "window", panes: 2, curtain: false }],
});
// ground partitions
wallRun("x", -0.35, 4.25, 6.0, { thick: 0.12, m: M.warm });
wallRun("x", 0.77, 4.25, 6.0, { thick: 0.12, m: M.warm });
wallRun("z", 4.25, -0.41, 0.83, {
  thick: 0.12, m: M.warm,
  openings: [{ a: -.11, b: .53, fw: .029, y0: 0, y1: 2.07, kind: "door", frameMat: M.walnut, threshold: false }],
});
// bath tiling
box(-0.277, 1.16, 5.1, 0.025, 2.26, 1.58, M.limestone);
box(0.69, 1.16, 5.1, 0.025, 2.26, 1.58, M.travertine);
box(.676,1.51,5.18,.014,.7,.52,M.walnut);
box(.611,1.22,5.18,.148,.025,.52,M.travertine);
for(const z of [5.04,5.17]) {
  cyl(.619,1.311,z,.043,.15,M.cream,.043,12);
  cyl(.619,1.402,z,.02,.035,M.ink,.02,12);
}
box(0.215, 1.16, 5.863, 0.98, 2.26, 0.026, M.whiteTile);

// ceiling slab pieces around the stair opening (upper slab = ground ceiling)
box(.545,Y2-.11,2.415,4.79,.22,4.87,M.cream,0,0,0,22);
box(1,Y2-.11,5.425,3.88,.22,1.15,M.cream,0,0,0,22);
box(-1.39,Y2-.11,5.94,.91,.22,.12,M.exteriorWhite);
box(-2.4, Y2 - 0.11, 1.55, 1.12, 0.22, 3.1, M.cream, 0, 0, 0, 22);
box(-2.4,Y2-.11,3.527,1.11,.22,.861,M.cream);
floorFinish(-2.94,-1.843,3.099,3.956,Y2+.004,M.oak);
box(-2.936,H1+.093,4.535,.132,.23,2.972,M.exteriorWhite);
box(-2.39,H1+.093,5.941,1.08,.23,.121,M.exteriorWhite);
// Shadow gap and indirect lighting above the seating area.
for(const z of [.34,2.74]) {
  box(-.89,2.952,z,3.94,.082,.32,M.cream);
  glow(()=>box(-.89,2.999,z,3.8,.009,.192,M.glowWarm));
  lamp(-.86,3,z,.28,.86,0);
}
const seatingStart=S.vs.length;
living({textile,upholstery,wall:-2.87,seat:-.06,z:1.53,length:1.87,centre:-1.49,tableZ:1.97,screen:1.58,
  accent:M.linenSage,wood:M.walnut,panel:M.teak,fabric:M.linen});
for(const v of S.vs.slice(seatingStart)){
  if(v.m.tile===9 && !v.chart && v.u>32) storeClothNormal(v);
}
for(let i=0;i<11;i++) box(-2.804,1.452,1.958+i*.042,.042,2.91,.025,M.walnut);
box(-2.844,2.693,1.53,.042,.467,1.68,M.teak);

box(-2.819,1.465,.425,.098,2.93,.424,M.walnut);
for(let j=0;j<8;j++) box(-2.759,1.461,.242+j*.051,.041,2.92,.027,M.teak);
box(1.24,2.711,.197,3.338,.226,.183,M.cream);
curtain("z",.2,2.356,2.784,.12,2.65,1,M.linen,1,30);
table(1.85,1.67,0,1.18,.74,H1,4,M.walnut);
// Olive cabinetry and an underlit shelf turn the corner into the rear window.
const olive=flat("858160");
const kitchen={d:.56,base:olive,baseDeep:olive,front:olive,counter:M.travertine,
  handle:M.brass,splash:M.limestone,hood:false};
kitchenRun(2.57,4.24,PI/2,1.93,{...kitchen,cooktop:[.37,.53],splashTop:1.65});
kitchenRun(1.57,5.55,0,1.48,{...kitchen,sink:[.17,.59],splashTop:1.15});
box(2.582,.477,5.52,.555,.83,.63,olive);
box(2.582,.88,5.52,.563,.06,.63,M.travertine);
box(2.582,1.06,5.803,.557,.294,.05,M.limestone);
box(2.822,1.272,5.5,.04,.731,.61,M.limestone);
box(1.853,2.38,5.67,2.022,.873,.375,M.walnut);
for(let i=0;i<4;i++) box(1.097+.503*i,2.38,5.467,.498,.873,.031,mat(2,"d7b798",1.32,true));
for(const y of [1.68,2.105]) {
  box(2.708,y,4.53,.321,.043,2.352,M.walnut);
  glow(()=>box(2.611,y-.025,4.53,.025,.009,2.299,M.glowWarm));
  for(const z of [3.82,4.69,5.37]) lamp(2.646,y-.07,z,.093,.28,1);
}
for(const [x,z,y] of [[2.68,5.26,1.702],[2.66,5.04,1.702],[2.68,4.8,2.127],[2.67,4.58,2.127]]){
  cyl(x,y+.101,z,.081,.202,M.cream,.08,18);
  cyl(x,y+.21,z,.082,.017,M.teak,.082,18);
}
// Chopping board with a rounded grip, away from the burners.
soft(2.765,1.068,4.779,.024,.316,.217,M.teak,.011,0,0,-.128);
soft(2.789,1.267,4.779,.022,.104,.049,M.teak,.009,0,0,-.128);
cyl(2.428,.982,4.899,.059,.144,M.limestone,.115,22);
cyl(2.428,1.054,4.899,.103,.005,M.walnut,.103,22);
vase(1.03,.91,5.54,1,M.limestone);
sprig(1.03,1.079,5.54,.81,6);
fillLamp(1.782,1.48,5.6,.86,.91);
noShadow(()=>{
  box(1.91,0,7.05,2.15,.57,.84,M.limestone);
  box(1.91,.285,7.05,2.07,.012,.762,M.soil);
  shrub(1.55,.29,7.07,1.25,1.72,1,.82);
  shrub(2.2,.29,7.05,1.28,1.94,3,.87);
});
vase(2.689,2.127,3.88,.84,M.terracotta);
sprig(2.689,2.275,3.88,.59,5);
artwork(2.861,1.69,1.67,.913,1.14,"x-",M.artTropical,M.walnut,.024);
// ground bathroom
vanity(-0.095, 4.9, -PI / 2, { w: .7, d: .4, h: .8, base: M.walnut, top: M.terrazzo, mirror: false });
mirrorPanel(-.282, 1.51, 4.9, .58, .83, "x+");
function wetRoom(y, wc, x, back, side) {
  toilet(wc,back-.352,0,{y:y+.012});
  const brass=M.brass;
  const z=back-.032, head=back-.34;
  bar(x,y+.85,z,x,y+2.22,z,.015,brass);
  bar(x,y+2.22,z,x,y+2.22,head,.016,brass);
  cyl(x,y+2.202,head,.116,.031,brass,.078,28);
  cyl(x,y+2.185,head,.106,.006,M.charcoal,.106,28);
  for(const h of [.98,1.93])bar(x,y+h,z,x,y+h,back,.025,brass);
  bar(x-.079,y+1,z-.031,x+.079,y+1,z-.031,.026,brass);
  for (const dx of [-.08,.08]) cyl(x+dx,y+1,z-.031,.028,.033,brass,.028,14,0,PI/2);
  for(let j=0;j<8;j++) box(x,y+.016,back-.2+j*.01,.24,.006,.007,j%2?M.steel:M.ink);
  box(side,y+1.98,back-.89,.078,.033,.59,brass);
  glow(()=>box(side,y+1.96,back-.89,.058,.01,.54,M.glowWarm));
  lamp(side+(x>side?.09:-.09),y+1.9,back-.89,.22,.43,1);
  fillLamp((wc+x)/2,y+2.25,back-.81,.42,.7);
}
wetRoom(0,.431,-.055,5.85,-.217);

// Return stair. Approach from the lounge and turn across the back wall.
// The last riser meets the edge of the upper hall at z=3.956.
const rise=Y2/16;
function tread(i,x,z,w,d,across=false) {
  const y=i*rise;
  box(x,(y-.029)/2,z,w,y-.029,d,M.lining);
  box(x,y-.0145,z,w+.004,.029,d+.004,M.teak);
  const direction=i<=6?-1:1;
  glow(()=>box(x+(across?w/2+.002:0),y-.052,z+(across?0:direction*(d/2+.002)),
    across?.008:.17,.012,across?.17:.008,M.glowWarm));
}
for (let j=0;j<5;j++) {
  const z=3.665+(j+.5)*.25;
  tread(j+1,-.915,z,.95,.25);
  box(-1.36,(j+1)*rise+.439,z,.019,.878,.019,M.ink);
  tread(j+11,-2.426,4.916-(j+.5)*.192,.888,.192);
  box(-2.009,(j+11)*rise+.439,4.916-(j+.5)*.192,.019,.878,.019,M.ink);
}
tread(6,-.915,5.395,.95,.96);
for(let j=0;j<3;j++)tread(7+j,-1.39-(j+.5)*.198,5.395,.198,.96,true);
tread(10,-2.427,5.395,.886,.96,true);
bar(-1.36,rise+.88,3.79,-1.36,5*rise+.88,4.79,.024,M.walnut);
bar(-2.009,11*rise+.88,4.82,-2.009,15*rise+.88,4.052,.026,M.walnut);
box(-1.686,1.513,4.405,.58,3.026,1.009,M.warm);
block(-1.686,4.405,.58,1.009);
artwork(-2.19,3.38,5.863,.761,1.01,"z-",M.artHills,M.walnut,.021);
fillLamp(-1.996,3.52,5.317,.42,.77);
box(-2.36,1.508,3.317,1.01,3.01,1.271,M.warm);
block(-2.36,3.317,1.01,1.271);
// The TV console ends at x = -2.48. A fixed return closes the gap
// to the wall, with both swinging leaves entirely beyond that line.
box(-2.645,1.508,2.657,.44,3.01,.044,M.warm);
for(const x of [-2.2825,-1.9975]){
  box(x,1.407,2.657,.278,2.712,.044,M.teak);
  box(x+(x< -2.14?.103:-.103),1.211,2.618,.013,.412,.034,M.bronze);
}
box(-2.14,2.888,2.657,.565,.213,.044,M.teak);

lamp(-.951,2.708,3.723,.41,.46,1);
fillLamp(-1.31,1.62,.48,.87,1.3);
for (const [x, z, p] of [
  [-1.12, .42, .72], [-.55, 1.5, .82], [1.42, 1.45, .64], [-2.25, 1.42, .6], [1.5, 2.75, .58],
  [2.0, 4.0, .62], [1.95, 5.12, .48], [.2, 4.8, .38], [-1.36, 3.4, .48], [2.48, 3.35, .45],
]) spot(x, z, p, H1 - .015);
for (const [x, z, p] of [[-.9, 1.45, .42], [1.1, 1.7, .35], [-.4, 3.0, .35], [1.9, 4.4, .3], [.15, 4.9, .26], [-1.0, 4.8, .25]]) fillLamp(x, 1.66, z, p, 1.02);
// Ground floor has only 1.24 m of wall. The two panels share a centre
// sensor and park on opposite sides, entirely within the jamb returns.
const sliders=[
  {floor:0,x:.21,z:4.132,slide:-.286,centre:.046,width:.326},
  {floor:0,x:.21,z:4.132,slide:.286,centre:.374,width:.326},
  {floor:1,x:1.66,z:4.102,slide:.79,centre:1.66,width:.766},
];
for(const [x,y,z,w] of [[.21,0,4.132,1.228],[2.055,Y2,4.102,1.60]]){
  box(x,y+2.104,z,w,.057,.067,M.bronze);
  box(x,y+2.119,z+.049,w,.083,.071,M.walnut);
  for(const end of [-1,1])box(x+end*(w/2-.008),y+2.104,z,.016,.067,.079,M.walnut);
}
const b0 = takeBlocks();

// ---------------------------------------------------------------------------
// Upper floor
floorFinish(-2.98, 2.98, -.02, 3.1, Y2 + .004, M.oak);
floorFinish(-1.85,2.98,3.1,4.85,Y2+.004,M.oak);
floorFinish(-.94,2.98,4.85,5.98,Y2+.004,M.oak);
floorFinish(1.17,2.88,4.28,5.88,Y2+.011,M.travertine);
// Continuous guard rail around both flights and the turn.
for(const [ax,az,bx,bz] of [[-1.821,3.95,-1.821,4.82],[-1.821,4.82,-.915,4.82],[-.915,4.82,-.915,5.86]]){
  for(let i=0;i<8;i++) box(ax+(bx-ax)*i/8,Y2+.48,az+(bz-az)*i/8,.019,.96,.019,M.ink);
  box((ax+bx)/2,Y2+.97,(az+bz)/2,bx-ax+.046,.048,bz-az+.046,M.teak);
}
block(-1.365,4.845,.96,.065);
block(-.917,5.35,.067,1.073);
block(-1.821,4.38,.065,.917);
// Landing opens to the upper hall.
box(-2.426,Y2-.009,3.938,.888,.027,.036,M.teak);
// upper shell
wallRun("z", .06, -3, 3, {
  thick:.12, m:M.exteriorWhite, y0:Y2, y1:Y2+H2, frameMat:M.ink,
  openings:[
    {a:-2.7,b:.01,y0:.52,y1:2.52,kind:"window",panes:1,fw:.061},
    {a:.74,b:2.66,y0:.67,y1:2.42,kind:"window",panes:2,curtain:true,curtainSide:1,curtainAmount:.13,curtainMat:M.linenWhite},
  ],
});
wallRun("z", 5.94, -3.0, 3.0, {
  thick: .12, m: M.exteriorWhite, y0: Y2, y1: Y2 + H2, frameMat: M.walnut,
  openings: [
    { a: -.795, b: .338, y0: .98, y1: 2.16, kind: "window", panes: 2, curtain: false, curtainSide: -1, curtainAmount: .26, curtainMat: M.curtain },
    { a: 1.37, b: 1.94, y0: 2.32, y1: 2.72, kind: "window", panes: 1, fw: .03 },
  ],
});
wallRun("x", -2.94, 0.0, 6.0, {
  thick: .12, m: M.exteriorWhite, y0: Y2, y1: Y2 + H2,
  openings: [{ a: .86, b: 2.25, y0: 2.54, y1: 2.85, kind: "window", panes: 2, curtain: false, curtainSide: 1, curtainAmount: .25, curtainMat: M.curtain, frameMat: M.walnut }],
});
wallRun("x", 2.94, 0.0, 6.0, {
  thick: .12, m: M.exteriorWhite, y0: Y2, y1: Y2 + H2, frameMat: M.walnut,
  openings: [
    { a: .79, b: 2.39, y0: .83, y1: 2.5, kind: "window", panes: 2, curtain: true, curtainSide: -1, curtainAmount: .12, curtainMat: M.linenWhite },
  ],
});
// upper partitions
wallRun("z", 3.1, -3.0, 3.0, {
  thick: .12, m: M.warm, y0: Y2, y1: Y2 + H2, frameMat: M.walnut,
  openings: [
    { a: -.76, b: -.04, y0: 0, y1: 2.12, kind: "door", threshold: false },
    { a: .68, b: 1.4, y0: 0, y1: 2.12, kind: "door", threshold: false },
  ],
});
artwork(-2.134,Y2+1.399,3.174,.91,1.073,"z+",M.artTropical,M.walnut,.025);
spot(-2.181,3.694,.43,Y2+H2-.17);
wallRun("x", 0.2, 0.0, 3.1, { thick: .12, m: M.warm, y0: Y2, y1: Y2 + H2 });
wallRun("x", 1.11, 4.16, 5.88, { thick:.12, m:M.warm, y0:Y2, y1:Y2+H2 });
wallRun("z", 4.22, 1.17, 2.88, {
  thick: .12, m: M.warm, y0: Y2, y1: Y2 + H2,
  openings: [{ a: 1.29, b: 2.03, y0: 0, y1: 2.07, kind: "door", frameMat: M.walnut, threshold: false }],
});
box(1.183,Y2+1.14,5.08,.025,2.2,1.6,M.terracottaWall);
box(2.867,Y2+1.14,5.08,.025,2.2,1.6,M.whiteTile);
box(2.025,Y2+1.14,5.866,1.66,2.2,.026,M.whiteTile);

// Insulated roof behind the parapet.
box(0,6.16,3,6.05,.22,6.1,M.cream,0,0,0,22);
box(0,6.35,3,6.1,.22,6.15,M.exteriorWhite,0,0,0,14);
aksaraSuite(Y2+.008);
// White oak storage fronts and wall trim occupy only the existing wall finish.
for (let j=0; j<4; j++) {
  const z=.56+j*.58;
  box(.122,Y2+1.28,z,.031,2.40,.575,M.lining);
  const pull=z+(j%2===0 ? .245 : -.245);
  box(.088,Y2+1.18,pull,.039,.49,.014,M.bronze);
}
box(.119,Y2+2.495,1.43,.046,.026,2.336,M.walnut);

study(.52,1.43,-PI/2,.92,.38,Y2+.008);
singleBed(2.16,1.946,0,1,1.79,Y2+.008,mat(9,"89906d",.42));
for(let i=0;i<6;i++)box(1.612+i*.225,Y2+1.267,3.017,.221,2.531,.03,M.oak);
for(const y of [1.58,1.995]) box(.405,Y2+y,1.41,.249,.036,1.18,M.teak);
books(.415,Y2+1.601,1.71,3,.13,.15,.23);
cyl(.472,Y2+.766,1.125,.081,.04,M.brass,.081,16);
bar(.472,Y2+.775,1.125,.472,Y2+1.255,1.125,.011,M.brass);
bar(.472,Y2+1.255,1.125,.601,Y2+1.284,1.174,.011,M.brass);
cyl(.606,Y2+1.221,1.174,.079,.116,M.brass,.043,20);
glow(()=>cyl(.606,Y2+1.161,1.174,.073,.006,M.glowWarm));
lamp(.606,Y2+1.116,1.174,.16,.22,1);
vase(.415,Y2+2.013,1.795,.73,M.cream);
sprig(.415,Y2+2.145,1.795,.53,5);
artwork(2.16,Y2+1.66,2.995,.58,.76,"z-",M.artSun,M.oak);
// A shared work and reading bay. Keep the back window and stair rail clear.
box(-.291,Y2+.742,5.633,1.164,.048,.488,M.teak);
box(-.291,Y2+.666,5.654,1.125,.105,.43,M.walnut);
block(-.291,5.63,1.164,.49);
for(const x of [-.572,-.01])box(x,Y2+.667,5.423,.552,.092,.031,M.teak);
books(.103,Y2+.766,5.623,2,.15,.218,.269);
vase(-.69,Y2+.766,5.695,.94,M.cream);
sprig(-.69,Y2+.94,5.695,.8,7);
cyl(-.29,Y2+.206,5.225,.112,.393,M.walnut,.142,24);
cyl(-.29,Y2+.416,5.225,.193,.074,M.linenSage,.191,32);
block(-.29,5.225,.386,.386);
fillLamp(-.2,Y2+1.65,5.12,.46,.8);
vanity(2.65,4.77,PI/2,{y:Y2+.008,w:.72,d:.39,h:.8,base:M.walnut,top:M.terrazzo,mirror:false});
mirrorPanel(2.854,Y2+1.51,4.77,.56,.83,"x-");
wetRoom(Y2,1.56,2.414,5.85,2.807);
box(.697,Y2+1.2,5.846,.694,2.28,.052,M.walnut);
for(const x of [.366,1.026])box(x,Y2+1.167,5.731,.028,2.322,.244,M.teak);
for (let i=0;i<3;i++){
  const y=Y2+1.075+i*.441;
  box(.697,y,5.733,.634,.032,.265,M.teak);
  shelfBooks(i===1?.761:.391,y+.016,5.731,5,i);
  if(i===1)books(.547,y+.016,5.725,3,.02,.233,.19);
  else vase(.839,y+.016,5.724,1.07,i?M.cream:M.terracotta);
  glow(()=>box(.697,y-.02,5.636,.586,.008,.023,M.glowWarm));
  lamp(.697,y-.055,5.633,.075,.25,1);
}
box(.67,Y2+.21,5.483,.748,.409,.743,M.walnut);
soft(.67,Y2+.454,5.389,.738,.092,.562,M.linenSage,.038);
soft(.67,Y2+.739,5.711,.636,.475,.143,M.linenSand,.062,-.012,.126);
block(.67,5.48,.748,.75);
block(.697,5.742,.694,.268);
wallSconce(1.031,Y2+1.433,5.213,"x-");
fillLamp(.603,Y2+1.8,4.9,.34,.66);
artwork(1.041,Y2+1.698,4.649,.462,.613,"x-",M.artHills,M.teak,.022);

// upper lighting
for (const [x, z, p] of [
  [1.05, 2.88, .42], [-.38, 2.6, .36], [-1.55, .45, .22], [-1.55, 2.85, .29],
  [1.63, .42, .6], [1.63, 2.63, .56], [.25, 3.55, .55], [-1.0, 4.12, .5], [.98, 4.32, .43],
  [2.0, 3.36, .5], [2.22, 4.24, .5], [2.2, 5.25, .45],
]) spot(x, z, p, Y2 + H2 - .17);
for (const [x, z, p] of [[1.5, 1.7, .28], [-.4, 3.5, .25], [-.9, 4.7, .24], [1.8, 4.9, .22]]) fillLamp(x, Y2 + 1.78, z, p, .85);

// Less obstructive fins and bounced daylight from both windows.
fillLamp(2.67,Y2+1.92,1.47,.73,1.19);
fillLamp(1.71,Y2+1.73,.304,.63,1.24);
for(let i=0;i<11;i++)box(3.083,Y2+1.65,.841+i*.15,.085,1.604,.028,M.teak);
for(const y of [.823,2.477])box(3.071,Y2+y,1.588,.194,.051,1.641,M.walnut);
const b1 = takeBlocks();


// ---------------------------------------------------------------------------
aksaraFront();
const bExt = takeBlocks();
{
  const count = 48;
  for (let i = 0; i <= count; i++) {
    const t = i / count, a = t * 2 * PI + 1.5, b = S.vs.length;
    for (const y of [-23, 48])
      S.vs.push({ p: new V(39 * Math.sin(a), y===48?66:y, 39 * Math.cos(a)), n: new V(0, 1, 0), u: t * 2, v: (48-y)/71, m: mat(21), chart: null, lu: 0, lv: 0, lit: 0 });
    if (i) S.ids.push(b - 2, b - 1, b, b - 1, b, b + 1);
  }
}

// ---------------------------------------------------------------------------
// Retain hidden lining in the light bake only, not in the interactive mesh.
S.ids = S.ids.filter((_,i,ids)=>!S.vs[ids[i-i%3]].lining);
const entry=entrance();
entry.frontCount=entry.count;
entry.sliders=[];
for(const {floor,x,z,slide,centre,width} of sliders){
  const offset=S.vs.length-entry.first,y=floor*Y2;
  noShadow(()=>{
    box(centre,y+1.036,z,width,2.065,.042,M.walnut);
    for(const sign of [-1,1]){
      box(centre+sign*(width/2-.027),y+1.036,z-.023,.043,2.055,.013,M.teak);
      // Flush pulls clear the fixed door frame on both sides.
      const hx=centre-Math.sign(slide)*(width/2-.069);
      box(hx,y+1.065,z+sign*.022,.026,.234,.004,M.brass);
      box(hx,y+1.065,z+sign*.025,.015,.203,.003,M.bronze);
    }
  });
  entry.sliders.push({offset,count:S.vs.length-entry.first-offset,floor,x,z,slide,centre,width});
}
entry.count=S.vs.length-entry.first;
const meta = {
  entry,
  id: T, type: 72, name: "Tipe 72/120", kicker: "Rumah keluarga · 2 lantai",
  category: "Rumah keluarga", badge: "72/120", area: 72, land: 120, beds: 2, baths: 2, floors: 2,
  style: "Modern tropis", interiorStyle: "Mid-Century Modern Tropis",
  tagline: "Rumah keluarga dengan sentuhan kayu walnut, travertin, dan warna hijau zaitun.",
  description: "Dua kamar tidur dan ruang kerja terbuka di lantai atas. Ruang keluarga menyatu dengan area makan di lantai dasar.",
  interior: "Linen berwarna gading berpadu dengan kayu walnut dan aksen hijau zaitun.",
  interiorCard: "Meja makan berdekatan dengan dapur berbentuk L.",
  concept: ["Meja makan berdekatan dengan dapur berbentuk L.", "Kamar utama memiliki dua lampu baca di sisi ranjang.", "Sudut baca menyatu dengan ruang kerja di lantai atas."],
  highlights: ["2 kamar tidur", "2 kamar mandi", "Sudut baca", "Taman belakang", "Tangga berlapis kayu"],
  palette: [["#6d513d", "Walnut"], ["#7d825a", "Zaitun"], ["#d6aa58", "Moster"], ["#e6dfd2", "Teraso"]],
  disclaimer: "Konsep desain ilustratif WUUS. Dimensi, material, dan spesifikasi perlu diverifikasi bersama arsitek serta pengembang sebelum dijadikan dasar pembangunan.",
  floors: [
    { id: "lantai-1", label: "Lantai 1", short: "Lantai 1", y: 0, bounds: [-10.6, 10.6, -11.45, 9.94], blocks: [...b0, ...bExt] },
    { id: "lantai-2", label: "Lantai 2", short: "Lantai 2", y: Y2, bounds: [-2.9, 2.9, -0.04, 5.9], blocks: b1 },
  ],
  rooms: [
    { id: "fasad", name: "Fasad & Carport", short: "Fasad", kind: "Eksterior", floor: 0, x: 0, y: 1.85, z: -10.95, yaw: 0, pitch: 0, shift: .145, fov: 45, blurb: "Kisi kayu menaungi lantai atas. Tanaman menjuntai di atas teras." },
    { id: "tamu", name: "Ruang Tamu", short: "Ruang Tamu", kind: "Interior", floor: 0, x: -1.042, y: 1.32, z: 3.366, yaw: -3.086, pitch: -.154, fov: 70, blurb: "Sofa berlapis linen menghadap panel TV kayu." },
    { id: "dapur", name: "Dapur", short: "Dapur", kind: "Interior", floor: 0, x: 1.452, y: 1.383, z: 2.862, yaw: .182, pitch: -.118, fov: 62, blurb: "Dapur berbentuk L dengan tempat memasak dan mencuci di dua sisi." },
    { id: "kamar-utama", name: "Kamar Utama", short: "Kamar Utama", kind: "Interior", floor: 1, x: -.43, y: Y2 + 1.54, z: 2.85, yaw: -2.490, pitch: -0.232, fov: 70, blurb: "Ranjang berbingkai walnut dengan sepasang lampu meja." },
    { id: "kamar-anak", name: "Kamar Anak", short: "Kamar Anak", kind: "Interior", floor: 1, x: 1.188, y: Y2 + 1.355, z: .336, yaw: .196, pitch: -.214, fov: 72, blurb: "Ranjang tunggal dan meja belajar di sisi seberang." },
    { id: "kerja", name: "Ruang Kerja", short: "Ruang Kerja", kind: "Interior", floor: 1, x: -.64, y: Y2 + 1.43, z: 3.81, yaw: .329, pitch: -.215, fov: 69, blurb: "Meja di bawah jendela menghadap taman belakang." },
    { id: "baca", name: "Sudut Baca", short: "Sudut Baca", kind: "Interior", floor: 1, x: .36, y: Y2 + 1.36, z: 4.21, yaw: .193, pitch: -.198, fov: 72, blurb: "Bangku baca di samping meja kerja." },
    { id: "kamar-mandi", name: "Kamar Mandi", short: "Kamar Mandi", kind: "Interior", floor: 0, x: .33, y: 1.39, z: 4.49, yaw: -.60, pitch: -0.171, fov: 76, blurb: "Batu berwarna pasir dan rak kecil di dekat pancuran." },
    { id: "mandi-atas", name: "Kamar Mandi Atas", short: "Kamar Mandi", kind: "Interior", floor: 1, x: 1.573, y: Y2+1.425, z: 4.487, yaw: .943, pitch: -.226, fov: 73, blurb: "Wastafel keramik dan cermin dengan pencahayaan terarah." },
    { id: "makan", name: "Ruang Makan", short: "Ruang Makan", kind: "Interior", floor: 0, x: .898, y: 1.385, z: 3.181, yaw: 2.554, pitch: -.255, fov: 69, blurb: "Empat kursi kayu mengelilingi meja di dekat jendela depan." },
  ],
  tour: ["fasad", "tamu", "makan", "dapur", "kamar-mandi", "kamar-utama", "kamar-anak", "kerja", "mandi-atas", "baca", "fasad"],
  planTitle: "Denah Tipe 72/120",
  plans: [
    {
      bounds: [-4.3, -5.2, 4.3, 10.4],
      rooms: [
        { label: "Carport", x: 1.68, z: -2.43, w: 4.14, d: 4.86, kind: "outdoor" },
        { label: "Teras", x: -1.25, z: -.78, w: 1.6, d: 1.56, kind: "outdoor" },
        { label: "Ruang Tamu", x: -1.0, z: 1.863, w: 3.76, d: 3.48, roomId: "tamu" },
        { label: "R. Makan", x: 1.65, z: 1.65, w: 2.45, d: 2.45, roomId: "makan" },
        { label: "Dapur", x: 1.86, z: 4.49, w: 2.04, d: 2.7, roomId: "dapur" },
        { label: "K. Mandi", x: .21, z: 5.08, w: 1.1, d: 1.56, roomId: "kamar-mandi" },
        { label: "Tangga", x: -1.65, z: 4.772, w: 2.45, d: 2.214, kind: "outdoor" },
        { label: "Taman", x: -3.04, z: -2.34, w: 1.92, d: 4.68, kind: "garden" },
        { label: "Taman Belakang", x: 0, z: 8.05, w: 7.82, d: 4.1, kind: "garden" },
      ],
      walls: [
        [-3.0, .06, 3.0, .06], [-3.0, 5.94, 3.0, 5.94], [-2.94, 0, -2.94, 6], [2.94, 0, 2.94, 6],
        [-.35, 4.25, -.35, 5.94], [.77, 4.25, .77, 5.94], [-.41, 4.25, .77, 4.25],
      ],
      doors: [[-1.62, .06, -.62, .06], [-.11, 4.25, .53, 4.25]],
    },
    {
      bounds: [-3.25, -0.65, 3.25, 6.25],
      rooms: [
        { label: "Kamar Utama", x: -1.34, z: 1.58, w: 3.06, d: 3.0, roomId: "kamar-utama" },
        { label: "Kamar Anak", x: 1.54, z: 1.58, w: 2.7, d: 3.0, roomId: "kamar-anak" },
        { label: "R. Kerja", x: -.303, z: 5.04, w: 1.225, d: 1.68, roomId: "kerja" },
        { label: "K. Mandi", x: 2.025, z: 5.08, w: 1.71, d: 1.6, roomId: "mandi-atas" },
        { label: "Sudut Baca", x: .679, z: 5.04, w: .74, d: 1.68, roomId: "baca" },
        { label: "Selasar", x: .95, z: 3.43, w: 3.4, d: 1.25, kind: "outdoor" },
        { label: "Tangga", x: -2.4, z: 4.91, w: .92, d: 1.9, kind: "outdoor" },
      ],
      walls: [
        [-2.94, .06, 2.94, .06], [-2.94, 5.94, 2.94, 5.94], [-2.94, 0, -2.94, 6], [2.94, 0, 2.94, 6],
        [-2.94, 3.1, 2.94, 3.1], [.2, 0, .2, 3.1], [1.11, 4.22, 1.11, 5.94], [1.11, 4.22, 2.94, 4.22],
      ],
      doors: [[-.76, 3.1, -.04, 3.1], [.68, 3.1, 1.4, 3.1], [1.29, 4.22, 2.03, 4.22]],
    },
  ],
  capture: { exterior: 0, rooms: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
};

// Invalid coordinates can corrupt the acceleration structure before baking.
for (const { p, n, u, v } of S.vs) {
  if (![p.x,p.y,p.z,n.x,n.y,n.z,u,v].every(Number.isFinite)) throw Error("Invalid Aksara geometry");
}
await finish({ id: T, meta, samples: 144, filterIrradiance: filterSuiteLight, write: !process.argv.includes("--check"), packMesh: data => compactMesh(data,[entry],true) });
