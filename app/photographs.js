import {viewfinder,framing} from './wexler.js'
import {tray} from '../world/exposures.js'
import {has,printCount} from './story.js'
import {Lens,stocks,highStock,focalLength} from './plate.js'
import {Roll,expose} from './negatives.js'
import {Album} from './album.js'
import {bearing} from './projection.js'
import {clamp} from '../world/build.js'

const $=s=>document.querySelector(s)
export const powers=[1,1.35,1.67,2,2.5,3,3.5,4,5,6,7,8]
const picture=n=>String(n).padStart(3,'0')
const glass=power=>power+'×'
function neighbourhood({x,y,z}){
  if(z< -131&&x< -115)return 'Echo Rock'
  if(z< -79)return x>95?'Mercy Pier':x>38&&z< -117?'Glassy Point':Math.abs(x)<8?'Landing 3':'The Narrows'
  if(y>12&&z<1&&x<4&&x> -55)return 'Hesper'
  if(Math.abs(z)<7&&y>6)return 'Gull Line'
  if(z< -11&&x< -41)return 'West Docks'
  if(z< -12&&x>92)return 'North Grain'
  if(z>61&&x< -64)return 'Windrow Park'
  if(z>92&&x>93)return 'St. Clair'
  if(x< -109&&z>36)return 'Herring Row'
  if(x< -95)return 'West Shore'
  if(z>72&&z<108&&x>6&&x<37)return 'Exchange Square'
  if(z>73)return z>108?'South Road':'High Street'
  if(x>73)return 'East Boulevard'
  if(z>32&&x< -25)return 'Orchard Lane'
  if(z>32&&x>27)return 'Market Street'
  if(x< -27)return 'West Yard'
  return 'Quay Street'
}

