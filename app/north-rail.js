import {clamp} from '../world/build.js'
import {ease} from '../world/sounding.js'
import {fieldOfView} from './projection.js'

export const lookout=[-134.786,4.248,-164.216]
const pan=[
  // Time, horizontal angle, elevation and vertical angle of view.
  [-1,.443,-.267,38],[1.2,.397,-.309,33],
  [2.86,.254,-.269,32],[3.72,.149,-.319,39],
  [4.91,.012,-.443,43],[6.36,-.161,-.475,37],
  [7.84,-.309,-.448,31],[9.42,-.427,-.363,29],
  [10.67,-.513,-.243,31],[11.54,-.573,-.246,31],
  [12.92,-.647,-.331,31],[14.57,-.667,-.34,36],[16,-.667,-.34,36]
]
// Cubic interpolation in angle space keeps the observer's feet still.
// Widen the frame on tall displays so both surfacings remain visible.
export function framing(age,aspect,move){
  let i=1
  while(i<pan.length-1&&pan[i][0]<age)i++
  const a=pan[i-1],b=pan[i],prev=pan[Math.max(0,i-2)],next=pan[Math.min(pan.length-1,i+1)]
  const step=b[0]-a[0]
  const t=clamp((age-a[0])/step),s=1-t
  const sample=j=>a[j]*s*s*(1+2*t)+b[j]*t*t*(1+2*s)+
    step*t*s*((b[j]-prev[j])*s/(b[0]-prev[0])-(next[j]-a[j])*t/(next[0]-a[0]))
  const yaw=move?sample(1):-.135,pitch=move?sample(2):-.357
  const span=move?Math.tan(sample(3)*Math.PI/360)*Math.max(1,1.091/aspect):Math.max(.457,.706/aspect)
  const field=Math.atan(Math.min(1.827,span))*360/Math.PI
  return {yaw,pitch,field}
}

// A view from the north rail is available for the length of the answer.
// Only the camera moves. Physics, saves and the return pose stay at the desk.
export class NorthRail {
  constructor(game){
    this.game=game
    this.el=document.querySelector('#north-view')
    this.shade=document.querySelector('#north-fade')
    this.hud=document.querySelector('#hud')
    this.active=false
  }
  begin(){
    const {view,t}=this.game
    this.game.receiverShot=null
    view.passageAt=this.start=t
    view.temporal.stable=0
    this.savedZoom=this.game.photos.zoom
    this.game.photos.zoom=view.camera.aspect<1?1:3
    this.turn=this.tilt=0
    this.fixed=null
    this.active=true
    this.shade.getAnimations().forEach(v=>v.cancel())
    this.el.hidden=false
    this.hud.classList.add('watching')
  }
  finish(){
    if(!this.active)return
    this.active=false
    const {view,photos,openField,optics}=this.game
    this.hud.classList.remove('watching')
    this.el.hidden=true
    this.shade.style.opacity='0'
    photos.close()
    photos.zoom=this.savedZoom
    optics.reset()
    optics.projection(openField)
    view.temporal.stable=0
  }
  input(){
    if(!this.active)return
    const {input:c,t,photos,optics}=this.game
    const age=t-this.start
    if(c.buttons||c.forward||c.right||[...c.keys].some(k=>!k.startsWith('Arrow'))||age>=15.62){
      c.buttons&=~4
      if(age>=15.62&&this.game.settings.sway)this.shade.animate([{opacity:1},{opacity:0}],{duration:327})
      this.finish()
      return
    }
    const aim=photos.active||optics.active
    if(!aim&&(Math.abs(c.turn)+Math.abs(c.tilt)>.003||c.keys.size)){
      this.finish()
      return
    }
    if(aim){
      this.turn=clamp(this.turn+c.turn,-1.21,1.21)
      this.tilt=clamp(this.tilt+c.tilt,-.793,.831)
    }else this.turn=this.tilt=0
    c.turn=c.tilt=0
  }
  hold(sim){
    const {keys,zoom}=this.game.input
    const held=k=>+keys.has(k)
    this.turn=clamp(this.turn+.036*(held('ArrowLeft')-held('ArrowRight'))/zoom,-1.21,1.21)
    this.tilt=clamp(this.tilt+.028*(held('ArrowUp')-held('ArrowDown'))/zoom,-.793,.831)
    sim.drive(0,0,0,0,0,0)
  }
  draw(){
    const {view,settings,t,optics,photos,input}=this.game
    const age=t-this.start
    const cam=view.camera
    const aiming=photos.active||optics.active
    // A manual lift of the lens can frame the subject once without a
    // continuous camera move when motion is reduced.
    if(!aiming||settings.sway)this.fixed=null
    else this.fixed??=framing(age,cam.aspect,true)
    const {yaw,pitch,field}=this.fixed??framing(age,cam.aspect,settings.sway)
    cam.position.fromArray(lookout)
    cam.rotation.set(pitch+this.tilt,yaw+this.turn,0,'YXZ')
    cam.fov=aiming?fieldOfView(this.game.openField,input.zoom):field
    cam.updateProjectionMatrix()
    this.shade.style.opacity=String(1-ease(.01,.58,age)+ease(15.07,15.62,age))
  }
}
