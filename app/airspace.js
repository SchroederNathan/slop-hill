import * as T from 'three'

// The exclusion volume uses the same oriented rooms as the sound engine.
// Evaluate it once in metre cells. A frustum ray may begin outside, cross
// a room, then run into clear air again through an open door.
export const bounds={origin:[-168,-2,-176],cells:[336,34,348]}
export function roomsVolume(rooms){
  const [width,height,depth]=bounds.cells,[x0,y0,z0]=bounds.origin
  const data=new Uint8Array(width*height*depth)
  for(const r of rooms){
    const c=Math.cos(r.yaw),s=Math.sin(r.yaw),[x,y,z]=r.p,[w,h,d]=r.half
    const rx=Math.abs(c*w)+Math.abs(s*d)+1.3,rz=Math.abs(s*w)+Math.abs(c*d)+1.3
    const ceil=Math.min(height,Math.ceil(y-y0+h+1))
    for(let k=Math.max(0,Math.floor(z-z0-rz));k<Math.min(depth,z-z0+rz);k++){
      const dz=z0+k+.5-z
      for(let i=Math.max(0,Math.floor(x-x0-rx));i<Math.min(width,x-x0+rx);i++){
        const dx=x0+i+.5-x
        const inner=Math.min(w-Math.abs(dx*c-dz*s),d-Math.abs(dx*s+dz*c))
        if(inner<-.93)continue
        for(let j=Math.max(0,Math.floor(y-y0-h-1));j<ceil;j++){
          const vertical=h-Math.abs(y0+j+.5-y)
          const a=T.MathUtils.smoothstep(Math.min(inner,vertical),-.87,.83)*(r.shelter??1)
          const n=i+width*(j+k*height)
          data[n]=Math.max(data[n],Math.round(Math.min(1,a)*255))
        }
      }
    }
  }
  return data
}

export function envelopes(rooms,noise){
  const size=72
  if(noise.byteLength!==2*size**3)throw Error('Incomplete sea fog volume. Please reload.')
  const shelter=new T.Data3DTexture(roomsVolume(rooms),...bounds.cells)
  shelter.format=T.RedFormat
  const banks=new T.Data3DTexture(new Uint8Array(noise),size,size,size)
  banks.wrapS=banks.wrapT=banks.wrapR=T.RepeatWrapping
  banks.format=T.RGFormat
  for(const field of [shelter,banks]){
    field.minFilter=field.magFilter=T.LinearFilter
    field.needsUpdate=true
    field.onUpdate=()=>{field.image.data=null;field.onUpdate=null}
  }
  return {shelter,banks,
    roomMin:new T.Vector3(...bounds.origin),
    roomScale:new T.Vector3(...bounds.cells.map(n=>1/n))}
}
