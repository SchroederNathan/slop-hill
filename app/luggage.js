import * as T from 'three'
import {suitcase,ribbon,station,count,circuit} from '../world/luggage.js'
import {centre} from '../world/depot.js'
import {checks} from './claim-checks.js'
import {random} from '../world/build.js'

export function goodsLine(view,geometry){
  const group=new T.Group(),here=new T.Vector3(...centre)
  group.position.copy(here)
  view.scene.add(group)
  const sizes=[],rng=random(778)
  const bags=Array.from({length:8},(_,i)=>{
    const geo=geometry(suitcase(i).groups.values().next().value)
    const part=new T.InstancedMesh(geo,view.instancedSolids,count/8)
    part.layers.enable(2)
    part.instanceMatrix.setUsage(T.DynamicDrawUsage)
    part.boundingSphere=new T.Sphere(new T.Vector3(0,4,0),12)
    group.add(part)
    return part
  })
  const bow=new T.Mesh(geometry(ribbon().groups.values().next().value),view.solids)
  bow.layers.enable(2)
  group.add(bow)
  for(let i=0;i<count;i++)sizes.push([rng(.887,1.238),rng(.79,1.083),rng(.871,1.481),rng(-.191,.191)])
  sizes[0]=[1,1,1,0]
  const cart=new T.Object3D(),turn=new T.Quaternion(),roll=new T.Quaternion()
  const y=new T.Vector3(0,1,0),z=new T.Vector3(0,0,1),x=new T.Vector3(1,0,0)
  const {u}=view
  u.drive={value:0}
  let lastDistance,lastSpeed,lastPitch,tags
  // Let warmStreet see the instanced paper shader. Keep the tags out of
  // every camera until the same first approach that starts their motion.
  const printed=view.preload?checks(view,group):null
  if(printed)printed.sheet.visible=false
  view.bagStamp=0
  view.updateLuggage=(f,eye)=>{
    const distance=f[128],speed=f[129],pitch=f[130]
    u.drive.value=f.panel?.id===27&&(f.panel.roll||!f.panel.still)?1:0
    group.visible=eye.distanceToSquared(here)<68*68
    if(!group.visible)return
    if(eye.distanceToSquared(here)<22**2&&!tags){
      tags=printed||checks(view,group)
      tags.sheet.visible=true
      lastDistance=null
    }
    if(lastDistance===distance&&lastPitch===pitch&&lastSpeed===speed)return
    lastDistance=distance;lastPitch=pitch;lastSpeed=speed
    view.bagStamp++
    for(let i=0;i<count;i++){
      const t=distance+circuit*i/count
      const {p,yaw}=station(t)
      const k=sizes[i],carry=.119*Math.sin(2*yaw)**2+.159*Math.sin(yaw)**2
      cart.position.fromArray(p)
      cart.scale.fromArray(k)
      cart.quaternion.setFromAxisAngle(y,yaw+k[3]+.024*speed*Math.sin(t*1.218))
      cart.quaternion.multiply(turn.setFromAxisAngle(z,pitch*.961))
      cart.quaternion.multiply(roll.setFromAxisAngle(x,-carry*speed*speed*.21))
      cart.updateMatrix()
      bags[i%8].setMatrixAt(i>>3,cart.matrix)
      tags?.step(i,cart.matrix,pitch)
      if(i===0){
        bow.position.copy(cart.position)
        bow.quaternion.copy(cart.quaternion)
      }
    }
    if(tags)tags.sheet.instanceMatrix.needsUpdate=true
    for(const bag of bags)bag.instanceMatrix.needsUpdate=true
  }
}
