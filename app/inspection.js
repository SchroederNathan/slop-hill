import {rot,plus,clamp} from '../world/build.js'
import {circuit,count,station} from '../world/luggage.js'
import {shorePoint} from '../world/depot.js'

const pi=Math.PI
const fov=(height,d)=>360/pi*Math.atan(height/(2*d))
const hook=shorePoint(station(9*circuit/count).p)

export function pealView(peal,aspect,choice=0,age=0){
  const portrait=aspect<1.22
  const x=-.519+.119*choice,z=3.516
  const d=Math.hypot(x,z),angle=peal.yaw+Math.atan2(x,z)
  const y=-2.98,tilt=portrait?.77:.0
  const doc=portrait?0:Math.atan(.184*aspect)
  return {position:plus(peal.p,[Math.sin(angle)*d,y,Math.cos(angle)*d]),
    pitch:Math.atan2(-1.186-tilt-y,d)+Math.sin(age*.73)*.004,
    yaw:angle-doc,fov:portrait?Math.max(66,fov(2.819/aspect,d)):51}
}

export function inspection(world,id,aspect,height,choice=0,age=0){
  // Reserve the centre of the frame for evidence. On very wide screens
  // the vertical margins are the limiting dimension, on phones the sides are.
  const narrow=aspect<1.21,short=height<=492
  const room=short?1.136:1
  if(id===26)return pealView(world.peal,aspect,choice,age)
  if(id===14){
    const {screen}=world.cinema
    const d=narrow?10.164:7.191
    return {position:plus(screen,[d,-.107,0]),pitch:Math.atan2(.107,d),
      yaw:pi*.5,fov:fov(Math.max(5.031*room,6.882/aspect),d)}
  }
  if(id===27){
    const d=narrow?1.193:1.408
    const space=Math.max(1.135*room,.632/aspect)
    return {position:plus(hook,[narrow?-.071:-.039,-1.062,d]),yaw:0,pitch:0,
      fov:fov(space,d-.173)}
  }
  const {p,yaw}=world.benches[id]
  const clinic=id===1
  const hh=clinic?.114:.102,dy=clinic?.013:-.005
  const width=clinic?.955:1.577,d=clinic?narrow?1.194:.812:narrow?1.644:1.37
  const span=clinic?.786:1.108
  return {position:plus(p,rot([0,hh+dy,d],yaw)),pitch:-Math.atan2(hh,d),yaw,
    fov:fov(Math.max(room*span,width/aspect),Math.hypot(d,hh))}
}

// A match cut avoids pushing the camera through armrests, a motor housing or
// an instrument when the player approaches from the far side of a counter.
export function frameEvidence(j){
  const {world,view,frame:f,settings}=j
  const c=view.camera,{id,age,position}=f.panel
  const shot=inspection(world,id,c.aspect,innerHeight,position,settings.sway?age:0)
  const settle=settings.sway?.039*(1-clamp(age/.483))**3:0
  c.position.fromArray(shot.position)
  c.rotation.set(shot.pitch,shot.yaw,0,'YXZ')
  c.fov=shot.fov*(1+settle)
  c.updateProjectionMatrix()
}
