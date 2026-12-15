import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {bankHeight,place,mouth,sounding,breathAt,boneCount} from '../world/sounding.js'
import {tide} from '../world/channel.js'
import {len,sub,dot,clamp} from '../world/build.js'

const data=readFileSync('public/surface/range.bin')
const ground=(x,z)=>bankHeight(x,z,data.readUInt16LE(2*((z+768)/4*385+(x+768)/4))/190-9)
function bed([x,,z]){
  const a=4*Math.floor(x/4),b=4*Math.floor(z/4)
  const v=(x-a)/4,t=(z-b)/4
  const h=j=>ground(a,b+j*4)*(1-v)+ground(a+4,b+j*4)*v
  return h(0)*(1-t)+h(1)*t
}

let min=Infinity,separation=Infinity,largest=0,count=0
for(let k=0;k<=16*60;k++){
  const t=k/60,a=sounding(t),b=sounding(t,true)
  separation=Math.min(separation,len(sub(a.centre,b.centre)))
  for(const p of [a,b]){
    let last
    for(let j=0;j<boneCount;j++){
      const x=1.5-j*.5,at=place(p,[x,0,0])
      const m=p.matrices.slice(j*16,j*16+16)
      assert(m.every(Number.isFinite))
      for(let i=0;i<3;i++){
        const u=m.slice(i*4,i*4+3)
        assert(Math.abs(len(u)-p.size)<.00001)
        const s=((i+1)%3)*4
        assert(Math.abs(dot(u,m.slice(s,s+3)))<.00002)
      }
      if(last){
        const gap=len(sub(last,at))
        assert(Math.abs(gap-.5*p.size)<.000043)
      }
      const underside=place(p,[x,-1.5*clamp((x+8.72)*.213),0])
      min=Math.min(min,underside[1]-bed(underside))
      last=at
      count++
    }
    for(const point of [[5.11,0,0],[-8.371,0,2.91],[-8.371,0,-2.91]]){
      const q=place(p,point)
      min=Math.min(min,q[1]-bed(q))
    }
    const tail=place(p,[-8.26,.05,0])
    if(!p.young)largest=Math.max(largest,tail[1]-tide)
    if(t>15.51)assert(tail[1]<tide-1.1)
    if(Math.abs(t-breathAt[+p.young])<.03)assert(place(p,mouth)[1]>tide+.12)
  }
}
console.log({count,min,separation,largest})
assert(min>1.2&&separation>4.7&&largest>2.7&&largest<4.5)
