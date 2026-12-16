import {playCall,sampleRate} from './calls.js'
import {breathAt,mouth,place} from '../world/sounding.js'
import {TAU,random,clamp} from '../world/build.js'

// A short pressure release, followed by the much slower intake of air.
// Filtered turbulence supplies both sounds. Vary the centre frequency
// independently while the rush of air decays.
export function exhale(young){
  const rng=random(young?44186:58189)
  const length=young?1.45:2.04
  const raw=new Float32Array(Math.ceil(sampleRate*length))
  let close=0,wide=0,low=0,drift=0,bass=0,phase=0
  for(let i=0;i<raw.length;i++){
    const t=i/raw.length*2.04
    const impulse=(1-Math.exp(-87*t))*Math.exp(-2.91*t)
    const inhale=Math.sin(Math.PI*clamp((t-.539)/1.434))**1.54
    const x=rng(-1,1)
    const power=impulse+.263*inhale
    const pitch=(young?1.41:1)*(.31+.19*impulse+.279*inhale)
    wide+=pitch*(x-wide)
    close+=(wide-close)*(.043+.136*power)
    low+=(close-low)*.052
    bass+=(low-bass)*.017
    drift+=(x-drift)*.0038
    phase+=TAU/sampleRate*(young?127:73)*(.866+.34*impulse+drift)
    const knock=Math.sin(phase)*Math.exp(-10.2*t)*.41
    const value=1.23*(wide-close)+3.72*(close-low)+7.3*(low-bass)+knock
    raw[i]=Math.tanh(value*power*(.951+1.42*drift))*clamp((2.04-t)*16)
  }
  return raw
}

const tip=[-7.841,0,0]
// Release ages are in seconds on the same clock that moves the skeleton.
export const releases=[
  [1.71,0,'wave0',.47,.782],[breathAt[0],0,'air',.767,1],
  [3.61,1,'splash1',.455,.647],[breathAt[1],1,'air',.638,1],
  [5.71,0,1,.342,.879],[7.096,1,3,.197,.968],
  [8.436,0,2,.184,.86],[9.717,0,'wave1',.713,.972],
  [10.167,0,'splash0',.427,.45],[10.743,1,'splash1',.476,.629],
  [11.427,0,1,.171,.729],[12.47,0,'wave0',.609,.818],
  [13.001,1,3,.112,.849],[13.141,1,'splash0',.576,.723]
]

export class Offshore {
  constructor(audio){
    this.audio=audio
    this.running=new Set()
    this.clips=[]
  }
  stop(){
    for(const source of this.running)source.stop()
    this.running.clear()
    this.last=null
  }
  air(id,level,pan){
    const {ctx,bus}=this.audio
    if(!this.clips[id]){
      const data=this.audio.samples?.air[id]??exhale(id)
      if(this.audio.samples)this.audio.samples.air[id]=null
      const clip=this.clips[id]=ctx.createBuffer(1,data.length,sampleRate)
      clip.copyToChannel(data,0)
    }
    const out=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner()
    p.pan.value=clamp(pan,-1,1)
    g.gain.value=level
    out.buffer=this.clips[id]
    out.connect(g).connect(p).connect(bus)
    out.start()
    return out
  }
  update(view,muted){
    const {audio}=this
    if(!audio.ctx||!audio.bus)return
    if(muted){if(this.last!=null||this.running.size)this.stop();return}
    const group=view.pod
    if(!group){this.last=null;return}
    const age=group[0].clock
    const before=this.last==null||age<this.last?age-.11:this.last
    this.last=age
    for(const [t,id,sound,gain,speed] of releases){
      if(t<=before||t>age||age-t>.18)continue
      const point=place(group[id],t<9?mouth:tip)
      const {position:p,rotation:r}=view.camera
      const [distance,pan]=audio.locate(point,[p.x,p.y,p.z,r.y])
      const level=gain*clamp((98-distance)/51)/Math.sqrt(1+(distance/19)**2)
      if(level<.006)continue
      const src=sound==='air'?this.air(id,level,pan):typeof sound==='number'?
        playCall(audio,sound,level,pan,speed,true):audio.fx(sound,level,speed,pan)
      if(!src)continue
      this.running.add(src)
      src.onended=()=>this.running.delete(src)
    }
  }
}
