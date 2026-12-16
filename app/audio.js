import {roomResponse} from './response.js'
import {playCall} from './calls.js'
import {detents} from './detents.js'
import {hydrophone} from './hydrophone.js'
import clips from './sounds.js'
import {engineTone,radial,rate} from './radial.js'
import {telephone} from '../world/exchange.js'
import {ringing} from './deliveries.js'
import {effects,ringPower} from './mail-sounds.js'
import voices from '../world/voices.js'
import {strikes} from './bell.js'
import {clamp,random} from '../world/build.js'

const volume=(gain,to,at,fade=.12)=>gain.setTargetAtTime(to,at,fade)
function filter(context,to,frequency,type='lowpass'){
  const f=context.createBiquadFilter()
  f.type=type
  f.frequency.value=frequency
  f.connect(to)
  return f
}
function gain(context,to,level=0){
  const g=context.createGain()
  g.gain.value=level
  g.connect(to)
  return g
}
function pan(context,to,p=0){
  const node=context.createStereoPanner()
  node.pan.value=p
  node.connect(to)
  return node
}
function roomTail(ctx,master,tails){
  const reverb=ctx.createConvolver(),rate=ctx.sampleRate
  const channels=tails?.[rate]??roomResponse(rate)
  const buffer=ctx.createBuffer(2,channels[0].length,rate)
  for(const [i,d] of channels.entries())buffer.copyToChannel(d,i)
  reverb.buffer=buffer
  reverb.connect(gain(ctx,master,.316))
  return reverb
}

