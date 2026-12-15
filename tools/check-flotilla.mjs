import {strict as assert} from 'node:assert'
import {build} from '../world/index.js'
import {folded} from '../world/folded.js'
import {fleet,drift,afloat} from '../world/flotilla.js'
import {soundings} from '../world/flood.js'
const n=2048,chart=soundings(build(true).blocks,n)
const boats=fleet()
assert.equal(boats.length,400)
assert.equal(new Set(boats.map(b=>b.name)).size,400)
const mesh=folded()
for(const a of Object.values(mesh))assert(a.every(Number.isFinite))
const vertices=mesh.p.length/3
assert.equal(mesh.uv.length,vertices*2)
assert.equal(mesh.normal.length,vertices*3)
assert.equal(mesh.kind.length,vertices)
for(let i=0;i<vertices;i++)assert(Math.abs(Math.hypot(...mesh.normal.slice(i*3,i*3+3))-1)<1e-5)
let least=400,fastest=0,close=0,aboard=0
for(let t=0;t<1200;t+=3.73){
  let count=0
  const previous=[]
  for(const boat of boats){
    const {x,z,angle,amount}=drift(boat,t)
    assert([x,z,angle,amount].every(Number.isFinite))
    const scale=Math.min(afloat(chart,n,x,z),amount)
    if(!scale)continue
    const other=drift(boat,t+.01)
    if(scale>.01&&other.amount>.01)fastest=Math.max(fastest,Math.hypot(other.x-x,other.z-z)*100)
    if(scale>.95){
      count++
      if(previous.some(p=>(p.x-x)**2+(p.z-z)**2<.32**2))close++
      previous.push({x,z})
    }
  }
  aboard+=count
  least=Math.min(least,count)
}
console.log({least,fastest,close,aboard})
assert(least>320&&fastest<1.76&&close<aboard*.008)
for(const b of boats)assert.deepEqual(drift(b,376.72),drift(b,376.72))
