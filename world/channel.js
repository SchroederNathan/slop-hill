// The compass on the radio desk and the harbour use the same metric chart.
// -Z is true north. Passage through the cut takes just under twenty seconds.
import {clamp} from './build.js'
export const shipOrigin=[4.1,0,3.9],heading=.67
export const lightPoint=[53.82,26.456,-154.326]
export const berth=[-8.23,-91.591]
export const wallZ=-121.5,cutX=-17.35,arrival=18.4
export const tide=-1.175
export const gate=[cutX,wallZ]
export const departure=[-25.78,-149.33]
export function passage(elapsed){
  // Cubic with a tangent parallel to the landing. Ease into the fenders.
  const u=clamp(elapsed/arrival),t=u+u*u-u*u*u
  const k=1-t
  const [x0,z0]=departure,[x3,z3]=berth
  const bezier=(a,b,c,d)=>k*k*k*a+3*k*k*t*b+3*k*t*t*c+t*t*t*d
  const tangent=(a,b,c,d)=>k*k*(b-a)+2*k*t*(c-b)+t*t*(d-c)
  const x=bezier(x0,-23.391,x3,x3),z=bezier(z0,-132.331,-108.342,z3)
  const dx=tangent(x0,-23.391,x3,x3),dz=tangent(z0,-132.331,-108.342,z3)
  const speed=elapsed<0?0:Math.hypot(dx,dz)*3*(1+2*u-3*u*u)/arrival
  return {x,z,heading:Math.atan2(dx,dz),speed,moored:u>=1}
}
