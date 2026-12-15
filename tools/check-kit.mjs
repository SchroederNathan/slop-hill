import assert from 'node:assert/strict'
import {character} from './character.mjs'
import {Kit,lead,contact} from '../app/cast/kit.js'
import {V,Q,X} from '../app/cast/rig.js'

const {pose:p}=await character('Kit')
let poses=0
for(const mode of ['raise','run','strike','inspect','guard','climb']){
  let rate=0,bend=0,gap=0
  for(const pitch of [-1.51,-.856,-.537,0,.562,1.37])for(const crouch of [0,1])for(const hand of [1,-1]){
    const m=new Kit(p),prev=p.order.map(()=>Q())
    const frames=mode==='strike'?72:240
    for(let i=-24;i<=frames;i++){
      const s=Math.max(0,i)/frames,t=i/120
      const moving=crouch?1.54:5.65
      const move={stride:t*moving/(.7+.074*moving),z:t*moving,moving}
      const a=mode==='raise'?{ready:s}:mode==='run'?move:mode==='strike'?{hand,strike:s,ready:1}
        :mode==='inspect'?{inspect:s}:mode==='guard'?{guard:s}:{ready:1,pitch:1.42-2.84*s}
      m.update(1/120,{time:t,x:0,y:0,z:0,yaw:0,crouch,pitch,...a})
      poses++
      for(const [k,j] of p.order.entries()){
        const name=j.bone.name,v=prev[k].angleTo(j.world)
        if(i>0)rate=Math.max(rate,v)
        prev[k].copy(j.world)
        if(name.startsWith('Cuff')){
          const w=p.bones['Wrist'+name.slice(-2)]
          if(i>0)bend=Math.max(bend,j.world.angleTo(w.world))
          gap=Math.max(gap,j.at.distanceTo(w.at))
        }
      }
    }
  }
  console.log({mode,maxAngle:rate,maxBend:bend,gap})
  assert(rate<.34&&bend<.69&&gap<1.e-6)
}
const reach=[]
for(const [pitch,glance=0] of [[-.83],[-.56],[-.31],[0],[.32],[0,-.566],[0,-.71],[0,.127]])for(const hand of [1,-1]){
  const m=new Kit(p)
  for(let k=0;k<30;k++)m.update(1/60,{x:0,y:0,z:0,yaw:0,time:k/60,pitch,glance,hand,ready:1,strike:contact*k/29})
  const point=m.points[hand>0?0:1].clone().sub(V(0,1.62,lead)).applyAxisAngle(X,pitch+glance)
  assert(Math.abs(point.x)<.09&&Math.abs(point.y)<.081)
  assert(point.z>.642&&point.z<.835)
  assert(m.extension.every(distance=>distance<.59))
  reach.push(point.z)
}
console.log({poses,metres:[Math.min(...reach),Math.max(...reach)]})
