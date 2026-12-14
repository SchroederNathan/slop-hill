import * as T from 'three'
import {clamp,PI,TAU} from '../world/build.js'
import {origin,crankPos,rail,lineZ,hooks,low,lift,turns,drum,pendant,cork} from '../world/tally.js'

export const duration=3.182
// Half a cosine at either end of the pull. Use the inverse for the ratchet
// so the sound and the teeth accelerate together.
export const ticks=Array.from({length:24},(_,i)=>.098+Math.acos(1-2*(i+1)/24)*duration/PI)
export function wound(age){
  return .5-.5*Math.cos(PI*clamp((age-.098)/duration))
}
// Follow the lifted cork through ordinary look deltas. The first player
// input ends this move, leaving the camera exactly where the turn stopped.
export function followFloat(frame){
  const x=frame[0]-origin[0]-hooks[6],z=frame[2]-origin[2]-lineZ
  const angle=Math.atan2(x,z)-frame[3]
  const yaw=clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-1.23,1.23)
  const range=Math.hypot(x,z)
  const pitch=Math.atan2(low+lift-.271-frame[1],range)-frame[4]
  let step=0,previousX=0,previousY=0
  return ()=>{
    const time=++step/60
    if(time>duration+.143)return null
    const s=clamp(time/1.54)
    const h=s*s*(3-2*s)
    const a=h*yaw,b=(h*.37+wound(time)*.63)*pitch
    const deltas=[a-previousX,b-previousY]
    previousX=a;previousY=b
    return deltas
  }
}
export function tally(view,geometry){
  const railGroup=new T.Group()
  railGroup.position.fromArray(origin)
  view.scene.add(railGroup)
  const make=(data,parent=railGroup)=>{
    const m=new T.Mesh(geometry(data.groups.values().next().value),view.solids)
    m.layers.enable(2)
    parent.add(m)
    return m
  }
  const handle=make(drum())
  handle.position.fromArray(crankPos)
  const line=pendant(),skiffs=hooks.map((x,i)=>{
    const pivot=new T.Group()
    pivot.position.set(x,rail,lineZ)
    railGroup.add(pivot)
    return {pivot,rope:make(line,pivot),body:make(cork(i),pivot)}
  })
  view.tallyCentre=railGroup.position.clone().add(new T.Vector3(0,2.83,0))
  view.windAt=-Infinity
  view.updateTally=(bits,time,eye)=>{
    railGroup.visible=eye.distanceToSquared(view.tallyCentre)<96*96
    if(!railGroup.visible)return
    const age=time-view.windAt
    const up=bits&(1<<29)?wound(age):0
    handle.rotation.z=-2.192-TAU*turns*up
    for(const [i,{pivot,rope,body}] of skiffs.entries()){
      const length=i===6?rail-low-lift*up:.571+.037*Math.sin(i*4.2)
      const gust=.33*Math.sin(1.946*time+i*.43)+.57*Math.sin(1.371*time-.11*i)
      const rattle=i===6?.059*Math.sin(up*TAU*turns):0
      pivot.rotation.z=.052*gust+.021*Math.cos(3.847*time+i*1.383)+rattle
      pivot.rotation.x=.072*Math.sin(time*1.773+i*.284)-.076
      rope.scale.y=length-.347
      body.position.y=-length
      body.rotation.y=time*.37+i
    }
  }
}

