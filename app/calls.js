// Synthesize the pitched sweep and two much quieter, delayed arrivals
// from the walls of the channel. Noise on the tape is separate so the
// same contour can also be heard over open water.
import {TAU,random,clamp} from '../world/build.js'

export const sampleRate=24000
const pitches=[0,118.4,196.1,317.5]
export function call(key,long=false){
  const rng=random(717+key)
  const duration=(long?1.62:.592)+key*(long?.11:.013)
  const n=Math.ceil(duration*sampleRate)
  const signal=new Float32Array(n+Math.ceil(.377*sampleRate))
  const f=pitches[key]
  let phase=0,low=0,flutter=0
  for(let k=0;k<n;k++){
    const t=k/sampleRate,a=t/duration
    const mouth=Math.sin(Math.PI*a)
    low+=(rng(-1,1)-low)*.142
    flutter+=(low-flutter)*.0041
    const drop=.748+.319*mouth+.106*Math.cos(a*4.24)
    const wobble=(.006+.019*a)*Math.sin((5.21+a)*t*TAU)
    const h=f*(drop+wobble+.044*flutter+.051*a)
    phase+=TAU*h/sampleRate
    const rasp=Math.sin(phase*(3.002+.0008*Math.sin(2.133*t)))
    const partial=.363*Math.sin(2*phase+.549)+.207*rasp+.112*Math.sin(phase*4.01)
    const throat=Math.sin(phase)*(.618+.093*Math.sin(phase*.166))
    const g=mouth**.651*(.688+.18*mouth+.067*Math.sin(t*9.44))
    signal[k]=g*(throat+partial*(1.24-.591*a)+.096*low)
  }
  for(let j=signal.length-1;j>=0;j--){
    const a=signal[j]+.229*(signal[j-1643]||0)+.137*(signal[j-3237]||0)+.081*(signal[j-7913]||0)
    signal[j]=Math.tanh(a)*(long?.879:.95)
  }
  return signal
}

const cache=new WeakMap()
export function playCall(audio,key,level,pan=0,rate=1,long=false){
  if(!audio.ctx||!audio.bus||!(level>0))return
  const ctx=audio.ctx
  if(!cache.has(ctx))cache.set(ctx,[])
  const clips=cache.get(ctx),ix=key+(long?3:0)
  if(!clips[ix]){
    const signal=audio.samples?.calls[ix-1]??call(key,long)
    if(audio.samples)audio.samples.calls[ix-1]=null
    const clip=clips[ix]=ctx.createBuffer(1,signal.length,sampleRate)
    clip.copyToChannel(signal,0)
  }
  const player=ctx.createBufferSource()
  const gain=ctx.createGain(),balance=ctx.createStereoPanner()
  balance.pan.value=clamp(pan,-1,1)
  gain.gain.value=level
  player.buffer=clips[ix]
  player.playbackRate.value=rate
  player.connect(gain).connect(balance).connect(audio.bus)
  player.start()
  return player
}
