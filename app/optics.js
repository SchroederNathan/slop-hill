import {clamp} from '../world/build.js'
import {fieldOfView,bearing} from './projection.js'

const $=s=>document.querySelector(s)
const points=['N','NE','E','SE','S','SW','W','NW']
const ease=t=>t*t*(3-2*t)
const angular=yaw=>Math.round(bearing(yaw))%360

// Keep zoom at the eyepiece and player look in angular units. This keeps a
// drag through a given fraction of the screen consistent at any focal length.
export class Optics {
  constructor(input,view){
    this.input=input
    this.view=view
    this.hud=$('#hud')
    this.button=$('[data-action=glasses]')
    this.scale=$('#ocular-scale')
    this.label=$('#ocular-heading')
    this.plus=$('[data-action=closer]')
    this.minus=$('[data-action=wider]')
    this.power=4
    this.reset()
  }
  reset(){
    this.shown=null
    this.held=this.latched=false
    this.amount=this.logZoom=0
    this.lenses(false)
    this.input.zoom=1
    this.view.temporal.u.eyepiece.value=0
  }
  get active(){return this.held||this.latched}
  lenses(active){
    this.hud.classList.toggle('looking',active)
    this.button.classList.toggle('active',active)
    this.button.setAttribute('aria-pressed',String(active))
    this.button.setAttribute('aria-label',active?'Lower binoculars':'Binoculars')
    $('#ocular').hidden=!active
  }
  command(key){
    const before=this.active
    if(key==='glasses')this.latched=!this.latched
    if(key==='raise')this.held=true
    if(key==='lower')this.held=false
    if(key==='closer'||key==='wider'){
      if(!this.active)return
      this.power=clamp(this.power+(key==='closer'?1:-1),2,8)
    }
    if(key==='glasses'||key==='raise'||key==='lower'){
      $('#ocular-hint kbd').hidden=this.held&&!this.latched
      $('#ocular-hint b').textContent=this.held&&!this.latched?'Release to lower':'Lower'
    }
    if(before!==this.active){
      this.lenses(this.active)
      if(this.active)this.input.follow=null
    }
  }
  update(dt,open,yaw,sway){
    const zoom=this.input.photoPower??(this.active?this.power:1)
    const target=Math.log(zoom)
    if(this.logZoom!==target){
      this.logZoom=sway?this.logZoom+(target-this.logZoom)*(1-Math.exp(-17.3*dt)):target
      if(Math.abs(this.logZoom-target)<.001)this.logZoom=target
      this.input.zoom=Math.exp(this.logZoom)
      this.projection(open)
    }
    this.amount=clamp(this.amount+(this.active?1:-1)*(sway?dt*6.3:1))
    this.view.temporal.u.eyepiece.value=ease(this.amount)
    if(!this.active)return
    if(this.shown!==this.power){
      this.scale.textContent=this.power+'×'
      this.plus.disabled=this.power===8
      this.minus.disabled=this.power===2
      this.shown=this.power
    }
    const degrees=angular(yaw)
    if(degrees!==this.degrees){
      this.label.textContent=String(degrees).padStart(3,'0')+'°  '+points[Math.round(degrees/45)%8]
      this.degrees=degrees
    }
  }
  projection(open){
    const camera=this.view.camera
    camera.fov=fieldOfView(open,this.input.zoom)
    camera.updateProjectionMatrix()
  }
}
