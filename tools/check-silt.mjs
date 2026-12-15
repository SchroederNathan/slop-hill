import {strict as assert} from 'node:assert'
import {build} from '../world/index.js'
import {rot,plus} from '../world/build.js'
import {apron,silt} from '../app/silt.js'
import {axles} from '../world/coachwork.js'
const [x0,z0,u,v]=apron
const world=build()
for(const n of [512,1024]){
  const a=silt(world,n)
  const at=([x,,z],channel)=>{
    const i=Math.floor((x-x0)*n*u),j=Math.floor((z-z0)*n*v)
    assert(i>=0&&i<n&&j>=0&&j<n)
    return a[(j*n+i)*4+channel]/255
  }
  let tyres=0
  for(const {p,yaw} of world.vehicles){
    if(p[1]>.17)continue
    assert(at(p,0)>.7)
    assert(at(p,2)>.85)
    for(const side of [-1,1]){
      const q=plus(p,rot([side*.782,0,axles[0]],yaw))
      assert(at(q,3)>.35,'Track missed wheel '+q)
      tyres++
    }
  }
  assert(at([33,0,-86],2)===0)
  assert(at([8.642,0,65],1)>.91)
  const t=performance.now()
  assert.deepEqual(a,silt(world,n))
  console.log(n,'wide. Rebuilt',tyres,'wheel tracks in',Math.round(performance.now()-t),'ms')
}
