import assert from 'node:assert/strict'
import * as T from 'three'
import {build} from '../world/index.js'
import {plus,rot} from '../world/build.js'
import {inspection} from '../app/inspection.js'
import {circuit,station,count,stubAt} from '../world/luggage.js'
import {random} from '../world/build.js'
import {shorePoint} from '../world/depot.js'
import {jack} from '../world/benches.js'

const world=build(true),v=new T.Vector3()
let n=0
for(const [w,h] of [[320,568],[375,667],[412,914],[393,852],[544,429],[568,320],[844,390],[936,432],
  [1024,768],[768,1024],[1280,720],[1920,1080],[3440,1440],[1512,955]]){
  for(const id of [1,14,15,27]){
    const s=inspection(world,id,w/h,h)
    const cam=new T.PerspectiveCamera(s.fov,w/h,.025,200)
    cam.position.fromArray(s.position)
    cam.rotation.set(s.pitch,s.yaw,0,'YXZ')
    cam.updateMatrixWorld()
    function check(p){
      v.fromArray(p).project(cam)
      const fit=Math.abs(v.x)<.995&&Math.abs(v.y)<.672&&v.z>=0&&v.z<1
      assert(fit,JSON.stringify({w,h,id,p,ndc:v.toArray()}))
      n++
    }
    if(id===27){
      const hook=shorePoint(station(circuit*9/count).p),rand=random(778)
      for(let i=0;i<count;i++){
        const scale=[rand(.887,1.238),rand(.79,1.083),rand(.871,1.481)],yaw=rand(-.191,.191)
        const stub=stubAt(i%8)
        for(const a of [-1,1])for(const b of [-1,1]){
          const p=plus(stub,[a*.1,b*.133,0])
          check(plus(hook,rot(p.map((v,j)=>v*(i?scale[j]:1)),i?yaw:0)))
        }
      }
    }else if(id===14){
      const {screen,size}=world.cinema
      for(const a of [-.5,.5])for(const b of [-.5,.5])check(plus(screen,[0,size[1]*b,size[0]*a]))
    }else{
      const bench=world.benches[id]
      const point=(x,y,z)=>check(plus(bench.p,rot([x,y,z],bench.yaw)))
      if(id===1)for(const a of [-1,1])for(const b of [-1,1])point(a*.406,b*.154,.041)
      else for(let i=0;i<8;i++){
        point(jack(i),.258,.043)
        point(jack(i),.047,.138)
        point(jack(i),-.201,.016)
      }
    }
  }
}
console.log(n,'projected landmarks visible on 14 phone, tablet and desktop screens.')
