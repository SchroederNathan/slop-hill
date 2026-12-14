import * as T from 'three'
import {bell,clapper} from '../world/peal.js'

const omega=2.896
const travel=.578
const swing=t=>.749*Math.exp(-.096*t)*Math.sin(t*omega)
export const strikes=[]
// First contact in each half-period, shared with the sound envelopes.
for(let n=0;n<4;n++){
  let a=n*Math.PI/omega,b=a+.5*Math.PI/omega
  if(Math.abs(swing(b))<travel)break
  for(let j=0;j<16;j++){
    const t=(a+b)*.5
    if(Math.abs(swing(t))>travel)b=t
    else a=t
  }
  strikes.push(b)
}
export function peal(view,world,geometry){
  const bearing=new T.Group()
  bearing.position.fromArray(world.peal.p)
  bearing.rotation.y=world.peal.yaw
  view.scene.add(bearing)
  function body(parent,w){
    const joint=new T.Group()
    parent.add(joint)
    for(const g of w.groups.values()){
      const mesh=new T.Mesh(geometry(g),view.solids)
      mesh.layers.enable(2)
      joint.add(mesh)
    }
    return joint
  }
  const yoke=body(bearing,bell()),tongue=body(yoke,clapper())
  tongue.position.y=-.497
  view.bellAt=-Infinity
  view.swingBell=t=>{
    const age=t-view.bellAt
    if(age<0||age>26){
      yoke.rotation.x=tongue.rotation.x=0
      return
    }
    const damping=Math.min(1,(26-age)/5)*Math.exp(-.19*Math.max(0,age-6))
    yoke.rotation.x=.723*Math.sin(age*omega)*Math.exp(-.283*age)*damping
    tongue.rotation.x=-T.MathUtils.clamp(swing(age),-travel,travel)*damping
  }
}

