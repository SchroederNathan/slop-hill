import * as T from 'three'
import {clamp,TAU} from '../world/build.js'
import {dial,tuningAxis} from '../world/instruments.js'
import {band} from '../world/receivers.js'

// Each receiver is independent. The knob and sliding pointer are connected
// by a cord, the moving coil responds more slowly to changes in signal.
export function readout(f,id,time){
  const active=f[121]===id+1,done=!!(f[12]&(1<<id))
  const dial=active?f[122]:done?band[id]:band[id]>964?903:995
  const carrier=active?f[123]:done?1:0
  const noise=active?(1-carrier)*.028*Math.sin(47.618*time):0
  return [(dial-870)/210,clamp(carrier+noise),active?f[124]:+done,active?1:done?.586:.37]
}

export function receivers(view,world,geometry){
  const knob=geometry(dial().groups.values().next().value)
  const meters=Array.from({length:4},()=>new T.Vector4())
  view.u.meters={value:meters}
  const sets=world.tuners.flatMap(({p,yaw},id)=>{
    const group=new T.Group()
    group.position.fromArray(p)
    group.rotation.y=yaw
    const wheel=new T.Mesh(knob,view.solids)
    wheel.position.fromArray(tuningAxis)
    wheel.layers.enable(2)
    group.add(wheel)
    view.scene.add(group)
    return {group,wheel,id}
  })
  let last=-Infinity
  view.updateReceivers=(f,time,eye)=>{
    const dt=time-last
    last=time
    for(const {id,wheel,group} of sets){
      group.visible=group.position.distanceToSquared(eye)<49
      const [frequency,signal,lit,power]=readout(f,id,time)
      const coil=meters[id]
      const move=dt>.29||dt<0?1:-Math.expm1(-dt*18.8)
      coil.set(frequency,coil.y+move*(signal-coil.y),lit,power)
      wheel.rotation.z=TAU*(.303-2.68*frequency)
    }
  }
}
