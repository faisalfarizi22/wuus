// The fixed rasterizer reads the mesh at 65536, projects vertices at
// 6000000 and reads the light atlas at 11000000. Keep only the active
// floor's furnishing detail. The envelope, stairs and garden stay in both.
export function floorMesh(mesh, floor, entry) {
  const [n,len]=new Uint32Array(mesh,0,2);
  const verts=new Float32Array(mesh,8,n*11);
  const indices=new Uint32Array(mesh,8+n*44,len);
  const out=new Uint32Array(len);
  const hidden=new Uint8Array(n);
  const used=new Uint8Array(n);
  for(let i=0; i<n; i++) {
    const k=i*11,x=verts[k],y=verts[k+1],z=verts[k+2];
    hidden[i]=floor===0
      ? y>3.28 && z>.34 && z<5.84 && verts[k+10]===9 && verts[k+5]<-.5
      : !(x<-.4 && z>3.59) && y>.01 && y<2.91 && z>.33 && z<5.8 && x> -1.853 && x<2.85;
  }
  let count=0;
  for(let i=0; i<len; i+=3) {
    const a=indices[i], b=indices[i+1], c=indices[i+2];
    if(hidden[a] && hidden[b] && hidden[c]) continue;
    used[a]=used[b]=used[c]=1;
    out[count++]=a;
    out[count++]=b;
    out[count++]=c;
  }
  used.fill(1,entry.first,entry.first+entry.count);
  const remap=new Uint32Array(n);
  let size=0;
  for(let i=0; i<n; i++) if(used[i]) remap[i]=size++;
  if(65544+size*44+count*4>6000000 || 6000000+size*44>11000000)
    throw Error("Model terlalu besar untuk mode hemat.");
  const copy=new ArrayBuffer(8+size*47+count*4);
  new Uint32Array(copy,0,2).set([size,count]);
  const source=new Uint8Array(mesh), dest=new Uint8Array(copy);
  for(let i=0; i<n; i++) if(used[i]){
    const raw=8+i*44, alt=8+remap[i]*44;
    const aux=8+n*44+len*4+i*3;
    dest.set(source.subarray(raw,raw+44),alt);
    dest.set(source.subarray(aux,aux+3),8+size*44+count*4+remap[i]*3);
  }
  const faces=new Uint32Array(copy,8+size*44,count);
  for(let i=0; i<count; i++) faces[i]=remap[out[i]];
  return {mesh:copy,entry:{...entry,first:remap[entry.first]}};
}
