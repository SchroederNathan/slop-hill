// Each tile is a single-channel negative, flipped for the projector.
// The main-thread fallback yields in small batches on older browsers.
export async function reelFrames(blob,canvas){
  const img=await createImageBitmap(blob)
  try{
    const w=img.width/3,h=img.height/7
    if(w<640||!Number.isInteger(w)||!Number.isInteger(h))throw Error('Incomplete print')
    const sheet=canvas||new OffscreenCanvas(w,h)
    if(canvas){canvas.width=w;canvas.height=h}
    const ctx=sheet.getContext('2d',{willReadFrequently:true})
    ctx.translate(0,h)
    ctx.scale(1,-1)
    const frames=[]
    for(let i=0;i<21;i++){
      ctx.drawImage(img,(i%3)*w,Math.floor(i/3)*h,w,h,0,0,w,h)
      const colour=ctx.getImageData(0,0,w,h).data
      const red=new Uint8Array(w*h)
      for(let p=0;p<red.length;p++)red[p]=colour[p*4]
      frames.push(red)
      if(canvas&&i%4===3)await new Promise(resolve=>setTimeout(resolve,0))
    }
    sheet.width=0
    return {w,h,frames}
  }finally{img.close()}
}
