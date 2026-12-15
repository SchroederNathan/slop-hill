import {clamp,rot,sub,plus} from '../world/build.js'
import {centre} from './recorder.js'
import {fieldOfView} from './projection.js'

// Place the scale beside the readout on a wide screen and just above it on
// a handset. The player's saved pose and the physics eye stay on the floor.
export function closeUp({p,yaw},aspect,height){
  const stacked=aspect<=1.22
  const span=stacked?Math.max(.836,.383/aspect):.612
  const centre=stacked?height<664?.122:.163:.251
  const offset=stacked?0:-Math.min(.222,span*aspect*.18)
  const rise=.118,depth=.724
  const x=stacked?.066:-.057
  const distance=Math.hypot(depth,x,rise)
  return {
    pos:plus(p,rot([offset+x,centre+rise,depth],yaw)),
    pitch:-Math.asin(rise/distance),yaw:yaw+Math.atan2(x,depth),
    fov:Math.atan(span/(distance*2))*360/Math.PI
  }
}

// The machine remains full size in the scene. The listening log fits
// beside the chassis in landscape and above and below it in portrait.
export function deckView(aspect){
  const wide=aspect>1.25
  const span=wide?Math.max(.839,1.871/aspect):Math.max(1.437,1.136/aspect)
  const depth=Math.max(.908,.38*span)
  const rise=.111*depth
  const x=wide?-span*aspect*.174:0
  return {pos:plus(centre,[x,rise+(wide?-.021:-span*.029),depth]),
    pitch:-Math.atan2(rise,depth),yaw:0,fov:Math.atan(span/(Math.hypot(depth,rise)*2))*360/Math.PI}
}

export function atReceiver(game){
  const {frame:f,t,view,world,settings}=game
  const cam=view.camera,id=f[133]?4:f[121]-1
  let shot=game.receiverShot
  if(!shot&&id<0)return
  if(id>=0&&shot?.id!==id){
    const set=id===4?{p:centre,yaw:0}:world.tuners[id]
    const delta=rot(sub(f,set.p),-set.yaw)
    // Cutting to the front is preferable to passing through the chassis
    // if the station was approached from behind the counter.
    const cut=delta[2]<.49||!settings.sway
    shot=game.receiverShot={id,amount:0,at:t,cut}
    if(cut)view.temporal.stable=0
  }
  const active=id>=0
  const dt=t-shot.at
  shot.at=t
  const stationary=shot.cut||!settings.sway||game.photos.active||game.optics.active
  shot.amount=stationary?+active:clamp(shot.amount+dt*(active?2.67:-3.81))
  const k=shot.amount**2*(3-2*shot.amount)
  const target=shot.id===4?deckView(cam.aspect):closeUp(world.tuners[shot.id],cam.aspect,innerHeight)
  const pos=cam.position,r=cam.rotation
  const angle=target.yaw-r.y
  pos.x+=(target.pos[0]-pos.x)*k
  pos.y+=(target.pos[1]-pos.y)*k
  pos.z+=(target.pos[2]-pos.z)*k
  r.set(r.x+(target.pitch-r.x)*k,r.y+Math.atan2(Math.sin(angle),Math.cos(angle))*k,r.z*(1-k),'YXZ')
  const open=fieldOfView(game.openField,game.input.zoom)
  cam.fov=open+(target.fov-open)*k
  cam.updateProjectionMatrix()
  if(!active&&!k){
    if(stationary)view.temporal.stable=0
    game.receiverShot=null
  }
}
