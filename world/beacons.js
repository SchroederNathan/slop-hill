import {M,mat,PI,TAU,Y,add,random} from './build.js'
import {Frame} from './frame.js'

const burnt=mat('bark',0x423930,.63)
export function drum(w,p,s=1,angle=0){
  const r=random(3464+Math.round(p[2]*28)),y=.814*s
  w.prop('barrel_stove',p,angle,s)
  w.obstacle(add(p,Y,y*.5),[.573*s,y,.573*s],M.iron,angle)
  for(let i=0;i<9;i++){
    const a=r(0,TAU)
    const h=y+r(-.036,.038)*s
    w.tube(add(p,[Math.cos(a)*.202,h/s-.024,Math.sin(a)*.202],s),
       add(p,[-Math.cos(a)*.177,h/s+r(.003,.122),-Math.sin(a)*.177],s),
       r(.027,.07)*s,burnt,7,r(.023,.072)*s,true)
  }
  w.fire(add(p,Y,y+.026),s)
}
export function beacons(w){
  drum(w,[-4.226,0,23.32],1.085,1.33)
  drum(w,[20.742,0,5.691],.958,.48)
  drum(w,[-31.446,0,-3.24],1.075,3.9)
}
