import {PrintFrame} from './print-frame.js'
import {clamp} from '../world/build.js'
import {mistAt,forecast} from './climate.js'
import {savePreferences} from './save.js'
import {stocks,highStock} from './plate.js'
import {powers} from './photographs.js'
import {viewfinder} from './wexler.js'
import {has} from './story.js'
import {tray} from '../world/exposures.js'

const $=id=>document.getElementById(id)
const stops=[0,8,4,2.8,2,1.4]
const percent=x=>x?Math.round(x)+'%':'Off'
const signed=x=>x>0?'+'+x:String(x)
const distance=step=>step===0?0:.25*2**((step-1)/10)
const focusStep=m=>m?clamp(Math.round(10*Math.log2(m*4))+1,1,121):0
const label={
  fog:percent,rain:percent,ev:x=>signed(x)+' EV',zoom:x=>powers[x]+'×',
  aperture:x=>x?'f/'+stops[x]:'Deep',roll:x=>signed(x)+'°',
  focus:m=>!m?'Auto':m>=250?'∞':m.toFixed(m<10?2:1)+' m',
  warmth:signed,bloom:percent,grain:percent,
}

// Photo mode owns an independent orientation and holds the Exact clock.
// The same optical pipeline and album serve this and the handheld camera.
export class PhotoMode {
  constructor(j){
    this.j=j
    this.stage=$('compose')
    this.print=new PrintFrame(this)
    this.tools=$('photo-tools')
    this.tabs=[...this.tools.querySelectorAll('[data-sheet]')]
    this.sliders=this.tools.querySelectorAll('input[type=range]')
    this.stock=$('photo-stock')
    for(const [i,value] of stocks.entries())this.stock.add(new Option(value,i))
    this.active=false
    this.bind()
  }
  get available(){
    const {photos,frame,input,survival,coda}=this.j
    return !(photos.working||photos.pending||input.tuning||input.switches?.id||
      frame[126]<0||survival?.caught||coda?.active)
  }
  get busy(){return this.j.photos.working||this.j.photos.pending}
  open(){
    const {view,photos,settings,t,frame,rail,optics}=this.j
    if(!this.active){
      this.handheld=photos.active
      const aimed=this.handheld||optics.active
      const {position,rotation}=view.camera
      this.eye=position.clone()
      this.angle=rotation.clone()
      if(!this.handheld)photos.open()
      this.active=true
      const {lens}=photos
      this.origin={zoom:photos.zoom,wide:lens.wide,stock:lens.stock}
      this.base={...view.options}
      this.initial={crop:'screen',size:'screen',fog:settings.fog,rain:this.base.rain??forecast(t,this.base.weather).rain,ev:0,
        zoom:aimed?photos.zoom:0,aperture:lens.wide?stops.indexOf(lens.fNumber):0,
        focus:0,roll:0,stock:lens.stock,warmth:0,bloom:this.base.bloom?100:0,grain:100}
      // A photograph taken in stopped time cannot complete a live survey.
      photos.guide=null
      this.stock.options[highStock].hidden=!has(frame[12],tray)||rail.active
      this.stock.options[highStock].disabled=this.stock.options[highStock].hidden
      $('photo-aperture').disabled=$('photo-focus').disabled=!view.fp
      this.tab('scene')
      this.reset()
    }else this.apply()
    this.drag=null
    this.hide(false)
  }
  close(){
    const {view,photos,input,optics,openField,settings}=this.j
    photos.abort()
    const {lens}=photos
    view.camera.position.copy(this.eye)
    view.camera.rotation.copy(this.angle)
    Object.assign(view.options,this.base,{mist:mistAt(settings.fog)})
    view.u.whiteBalance.value.setScalar(1)
    view.temporal.u.grainAmount.value=1
    view.temporal.stable=0
    lens.u.manualFocus.value=0
    lens.fNumber=2
    lens.wide=this.origin.wide
    lens.stock=this.origin.stock
    photos.zoom=this.origin.zoom
    photos.status.hidden=true
    this.active=false
    if(!this.handheld)photos.close()
    else{
      photos.update()
      input.zoom=input.photoPower
      optics.logZoom=Math.log(input.zoom)
      optics.projection(openField)
      photos.compose()
    }
    this.j.refresh=5
  }
  tab(name){
    for(const b of this.tabs){
      const selected=b.dataset.sheet===name
      b.setAttribute('aria-pressed',String(selected))
      $('sheet-'+b.dataset.sheet).hidden=!selected
    }
    $('photo-sheets').scrollTop=0
  }
  reset(){
    this.value={...this.initial}
    this.yaw=this.angle.y
    this.pitch=this.angle.x
    this.grid(false)
    $('focus-point').hidden=true
    this.apply()
  }
  grid(on){
    $('thirds').hidden=!on
    $('photo-grid').setAttribute('aria-pressed',String(on))
  }
  hide(on){
    this.tools.hidden=on
    if(on&&this.j.input.touch){
      this.j.photos.notice('Tap to show controls')
      this.j.photos.hideAt=performance.now()+1200
    }
    $('photo').classList.toggle('clean',on)
    if(on){
      if(!this.j.input.touch)this.j.photos.status.hidden=true
      document.activeElement?.blur()
    }else this.j.photos.status.hidden=true
  }
  sync(){
    const s=this.value
    for(const el of this.sliders){
      const k=el.id.slice(6)
      const value=k==='focus'?focusStep(s.focus):k==='rain'?100*s.rain:s[k]
      const words=label[k](k==='rain'?value:s[k])
      el.value=value
      el.setAttribute('aria-valuetext',words)
      el.previousElementSibling.value=words
      el.style.setProperty('--mark',100*(+el.value-el.min)/(el.max-el.min)+'%')
    }
    this.print.update()
    this.stock.value=s.stock
    const saved=s.fog===this.j.settings.fog
    $('keep-fog').disabled=saved
    $('keep-fog').textContent=saved?'In-game fog  ·  '+percent(s.fog):'Use '+percent(s.fog).toLowerCase()+' fog in game'
    if(!saved&&!s.fog)$('keep-fog').textContent='Turn off fog in game'
    const touch=this.j.input.touch
    $('photo-tip').textContent=(touch?'Drag to frame':'Drag to frame  ·  Scroll to zoom')+
      (this.j.view.fp?(touch?'  ·  Tap to focus':'  ·  Click to focus'):'')+(touch?'':'  ·  H to hide')
  }
  apply(){
    const {view:v,photos,optics,input,openField}=this.j
    const {lens}=photos,s=this.value
    const o=v.options
    o.mist=mistAt(s.fog)
    o.rain=s.rain
    o.bloom=(this.base.bloom||.111)*s.bloom/100
    o.exposure=this.base.exposure*2**s.ev
    const w=s.warmth/100
    v.u.whiteBalance.value.set(2**(.68*w),2**(-.079*w),2**(-.892*w))
    v.temporal.u.grainAmount.value=s.grain/100
    photos.zoom=s.zoom
    lens.wide=!!s.aperture
    lens.fNumber=stops[s.aperture]||2
    lens.u.manualFocus.value=s.focus
    lens.stock=s.stock
    photos.update()
    viewfinder(photos,null)
    input.zoom=input.photoPower
    optics.logZoom=Math.log(input.zoom)
    optics.projection(openField)
    this.sync()
    this.refresh()
  }
  refresh(){
    this.j.view.temporal.stable=0
    this.j.refresh=14
  }
  render(){
    const {photos,view,frame,t}=this.j
    if(photos.working){
      photos.develop()
      if(photos.working)return
      // The print may have resized and cleared the drawing buffer. Repaint
      // the viewfinder before the browser presents this same frame.
      this.refresh()
    }
    if(!photos.status.hidden&&performance.now()>photos.hideAt)photos.status.hidden=true
    if(performance.now()>this.markUntil)$('focus-point').hidden=true
    if(!photos.pending&&this.j.refresh<=0)return
    this.j.refresh--
    const c=view.camera
    c.position.copy(this.eye)
    c.rotation.set(this.pitch,this.yaw,this.angle.z+this.value.roll*Math.PI/180,'YXZ')
    view.render(frame,t)
    photos.draw()
  }
  zoom(dir){
    this.value.zoom=clamp(this.value.zoom+dir,0,powers.length-1)
    this.apply()
  }
  frame(dx,dy){
    const fov=this.j.view.camera.fov*Math.PI/180
    const scale=2*Math.tan(fov*.5)/this.stage.clientHeight
    this.yaw-=dx*scale
    this.pitch=clamp(this.pitch-dy*scale,-1.54,1.54)
    $('focus-point').hidden=true
    this.refresh()
  }
  focus(x,y){
    const {photos,view}=this.j
    if(!view.fp)return
    const area=this.print.mask.getBoundingClientRect()
    if(x<area.left||x>area.right||y<area.top||y>area.bottom)return
    const r=this.stage.getBoundingClientRect()
    const m=photos.lens.focusAt(view,(x-r.x)/r.width,1-(y-r.y)/r.height)
    this.value.focus=clamp(m,.25,1024)
    if(!this.value.aperture)this.value.aperture=stops.indexOf(2)
    const mark=$('focus-point')
    mark.style.left=x-r.x+'px'
    mark.style.top=y-r.y+'px'
    mark.textContent=label.focus(this.value.focus)
    mark.hidden=false
    this.markUntil=performance.now()+1900
    this.apply()
  }
  bind(){
    const {j,stage}=this
    for(const el of this.sliders){
      el.oninput=()=>{
        if(this.busy){this.sync();return}
        const k=el.id.slice(6),n=+el.value
        this.value[k]=k==='focus'?distance(n):k==='rain'?n/100:n
        if(k==='focus'&&n&&!this.value.aperture)this.value.aperture=stops.indexOf(2)
        if(k==='aperture'&&!n)this.value.focus=0
        this.apply()
      }
    }
    this.stock.onchange=()=>{
      if(this.busy){this.sync();return}
      this.value.stock=+this.stock.value
      this.apply()
    }
    for(const b of this.tabs)b.onclick=()=>this.tab(b.dataset.sheet)
    $('keep-fog').onclick=()=>{
      if(this.busy)return
      j.settings.fog=this.value.fog
      savePreferences(j.settings)
      j.apply()
      this.apply()
    }
    $('photo-reset').onclick=()=>{if(!this.busy)this.reset()}
    $('photo-hide').onclick=()=>this.hide(true)
    $('photo-grid').onclick=()=>this.grid($('thirds').hidden)
    $('photo-shutter').onclick=()=>{if(!this.busy)j.photos.command('shutter')}
    $('photo-album').onclick=()=>{if(!j.photos.command('album'))j.open('album')}
    stage.onpointerdown=e=>{
      if(e.button||this.drag||this.busy)return
      document.activeElement?.blur()
      stage.setPointerCapture(e.pointerId)
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
    }
    stage.onpointermove=e=>{
      const d=this.drag
      if(!d||d.id!==e.pointerId||this.busy)return
      const dx=e.clientX-d.x,dy=e.clientY-d.y
      if(!d.moved&&Math.hypot(dx,dy)<4)return
      this.frame(dx,dy)
      d.moved=true
      d.x=e.clientX
      d.y=e.clientY
    }
    stage.onpointerup=e=>{
      if(this.drag?.id!==e.pointerId)return
      if(!this.drag.moved&&!this.busy){
        if(this.tools.hidden)this.hide(false)
        else this.focus(e.clientX,e.clientY)
      }
      this.drag=null
    }
    stage.onlostpointercapture=()=>{this.drag=null}
    stage.addEventListener('wheel',e=>{
      if(e.ctrlKey||!e.deltaY||this.busy)return
      e.preventDefault()
      if(e.timeStamp-(this.last||0)>160)this.scroll=0
      this.last=e.timeStamp
      this.scroll=(this.scroll||0)+(e.deltaMode?e.deltaY*33:e.deltaY)
      if(Math.abs(this.scroll)>=24){this.zoom(-Math.sign(this.scroll));this.scroll=0}
    },{passive:false})
  }
  key(e){
    if(!e)return
    const {j}=this
    const key=e.code
    if(key==='Escape'||key==='KeyX'){
      if(!e.repeat){
        if(this.tools.hidden)this.hide(false)
        else j.back()
      }
      return
    }
    if(key==='Tab'){if(this.tools.hidden)this.hide(false);return}
    if(e.target.matches('select')||key==='Space'&&e.target.matches('button:focus-visible'))return
    const dirs={ArrowUp:[0,-15],ArrowDown:[0,15],ArrowLeft:[-15,0],ArrowRight:[15,0]}
    if(key in dirs){
      if(!e.target.matches('input')&&!this.busy){
        e.preventDefault()
        this.frame(...dirs[key])
      }
      return
    }
    const action={Space:'shutter',KeyO:'album',KeyH:'hide',KeyG:'grid',KeyR:'reset'}[key]
    if(action){
      e.preventDefault()
      if(!e.repeat){
        if(key==='KeyH')this.hide(!this.tools.hidden)
        else $('photo-'+action).click()
      }
      return
    }
    if(this.busy||e.repeat)return
    if(key==='Equal'||key==='NumpadAdd')this.zoom(1)
    if(key==='Minus'||key==='NumpadSubtract')this.zoom(-1)
    if(key==='KeyT'){
      j.photos.command('stock')
      this.value.stock=j.photos.lens.stock
      this.apply()
    }
    if(key==='KeyQ'&&j.view.fp){
      this.value.aperture=this.value.aperture?0:stops.indexOf(2)
      if(!this.value.aperture)this.value.focus=0
      this.apply()
    }
  }
}
