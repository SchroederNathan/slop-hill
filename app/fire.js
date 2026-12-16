import * as T from 'three'
import {burner} from './convection.js'
import {magnification} from './projection.js'
import common from './shaders/common.glsl?raw'
import volume from './shaders/hearth.glsl?raw'
import {random} from '../world/build.js'
import plumeV from './shaders/plume.vert?raw'
import plumeF from './shaders/plume.frag?raw'
import gas from './shaders/combustion.frag?raw'

const fireV=`
varying vec3 local;
void main(){
    local=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
export function turbulence(){
  const seed=random(612)
  const data=new Uint8Array(64**3)
  for(let i=0;i<data.length;i++)data[i]=seed()*256
  const t=new T.Data3DTexture(data,64,64,64)
  t.format=T.RedFormat
  t.minFilter=t.magFilter=T.LinearFilter
  t.wrapS=t.wrapR=t.wrapT=T.RepeatWrapping
  t.needsUpdate=true
  return t
}
function puffs(embers){
  const r=random(1751)
  const positions=[],params=[],indices=[]
  const n=embers?68:34
  for(let i=0;i<n;i++){
    const q=[i/n,r(),r(),embers?r(.43,1.627):r(.18,.32)]
    const base=positions.length/3
    for(const [x,y] of [[-.5,.5],[-.5,-.5],[.5,-.5],[.5,.5]]){
      positions.push(x,y,0)
      params.push(...q)
    }
    indices.push(base,base+1,base+2,base,base+2,base+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('params',new T.Float32BufferAttribute(params,4))
  g.setIndex(indices)
  g.boundingSphere=new T.Sphere(new T.Vector3(1.872,3.251,-.731),8.682)
  return g
}
// Take a read-only copy once, after opaque geometry. A gas ray can
// terminate inside the stove, against a log or in front of a wall.
// Sampling the active depth attachment directly would create feedback.
function solidDepth(view){
  const r=view.r
  const target=new T.WebGLRenderTarget(1,1,{format:T.RedFormat})
  target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
  const sheet={value:target.depthTexture}
  let frame=-1
  function copy(){
    const src=r.getRenderTarget()
    if(src!==view.image||view.u.mirrorPass.value||frame===r.info.render.frame)return
    frame=r.info.render.frame
    const {width,height}=src
    if(width!==target.width||height!==target.height){
      target.setSize(width,height)
      r.initRenderTarget(target)
    }
    r.copyTextureToTexture(src.depthTexture,target.depthTexture)
    r.setRenderTarget(src)
  }
  return {sheet,copy}
}
export function firelight(view){
  const mask=solidDepth(view)
  const sparks=puffs(true),smoke=puffs(false)
  const field={value:turbulence()}
  const box=new T.BoxGeometry(1.344,2.24,1.344).translate(.102,.965,0)
  const flow=view.burner=burner(view,field)
  const stoves=[]
  for(const f of view.fires){
    const uniforms={time:view.u.time,mirrorPass:view.u.mirrorPass,turbulence:field,
        origin:{value:new T.Vector3(...f.p)},phase:{value:f.phase},scale:{value:f.s},
        limits:{value:flow?.box.texture||null},solid:mask.sheet,sampleOffset:view.u.sampleOffset,skyGain:view.u.skyGain,mixture:flow?.medium||{value:null}}
    const material=dynamic=>new T.ShaderMaterial({vertexShader:fireV,fragmentShader:volume+gas,
        uniforms,defines:{...flow?.dims||{CELLS:30,LEVELS:50,COLS:10},...(dynamic?{FLOW:1}:{}),...(view.mobile?{LIGHT:1}:{})},
        side:T.BackSide,depthWrite:false,transparent:true,premultipliedAlpha:true})
    const far=material(false),near=flow?material(true):far
    if(!stoves.length&&flow)view.pendingPrograms?.push(near)
    const fire=new T.Mesh(box,far)
    fire.name='Flame'
    fire.userData.hearth=true
    fire.onBeforeRender=mask.copy
    stoves.push({fire,near,far})
    fire.position.fromArray(f.p)
    fire.scale.setScalar(f.s)
    fire.renderOrder=202
    view.add(fire,109,false)
    for(const ember of [false,true]){
      const mat=new T.ShaderMaterial({
        vertexShader:common+plumeV,fragmentShader:plumeF,defines:ember?{EMBER:1}:{},
        uniforms:{...view.u,...uniforms,chimney:{value:f.chimney}},depthWrite:false,
        transparent:true,premultipliedAlpha:true
      })
      const mesh=new T.Mesh(ember?sparks:smoke,mat)
      mesh.userData.hearth=true
      mesh.name=ember?'Sparks':'Smoke'
      if(!ember)mesh.onBeforeRender=mask.copy
      mesh.position.copy(fire.position)
      mesh.scale.copy(fire.scale)
      mesh.renderOrder=ember?204:203
      view.add(mesh,ember?34:87,false)
    }
  }
  view.updateFire=(time,p)=>{
    const reach=magnification(view.camera)*(view.mobile?18:33)
    let run=false
    for(const {fire,near,far} of stoves){
      const close=p.distanceToSquared(fire.position)<reach*reach&&view.skipVehicle==null
      fire.material=close?near:far
      run||=close
    }
    if(run)flow?.step(time)
  }
}
