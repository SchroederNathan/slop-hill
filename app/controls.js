import {clamp} from '../world/build.js'

const motions=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','KeyC',
  'ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
const actions={Space:'jump',KeyE:'use',KeyF:'torch',KeyG:'gi',KeyR:'compass',KeyV:'glasses',Equal:'closer',Minus:'wider',NumpadAdd:'closer',NumpadSubtract:'wider',
  KeyP:'camera',KeyO:'album',KeyQ:'aperture',KeyT:'stock',KeyM:'map',Tab:'map',Escape:'pause'}
const pitches={KeyA:1,KeyS:2,KeyD:3,Digit1:1,Digit2:2,Digit3:3,
  Numpad1:1,Numpad2:2,Numpad3:3,KeyR:4,KeyE:0,Escape:0}
const bits={jump:2,use:4,torch:8,cancel:32}
const $=s=>document.querySelector(s)

// Aggregate impulses until a tick consumes them. A key on a 144 Hz display
// must survive a frame with no simulation step, and affect just one at 30 Hz.
export class Controls {
  constructor(playing,dispatch,settings,mobile){
    this.playing=playing
    this.settings=settings
    this.touch=mobile
    this.keys=new Set()
    this.view=$('#view')
    this.pad=$('#pad')
    this.nub=$('#pad i')
    this.radio=$('#radio')
    this.clear()
    const action=name=>{
      if(this.tuning&&['use','pause','cancel'].includes(name)){this.pulse('cancel');return}
      if(this.tuning)return
      if(this.photoPower&&(name==='use'||name==='jump'))dispatch('shutter')
      else if(bits[name])this.pulse(name)
      else dispatch(name)
    }
    addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return
      if(!playing()){
        if(!e.repeat)dispatch(e.code)
        return
      }
      if(this.atTape){
        if(e.code in pitches){
          e.preventDefault()
          if(!e.repeat)this.strike(pitches[e.code])
        }
        return
      }
      if(!(e.code in actions)&&!motions.includes(e.code))return
      e.preventDefault()
      if(e.repeat)return
      if(e.code in actions)action(actions[e.code])
      else{
        this.keys.add(e.code)
        // Short taps still advance exactly one notch between fixed ticks.
        if(this.tuning){
          if(e.code==='KeyA'||e.code==='ArrowLeft')this.nudge(-1)
          if(e.code==='KeyD'||e.code==='ArrowRight')this.nudge(1)
        }
      }
    })
    addEventListener('keyup',e=>this.keys.delete(e.code))
    addEventListener('blur',()=>{if(playing())dispatch('pause')})
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing())dispatch('pause')})
    document.addEventListener('pointerlockchange',()=>{
      if(document.pointerLockElement===this.view){
        this.locked=true
        if(this.atTape)this.locked=false
        if(!playing()||this.atTape)this.release()
      }else if(this.locked){
        this.locked=false
        if(playing())action('pause')
      }
    })
    document.addEventListener('mousemove',e=>{
      if(this.locked&&playing())this.drag(e.movementX,e.movementY,false)
    })
    this.view.addEventListener('contextmenu',e=>e.preventDefault())
    this.view.addEventListener('mousedown',e=>{
      if(this.photoPower&&this.locked&&e.button===0&&playing())action('shutter')
      if(e.button===2&&playing()&&!this.tuning){e.preventDefault();dispatch('raise')}
    })
    addEventListener('mouseup',e=>{
      if(e.button===2&&playing())dispatch('lower')
    })
    const dragStart=e=>{
      if(!playing()||this.locked||this.finger||e.button!==0)return
      if(e.pointerType==='touch')this.mobile(true)
      e.currentTarget.setPointerCapture(e.pointerId)
      this.finger={id:e.pointerId,x:e.clientX,y:e.clientY,len:0}
    }
    const drag=e=>{
      const f=this.finger
      if(!playing()||this.locked||f?.id!==e.pointerId)return
      const dx=e.clientX-f.x,dy=e.clientY-f.y
      f.len+=Math.hypot(dx,dy)
      this.drag(dx,dy,e.pointerType!=='mouse')
      f.x=e.clientX;f.y=e.clientY
    }
    for(const target of [this.view,$('#dial'),$('#wave'),$('#freq')]){
      target.addEventListener('pointerdown',dragStart)
      target.addEventListener('pointermove',drag)
      target.addEventListener('pointerup',e=>{
        if(this.finger?.id!==e.pointerId)return
        if(this.finger.len<4&&!this.touch&&!this.tuning){
          if(this.photoPower)action('shutter')
          this.capture()
        }
        this.finger=null
      })
      target.addEventListener('lostpointercapture',e=>{if(this.finger?.id===e.pointerId)this.finger=null})
    }
    this.pad.addEventListener('pointerdown',e=>{
      if(!playing()||this.stick!=null)return
      this.pad.setPointerCapture(e.pointerId)
      this.stick=e.pointerId
      this.moveStick(e)
    })
    this.pad.addEventListener('pointermove',e=>{if(this.stick===e.pointerId)this.moveStick(e)})
    this.pad.addEventListener('lostpointercapture',e=>{if(this.stick===e.pointerId)this.releaseStick()})
    for(const btn of document.querySelectorAll('[data-action]')){
      btn.addEventListener('pointerdown',e=>{
        if(playing()){e.preventDefault();action(btn.dataset.action)}
      })
    }
    $('#hint').addEventListener('pointerdown',()=>{if(this.touch&&playing())action('use')})
    $('#leave-radio').onclick=()=>action('cancel')
    for(const btn of this.radio.querySelectorAll('[data-tune]')){
      btn.addEventListener('pointerdown',e=>{
        if(!playing())return
        e.preventDefault()
        btn.setPointerCapture(e.pointerId)
        this.held=Number(btn.dataset.tune)
        this.nudge(this.held)
      })
      btn.addEventListener('lostpointercapture',()=>{this.held=0})
    }
    addEventListener('wheel',e=>{
      if(!playing()||!e.deltaY||e.ctrlKey)return
      e.preventDefault()
      if(this.atTape)return
      if(this.tuning)this.dial-=Math.sign(e.deltaY)
      else{
        // Accumulate a trackpad gesture, but take one step per wheel notch.
        if(e.timeStamp-(this.wheeled||0)>166)this.scroll=0
        this.wheeled=e.timeStamp
        this.scroll+=e.deltaMode?e.deltaY*33:e.deltaY
        if(Math.abs(this.scroll)>=24){
          action(this.scroll<0?'closer':'wider')
          this.scroll=0
        }
      }
    },{passive:false})
    for(const key of document.querySelectorAll('[data-call]')){
      const pitch=Number(key.dataset.call)
      key.addEventListener('pointerdown',e=>{
        if(!this.atTape||!playing()||e.button!==0||key.disabled)return
        e.preventDefault()
        this.strike(pitch)
      })
      key.addEventListener('click',e=>{
        if(e.detail===0&&this.atTape&&playing())this.strike(pitch)
      })
    }
    this.mobile(mobile)
  }
  strike(key){
    if(key===0)this.pulse('cancel')
    else if(this.queue.length<5)this.queue.push(key)
  }
  nudge(dir){
    this.dial+=dir
    this.lastDir=dir
    this.repeat=1
  }
  drag(dx,dy,touch){
    if(this.atTape)return
    if(this.tuning){this.dial+=dx/(touch?4.7:6.9);return}
    const rate=this.settings.sensitivity*.01/(this.zoom||1)*(touch?2.76/Math.min(innerWidth,innerHeight):.00226)
    this.turn-=dx*rate
    this.tilt-=dy*rate
  }
  pulse(name){this.buttons|=bits[name]}
  moveStick(e){
    const rect=this.pad.getBoundingClientRect(),r=rect.width*.5
    let x=(e.clientX-rect.left-r)/r,y=(e.clientY-rect.top-r)/r
    const d=Math.hypot(x,y),scale=clamp((d-.11)/.61)/(d||1)
    this.right=x*scale
    this.forward=-y*scale
    this.run=d>.91
    const travel=r*.66
    this.nub.style.transform=`translate(${this.right*travel}px,${-this.forward*travel}px)`
  }
  releaseStick(){
    this.stick=null
    this.right=this.forward=0
    this.run=false
    this.nub.style.transform=''
  }
  mobile(touch){
    this.touch=touch
    document.documentElement.classList.toggle('touch',touch)
    $('#controls').hidden=!touch||this.tuning
  }
  capture(){
    if(this.atTape||this.touch||!this.view.requestPointerLock||this.locked)return
    // Some embeds and browsers disallow cursor capture. Drag and arrow look
    // remain available with no change to the in-game pause state.
    try{this.view.requestPointerLock()?.catch(()=>{})}catch{}
  }
  release(){
    if(document.pointerLockElement===this.view)document.exitPointerLock()
  }
  clear(){
    this.queue=[]
    this.follow=null
    this.releaseStick()
    this.keys.clear()
    this.scroll=this.turn=this.tilt=this.dial=this.buttons=this.held=0
    this.finger=null
    this.repeat=0
    this.lastDir=0
  }
  tune(active,tape=false){
    if(this.tuning===active&&this.atTape===tape)return
    const wasTape=this.atTape
    this.tuning=active
    this.atTape=tape
    this.clear()
    this.mobile(this.touch)
    if(tape){
      this.relock=this.locked
      this.locked=false
      this.release()
    }else if(wasTape&&this.relock&&this.playing())this.capture()
  }
  drive(sim){
    if(this.atTape){
      const key=this.queue.shift()||0
      sim.drive(0,0,0,0,this.buttons|(key?128:0),key)
      this.buttons=0
      return
    }
    if(this.follow){
      if(this.turn||this.tilt||this.buttons||this.forward||this.right||this.keys.size)this.follow=null
      const delta=this.follow?.()
      if(delta)[this.turn,this.tilt]=delta
      else this.follow=null
    }
    const down=k=>+this.keys.has(k)
    const right=down('KeyD')-down('KeyA'),h=down('ArrowRight')-down('ArrowLeft')
    if(this.tuning){
      const dir=this.held||h||right
      if(dir!==this.lastDir)this.repeat=0
      this.lastDir=dir
      if(dir){
        const n=this.repeat++
        if(n===0||n>=13&&(n>=39||n%3===1))this.dial+=dir
      }
    }
    const delta=Math.trunc(this.dial)
    const buttons=this.buttons|+(this.run||down('ShiftLeft')||down('ShiftRight'))|(down('KeyC')*16)
    const zoom=this.zoom||1
    sim.drive(this.right+right,this.forward+down('KeyW')-down('KeyS'),
      this.turn-h*.036/zoom,this.tilt+(down('ArrowUp')-down('ArrowDown'))*.028/zoom,buttons,delta)
    this.dial-=delta
    this.turn=this.tilt=this.buttons=0
  }
}
