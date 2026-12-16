import {Vector3} from 'three'
import {clamp,plus,rot} from '../world/build.js'
import {jack,topY,dialAt} from '../world/benches.js'
import {counterfoil} from './claim-checks.js'
import {decisions,guidance,stamp} from './returns.js'

const $=id=>document.getElementById(id)
function print(node,message){
  if(node.textContent!==message)node.textContent=message
}
function location(p,yaw,local,camera){
  const v=new Vector3(...plus(p,rot(local,yaw))).project(camera)
  return [innerWidth*(.5+.5*v.x),innerHeight*(.5-.5*v.y)]
}

// The moving parts are genuine meshes. Select a socket, or one of the
// numbered positions around the dial, using its projected position.
export function selectSite(j,x,y){
  const id=j.frame.panel.id
  if(id!==1&&id!==15)return -1
  const {p,yaw}=j.world.benches[id],camera=j.view.camera
  const project=local=>location(p,yaw,local,camera)
  if(id===15){
    const [a,lo]=project([jack(0),topY,.052]),[b,hi]=project([jack(7),.246,.052])
    const pitch=(b-a)/7,choice=Math.round((x-a)/pitch)
    if(choice<0||choice>7||y<hi-pitch*.543||y>lo+pitch*.62)return -1
    return choice
  }
  const [a,b]=project([dialAt[0],dialAt[1],.019])
  const r=project([dialAt[0]+.105,dialAt[1],.019])[0]-a
  const d=Math.hypot(x-a,y-b)
  if(d>r*1.24||d<r*.27)return -1
  return clamp(Math.round(Math.atan2(x-a,b-y)/.9+2.5),0,5)
}

