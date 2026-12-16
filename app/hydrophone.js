// Sounds heard through the camera. Most of the high frequencies from
// above water are lost. Bubbles in the water itself ring clearly.
import {TAU,random} from '../world/build.js'

export const rate=20000
const seconds=9.41
function stream(data,at,strength,rng){
  const rateFactor=TAU/rate
  for(let n=0;n<47;n++){
    const start=Math.floor(rate*(at+rng(0,.646)**1.5))
    const radius=rng(.00096,.0097)
    // Minnaert resonance at near-surface pressure. After separation the
    // bubble rounds off, producing a small upward chirp as it rings out.
    const omega=Math.sqrt(3*1.4*109000/1025)/radius
    const step=omega/rate
    const amp=rng(.027,.23)*strength
    const fall=Math.exp(-step*rng(.017,.038))
    let a=amp,phase=0
    for(let j=0;j<3500&&a>.0001;j++){
      const t=j/rate
      phase+=step*(1-.083*Math.exp(-t*141))
      data[(start+j)%data.length]+=Math.sin(phase)*a*Math.min(1,t*1772)
      a*=fall
    }
  }
  const start=Math.floor(at*rate)
  let drift=0
  for(let j=0;j<rate*1.61;j++){
    const x=j/rate
    drift+=.018*(rng(-1,1)-drift)
    const pulse=(.2*Math.sin(j*rateFactor*(87-17*x))+.72*drift)
    data[(start+j)%data.length]+=pulse*strength*Math.sin(x*11)*Math.exp(-x*4.16)
  }
}
export function eddies(){
  const r=random(297254)
  const a=new Float32Array(Math.round(seconds*rate))
  let wind=0,low=0,deep=0
  for(let i=0;i<a.length;i++){
    const phase=TAU*i/a.length
    wind+=.141*(r(-1,1)-wind)
    low+=.041*(wind-low)
    deep+=.013*(low-deep)
    const swell=(.59+.27*Math.sin(phase*3)+.14*Math.sin(phase*5))
    const hum=.047*Math.sin(449*phase+.21*Math.sin(phase*19))+.027*Math.sin(669*phase)
    a[i]=swell*(.42*wind+1.37*low+2.026*deep+hum)
  }
  for(const [time,power] of [[.053,.872],[.47,.354],[2.45,.611],[3.571,.194],[6.525,.547],[7.018,.29],[8.889,.371]])
    stream(a,time,power,r)
  // Hide the join in the non-periodic noise.
  const end=a.length-1
  for(let i=0;i<385;i++){
    const fade=.5*(1-i/385)**2,delta=(a[i]-a[end-i])*fade
    a[i]-=delta
    a[end-i]+=delta
  }
  for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i])
  return a
}
export function hydrophone(ctx,to,waterLoop){
  const input=ctx.createBiquadFilter()
  input.channelCountMode='explicit'
  input.frequency.value=ctx.sampleRate*.499
  input.Q.value=-3
  input.connect(to)
  let water=0,sub
  function loop(){
    const signal=waterLoop??eddies()
    waterLoop=null
    const buffer=ctx.createBuffer(1,signal.length,rate)
    buffer.getChannelData(0).set(signal)
    const bed=ctx.createGain()
    bed.gain.value=0
    bed.connect(to)
    for(const side of [-1,1]){
      const voice=ctx.createBufferSource()
      voice.loop=true
      voice.buffer=buffer
      voice.playbackRate.value=side>0?1:.932
      const p=ctx.createStereoPanner()
      p.pan.value=side*.623
      voice.connect(p).connect(bed)
      voice.start(0,side<0?5.073:0)
    }
    return bed.gain
  }
  return {input,
    // The human voice and radio captions must stay clear during an exposure.
    update(level){
      if(level===water)return
      water=level
      const t=ctx.currentTime
      if(!sub&&level)sub=loop()
      const hz=level===2?527:level?3140:ctx.sampleRate*.499
      input.frequency.setTargetAtTime(hz,t,level?.057:.147)
      sub?.setTargetAtTime(level===2?.482:level?.084:0,t,level?.109:.214)
    },
  }
}
