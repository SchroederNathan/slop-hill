import {M,Y,add} from './build.js'
import {kindling} from './kindling.js'

export function drum(w,p,s=1,angle=0){
  const y=.814*s
  w.prop('barrel_stove',p,angle,s)
  w.obstacle(add(p,Y,y*.5),[.573*s,y,.573*s],M.iron,angle)
  kindling(w,p,s,angle)
  w.fire(add(p,Y,y+.026),s)
}
export function beacons(w){
  drum(w,[-4.226,0,23.32],1.085,1.33)
  drum(w,[20.742,0,5.691],.958,.48)
  drum(w,[-31.446,0,-3.24],1.075,3.9)
}
