import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {build} from '../world/index.js'
import {envelopes,bounds} from '../app/airspace.js'

const {rooms}=build(true),data=readFileSync('public/surface/spindrift.bin')
const {shelter,banks}=envelopes(rooms,data)
const {cells:[w,h,d],origin}=bounds
assert.equal(banks.image.data.length,72**3*2)
assert.throws(()=>envelopes(rooms,data.slice(7)),/Incomplete/)
const volume=shelter.image.data
let count=0,high=0
for(let k=0;k<d;k+=3)for(let i=0;i<w;i+=3)for(let j=0;j<h;j++){
  const x=i+.5+origin[0],y=j+.5+origin[1],z=k+.5+origin[2]
  let density=0
  for(const {p,half,yaw,shelter=1} of rooms){
    const r=Math.hypot(x-p[0],z-p[2])
    const a=Math.atan2(z-p[2],x-p[0])+yaw
    const wallDistance=Math.min(half[1]-Math.abs(y-p[1]),half[0]-Math.abs(r*Math.cos(a)),half[2]-Math.abs(r*Math.sin(a)))
    const t=Math.max(0,Math.min(1,(wallDistance+.87)/1.7))
    density=Math.max(density,Math.min(1,t*t*(3-2*t)*shelter))
  }
  const v=volume[i+w*(j+k*h)]
  assert(Math.abs(v/255-density)<.002,[x,y,z,v,density].join(' '))
  if(v>220)high++
  count++
}
assert(high>500&&rooms.length>=20)
console.log({count,high,rooms:rooms.length})
