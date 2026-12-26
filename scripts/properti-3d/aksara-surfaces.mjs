// Source is a square, four-swatch ImageGen material sheet. Crop two percent
// inside each quadrant. Store the four unlit scans as independent WebGL layers.
import sharp from "sharp";
import { fileURLToPath } from "node:url";
const dest=fileURLToPath(new URL("../../public/tours/koleksi/aksara-surfaces.webp", import.meta.url));
const file=process.argv[2];
if(!file) throw Error("Supply the 2 × 2 material sheet.");
const {width,height}=await sharp(file).metadata();
if(width!==height || width<1024)throw Error("Expected a square sheet >=1024px");
const half=Math.floor(width/2), pad=Math.round(half*.02);
const tiles=await Promise.all([0,1,2,3].map(async i=>({
  input:await sharp(file).extract({left:half*(i%2)+pad,top:half*Math.floor(i/2)+pad,
    width:half-2*pad,height:half-2*pad}).resize(600,600).png().toBuffer(),
  top:i*600,left:0
})));
await sharp({create:{width:600,height:2400,channels:3,background:"#fff"}})
  .composite(tiles).webp({quality:92,effort:6}).toFile(dest);
