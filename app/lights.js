import * as T from 'three'

// Pick local sources by distance to their illuminated volume. A flickering
// pilot light on the radio case changes from amber to green after reception.
export function fixtures(view,world){
  const lamps=world.lights.map(l=>({...l,pos:new T.Vector3(...l.p),d:0}))
  const positions=Array.from({length:6},()=>new T.Vector4())
  const power=positions.map(()=>new T.Vector3())
  view.u.practical={value:positions}
  view.u.practicalColour={value:power}
  view.u.received={value:0}
  view.updateFixtures=(eye,frame,time)=>{
    view.u.received.value=frame[12]&0xffff
    for(const l of lamps)l.d=l.pos.distanceTo(eye)-l.radius
    lamps.sort((a,b)=>a.d-b.d)
    for(let i=0;i<6;i++){
      const l=lamps[i],p=positions[i],c=power[i]
      if(!l||l.d>38){p.set(0,0,0,0);continue}
      p.set(l.pos.x,l.pos.y,l.pos.z,l.radius)
      c.fromArray(l.colour)
      if(l.station===-2){
        const phase=time*7.938+l.p[0]*5.826+l.p[2]*1.991
        c.multiplyScalar(.918+.086*Math.sin(phase)+.069*Math.sin(2.43*phase))
      }else if(l.station===27){
        if(frame[12]&(1<<27))c.set(.262,.71,.40)
      }else if(l.station===14){
        c.multiplyScalar(view.u.reelGlow?.value??0)
      }else if(l.station>=0){
        if(frame[12]&(1<<l.station))c.set(.011,.057,.041)
        else c.multiplyScalar(.813+.327*Math.sin(time*4.86))
      }else c.multiplyScalar(.985+.015*Math.sin(l.p[0]+time*15.53))
    }
  }
}
