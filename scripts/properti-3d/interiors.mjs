// Dimensions in metres. Positions refer to clear floor space, not the shell.
import { M, box, soft, block, pendant } from "./kit.mjs";
import { rug, sofa, coffeeTable, tvConsole, vase, sprig, bed, desk, diningSet, books } from "./furniture.mjs";
const {PI} = Math;

// Keep the distance between the two long walls independent of table and rug size.
export function living({wall, seat, z, length, centre, y=0, tvZ=z, tableZ=z, wood=M.teak,
  fabric=M.linen, accent=M.linenSage, compact=false, screen=1.46, panel=M.oakLight,upholstery,textile}) {
  const depth = compact ? .72 : .8;
  const left = wall + .46, right = seat - depth/2;
  const width = right - left;
  const size = Math.min(.74, width * .42);
  const rugWidth = Math.min(width + .34, 2.28);
  rug(right - rugWidth/2 + .24, z, rugWidth, length+.08, 0, M.linenSand, accent, y+.011,textile);
  sofa(seat, z, length, depth, PI/2, {y, upholstery, fabric, accent, accent2: compact ? null : M.linenSand, leg:wood});
  // Full-height millwork stops below the ceiling. Keep the trim behind the screen.
  box(wall+.022, y+1.23, tvZ, .042, 2.46, screen+.10, panel);
  for (let i=0; i<5; i++)
    box(wall+.058, y+1.23, tvZ - screen/2 + .04 + i*.047, .035, 2.46, .026, wood);
  tvConsole(wall+.23,tvZ,-PI/2,screen,{y,d:.32,screenW:screen*.73,screenY:1.28,body:wood,front:panel});
  coffeeTable(centre,tableZ,0,{y:y+.03,w:size,d:size,h:.35,base:wood,top:M.travertine});
  vase(centre,y+.38,tableZ,.61,M.cream);
  sprig(centre,y+.49,tableZ,.43,6);
}

export function table(x,z,ry,w,d,height,chairs=4,wood=M.teak) {
  diningSet(x,z,ry,{w,d,h:.75,chairs,chairOpts:{style:"wishbone",pad:M.linenSand,frame:wood},tableMat:wood});
  vase(x,.75,z,.85,M.cream);
  sprig(x,.91,z,.75,8);
  pendant(x,height,z,height-2.02,M.rattan,.65,.22);
}

export function breakfast(x,z) {
  soft(x,.743,z,.43,.055,.8,M.oakLight,.022);
  box(x,.37,z+.35,.39,.74,.045,M.oak);
  box(x,.37,z-.35,.39,.74,.045,M.oak);
  soft(x-.43,.44,z,.34,.09,.34,M.linenSage,.04);
  for(const sx of [-.115,.115]) for(const sz of [-.115,.115])
    box(x-.43+sx,.2,z+sz,.038,.40,.038,M.teak);
  block(x-.21,z,.83,.8);
  vase(x,.77,z+.23,.62,M.cream);
  sprig(x,.89,z+.23,.43,6);
}

export function bedroom(x,z,ry,w,d,y=0,duvet=M.linenSand,wood=M.teak) {
  bed(x,z,ry,{y,w,d,sheet:M.linenWhite,duvet,accent:M.linenSage,headStyle:"upholstered",
    headExtra:.09,headH:.86,frame:wood,headMat:M.linenSand});
}

export function study(x,z,ry,w,depth,y=0) {
  desk(x,z,ry,{y,w,d:depth,h:.74,top:M.oakLight,base:M.oak,chair:{frame:M.teak,pad:M.linenSand,style:"wishbone"}});
  books(x-.23*Math.cos(ry),y+.74,z+.23*Math.sin(ry),2,.05,.18,.23);
}
