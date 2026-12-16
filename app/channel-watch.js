import * as T from 'three'
import {magnification} from './projection.js'
import {spray} from './spindrift.js'
import {sampleWave} from '../world/waves.js'
import {humpback} from '../world/humpback.js'
import {sounding,place,boneCount,cycle} from '../world/sounding.js'
import {tide} from '../world/channel.js'
import {has} from './story.js'
import common from './shaders/common.glsl?raw'
import vertexShader from './shaders/whale.vert?raw'
import surface from './shaders/whale.frag?raw'

function model(lod){
  const {pos,normal,code,idx}=humpback(lod)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.BufferAttribute(normal,3))
  geo.setAttribute('anatomy',new T.BufferAttribute(code,4))
  geo.setIndex(new T.BufferAttribute(idx,1))
  return geo
}

function visitor(view,depth,geo,young){
  const matrices=new Float32Array(16*boneCount)
  const uniforms={...view.u,spine:{value:matrices},pectorals:{value:new T.Vector2()},
    calf:{value:+young},meanWater:{value:tide}}
  function render(scene,fragmentShader,extra){
    const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide,...extra})
    const copy=new T.Mesh(geo[2],material)
    copy.frustumCulled=false
    copy.visible=false
    scene.add(copy)
    return copy
  }
  const skin=render(view.scene,common+surface)
  const profile=render(depth,common+surface,{defines:{SOUNDER:1}})
  const cast=render(view.scene,'void main(){gl_FragColor=vec4(1.);}',{colorWrite:false,allowOverride:false})
  cast.layers.set(4)
  return (age,t,level)=>{
    const visible=age>=0&&age<16.28
    profile.visible=cast.visible=skin.visible=visible
    if(!visible)return
    const pose=sounding(age,young,(x,z)=>sampleWave(x,z,t),matrices)
    uniforms.pectorals.value.fromArray(pose.fins)
    skin.geometry=geo[level]??=model(level)
    profile.geometry=cast.geometry=geo[Math.max(1,level)]??=model(Math.max(1,level))
    return pose
  }
}

export function channelWatch(view){
  const {r,u}=view
  const chart=new T.Vector4(),centre=view.blowCentre=new T.Vector3()
  u.whaleChart={value:chart}
  u.sounding={value:view.dummy}
  u.flukes={value:[new T.Vector4(),new T.Vector4()]}
  u.surfacing={value:[new T.Vector4(),new T.Vector4()]}
  const foam=spray(view)
  const span=34
  const camera=new T.OrthographicCamera(-span*.5,span*.5,span*.5,-span*.5,.2,32)
  camera.up.set(0,0,-1)
  const overhead=new T.Scene()
  const models=[null,null,model(2)]
  const family=[visitor(view,overhead,models,false),visitor(view,overhead,models,true)]
  if(view.preload){
    view.preload.passes.push(overhead)
    for(let i=0;i<3;i++)view.preload.geometry.add(models[i]??=model(i))
  }
  const size=view.mobile?288:512
  let map
  view.passageAt=null
  view.updateCetaceans=(frame,t,p)=>{
    if(!has(frame[12],44))view.passageAt=null
    else if(view.passageAt==null)view.passageAt=t
    const age=view.passageAt==null?-1:(t-view.passageAt)%cycle
    const range=Math.hypot(p.x+134.25,p.z+177.09)
    const near=!view.highWater&&age>=0&&age<16.28&&range<164
    const d=range/(magnification(view.camera)*(view.mobile?.748:1))
    const tier=d<35?0:d<86?1:2
    const a=family[0](near?age:-1,t,tier)
    const b=family[1](near?age:-1,t,tier)
    foam(near,age,t)
    view.observing=near
    view.pod=near?[a,b]:null
    if(!near){
      chart.z=0
      u.sounding.value=view.dummy
      return
    }
    const x=(a.centre[0]+b.centre[0])*.5,z=(a.centre[2]+b.centre[2])*.5
    centre.set(x,tide,z)
    chart.set(x,z,1/span,age)
    for(let i=0;i<2;i++){
      const {centre:[uX,,uZ],yaw,clock}=view.pod[i]
      u.surfacing.value[i].set(uX,uZ,yaw,clock)
      const [x,y,z]=place(view.pod[i],[-7.39,0,0])
      u.flukes.value[i].set(x,z,y,0)
    }
  }
  view.captureBodies=()=>{
    if(!view.observing)return
    map??=view.bodyMap=new T.WebGLRenderTarget(size,size,{depthBuffer:true})
    const alpha=r.getClearAlpha()
    camera.position.copy(centre)
    camera.position.y+=14
    camera.lookAt(centre)
    r.setRenderTarget(map)
    r.setClearAlpha(0)
    r.render(overhead,camera)
    r.setClearAlpha(alpha)
    u.sounding.value=map.texture
  }
}
