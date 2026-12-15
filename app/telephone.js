import * as T from 'three'
import {clamp} from '../world/build.js'
import {kiosk,azimuth,fingerWheel,hammer} from '../world/exchange.js'
import {ringing} from './deliveries.js'

const tau=Math.PI*2
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
// The return governor feeds ten pulses per second down the line. The
// player can walk away while the exchange stays on its own clock.
const timing=(n,at)=>{
  const wind=.269+n*.041
  const release=at+wind+.067
  const rewind=.125+n*.1
  const angle=(n-1)*tau/12+1.077
  return {n,at,wind,angle,release,rewind,end:release+rewind}
}
export const lines={
  9:[timing(2,9.064),timing(1,10.041)],
  15:[timing(7,.181),timing(1,1.917),timing(5,2.866)]
}
export function turn(call,age){
  for(const d of lines[call]??[]){
    if(age<d.at||age>d.end+.164)continue
    if(age<=d.release)return -d.angle*smooth((age-d.at)/d.wind)
    const travel=age-d.release
    if(age<d.end){
      const u=travel/d.rewind
      return -d.angle*(1-u+.032*Math.sin(tau*u))
    }
    const t=age-d.end
    return -.039*Math.exp(-29*t)*Math.sin(96*t)
  }
  return 0
}
export function dialSounds(audio,call,from,age){
  for(const d of lines[call]??[]){
    const due=t=>from<t&&age>=t
    if(due(d.at))audio.fx('metal4',.111,.853,-.11)
    if(due(d.release))audio.fx('switch',.193,1.17,.151)
    for(let i=0;i<d.n;i++)if(due(d.release+.096+.1*i)){
      audio.fx('metal'+i%6,.109,2.069-.061*(i%2),.053)
    }
    if(due(d.end))audio.fx('switch',.19,1.361,.061)
  }
}

export function dial(view,geometry){
  const pivot=new T.Group()
  pivot.position.fromArray(kiosk([0,1.566,.084]))
  pivot.rotation.y=azimuth
  const place=(shape,x,y,z)=>{
    const g=shape.groups.values().next().value
    const mesh=new T.Mesh(geometry(g),view.solids)
    mesh.position.set(x,y,z)
    mesh.layers.enable(2)
    pivot.add(mesh)
    return mesh
  }
  const disk=place(fingerWheel(),0,-.067,.287)
  const bell=place(hammer(),0,.184,.29)
  view.scene.add(pivot)
  view.dial=({progress,time,eye})=>{
    pivot.visible=eye.distanceToSquared(pivot.position)<16**2
    if(!pivot.visible)return
    const phase=time%4.12,start=phase>.634?.634:0
    bell.rotation.z=ringing(progress,time)?.215*Math.sin((phase-start)*Math.PI/.0272):0
    const call=view.kioskCall
    disk.rotation.z=call?turn(call.id,call.previous??time-call.at):0
  }
}
