// The display can request multiple views of one 60 Hz Exact tick.
// Keep a separate eye pose for the camera and the first-person rig.
// Saves, collision, events and aiming still use the simulation snapshot.
export class Presentation {
  constructor(){
    this.eye=new Float64Array(17)
    this.reset()
  }
  reset(){
    this.source=null
    this.turn=this.tilt=0
    this.dx=this.dy=this.dz=this.stride=this.floor=0
  }
  update(before,f,ticks,fraction,input,free){
    if(!free||f[121]||f[126]||f[133]||f.panel.id||!f.pulse.health){
      this.reset()
      return
    }
    if(this.source!==before)this.reset()
    this.source=f
    if(ticks){
      // Use actual displacement after collision, never requested velocity.
      // Bound the preview to one ordinary step and reject cuts, knockback
      // and changes of floor. A blocked step immediately cancels travel.
      const x=(f[0]-before[0])/ticks,z=(f[2]-before[2])/ticks
      const y=(f[1]-before[1])/ticks,floor=(f[16]-before[16])/ticks
      const walk=x*x+z*z<.1**2&&Math.abs(floor)<.12&&Math.abs(y)<.12
      this.dx=walk?x:0
      this.dy=walk?y:0
      this.dz=walk?z:0
      this.floor=walk?floor:0
      this.stride=walk?(f[6]-before[6])/ticks:0
      // Interpolate only the most recent keyboard step. Looking ahead
      // with a held key would snap backwards on release between ticks.
      this.turn=input.keyTurn()
      const tilt=input.keyTilt()
      this.tilt=Math.sign(tilt)*Math.max(0,Math.min(Math.abs(tilt),(f[4]-before[4])*Math.sign(tilt)))
    }
    const p=this.eye
    for(let i=0;i<p.length;i++)p[i]=f[i]
    p[0]+=this.dx*fraction
    p[1]+=this.dy*fraction
    p[2]+=this.dz*fraction
    p[6]+=this.stride*fraction
    p[16]+=this.floor*fraction
    // Deltas already describe the full pointer path since the last tick.
    // Preview them immediately, leaving the impulses for Controls.drive.
    p[3]+=input.turn+this.turn*(fraction-1)
    p[4]=Math.max(-1.54,Math.min(1.54,p[4]+input.tilt+this.tilt*(fraction-1)))
  }
  pose(frame){return this.source===frame?this.eye:frame}
}
