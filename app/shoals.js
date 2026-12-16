import * as T from 'three'
import {shoals,swim} from '../world/shoals.js'
import {herring} from '../world/herring.js'
import {magnification} from './projection.js'
import probes from './shaders/probes.glsl?raw'
import vertexShader from './shaders/herring.vert?raw'
import fragment from './shaders/herring.frag?raw'
import common from './shaders/common.glsl?raw'

function rig(tier,capacity,skin){
  const {p,n,details,index}=herring(tier)
  const g=new T.BufferGeometry()
  const fin=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3)
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('details',new T.Float32BufferAttribute(details,3))
  g.setAttribute('fin',fin)
  g.setIndex(index)
  const fish=new T.InstancedMesh(g,skin,capacity)
  fish.visible=false
  fish.name='Herring '+tier
  fish.frustumCulled=false
  for(const data of [fin,fish.instanceMatrix])data.setUsage(T.DynamicDrawUsage)
  return {fish,fin}
}
export function schools(v){
  const groups=shoals()
  const n=groups.reduce((sum,g)=>sum+g.members.length,0)
  const material=new T.ShaderMaterial({vertexShader,fragmentShader:common+probes+fragment,uniforms:v.u,side:T.DoubleSide})
  const models=[0,1,2].map(tier=>rig(tier,n,material))
  for(const {fish} of models)v.scene.add(fish)
  const mat=new T.Matrix4(),size=new T.Vector3(),axis=new T.Euler(0,0,0,'YXZ')
  return (eye,t,on)=>{
    const zoom=magnification(v.camera)
    for(const {fish} of models)fish.count=0
    if(on)for(const g of groups){
      if(eye.distanceToSquared(g)>(g.range+38)**2)continue
      for(const f of g.members){
        const p=swim(g,f,t)
        const d=eye.distanceTo(p)
        if(d>38||d<.168)continue
        const range=d*.247/(zoom*f.scale)*(v.mobile?1.262:1)
        const {fish,fin}=models[range<3.536?0:range<12.117?1:2]
        const i=fish.count++
        mat.makeRotationFromEuler(axis.set(p.pitch,p.yaw,p.roll))
        mat.scale(size.setScalar(f.scale*(1-T.MathUtils.smoothstep(d,31,38))))
        mat.setPosition(p.x,p.y,p.z)
        fish.setMatrixAt(i,mat)
        fin.setXYZ(i,p.kick,p.power,f.hue)
      }
    }
    for(const {fish,fin} of models){
      fish.visible=fish.count>0
      if(!fish.visible)continue
      for(const a of [fin,fish.instanceMatrix]){
        a.clearUpdateRanges()
        a.addUpdateRange(0,fish.count*a.itemSize)
        a.needsUpdate=true
      }
    }
  }
}
