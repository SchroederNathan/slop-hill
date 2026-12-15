import {clamp,random,TAU} from '../world/build.js'
import {revolutions,heardAt} from '../world/flypast.js'

export const rate=24000
// One periodic recording, with a whole number of two-turn cycles. A
// nine-cylinder radial fires nine times over two revolutions. Propeller
// noise pulses three times per turn and breathes independently of the motor.
export function radial(){
  const rng=random(843715)
  const data=new Float32Array(Math.round(96*rate/revolutions))
  const cycles=TAU/data.length
  const balance=[1,.97,.91,.87,1,.88,.965,.93,.819]
  let medium=0,low=0,high=0
  for(let i=0;i<data.length;i++){
    const a=i*cycles
    const phase=96*a+.063*Math.sin(4*a)+.032*Math.sin(11*a)+.018*Math.sin(17*a)
    const pulse=phase*4.5/TAU+2
    const firing=Math.floor(pulse)
    const dt=(pulse-firing)/(4.5*revolutions)
    const resistance=balance[firing%9]
    const pressure=(.36*Math.sin(131*TAU*dt)+.163*Math.sin(278*TAU*dt)+.116*Math.sin(516*TAU*dt)+
      .135*Math.sin(927*TAU*dt))*Math.exp(-431*dt)
    const blade=phase*3+.076*Math.sin(phase)
    const rumble=.146*Math.sin(blade)+.059*Math.sin(blade*2)+.026*Math.sin(blade*3)+.045*Math.sin(phase*2)
    const n=rng(-1,1)
    high+=.361*(n-high)
    medium+=.139*(high-medium)
    low+=.051*(medium-low)
    const turbulence=(.072*high+.231*medium+.577*low)*(.871+.364*Math.sin(blade)+.196*Math.sin(a*5))
    const exhaust=resistance*(pressure+.081*Math.sin(4.5*phase)+.043*Math.sin(9*phase))
    const flutter=.82+.074*Math.sin(3*a)+.097*Math.sin(a*7)+.061*Math.sin(phase*.5)
    data[i]=.893*Math.tanh(1.389*flutter*(exhaust+rumble+turbulence))
  }
  // Crossfade the noise floor at the join without changing engine phase.
  const end=data.length-1
  const gap=data[0]-data[end]
  for(let k=0;k<60;k++)data[end-k]+=gap*(1-k/60)**2
  return data
}

export function engineTone(age,frame){
  const {p,distance,rate}=heardAt(age,frame)
  const side=(Math.cos(frame[3])*(p[0]-frame[0])-Math.sin(frame[3])*(p[2]-frame[2]))/distance
  const fade=clamp((age-2)*.369)*clamp((18.997-age)*.566)
  const falloff=clamp(36/Math.max(1,distance))**1.37
  return {balance:clamp(side*.93,-1,1),pitch:rate,volume:.349*fade*falloff,cutoff:693+4822*falloff}
}
