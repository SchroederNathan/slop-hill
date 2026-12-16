import * as T from 'three'
import {magnification} from './projection.js'
import {flock,pose} from '../world/roost.js'
import {birdModel} from '../world/gull.js'
import common from './shaders/common.glsl?raw'
import vertexShader from './shaders/gull.vert?raw'
import fragment from './shaders/gull.frag?raw'

function skin(tier,capacity,material,shadow,scene){
  const g=new T.BufferGeometry()
  const {pos,norm,rest,fold,skin,st,index}=birdModel(tier)
  const attr=(name,v,size=3)=>g.setAttribute(name,new T.Float32BufferAttribute(v,size))
  attr('position',pos)
  attr('normal',norm)
  attr('folded',rest)
  attr('feather',fold)
  attr('plumage',skin,4)
  attr('uv',st,2)
  g.setIndex(index)
  const field=name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
    g.setAttribute(name,a)
    return a.setUsage(T.DynamicDrawUsage)
  }
  const wing=field('wing'),neck=field('neck')
  const mesh=new T.InstancedMesh(g,material,capacity)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  scene.add(mesh)
  const cast=new T.InstancedMesh(g,shadow,capacity)
  cast.instanceMatrix=mesh.instanceMatrix
  cast.frustumCulled=false
  cast.layers.set(4)
  scene.add(cast)
  return {wing,neck,mesh,cast}
}
export function wildlife(view){
  const {scene,u}=view
  const roost=view.roost=flock()
  const surface=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader:common+fragment,side:T.DoubleSide})
  const depth=new T.ShaderMaterial({vertexShader,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',
    colorWrite:false,allowOverride:false,side:T.DoubleSide})
  const models=[0,1,2].map(i=>skin(i,roost.birds.length,surface,depth,scene))
  const axis=new T.Euler(0,0,0,'YXZ'),mat=new T.Matrix4(),scale=new T.Vector3()
  view.torchCamera.layers.enable(4)
  // Each pose goes straight into the three instance attributes. The
  // next bird can reuse the same path as soon as those writes finish.
  const scratch={pos:[0,0,0]}
  view.updateFlock=(frame,t,p)=>{
    const eye=p.toArray()
    view.heard=roost.update(t,eye,frame[9],frame[5])
    const zoom=magnification(view.camera)
    const limit=zoom*(view.mobile?.761:1)
    for(const m of models)m.mesh.count=0
    let close=false
    for(const bird of roost.birds){
      const {pos,yaw,pitch,roll,flap,tip,spread,tuck,bob,head,nod,breath}=pose(bird,t,eye,scratch)
      const x=pos[0],y=pos[1],z=pos[2]
      const d2=(p.x-x)**2+(p.y-y)**2+(p.z-z)**2
      if(y<view.u.highWater.value&&view.highWater||d2>260*260||view.skipVehicle!=null)continue
      if(d2<47*47)close=true
      const d=Math.sqrt(d2)/limit
      const {wing,neck,mesh}=models[d<8.764?0:d<29.69?1:2]
      const i=mesh.count++
      const s=bird.scale
      mat.makeRotationFromEuler(axis.set(pitch,yaw,roll))
      mat.scale(scale.setScalar(s))
      mat.setPosition(x,y+.2*s+bob,z)
      mesh.setMatrixAt(i,mat)
      wing.setXYZW(i,spread,tuck,flap,tip)
      const speak=bird.at+.29-t
      neck.setXYZW(i,head,nod,breath,Math.abs(speak)<.15?Math.cos(10*speak):0)
    }
    view.nearFlock=close
    for(const {wing,neck,mesh,cast} of models){
      cast.count=mesh.count
      mesh.visible=mesh.count>0
      cast.visible=mesh.visible&&close
      if(mesh.visible)for(const a of [mesh.instanceMatrix,wing,neck]){
        a.clearUpdateRanges()
        a.addUpdateRange(0,mesh.count*a.itemSize)
        a.needsUpdate=true
      }
    }
  }
}
