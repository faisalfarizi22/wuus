import { dynamicSun } from "./finish.js";
// Three independent irradiance channels: diffuse daylight, direct sun and fixtures.
const moods=[
 [[.92,1.04,1.19],[1.15,1.004,.778],[.994,1.045,1.036],.72],
 [[1.12,1.17,1.26],[1.22,1.17,1.058],[1.04,1.066,1.065],.47],
 [[.98,.946,.947],[1.53,1.033,.539],[1.076,.973,.862],.89],
 [[.056,.087,.193],[.009,.013,.03],[.179,.253,.45],1.25]
]
const lightTables=new Map()
export function relight(h,idx=2,lights=true,gpu=false){
 if(h.result?.gpu===gpu && h.result?.idx===idx&&h.result.lights===lights)return h.result
 const {mesh,lm,sky}=h
 const [env,sun,hue,level]=moods[idx]
 const fill=lights?level:0
 const cols=[fill,fill*.713,fill*.416],tables=[]
 const key=idx*2+Number(lights)
 if(!lightTables.has(key)){
  for(let j=0;j<3;j++){
   let curve=new Uint8Array(65536)
   for(let i=0;i<65536;i++){
    let v=Math.sqrt(i)
    curve[i]=Math.round(v<143?v:143+82*(1-Math.exp((143-v)/82)))
   }
   tables.push([env[j],sun[j],cols[j]].map(x=>Float32Array.from({length:256},(_,i)=>i*i*x)))
   tables[j].push(curve)
  }
  lightTables.set(key,tables)
 }
 const [a,b,c]=lightTables.get(key)
 function intensity(l,u,v,w){return l[3][Math.min(65535,(l[0][u]+l[1][v]+l[2][w])|0)]}
 let light=h.result?.light||new Uint8Array(lm.length),skyOut=h.result?.skyOut||new Uint8Array(sky.length)
 for(let i=0;i<lm.length;i+=4){
  const u=lm[i],v=gpu && dynamicSun && idx<2?0:lm[i+1],w=lm[i+2]
  light[i]=intensity(a,u,v,w);light[i+1]=intensity(b,u,v,w);light[i+2]=intensity(c,u,v,w);light[i+3]=255
 }
 for(let i=0;i<sky.length;i+=4){
  skyOut[i]=Math.min(255,sky[i]*hue[0])
  skyOut[i+1]=Math.min(255,sky[i+1]*hue[1])
  skyOut[i+2]=Math.min(255,sky[i+2]*hue[2])
  skyOut[i+3]=255
 }
 // Fade the top of the panorama into the zenith, including on tall screens.
 const zenith=[94,151,222].map((v,j)=>Math.round(v*hue[j]))
 for(let y=0;y<108;y++){
  let u=Math.min(1,Math.max(0,(y-37)/71));u=u*u*(3-2*u)
  for(let i=8192*y;i<8192*(y+1);i+=4){
   for(let j=0;j<3;j++)skyOut[i+j]=Math.round(zenith[j]*(1-u)+skyOut[i+j]*u)
  }
 }
 const [n,ni]=new Uint32Array(mesh,0,2),verts=new Float32Array(mesh,8,n*11),aux=new Uint8Array(mesh,8+n*44+ni*4)
 let vb=h.result?.vb||new Float32Array(n*11)
 vb.set(verts)
 for(let i=0;i<n;i++){
  let k=i*11,layer=verts[k+10]%64
  if(verts[k+1]===44&&layer===16){for(let j=0;j<3;j++)vb[k+7+j]=zenith[j]/255;continue}
  if(verts[k+5]>0||layer===21)continue
  const smooth=verts[k+5]<-.5, linen=smooth && layer===4 && verts[k+3]>32
  // Negative coordinates belong to the GPU only. Never pass them to the
  // software texture sampler. Layer 16 is neutral in the original atlas.
  if(smooth && !gpu){
   vb[k+5]=vb[k+6]=0
   if(layer===4)vb[k+10]=16
  }
  let u=aux[i*3],v=smooth && gpu && dynamicSun && idx<2 ? 0 : aux[i*3+1],w=aux[i*3+2]
  for(let j=0;j<3;j++){
   let factor=intensity([a,b,c][j],u,v,w)/144
   if(layer>=26&&layer<=34){
    let nearGarden=verts[k+2]>-5&&verts[k+2]<0&&verts[k+1]<1.83
    factor=(.80+.23*(1-verts[k+4]))*(idx===3?(nearGarden&&lights?[.889,.72,.48][j]:[.174,.226,.36][j]):hue[j])
   }
   if(layer===23)factor=lights?([1.19,1.095,.93][j]):idx===3?.18:.669
   if(layer===22)factor*=.91
   if(layer===24)factor*=1.05
   if(verts[k+10]>=64&&layer!==23&&verts[k+10]<192)factor=idx===3?(lights?[.978,.803,.596][j]:.214):[1.04,.934,.84][j]
   if(linen){
    const bounce=(idx===3 ? lights ? .163 : .033 : .241)*(verts[k+3]<224 ? 1.63 : 1)
    factor=Math.hypot(factor,bounce)
   }
   vb[k+7+j]*=factor
  }
  if(linen && !gpu && idx===3 && lights && verts[k+3]>160){
   const grey=vb[k+7]*.25+vb[k+8]*.6+vb[k+9]*.15
   for(let j=7;j<=9;j++)vb[k+j]=(vb[k+j]+grey)*.5
  }
 }
 h.result={gpu,idx,lights,light,skyOut,vb}
 return h.result
}
