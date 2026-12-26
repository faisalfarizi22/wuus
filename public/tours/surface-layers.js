// Shared finish library for Aksara, Sela and Nara. Coordinates are in metres in
// the room or in the original unrolled cloth UVs, never in screen space.
// Four isolated layers avoid texture bleeding at the edges of mip levels.
// Keep the previous atlas as a fallback when this optional request fails.
export async function surfaceLayers(gl,program,compact,filter,unit=10) {
  const board=new Image();
  board.src=new URL("./koleksi/aksara-surfaces.webp",import.meta.url).href;
  let data;
  const size=compact?300:600;
  try {
    await board.decode();
    const canvas=document.createElement("canvas");
    canvas.width=size;
    canvas.height=4*size;
    const ctx=canvas.getContext("2d");
    ctx.drawImage(board,0,0,size,size*4);
    data=ctx.getImageData(0,0,size,size*4).data;
  } catch {
    data=null;
  }
  const n=data ? size : 1;
  gl.activeTexture(gl.TEXTURE0+unit);
  const dst=gl.TEXTURE_2D_ARRAY;
  gl.bindTexture(dst,gl.createTexture());
  gl.texImage3D(dst,0,gl.RGBA8,n,n,4,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  gl.texParameteri(dst,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);
  gl.texParameteri(dst,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
  gl.texParameteri(dst,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(dst);
  filter(gl,dst);
  gl.uniform1i(gl.getUniformLocation(program,"hasFinish"),data?1:0);
  gl.uniform1i(gl.getUniformLocation(program,"finishTiles"),unit);
  gl.activeTexture(gl.TEXTURE0);
}
