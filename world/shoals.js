import {TAU,random,clamp} from './build.js'

// [centre, height, long and short radii, vertical spread, number, size].
// Small tight shoals shelter inside, larger herring circle open intersections.
export const waters=[
  ['Exchange Square',12.276,2.036,86.182,3.224,1.278,.516,36,.245],
  ['Kiosk',15.674,1.577,89.176,1.674,1.551,.489,18,.242],
  ['High Street',24.19,3.915,84.317,7.515,2.357,.378,47,.278],
  ['Orpheum stalls',-41.286,2.584,53.25,4.471,2.844,.284,53,.171],
  ['Screen',-46.427,1.36,53.25,.556,2.317,.364,17,.154],
  ['Quay Street',.417,3.82,22.314,4.783,8.87,.548,79,.312],
  ['Pharmacy',1.11,3.493,43.148,4.912,6.32,.493,51,.263],
  ['Beneath the tram',-19.821,3.863,3.46,3.741,1.188,.31,32,.223],
  ['Mail plane',94.727,3.231,45.821,3.026,.732,.43,43,.243],
  ['East Boulevard',95.219,3.151,20.1,2.123,6.023,.521,61,.309],
  ['Market',-41.843,3.192,36.586,5.553,2.784,.557,48,.248],
  ['North wall',.417,2.893,-74.383,4.076,4.614,.882,46,.294],
  ['The cut',-15.49,1.617,-108.821,8.363,6.129,1.219,102,.346],
  ['The bell',94.966,3.812,89.771,4.642,5.216,.542,53,.297],
  ['Harbour',48.61,2.263,-109.347,11.086,5.177,1.021,87,.341],
  ['The wheel',107.986,3.723,-86.321,9.42,3.366,.584,51,.258],
  ['West Docks',-65.02,3.147,-13.74,.778,3.634,.376,42,.216],
  ['Herring Row',-117.945,3.087,37.265,5.268,1.827,.428,44,.225],
]
export function shoals(){
  const r=random(7097)
  return waters.map(([name,x,y,z,a,b,h,count,length])=>{
    const major=Math.max(a,b),minor=Math.min(a,b)
    const frequency=r(.53,.87)/major*(r()>.5?-1:1),phase=r(0,TAU)
    const members=[]
    for(let i=0;i<count;i++){
      const scale=length*r(.681,1.182)
      const radius=r(-.34,.34)*Math.min(2.327,minor)
      const lag=r(-1.372,1.372)*Math.min(1,4.6/major)
      members.push({scale,radius,lag,level:h*r(-1,1),seed:r(0,TAU),
        cadence:r(.873,1.193),hue:r(),dart:r(.075,.191)})
    }
    return {name,x,y,z,a,b,frequency,phase,members,range:major+2.315}
  })
}
// The path is analytic in time. The extrapolated tangent banks each member
// into the turn. A wave of turns passes from the leaders to the stragglers.
export function swim(group,fish,t){
  const {x,y,z,a,b,phase,frequency:f}=group
  const {seed,radius,lag,level,dart,cadence}=fish
  const s=t*cadence+seed
  const flurry=t*.826+phase+lag*1.34
  const surge=Math.sin(flurry)+.377*Math.sin(.53*flurry)
  const v=t*f+phase+lag+f*(.321*surge+dart*Math.sin(s))
  const speed=f*(1+.265*Math.cos(flurry)+.053*Math.cos(.53*flurry)+dart*cadence*Math.cos(s))
  const bend=radius+.096*Math.cos(s*.917)
  const reach=-.088*cadence*Math.sin(s*.917)
  const u=Math.sin(v),w=Math.cos(v)
  const dx=(a+bend)*w*speed+reach*u,dz=-(b+bend)*u*speed+reach*w
  const dy=.063*Math.cos(.542*flurry)+.084*cadence*Math.cos(.931*s)
  const stride=Math.hypot(dx,dz)
  return {
    x:x+(a+bend)*u,y:y+level+.14*Math.sin(.542*flurry)+.09*Math.sin(.931*s),z:z+(b+bend)*w,
    yaw:Math.atan2(dx,dz),pitch:-Math.atan2(dy,stride),
    roll:clamp(.128*Math.sin(s*1.79)+.271*speed/Math.max(stride,.167),-.392,.392),
    kick:s*16.2+1.671*surge+.641*Math.sin(s*2.73),power:clamp(stride*1.27,.39,1.37),
  }
}
