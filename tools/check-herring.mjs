import {strict as assert} from 'node:assert'
import {Matrix4,Euler} from 'three'
import {build} from '../world/index.js'
import {shoals,swim} from '../world/shoals.js'
import {herring} from '../world/herring.js'
import {crest} from '../world/flood.js'

let previous=Infinity
for(const tier of [0,1,2]){
  const {p,n,details,index}=herring(tier)
  assert.equal(p.length,n.length)
  assert.equal(p.length,details.length)
  assert(index.length<previous)
  assert(index.every(v=>v>=0&&v*3<p.length))
  assert(details.every(Number.isFinite)&&p.every(Number.isFinite))
  for(let k=0;k<n.length;k+=3)assert(Math.abs(Math.hypot(n[k],n[k+1],n[k+2])-1)<.001)
  previous=index.length
  console.log(tier,index.length/3,'triangles')
}
const colliders=build(true).blocks.map(([x,y,z,w,h,d,yaw,pitch,roll])=>{
  const m=new Matrix4().makeRotationFromEuler(new Euler(pitch,yaw,roll,'YXZ')).elements
  return {x,y,z,w,h,d,m,r:.5*Math.hypot(w,h,d)}
})
function touch(point,box,r){
  const {x,y,z,w,h,d,m}=box
  const u=point.x-x,v=point.y-y,t=point.z-z
  return Math.abs(u*m[0]+v*m[1]+t*m[2])<w*.5+r&&Math.abs(u*m[4]+v*m[5]+t*m[6])<h*.5+r&&Math.abs(u*m[8]+v*m[9]+t*m[10])<d*.5+r
}
let hits=0,total=0
for(const g of shoals()){
  const near=colliders.filter(b=>Math.hypot(b.x-g.x,b.y-g.y,b.z-g.z)<g.range+b.r&&touch(g,b,g.range))
  const touched=new Set()
  for(const b of g.members){
    for(let t=0;t<154;t+=.7931){
      const pos=swim(g,b,t)
      total++
      assert(pos.y>0&&pos.y<crest-.344)
      assert(Object.values(pos).every(Number.isFinite))
      const q=near.find(a=>touch(pos,a,b.scale*.56))
      if(q)touched.add([q.x,q.y,q.z,q.w,q.h,q.d].map(q=>q.toFixed(2)).join(' '))
    }
  }
  if(touched.size)console.log(g.name,touched.size,[...touched].slice(0,7))
  hits+=touched.size
}
console.log(total,'positions checked')
assert.equal(hits,0)