export class NightShift {
  constructor(journey){
    this.j=journey
    this.el=$('shift')
    this.hud=$('hud')
    this.s=journey.input.switches
    this.status=$('detent')
    this.desc=$('observations')
    this.detail=$('describe')
    this.confirm=this.el.querySelector('[data-shift=use]')
    this.more=this.el.querySelector('[data-shift=other]')
    this.stage=$('worktop')
    this.book=$('declaration')
    this.decisions=Array.from(this.book.querySelectorAll('button'))
    // Staining the ticket reads the canvas back. Do this once while the
    // game loads, before the first visit can interrupt a rendered frame.
    counterfoil($('counterfoil'))
    this.bind()
    this.reset()
  }
  reset(){
    this.j.input.panel(0)
    this.hud.classList.remove('inspecting')
    this.el.hidden=true
    this.drag=null
    this.extra=false
    this.last=null
  }
  toggle(){
    this.extra=!this.extra
    this.j.audio.rustle()
  }
  select(k,insert=false){
    const s=this.j.frame.panel
    if(k<0||k>=s.size)return
    if(k!==s.choice)this.s.send(k-s.choice)
    if(insert)this.s.send('use')
  }
  bind(){
    const live=()=>this.j.mode==='play'&&this.s.id>0
    for(const btn of this.el.querySelectorAll('[data-shift]')){
      btn.addEventListener('click',()=>{
        if(!live())return
        if(btn.dataset.shift==='detail')this.toggle()
        else this.s.send(btn.dataset.shift)
      })
    }
    for(const btn of this.el.querySelectorAll('[data-step]')){
      const n=+btn.dataset.step
      btn.addEventListener('pointerdown',e=>{
        if(!live()||e.button!==0)return
        e.preventDefault()
        btn.setPointerCapture(e.pointerId)
        this.s.press(n)
      })
      btn.addEventListener('lostpointercapture',()=>this.s.release(n))
      btn.addEventListener('click',e=>{if(live()&&!e.detail)this.s.send(n)})
    }
    this.decisions.forEach((btn,k)=>{
      print(btn,decisions[k].title)
      btn.onclick=()=>{
        if(!live())return
        const s=this.j.frame.panel
        if(k===s.choice&&s.latch)return
        this.select(k,true)
      }
    })
    addEventListener('keydown',e=>{
      if(!live()||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
      if(e.code==='KeyH'&&this.s.id!==26)this.toggle()
      if(this.s.id!==15&&this.s.id!==1)return
      if(/^(Digit|Numpad)[1-8]$/.test(e.code))this.select(+e.code.at(-1)-1)
    })
    const worktop=this.stage
    worktop.addEventListener('pointerdown',e=>{
      if(!live()||e.button!==0||this.drag)return
      worktop.setPointerCapture(e.pointerId)
      this.drag={id:e.pointerId,x:e.clientX,moved:false}
    })
    worktop.addEventListener('pointermove',e=>{
      const d=this.drag
      if(!live()||e.pointerId!==d?.id)return
      const dist=e.clientX-d.x
      if(Math.abs(dist)<clamp(innerWidth*.086,38,84))return
      this.s.send(Math.sign(dist))
      d.x=e.clientX
      d.moved=true
    })
    worktop.addEventListener('pointerup',e=>{
      if(!live()||e.pointerId!==this.drag?.id)return
      if(!this.drag.moved){
        const k=selectSite(this.j,e.clientX,e.clientY)
        this.select(k,this.s.id===15)
      }
      this.drag=null
    })
    worktop.addEventListener('lostpointercapture',e=>{
      if(e.pointerId===this.drag?.id)this.drag=null
    })
    worktop.addEventListener('contextmenu',e=>e.preventDefault())
  }

  open(id){
    const {photos,optics,input,audio,view,hud}=this.j
    photos.close()
    optics.reset()
    this.j.receiverShot=null
    input.panel(id)
    audio.stopVoice()
    this.j.call=null
    audio.fx('switch',.531,.736)
    hud.taskTime=hud.guideTime=hud.helpTime=hud.messageTime=0
    view.temporal.stable=0
    this.extra=false
    this.el.dataset.site=id
    this.el.hidden=false
    this.hud.classList.add('inspecting')
    this.book.hidden=id!==26
    this.detail.hidden=id===26
    $('claim-copy').hidden=id!==27
    this.last=null
  }
  close(){
    const {view,optics,openField,audio}=this.j
    audio.fx('switch',.371,.843)
    if(this.el.contains(document.activeElement))document.activeElement.blur()
    this.reset()
    view.temporal.stable=0
    optics.projection(openField)
  }
  sound(s,old){
    const a=this.j.audio
    if(!old||!a.ctx)return
    if(s.id===27&&!old.still&&s.still){
      a.fx('metal4',.228,.713)
      a.fx('switch',.336,.631,0,.074)
    }
    if(s.moves===old.moves&&s.latch===old.latch)return
    if(s.accepted){
      a.fx('switch',.677,.621)
      if(s.id!==26){
        a.ping(293.7,.032,.827,.123)
        a.ping(436.1,.028,1.13,.387)
      }
    }else if(s.error){
      a.fx('switch',.467,.445)
      a.ping(81.15,.117,.31,.021)
      a.ping(128.18,.076,.427,.082)
    }else if(s.id===26)a.rustle()
    else if(s.id===15){
      const pan=clamp((s.choice-3.5)*.163,-1,1)
      if(s.attached!==old.attached){
        a.fx('metal0',.238,.818,pan)
        a.fx('switch',.521,s.attached>old.attached?.637:1.027,pan,.083)
      }else a.fx('switch',.196,1.538,pan)
    }else if(s.id===27){
      if(s.roll!==old.roll||old.still)a.fx('switch',.471,.718)
    }else if(s.id===1){
      a.fx('switch',.439,1.093)
      a.rustle(.034)
    }else if(!s.roll||!old.roll)a.fx('metal'+s.choice%6,.162,1.417)
  }
  page(s){
    const entry=decisions[s.choice]
    print(this.book.querySelector('.statement'),entry.record)
    print(this.book.querySelector('.consequence'),entry.effect)
    this.decisions.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(s.choice===i))
      button.hidden=i>=s.size
    })
    const extra=$('unclaimed')
    extra.hidden=s.size===3
    if(!extra.hidden){
      const b=this.j.frame[12]
      const received=[0,2,3].filter(i=>b&(1<<i)).length
      print(extra,'Sealed entry   /   '+received+' of 3 intercepts')
    }
  }
  refresh(s){
    const reel=this.j.view.reelStatus
    const key=[s.id,s.choice,s.moves,s.latch,s.still,s.roll,!!s.error,!!s.accepted,this.extra,reel].join('/')
    if(key===this.last)return
    this.last=key
    const d=guidance(s,this.extra,reel)
    print($('equipment'),d.title)
    print($('request'),d.task)
    print(this.confirm.querySelector('span'),d.use)
    print(this.more.querySelector('span'),d.alternate)
    this.more.hidden=!d.alternate
    this.more.disabled=s.id===15&&!s.attached
    this.confirm.disabled=s.id===27&&!s.roll&&!s.still
    this.el.classList.toggle('accepted',!!s.accepted)
    this.el.classList.toggle('rejected',!!s.error)
    print(this.status,d.status)
    this.status.hidden=!d.status
    this.desc.hidden=!this.extra
    this.detail.setAttribute('aria-pressed',String(this.extra))
    print(this.detail.querySelector('span'),this.extra?'Hide detail':'Describe')
    if(this.extra)print(this.desc,s.id===27?'Your half — '+stamp+'   '+d.caption:d.caption)
    if(s.id===26)this.page(s)
  }
  update(before){
    const s=this.j.frame.panel
    if(s.id!==this.s.id){
      if(!s.id)this.close()
      else this.open(s.id)
    }
    if(!s.id)return
    this.sound(s,before.panel.id===s.id?before.panel:null)
    this.refresh(s)
  }
}
