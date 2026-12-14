import {clamp} from '../world/build.js'

// Distance inside each oriented room. Doorways have a transition band so
// the soundscape and exposure settle gradually while crossing the threshold.
export function roomAt(rooms,p){
  let amount=0,room=null
  for(const r of rooms){
    const y=Math.abs(p.y-r.p[1])
    if(y>r.half[1])continue
    const dx=p.x-r.p[0],dz=p.z-r.p[2],c=Math.cos(r.yaw),s=Math.sin(r.yaw)
    const inner=Math.min(r.half[0]-Math.abs(dx*c-dz*s),r.half[2]-Math.abs(dx*s+dz*c))
    const t=clamp((inner+.763)/2.43)*(r.shelter??1)
    if(t>amount){amount=t;room=r.name}
  }
  return {amount:amount*amount*(3-2*amount),name:room}
}
