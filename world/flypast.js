import {District,finishes,scale,sub,dot,len,TAU} from './build.js'
import {airborne,propeller,propAxis} from './flight.js'
import {wings} from './spar.js'
import {Frame} from './frame.js'

// Only visible above the town. No collision proxies, cabin furnishings,
// rivet groups or close-range engine detail need to travel with the plane.
class AirborneModel extends District{
  obstacle(){}
  detail(){}
  face(a,b,c,d,m,...rest){
    if(m?.layer===finishes.AIRFRAME)m={...m,layer:finishes.FLYING}
    super.face(a,b,c,d,m,...rest)
  }
}

export function flightModel(){
  const plane=new AirborneModel()
  const f=airborne(plane)
  wings(f)
  const airscrew=new AirborneModel()
  propeller(new Frame(airscrew,scale(propAxis,-1)))
  return {airframe:plane.finish(),blades:airscrew.finish()}
}

// Seconds from the start of the call. A shallow bank over the square
// exposes the registration to anyone standing by the exchange.
export const overhead=10.164
export const revolutions=25.43
export function path(age){
  const t=age-overhead
  const p=[12.15-35.41*t,30.96+.416*t+.269*t*t+.127*Math.sin(t*1.23),72.62-3.76*t-.984*t*t]
  const v=[-35.41,.416+.538*t+.15621*Math.cos(t*1.23),-3.76-1.968*t]
  const speed=Math.hypot(v[0],v[2])
  const yaw=Math.atan2(v[0],v[2])
  const pitch=-Math.atan2(v[1],speed)-.052
  const roll=-Math.atan2(1.968*35.41/speed,9.81)+.043*Math.sin(t*1.62)
  const spin=TAU*(t*revolutions+.031*Math.sin(6.417*t))
  return {p,v,yaw,pitch,roll,spin}
}

export function heardAt(age,listener){
  // Find the source when the listener's wavefront left it. The audio
  // follows the apparent position, with a small lag behind the image.
  const sound=343
  let at=age
  for(let i=0;i<3;i++)at=age-len(sub(path(at).p,listener))/sound
  const {p,v}=path(at)
  const d=sub(p,listener)
  const distance=len(d)
  const rate=sound/(sound+dot(d,v)/Math.max(1,distance))
  return {p,distance,rate}
}
