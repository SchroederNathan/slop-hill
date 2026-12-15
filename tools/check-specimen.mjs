import assert from 'node:assert/strict'
import {District,finishes,rot,sub} from '../world/build.js'
import {specimen} from '../world/specimen.js'

const make=baking=>{
  const w=new District(baking)
  specimen(w,x=>10.756-5.133*(x/12.496)**2)
  return w.finish()
}
const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
let port=0,starboard=0,triangles=0
for(const g of make(false).groups.values()){
  assert(g.p.every(Number.isFinite))
  assert(g.uv.every(Number.isFinite))
  triangles+=g.elements/3
  for(let i=0;i<g.vertices;i++){
    if(g.ink[i*4+3]!==finishes.BONE)continue
    const p=rot(sub(g.p.subarray(i*3,i*3+3),[-1.183,-.142,-.619]),.216)
    for(let j=0;j<3;j++){
      min[j]=Math.min(min[j],p[j])
      max[j]=Math.max(max[j],p[j])
    }
    if(p[2]<-2)port++
    if(p[2]>2)starboard++
    assert(p[1]-.142>2.8,'Overhead clearance')
  }
}
const length=max[0]-min[0]
assert(length>13.5&&length<13.8)
assert(Math.abs(max[2]+min[2])<.08&&max[2]>4.4)
assert(port>4200&&Math.abs(port-starboard)/port<.03)
assert(triangles>38000)
const t=make(true).triangles
assert(t.length>12*30000&&t.length%12===0)
assert(t.every(Number.isFinite))
console.log('NC-08',length.toFixed(2),'m, flipper span',(max[2]-min[2]).toFixed(2),'m,',triangles,'triangles,',t.length/12,'cast')

