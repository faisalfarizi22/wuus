// Quarter-sawn walnut, one metre along the boards and 64 cm across them.
// Spatial frequencies are periodic. Color also carries the relief signal.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
const target = fileURLToPath(new URL('../../public/tours/koleksi/aksara-walnut.webp', import.meta.url));
const size=1536;
const pixels=Buffer.alloc(size*size*3);
let seed=1126382;
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const {sin,PI,abs,floor,min,max}=Math;
const smooth=x=>x*x*(3-2*x);
function field(cols,rows) {
  const grid=Float32Array.from({length:cols*rows},()=>random()-.5);
  return (x,y)=>{
    const u=x*cols, v=y*rows, i=floor(u),j=floor(v);
    const a=(i+cols)%cols,b=(a+1)%cols;
    const r=((j+rows)%rows)*cols,s=(r+cols)%grid.length;
    const px=smooth(u-i),py=smooth(v-j);
    return (grid[r+a]*(1-px)+grid[r+b]*px)*(1-py)+(grid[s+a]*(1-px)+grid[s+b]*px)*py;
  };
}
const drift=field(6,4),bend=field(16,5),warp=field(51,9),vessel=field(173,17),annual=field(92,4);
const fiber=field(520,24), pore=field(810,165), quarter=field(24,5), fine=field(1400,91);
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size;
  const a=u+.035*drift(u,v)+.008*bend(u,v)+.0016*warp(u,v);
  const q=quarter(a,v), turn=a+.0023*q;
  const rings=92*turn+annual(a,v)*.64;
  const growth=.5+.5*sin(2*PI*rings);
  const tone=10*q+11*warp(a,v)+11*annual(a,v)+21*vessel(turn,v)
    +27*fiber(turn,v)+13*fine(turn,v)+7*growth-20*growth**8
    -23*max(0,pore(turn,v)-.2)*3+4*(random()-.5);
  const off=(y*size+x)*3;
  pixels[off]=min(255,217+tone);
  pixels[off+1]=min(255,204+tone*1.12);
  pixels[off+2]=min(255,188+tone*1.16-6*abs(q));
}
await sharp(pixels,{raw:{width:size,height:size,channels:3}})
  .webp({quality:90,method:6}).toFile(target);
