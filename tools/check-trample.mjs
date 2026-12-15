import assert from 'node:assert/strict'
import * as T from 'three'
import {build} from '../world/index.js'
import {anchorBlades,footTrail} from '../app/trample.js'

const trail=footTrail(),frame=new Float64Array(140)
const walk=(x,t,ground=true,y=0,ride=0)=>{
  frame[0]=x
  frame[10]=+ground
  frame[16]=y
  frame[126]=ride
  trail.update(frame,t)
  return trail.points.filter(p=>p.w>0)
}
assert.equal(walk(.2,1,false).length,0)
assert.equal(walk(.2,1.1).length,2)
const run=walk(1.86,1.33)
assert(run.length>=6)
assert(run.some(p=>Math.abs(p.x-1)<.15))
assert(run[0].w<1&&run[0].w>.8)
const jump=walk(2.83,1.67,false,1.4)
assert(!jump.some(p=>p.x>1.87))
const land=walk(4.54,1.89)
assert(!land.some(p=>p.x>1.87&&p.x<4.53))
assert.equal(walk(4.54,4).length,2)
assert(walk(24,4.05).every(p=>p.x===24))
assert.equal(walk(25,4.37,false,2,1).length,1)
assert.equal(walk(25,6,true,2,1).length,0)
assert(walk(20,2).every(p=>p.x===20))
assert(walk(22,2.01,true,5.12).every(p=>p.x===22))
let count=0,affected=0,maxError=0
for(const g of build().groups.values()){
  if(g.pass!=='leaf')continue
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(g.p,3))
  geo.setAttribute('ink',new T.BufferAttribute(g.ink,4))
  geo.setAttribute('chart',new T.BufferAttribute(g.lm,2,true))
  anchorBlades(geo)
  const {chart,bladeRoot}=geo.attributes
  assert(!chart)
  assert.equal(bladeRoot.count%4,0)
  const anchor=bladeRoot.array
  count+=bladeRoot.count
  for(let j=0;j<bladeRoot.count;j+=4){
    const layer=g.ink[4*j+3]
    for(let k=j;k<j+4;k++){
      assert.equal(g.ink[4*k+3],layer)
      if(layer>=37&&layer<40){
        affected++
        for(let d=0;d<3;d++){
          const root=(g.p[3*j+d]+g.p[3*j+3+d])*.5
          const q=g.p[3*k+d]+anchor[3*k+d]/91
          maxError=Math.max(maxError,Math.abs(q-root))
        }
      }else assert.equal(Math.hypot(...anchor.subarray(3*k,3*k+3)),0)
    }
  }
}
console.log({count,affected,maxError})
assert(maxError<.0055&&affected>50000)
