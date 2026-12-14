import {TAU,random} from './build.js'

export const patch=39.36
export function reverseBits(value,n){
  let out=0
  for(let x=n;x>1;x>>=1){out=(out<<1)|(value&1);value>>=1}
  return out
}
// Wind-driven Phillips spectrum. One Hermitian pair per spatial frequency.
// The two-dimensional bit reversal happens once on the CPU before the
// inverse transform, removing the need for a GPU permutation every frame.
export function phillips(n,rms=.082){
  if(n<2||(n&(n-1)))throw Error('FFT dimensions must be powers of two')
  const data=new Float32Array(n*n*4),wind=10.82,L=wind*wind/9.81
  const r=random(4547)
  const signed=i=>(i<n*.5?i:i-n)*TAU/patch
  let energy=0
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    if(x===n/2||y===n/2||x+y===0)continue
    const kx=signed(x),kz=signed(y),k2=kx*kx+kz*kz
    const dot=(kx*.511+kz*.859)/Math.sqrt(k2)
    const p=Math.exp(-1/(k2*L*L)-k2*.00059)*dot*dot*(dot>0?1:.17)/(k2*k2)
    const mag=Math.sqrt(-p*Math.log(Math.max(.00001,r())))
    const angle=TAU*r()
    const i=4*(reverseBits(x,n)+n*reverseBits(y,n))
    const j=4*(reverseBits((-x)&(n-1),n)+n*reverseBits((-y)&(n-1),n))
    data[i]=data[j+2]=mag*Math.cos(angle)
    data[i+1]=data[j+3]=mag*Math.sin(angle)
    energy+=2*mag*mag
  }
  const gain=rms/Math.sqrt(energy)
  for(let i=0;i<data.length;i++)data[i]*=gain
  return data
}