export class CameraKit {
  constructor(journey){
    this.j=journey
    this.roll=new Roll()
    this.album=new Album(this.roll,journey)
    this.hud=$('#hud')
    this.finder=$('#finder')
    this.advance=$('#advance')
    this.status=$('#photo-status')
    this.zoom=0
    this.active=this.pending=this.working=false
    this.until=0
    if(journey.view.preload){
      const lens=this.lens=new Lens(journey.view)
      journey.view.pendingPrograms.push(lens.meter,lens.live,lens.print,lens.emulsion)
    }
  }
  get flooded(){return this.lens?.stock===highStock&&has(this.j.frame[12],tray)}
  open(requested=null){
    const {view,input,optics}=this.j
    this.requested=requested
    if(optics.active)this.zoom=powers.indexOf(optics.power)
    optics.reset()
    input.follow=null
    input.photoPower=powers[this.zoom]
    optics.logZoom=Math.log(input.photoPower)
    input.zoom=input.photoPower
    optics.projection(this.j.openField)
    view.temporal.stable=0
    this.lens??=new Lens(view)
    if((!has(this.j.frame[12],tray)||this.j.rail.active)&&this.lens.stock===highStock)this.lens.stock=0
    view.finder=this.lens
    this.active=true
    this.finder.hidden=false
    this.hud.classList.add('shooting')
    $('[data-action=camera]').setAttribute('aria-pressed','true')
    $('[data-action=camera]').setAttribute('aria-label','Lower camera')
    this.status.hidden=true
    this.update()
  }
  close(){
    if(!this.active)return
    const {view,input,optics}=this.j
    this.abort()
    this.active=false
    this.guide=this.requested=null
    viewfinder(this,null)
    this.finder.hidden=true
    this.hud.classList.remove('shooting')
    $('[data-action=camera]').setAttribute('aria-pressed','false')
    $('[data-action=camera]').setAttribute('aria-label','Camera')
    view.finder=null
    this.lens.release()
    input.photoPower=null
    optics.reset()
    optics.projection(this.j.openField)
    view.temporal.stable=0
    this.j.refresh=3
  }
  update(){
    const {lens}=this
    const power=this.j.input.photoPower=powers[this.zoom]
    const aperture=lens.wide?'f/'+lens.fNumber:'Deep'
    for(const item of document.querySelectorAll('.iris-value'))item.textContent=aperture
    for(const item of document.querySelectorAll('.film-value'))item.textContent=stocks[lens.stock]
    $('#finder-scale').textContent=glass(power)
    $('[data-action="aperture"]').disabled=!this.j.view.fp
    $('#finder-aperture').hidden=!this.j.view.fp
    $('[data-action=closer]').disabled=this.zoom===powers.length-1
    $('[data-action=wider]').disabled=!this.zoom
  }
  command(code){
    if(code==='camera'){
      if(this.active)this.close()
      else this.open()
      return true
    }
    if(!this.active)return false
    if(code==='glasses'){this.close();return false}
    if(code==='album'&&(this.pending||this.working)){this.reviewAfter=true;return true}
    if(code==='raise'||code==='lower')return true
    if(!['shutter','closer','wider','stock','aperture'].includes(code))return false
    if(this.working)return true
    if(code==='shutter'){
      if(!this.saving){this.pending=true;this.status.hidden=true}
    }else{
      if(code==='closer'||code==='wider')this.zoom=clamp(this.zoom+(code==='closer'?1:-1),0,powers.length-1)
      if(code==='aperture'&&this.j.view.fp)this.lens.wide=!this.lens.wide
      if(code==='stock'){
        this.lens.stock=(this.lens.stock+1)%(has(this.j.frame[12],tray)?stocks.length:highStock)
      }
      this.update()
    }
    return true
  }
  compose(){
    const {frame,input}=this.j
    this.guide=framing(frame,input.photoPower,input.zoom,this.requested,input.touch)
    this.requested=this.guide?.p
    viewfinder(this,this.guide)
  }
  draw(){
    const {view,t,frame,audio}=this.j
    const heading=Math.round(bearing(view.camera.rotation.y))%360
    if(this.heading!==heading){
      this.heading=heading
      $('#finder-bearing').textContent=picture(heading)+'°'
    }
    if(!this.status.hidden&&t>this.until)this.status.hidden=true
    if(!this.pending)return
    this.pending=false
    if(frame[126]<0)return
    const focal=Math.round(focalLength(view.camera)*1000)
    this.lens.begin(view,this.j.studio.active?this.j.studio.print:null)
    const given=this.guide?.match?this.guide.p:null
    this.shot=given&&!has(frame[12],given.id)?given:null
    this.info={place:given?.place||neighbourhood(view.camera.position),heading,film:view.highWater?stocks[highStock]:stocks[this.lens.stock],
      focal,aperture:this.lens.wide?'f/'+this.lens.fNumber:'Deep',
      focus:this.lens.focus,where:view.camera.position.toArray()}
    this.status.hidden=true
    this.working=true
    this.advance.hidden=false
    this.advance.style.setProperty('--fill',0)
    // A voice and its timed captions must stay together during a long exposure.
    if(!this.j.studio.active){
      if(this.j.call)audio.pause(true)
      else audio.fx('switch',.47,1.822)
    }
    if(!this.lens.count)this.develop()
  }
  abort(){
    this.j.studio.print.restore()
    if(this.working&&this.j.call&&!this.j.studio.active)this.j.audio.pause(false)
    this.shot=null
    this.working=this.pending=this.reviewAfter=false
    this.advance.hidden=true
    this.j.view.temporal.stable=0
  }
  develop(){
    const {lens,j}=this
    if(j.view.width!==lens.width||j.view.height!==lens.height){this.abort();return}
    const format=j.studio.print
    let done=lens.sample(j.view,j.frame,j.t)
    if(done&&lens.framed&&!format.collect(j.view)){
      lens.index=0
      done=false
    }
    if(!done){
      const f=lens.index/lens.count
      this.advance.style.setProperty('--fill',lens.framed?(format.tile+f)/format.count:f)
      return
    }
    const info=this.info,review=this.reviewAfter,shot=this.shot
    const canvas=j.view.r.domElement
    // toBlob must snapshot the high-resolution drawing buffer before we
    // restore the live canvas, including when the album was queued.
    const print=expose(j.studio.active?j.studio.print.image(canvas):canvas,info)
    this.abort()
    // A resize or pause can cancel a shutter in mid-exposure. Only the
    // completed optical integration advances the in-world film.
    let taken=0
    if(shot){
      const before=j.frame
      j.sim.drive(0,0,0,0,64,Math.round(shot.power*100))
      const after=j.frame=j.sim.frame()
      if(after[15]!==before[15]){
        j.event(after[14],before[12])
        j.checkpoint()
        taken=printCount(after[12])
      }
    }
    if(!j.studio.active){
      j.audio.fx('switch',.36,1.274)
      j.audio.fx('metal2',.036,1.323,0,.083)
    }
    this.saving=print
      .then(parts=>this.roll.keep(...parts))
      .then(saved=>this.notice(taken===3?'Three exposures  ·  Return to the darkroom':
        taken?'Exposure '+taken+' of 3  ·  Check Film on the field map':
        saved?'Saved to photographs':'Temporary print · Download before leaving'))
      .catch(()=>this.notice('Could not save the photograph'))
      .finally(()=>{this.saving=null})
    if(review)j.open('album')
  }
  notice(message){
    if(!this.active)return
    this.status.textContent=message
    this.status.hidden=false
    this.until=this.j.t+2.43
    this.hideAt=performance.now()+2430
  }
}
