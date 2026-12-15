// A playable street seen from the other side of the junction. Leave it
// empty until the player answers the call, then someone else listens.
import {clamp} from '../world/build.js'
import {has} from './story.js'

const smooth=x=>{const k=clamp(x);return k*k*(3-2*k)}
const {sin,cos}=Math
export function opening(j){
  const {view,settings,save,t}=j
  const c=view.camera,a=c.aspect
  const tall=a<1.17,thin=a<.63
  const dt=t-(j.coverTime??t)
  j.coverTime=t
  const k=settings.sway?1:0
  const drift=k*(.67*sin(t*.147)+.33*cos(t*.253))
  const framed=clamp((a-1.12)/.57)
  const x=10.477+.041*drift,z=85.061+.033*drift
  c.position.set(x,1.211+.018*k*cos(t*.383),z)
  const linked=has(save.progress,15)
  const empty=!linked&&!has(save.progress,35)
  const yaw=tall?(empty?-2.743:-2.926):-2.696+.122*framed
  const pitch=tall?.092:.082
  c.rotation.set(pitch+.003*drift,yaw+.004*drift,0,'YXZ')
  c.fov=tall?thin?Math.max(84,360/Math.PI*Math.atan(.361/a)):78:53+6*(1-framed)
  c.updateProjectionMatrix()
  view.surge=.134+.059*sin(t*.331)
  // A new figure returns to listen once the exchange has been connected.
  if(empty){
    view.cast.step([],Math.min(.1,Math.max(0,dt)))
    return
  }
  const id=linked?-95:-94
  const cycle=(t+2.193)%23.613
  const listen=smooth((cycle-3.66)/3.72)*smooth((18.153-cycle)/2.889)
  const look=smooth((cycle-13.712)/1.463)*smooth((19.2-cycle)/.72)
  const heavy=linked?'Toller':'Clerk'
  const dx=linked?.243:0
  const state={kind:heavy,id,seed:3.817,time:t,x:10.531+dx,y:0,z:89.546+dx*6.78,yaw:2.421-.231*listen+.21*look,
    attention:.469+.391*listen+.117*look,gaze:-.41*listen+.842*look+.091*sin(t*.617),
    pitch:.081-.016*listen+.067*sin(.796*t),cry:.42*look*look,lockFeet:true}
  view.cast.step([state],Math.min(.1,Math.max(0,dt)))
}
