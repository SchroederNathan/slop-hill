import atlas from './foley.js'
import {clamp,random} from '../world/build.js'

// Captured impacts stay where they landed. Breath, voices and hanging
// metal follow the actor. Hearing updates independently of the view frustum.
function controls(f,source,muffled){
  const x=source.x-f[0],y=source.y-f[16],z=source.z-f[2]
  const d=Math.hypot(x,y,z)
  const inv=1/Math.max(.48,d),c=Math.cos(f[3]),s=Math.sin(f[3])
  const right=clamp((x*c-z*s)*inv,-1,1)
  const rear=Math.max(0,(z*c+x*s)*inv)
  const level=clamp((24-d)*.167)*1.03/(1+.077*d+.032*d*d)
  return {
    pan:.934*right,delay:d/343,
    level:level*(1-.28*rear)*(muffled?.319:1),
    cutoff:muffled?728:Math.max(1350,14700/(1+d*.074+rear*2.813)),
  }
}
function smooth(p,v,t){p.setTargetAtTime(v,t,.037)}
function stop(node,t){
  node.source.stop(t+.136)
  smooth(node.volume,0,t)
}
const actorPos=a=>({x:a.x,y:a.y,z:a.z})
const long=new Set(['Heard','Call','Air','Stir'])
const voices={notice:'Heard',reach:'Call',hurt:'Pain',stir:'Stir',drop:'Pain'}
export class BodySound {
  constructor(j){
    this.j=j
    this.rng=random(6246)
    this.live=[]
    this.hush=new Map()
    this.reset()
  }
  reset(){
    for(const node of this.live)stop(node,this.j.audio.ctx.currentTime)
    this.j.view.fog.breath.reset()
    this.live.length=0
    this.breathe=this.beat=-1
    this.sounds=0
    this.hush.clear()
  }
  hearing(a){
    const {world,frame:f,t}=this.j
    let item=this.hush.get(a.id)
    if(!item){
      item={until:-1,next:t+this.rng(.75,3.81)}
      this.hush.set(a.id,item)
    }
    if(t>item.until){
      const map=world.harbour
      const here=map.nearest([f[0],f[16],f[2]],.787)
      const there=map.nearest([a.x,a.y,a.z],.813)
      item.muffled=!a.seen&&here&&there&&!map.visible(here,there)
      item.until=t+this.rng(.177,.238)
    }
    return item
  }
  play(name,level,rate=1,pan=0,delay=0,a=null,follow=false){
    const {audio,frame:f}=this.j
    const ctx=audio.ctx,buffer=audio.buffers.foley
    if(!ctx||!buffer||!atlas[name]||level<.002)return
    const [offset,length]=atlas[name]
    const src=ctx.createBufferSource()
    src.buffer=buffer
    src.playbackRate.value=rate
    const gain=ctx.createGain(),side=ctx.createStereoPanner()
    src.connect(gain)
    gain.connect(side)
    let filter,control
    if(a){
      filter=ctx.createBiquadFilter()
      filter.channelCountMode='explicit'
      filter.type='lowpass'
      filter.Q.value=-1.2
      side.connect(filter)
      filter.connect(audio.bus)
      control=controls(f,a,this.hearing(a).muffled)
      filter.frequency.value=Math.min(ctx.sampleRate*.468,control.cutoff)
      delay+=control.delay
    }else side.connect(audio.bus)
    side.pan.value=control?.pan??pan
    gain.gain.value=(control?.level??1)*level
    const when=ctx.currentTime+delay
    src.start(when,offset,length)
    this.live.push({name,source:src,volume:gain.gain,pan:side.pan,low:filter?.frequency,level,
      id:a?.id,point:a&&!follow?actorPos(a):null,until:when+length/rate+.033})
    this.sounds++
  }
  spatial(now,p){
    let i=0
    for(const node of this.live){
      if(node.until<now)continue
      if(node.id){
        const a=p.visitors[node.id-1]
        if(!a?.enabled){stop(node,now);continue}
        const s=controls(this.j.frame,node.point||a,this.hearing(a).muffled)
        smooth(node.volume,node.level*s.level,now)
        smooth(node.pan,s.pan,now)
        smooth(node.low,Math.min(this.j.audio.ctx.sampleRate*.468,s.cutoff),now)
      }
      this.live[i++]=node
    }
    this.live.length=i
  }
  player(p,q,t){
    const r=this.rng
    const choose=()=>Math.floor(r(0,4))
    const soft=()=>r(.933,1.064)
    if(p.swingSerial!==q.swingSerial)this.play('sleeve'+choose(),.302,soft(),-.43*p.hand)
    if(p.strike>.222&&q.strike<=.222)this.play('swing'+choose(),.431+.224*p.weight,soft()-.119*p.weight,-.302*p.hand)
    if((p.guard>0&&!q.guard)||(p.inspect>0&&!q.inspect))
      this.play('sleeve'+choose(),.362,soft()*.843,p.inspect?-.541:0)
    if(p.contactSerial!==q.contactSerial){
      const side=-p.hand*.186
      switch(p.contact){
        case 'wall':this.play('brick'+choose(),.871,.938+r(0,.123),side);break
        case 'down':
        case 'contact':
          this.play('strike'+choose(),.796+.147*p.weight,soft()-.126*p.weight,side)
          if(p.weight>.49)this.play('catch'+choose(),.292,.721,-side,.017)
          break
        case 'graze':this.play('strike'+choose(),.436,1.267,side);break
        case 'spent':this.play('breath1',.52,soft()*.949);this.breathe=t+2.1;break
      }
    }
    if(p.impactSerial!==q.impactSerial){
      if(p.impactType===3){
        this.play('hurt'+choose(),.846,soft(),-.421*p.side)
        this.play('gasp'+Math.floor(r(0,3)),.406,soft()*(p.health>0?1:.727),0,.034)
      }else{
        this.play('catch'+choose(),.891,soft(),-.33*p.side)
        if(p.impactType===1)this.play('brick'+choose(),.375,.951,.183*p.side,.028)
      }
      if(!p.health)this.play('collapse',.707,.824,0,.594)
    }
    if(p.death)return
    const pressure=Math.max(p.danger*.72,(1-p.health/100)*.83,p.effort*.713)
    if(t>this.beat&&pressure>.29){
      this.beat=t+.91-.472*pressure
      this.play('heart',.31*pressure**1.47,.934+.286*pressure)
    }
    if(t>this.breathe&&(p.effort>.563||p.health<28)){
      this.breathe=t+r(1.926,2.424)-pressure*.513
      this.j.view.fog.breath.emit(this.j.view.cast.members.get(-1),t,.57+.64*pressure)
      this.play('breath'+Math.floor(r(0,3)),.322*pressure,soft()+p.effort*.24)
    }
  }
  creature(a,prev,t){
    const {j,rng:r}=this
    if(!a.awake)return
    const f=j.frame
    const d2=(a.x-f[0])**2+(a.y-f[16])**2+(a.z-f[2])**2
    if(d2>24**2)return
    const actor=j.view.cast.members.get(a.id)
    if(!actor?.active)return
    const item=this.hearing(a)
    const g=actor.motion.stance
    const clerk=a.kind==='Clerk',crab=a.kind==='Creel'
    const shift=clamp(1/a.scale,.874,1.167)
    const voice=(action,volume)=>{
      if(long.has(action))j.view.fog.breath.emit(actor,t,action==='Air'?.68:1)
      this.play(a.kind.toLowerCase()+action,volume,shift*r(.874,1.061),0,0,a,long.has(action))
    }
    if(prev.serial!==a.serial){
      const action=voices[a.notice]
      if(action){
        voice(action,action==='Heard'?.672:action==='Pain'?.557:.45)
        item.next=t+r(4.13,6.37)
      }
      if(a.notice==='drop')this.play('collapse',crab?.528:.87,crab?1.243:clerk?1:.735,0,crab?.249:.443,a)
      if(a.notice==='reach'&&!crab&&!clerk)this.play('hollow',.327,.87,0,.276,a,true)
      if(a.notice==='miss')this.play('swing1',.691,crab?.811:.619,0,0,a)
    }
    if(!prev.still&&a.still)this.play('crawl2',.559,1.267,0,0,a)
    if(a.down>.18||a.still>.55||f.pulse.death>.46)return
    if(g.landed>=0){
      const name=clerk?'boot':crab?'crawl':'tread'
      const weight=clamp(.582+g.speed*.559)
      this.play(name+Math.floor(r(0,4)),.812*weight,r(.901,1.131)*shift,0,0,a)
      if(clerk&&g.landed===0)this.play('drag',.337,.919*shift,0,.064,a,true)
    }
    if(t>item.next){
      item.next=t+r(4.86,8.63)-1.3*a.attention
      if(!a.strike&&!a.hurt)voice('Air',.21+.143*a.attention)
    }
  }
  step(before){
    const {audio,frame:f,t}=this.j
    const p=f.pulse,q=before.pulse
    if(audio.ctx)this.spatial(audio.ctx.currentTime,p)
    this.player(p,q,t)
    for(const a of p.visitors)this.creature(a,q.visitors[a.id-1],t)
  }
}
