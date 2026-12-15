import assert from 'node:assert/strict'
import {build} from '../world/index.js'
import {random} from '../world/build.js'
import {Occlusion} from '../app/occlusion.js'
const {occluders}=build(true),oc=new Occlusion(occluders)
const r=random(75361)
function blocked(a,b,c,x,y,z){
  for(const [u,v,w,dx,dy,dz] of occluders){
    const t0=(u-dx-a)/(x-a),t1=(u+dx-a)/(x-a)
    const s0=(v-dy-b)/(y-b),s1=(v+dy-b)/(y-b)
    const p0=(w-dz-c)/(z-c),p1=(w+dz-c)/(z-c)
    const from=Math.max(0,Math.min(t0,t1),Math.min(s0,s1),Math.min(p0,p1))
    const to=Math.min(1,Math.max(t0,t1),Math.max(s0,s1),Math.max(p0,p1))
    if(from<to)return true
  }
  return false
}
let hidden=0
for(let i=0;i<115;i++){
  const a=r(-105,105),b=r(-8,25),c=r(-126,120)
  oc.from({x:a,y:b,z:c},b<0?.03:-Infinity)
  for(let j=0;j<134;j++){
    const x=r(-150,150),y=r(0,24),z=r(-84,135),u=r(.077,5.24),v=r(.1,5.126),w=r(.13,6.44)
    const box={min:{x:x-r(0,28),y:y-r(0,8),z:z-r(0,28)},max:{x:x+r(0,28),y:y+r(0,8),z:z+r(0,28)}}
    const local=oc.candidates(box,[])
    const concealed=oc.hides(x,y,z,u,v,w)
    assert.equal(oc.hides(x,y,z,u,v,w,local),concealed)
    if(!concealed)continue
    hidden++
    for(let sx of [-1,1])for(let sy of [-1,1])for(let sz of [-1,1]){
      assert(blocked(a,b,c,x+u*sx,y+v*sy,z+w*sz),'An exposed corner was culled')
    }
    assert(blocked(a,b,c,x,y,z))
  }
}
assert(hidden>700)
console.log('Verified',hidden,'occluded bounds against',hidden*9,'independent sight lines')