export class QuayAudio {
  constructor(world){
    this.world=world
    this.rng=random(6132)
    this.buffers={}
    this.loops={}
    this.step=0
    this.eventAt=6.96
    this.thunderAt=Infinity
    this.radioId=-1
    this.loading=new Map()
    this.available=true
  }
  start(value){
    this.set(value)
    this.pause(false)
    if(!this.opening)this.ready=this.connect()
  }
  async connect(){
    this.opening=true
    try{
      if(!this.ctx){
        // Some browsers open the system audio device synchronously in
        // the constructor. Start its clock on the gesture, then await
        // the default output without blocking the first walking frames.
        let ctx
        if(typeof AudioContext.prototype.setSinkId==='function'){
          try{
            ctx=new AudioContext({sinkId:{type:'none'}})
            if(ctx.sinkId?.type==='none'){
              ctx.resume().catch(()=>{})
              await ctx.setSinkId('')
            }
          }catch{
            ctx?.close().catch(()=>{})
            ctx=null
          }
        }
        ctx??=new AudioContext()
        this.ctx=ctx
        // A device change can finish by resuming a clock that was
        // already suspended when the routing promise resolved.
        ctx.addEventListener('statechange',()=>{
          if(this.paused&&ctx.state==='running')ctx.suspend().catch(()=>{})
        })
        const limiter=ctx.createDynamicsCompressor()
        limiter.threshold.value=-10
        limiter.knee.value=12
        limiter.ratio.value=7
        limiter.connect(ctx.destination)
        this.master=gain(ctx,limiter,0)
        this.tail=roomTail(ctx,this.master,this.samples?.tails)
        this.mail=effects(ctx,this.samples?.mail)
        this.water=hydrophone(ctx,this.master,this.samples?.water)
        if(this.samples)this.samples.mail=this.samples.water=this.samples.tails=null
        this.bus=gain(ctx,this.water.input,1)
        this.water.input.connect(this.tail)
        this.air=filter(ctx,this.bus,8300)
        // The wind, rain and fire loops arrive asynchronously. Keep
        // both filter channels alive as individual voices come and go.
        this.air.channelCountMode='explicit'
        this.motor=this.oscillator(58,this.bus)
        this.gears=[49,99.7,203].map(n=>this.oscillator(n,this.bus))
        this.notch=detents(ctx,this.master)
        this.tone=this.oscillator(178,this.master)
        this.carrier=this.oscillator(620,this.master)
        this.score=[40.887,41.398,61.327,81.97,122.82,205.74].map(x=>this.oscillator(x,this.bus))
        this.set(this.level)
        this.pause(this.paused)
        this.available=true
      }
      // Request the opening call first. Its playback never waits on the
      // larger foley bank or on dialogue from the other end of town.
      const assets=['call9','sounds','foley','wind','rain','fire','static','reel','matinee',
        ...voices.map((_,i)=>'call'+i).filter(name=>name!=='call9')]
      return Promise.all(assets.map(name=>this.request(name)))
    }catch{this.available=false}
    finally{this.opening=false}
  }
  request(name){
    if(!this.ctx||!this.bus||this.buffers[name])return
    if(this.loading.has(name))return this.loading.get(name)
    const load=this.decode(name).finally(()=>this.loading.delete(name))
    this.loading.set(name,load)
    return load
  }
  async decode(name){
    const ctx=this.ctx
    for(let i=0;i<3;i++){
      const controller=new AbortController()
      const timer=setTimeout(()=>controller.abort(),12000)
      try{
        const response=await fetch('/audio/'+name+'.mp3',{
          signal:controller.signal,cache:i?'reload':'default'
        })
        if(!response.ok)throw Error('asset '+name)
        const buf=await ctx.decodeAudioData(await response.arrayBuffer())
        const call=name.startsWith('call')&&voices[+name.slice(4)]
        if(call&&Math.abs(call.duration-buf.duration)>.121)throw Error('Short call')
        this.buffers[name]=buf
        if(['wind','fire','static','rain','reel'].includes(name)){
          const curve=pan(ctx,name==='static'?this.master:this.air)
          const level=gain(ctx,curve)
          const source=ctx.createBufferSource()
          source.buffer=buf
          source.loop=true
          source.connect(level)
          source.start()
          this.loops[name]={source,volume:level.gain,pan:curve.pan}
        }
        return
      }catch{
        if(i<2)await new Promise(done=>setTimeout(done,192*(i+1)))
      }finally{clearTimeout(timer)}
    }
  }
  set(v){
    this.level=v
    if(this.master)volume(this.master.gain,clamp(v)*.89,this.ctx.currentTime,.064)
  }
  pause(on){
    this.paused=on
    if(!this.ctx)return
    const p=on?this.ctx.suspend():this.ctx.resume()
    p.catch(()=>{})
  }
  oscillator(freq,to){
    const ctx=this.ctx,osc=ctx.createOscillator()
    osc.frequency.value=freq
    const out=gain(ctx,to,0)
    osc.connect(out)
    osc.start()
    return {pitch:osc.frequency,volume:out.gain}
  }
  ping(hz=654,level=.061,duration=.184,delay=0,detune=1){
    if(!this.ctx||!this.master)return
    const t=this.ctx.currentTime+delay
    const osc=this.ctx.createOscillator(),o=gain(this.ctx,this.bus)
    osc.connect(o)
    osc.frequency.setValueAtTime(hz,t)
    osc.frequency.exponentialRampToValueAtTime(hz*detune,t+duration)
    o.gain.setValueAtTime(0,t)
    o.gain.linearRampToValueAtTime(level,t+.009)
    o.gain.exponentialRampToValueAtTime(.00001,t+duration)
    osc.start(t)
    osc.stop(t+duration+.05)
  }
  callNote(key,source){
    playCall(this,key,source?.286:.228,(key-2)*.092,source?1:1.037)
  }
  bell(){
    // The hum, prime, minor third, quint and nominal have slightly split
    // partials. Faster-decaying upper modes give each strike its edge.
    this.fx('creak',.376,.937)
    for(const [k,delay] of strikes.entries()){
      const weight=[1,.53,.247,.091][k]
      this.fx('metal2',weight*.25,.632,k%2?.47:-.47,delay)
      for(const [ratio,amount,duration] of [
        [.497,.121,13.6],[.501,.079,12.8],[1,.143,9.5],[1.007,.071,10.2],
        [1.192,.143,8.21],[1.499,.072,6.6],[2.008,.119,5.77],[2.537,.056,4.43],
        [2.98,.043,3.35],[3.19,.081,2.97],[4.113,.037,1.45],[5.38,.046,.86],
      ])this.ping(296.72*ratio,amount*weight,duration,delay,.9997)
    }
  }
  fx(name,amount=1,rate=1,panning=0,delay=0){
    const buf=this.buffers.sounds,ctx=this.ctx
    if(!buf||!clips[name])return
    const [offset,length]=clips[name],src=ctx.createBufferSource()
    src.buffer=buf
    src.playbackRate.value=rate
    const out=gain(ctx,pan(ctx,this.bus,clamp(panning,-1,1)),amount)
    src.connect(out)
    src.start(ctx.currentTime+delay,offset,length)
    return src
  }
  oneShot(name,level,delay=0,balance=0){
    if(!this.mail)return
    const src=this.ctx.createBufferSource()
    src.buffer=this.mail[name]
    src.connect(gain(this.ctx,pan(this.ctx,this.bus,balance),level))
    src.start(this.ctx.currentTime+delay)
  }
  knock(){this.oneShot('knocks',.587)}
  rustle(delay=0){this.oneShot('paper',.394,delay)}
  depart(){
    this.fx('switch',.63,1.15)
    this.fx('creak',.403,1.278,0,.53)
    for(let j=0;j<13;j++){
      const u=j/12,at=.54+Math.acos(1-2*u)*1.277
      this.fx('metal'+j%6,.032+.06*Math.sin(u*Math.PI),1.17+.19*Math.sin(8*u),.07,at)
    }
    this.fx('clang0',.137,1.443,-.107,4.56)
  }
  stopVoice(){
    this.voice?.stop()
    this.voice=null
  }
  speak(n,offset=0){
    this.stopVoice()
    const buf=this.buffers['call'+n]
    if(!buf||offset>=buf.duration)return
    const a=this.ctx.createBufferSource()
    a.buffer=buf
    a.connect(gain(this.ctx,this.master,1.14))
    this.voice=a
    this.voiceAt=this.ctx.currentTime-offset
    a.start(0,offset)
  }
  follow(call,age){
    const ctx=this.ctx
    if(!ctx||ctx.state!=='running'){
      if(this.voice)this.stopVoice()
      if(age>=.3)call.fallback=true
      return age
    }
    if(!this.voice){
      this.speak(call.id,age)
      if(!this.voice&&age>=.3)call.fallback=true
    }
    // Web Audio keeps playing if a long frame stalls the renderer. Keep
    // the captions and the dial with it. If the device clock froze instead,
    // rejoin at the right syllable after it comes back.
    if(!this.voice)return age
    const transport=ctx.currentTime-this.voiceAt
    if(age>transport+.216)this.speak(call.id,age)
    return Math.max(age,transport)
  }
  locate(p,f){
    const dx=p[0]-f[0],dy=p[1]-f[1],dz=p[2]-f[2]
    const dist=Math.hypot(dx,dy,dz)
    return [dist,(Math.cos(f[3])*dx-Math.sin(f[3])*dz)/Math.max(1,dist)]
  }
  project(f,t,room,level,loop,phase){
    const ctx=this.ctx,now=ctx.currentTime
    const [d,panTo]=this.locate(this.world.cinema.lens,f)
    const inspecting=f.panel?.id===14
    const on=(inspecting||(f[12]&(1<<14)))&&d<27
    const inside=room.name==='cinema'?1:.178
    const volumeAt=on?level*inside*clamp(1-d/24):0
    const run=!inspecting||f.panel.roll
    loop('reel',volumeAt*(run?.421:.039)/(1+.471*d),panTo)
    if(!on){
      if(this.song){
        volume(this.song.level.gain,0,now,.082)
        this.song.src.stop(now+.42)
        this.song=null
      }
      return
    }
    if(!this.song&&this.buffers.matinee){
      const src=ctx.createBufferSource()
      src.buffer=this.buffers.matinee
      src.loop=true
      const stereo=pan(ctx,this.bus)
      const level=gain(ctx,stereo)
      src.connect(level)
      src.start(0,phase%src.buffer.duration)
      this.song={src,level,stereo}
    }
    if(this.song){
      const [distance,where]=this.locate(this.world.cinema.screen,f)
      volume(this.song.level.gain,(run?.407:.286)*volumeAt/(1+.077*distance),now,.19)
      volume(this.song.stereo.pan,where*.56,now,.07)
    }
  }
  airPost(age,f,level){
    const ctx=this.ctx,now=ctx.currentTime
    if(!(age>=0&&age<19.19)){
      if(this.plane){
        volume(this.plane.power,0,now,.037)
        this.plane.src.stop(now+.227)
        this.plane=null
      }
      return
    }
    if(!this.plane){
      if(!this.engineLoop){
        const sample=this.samples?.engine??radial()
        if(this.samples)this.samples.engine=null
        const buf=this.engineLoop=ctx.createBuffer(1,sample.length,rate)
        buf.getChannelData(0).set(sample)
      }
      const src=ctx.createBufferSource()
      src.buffer=this.engineLoop
      src.loop=true
      const stereo=pan(ctx,this.air)
      const out=gain(ctx,stereo)
      const shelf=filter(ctx,out,728)
      src.connect(shelf)
      src.start()
      this.plane={src,power:out.gain,side:stereo.pan,cutoff:shelf.frequency}
    }
    const {balance,pitch,volume:loudness,cutoff}=engineTone(age,f)
    const {src,power,side,cutoff:hz}=this.plane
    volume(src.playbackRate,pitch,now,.027)
    volume(side,balance,now,.037)
    volume(power,loudness*level,now,.046)
    volume(hz,cutoff,now,.041)
  }
  update(f,t,room,weather,voicing,phase=0,flightAge=Infinity,flock=[],water=0){
    if(!this.ctx||!this.air)return
    this.water.update(water)
    const now=this.ctx.currentTime
    const loop=(id,level,p=0)=>{
      if(!this.loops[id])return
      volume(this.loops[id].volume,level,now,id==='static'?.031:.166)
      volume(this.loops[id].pan,clamp(p,-1,1),now,.075)
    }
    const r=this.rng,inside=room.amount,outside=1-inside*.733
    const duck=f[133]?.392:voicing?.436:1
    this.project(f,t,room,duck,loop,phase)
    const ringingNow=ringing(f[12],t)
    if(!this.ringing&&ringingNow){
      const [dist,side]=this.locate(telephone,f)
      if(dist<48)this.oneShot('jangle',ringPower(dist)*.443*outside*duck,0,side*.898)
    }
    this.ringing=ringingNow
    this.airPost(flightAge,f,outside)
    if(flock.length&&t>(this.gullAt||0)){
      const b=flock[0]
      const [d,panTo]=this.locate(b.p,f)
      const gain=duck*(.46+.54*outside)*.383/(1+.062*d)
      this.fx('bird'+Math.floor(r(0,4)),gain,r(.82,1.183),panTo,d/343)
      this.gullAt=t+r(.234,.569)
    }
    const motorSpeed=clamp(Math.min(f[126]-2,46-f[126])/6)
    volume(this.motor.volume,motorSpeed*.039,now,.154)
    volume(this.motor.pitch,39+motorSpeed*18+Math.sin(t*3.5)*.45,now,.151)
    // A tooth passing the pinion generates a short metallic echo. Each
    // revolution travels 24 cabin spacings, even during acceleration.
    const tooth=Math.floor(f[127]*24/Math.PI)
    if(motorSpeed>.089&&this.lastTooth!==tooth){
      this.fx('metal'+tooth%6,.172,r(.474,.578),r(-.38,.38))
      if(tooth%4===3)this.fx('creak',r(.106,.223),r(.583,.931),r(-.3,.3))
    }
    this.lastTooth=tooth
    const [gap,balance]=this.locate(this.world.freight,f)
    const drive=clamp(Math.abs(f[129])/1.53),power=drive*clamp((39-gap)/28)*duck
    for(let i=0;i<this.gears.length;i++){
      const tone=this.gears[i]
      volume(tone.volume,power*(.056/(i+1)),now,.091)
      if(power>0)volume(tone.pitch,(28+28*drive)*(2**i)+i*2.74+.391*Math.cos(f[128]*7),now,.055)
    }
    const roller=Math.floor((f[128]/this.world.circuit)*140)
    if(this.roller!==roller&&power>.03){
      this.fx('metal'+roller%6,.124*power,r(.67,.81),balance*.69)
      if(roller%10===4)this.fx('creak',.119*power,r(.698,.963),-balance*.63)
    }
    this.roller=roller
    const step=Math.floor(f[6])
    if(step!==this.step&&f[10]&&f[5]>.22){
      const amount=(.47+f[5]*.052)*(1-.51*f[9])*duck
      const pan=(step%2?1:-1)*.135
      let material=f[16]>1?'metal':inside>.67?'stone':'sand'
      if(room.name==='bridge'||room.name==='trolley'||f[0]<-117&&f[2]<-131.98)material='stone'
      this.fx(material+Math.floor(r(0,6)),amount,r(.886,1.039),pan)
      if(f[16]<.061&&inside<.24&&r()<.418)
        this.fx('splash'+step%2,.117*amount,r(1.07,1.86),-pan,.017)
      if(material==='metal')this.fx('stone'+step%6,.34*amount,.763,pan,.026)
    }
    this.step=step
    if(f[8]>.252&&!(this.impact>.18))this.fx('stone3',.84*f[8],.583)
    this.impact=f[8]
    volume(this.air.frequency,1300+8300*outside*outside,now,.19)
    loop('wind',(.344+.183*weather+.097*Math.sin(t*.193)+.13*clamp(f[1]/14))*outside*duck,Math.sin(t*.114)*.314)
    loop('rain',(.029+Math.sqrt(weather)*.442)*outside*duck,.36*Math.sin(t*.2))
    let nearest=Infinity,where=0
    for(const fire of this.world.fires){
      const [d,p]=this.locate(fire.p,f)
      if(d<nearest){nearest=d;where=p}
    }
    loop('fire',water?0:clamp(1-nearest/17)*.847/(1+nearest*.238)*outside*duck,where*.936)
    if(this.ctx.currentTime>=this.thunderAt){
      this.fx('thunder',.42*outside,1,r(-.52,.52))
      this.thunderAt=Infinity
    }
    if(t>=this.eventAt){
      const x=r()
      if(f[1]>8||x<.216)this.fx('clang'+Math.floor(r()*3),r(.065,.19)*duck,r(.391,.772),r(-.9,.9))
      else if(x<.57)this.fx('bird'+Math.floor(r()*4),r(.067,.19)*outside*duck,r(.71,.99),r(-.9,.9))
      else this.fx('creak',r(.096,.216)*duck,r(.754,1.19),r(-.85,.85))
      this.eventAt=t+r(7.137,17.469)
    }
    if((water===1||f[2]<-61)&&t>(this.waveAt||0)){
      this.fx('wave'+Math.floor(r()*2),.416*(water===1?.67:clamp((-f[2]-61)/17)),r(.65,1.1),r(-.7,.7))
      this.waveAt=t+r(1.16,2.28)
    }
    this.notch(f[121]?f[122]:0)
    // The hum narrows to a single beat when the tuner locks.
    let level=0,stereo=0
    if(f[121]){
      level=.452*(1-f[123]*.916)
      volume(this.tone.pitch,188+782*(1-f[123]),now,.027)
    }else if(!voicing){
      for(const [id,x,y,z,requires] of this.world.signals){
        if(id===1||id>3||(f[12]&(1<<id))||requires!==0)continue
        const [dist,pan]=this.locate([x,y,z],f)
        const gain=clamp(1-dist/11.15)*.188
        if(gain>level){level=gain;stereo=pan}
      }
    }
    if(f[133]){
      loop('reel',f[133]===3?.16:f[133]===2?.014:.087,.142)
      loop('static',f[133]===3?.138:f[133]===1?.033:0,-.091)
    }else loop('static',level,stereo)
    volume(this.tone.volume,f[121]?.02+f[123]*.042:0,now,.026)
    volume(this.carrier.pitch,f[121]?188:663,now,.062)
    volume(this.carrier.volume,f[121]?.05*f[123]:level*.17*(Math.sin(t*5.47)>.856?1:.02),now,.024)
    for(let i=0;i<this.score.length;i++){
      const swell=.51+.455*Math.sin(t*(.104+i*.037)+i*1.723)
      volume(this.score[i].volume,duck*swell*(i<3?.039:.016)*(f[12]&(1<<26)?.526:1),now,.428)
    }
  }
}
