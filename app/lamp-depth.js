// A light page holds 48 octahedral range maps, 16 per RGB channel.
// A surface's unused alpha channel fits eight maps with a texel of
// overlap on each edge. Six surfaces consume the whole source page.
export const layersPerPage=6
export function packDepths(dst,layer,width,src){
  const side=width/4,last=side-1,pitch=side+2
  for(let n=0;n<8;n++){
    const light=layer*8+n
    const channel=light>>4
    const origin=4*side*((light&3)+((light>>2)&3)*width)+channel
    const to=4*pitch*((n%3)+Math.floor(n/3)*width)+3
    // Each edge of the octahedron meets its own reverse. Mirror the
    // opposite coordinate when the bilinear footprint crosses it.
    for(let y=0;y<side;y++){
      let out=to+4*((y+1)*width+1),at=origin+4*y*width
      for(let x=0;x<side;x++,out+=4,at+=4)dst[out]=src[at]
      const flip=origin+4*(last-y)*width
      dst[out]=src[flip+4*last]
      dst[out-4*(side+1)]=src[flip]
    }
    for(let x=0;x<side;x++){
      const out=to+4*(x+1),flip=origin+4*(last-x)
      dst[out]=src[flip]
      dst[out+4*(side+1)*width]=src[flip+4*last*width]
    }
    // Crossing both edges reaches the diagonally opposite corner.
    dst[to]=src[origin+4*last*(width+1)]
    dst[to+4*(side+1)]=src[origin+4*last*width]
    dst[to+4*(side+1)*width]=src[origin+4*last]
    dst[to+4*(side+1)*(width+1)]=src[origin]
  }
}
