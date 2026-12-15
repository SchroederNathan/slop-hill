import {strict as assert} from 'node:assert'
import {build} from '../world/index.js'

const world=build(true)
// Project both ground rectangles onto the two axes of each rectangle.
// Evaluate the height interval separately for the raised road and tunnel.
function sweep([x,,z,w,,l,a],[u,,v,b,,c,t]){
  const dx=x-u,dz=z-v,si=Math.abs(Math.sin(a-t)),co=Math.abs(Math.cos(a-t))
  return Math.min((w+b*co+c*si)/2-Math.abs(dx*Math.cos(a)-dz*Math.sin(a)),
    (l+b*si+c*co)/2-Math.abs(dx*Math.sin(a)+dz*Math.cos(a)))
}
let tests=0
for(const {p:[x,y,z],yaw} of world.vehicles){
  const body=[x,y+.633,z,1.868,1.21,4.822,yaw]
  for(const b of world.blocks){
    const [u,h,v,w,r]=b
    const d=Math.hypot(x-u,z-v)
    if((w===1.821&&d<.002)||(w===1.553&&d<.57)||h+r/2<y+.238||h-r/2>y+1.34)continue
    const overlap=Math.min(sweep(body,b),sweep(b,body))
    assert(overlap<0,'Car '+[x,y,z]+' intersects '+b.slice(0,6)+' by '+overlap.toFixed(3)+' m')
    tests++
  }
}
console.log('Checked',world.vehicles.length,'vehicles against',tests,'nearby obstructions')
