import * as T from 'three'
import {schools} from './shoals.js'
import {patch} from '../world/spectrum.js'
import {random} from '../world/build.js'
import vertexShader from './shaders/crossing.vert?raw'
import fragmentShader from './shaders/crossing.frag?raw'
import debris from './shaders/grit.vert?raw'
import grain from './shaders/grit.frag?raw'

function caustics(v){
  if(!v.fp)return ()=>{}
  const n=v.mobile?384:768,cells=n/2
  const target=new T.WebGLRenderTarget(n,n,{format:T.RedFormat,type:T.HalfFloatType,depthBuffer:false,
    wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,defines:{PATCH:patch},
    uniforms:{slopes:v.u.slopes,sunDir:v.u.sunDir,time:v.u.time,pixels:{value:n}},
    depthTest:false,depthWrite:false,side:T.DoubleSide,transparent:true,forceSinglePass:true,blending:T.AdditiveBlending})
  const geometry=new T.PlaneGeometry(2,2,cells,cells).deleteAttribute('normal').deleteAttribute('uv')
  const grid=new T.Mesh(geometry,material)
  v.preload?.passes.push(grid)
  v.preload?.geometry.add(geometry)
  grid.frustumCulled=false
  let last=-Infinity
  return t=>{
    if(t>=last&&t-last<(v.mobile?.044:.021))return
    last=t
    v.r.setRenderTarget(target)
    v.r.render(grid,v.ortho)
    v.u.caustics.value=target.texture
  }
}

function suspended(v){
  const r=random(24271),data=new Float32Array((v.mobile?2234:6227)*3)
  for(let i=0;i<data.length;i++)data[i]=r()
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(data,3))
  const material=new T.ShaderMaterial({vertexShader:debris,fragmentShader:grain,uniforms:v.u,
    transparent:true,premultipliedAlpha:true,depthWrite:false})
  const points=new T.Points(geometry,material)
  points.name='Suspended silt'
  points.renderOrder=219
  points.frustumCulled=false
  points.visible=false
  v.scene.add(points)
  return points
}

// Snell's window covers the entire hemisphere. Keep a second, wide-angle
// colour and depth view pointed up from the submerged lens, independent of
// the main camera's angle and zoom. It also works when reflections are off.
function windowToAir(v){
  const {u,r}=v
  const n=v.mobile?464:896
  const target=new T.WebGLRenderTarget(n,n,{type:v.fp?T.HalfFloatType:T.UnsignedByteType})
  target.depthTexture=new T.DepthTexture(n,n,T.UnsignedIntType)
  const camera=new T.PerspectiveCamera(147,1,.067,640)
  camera.up.set(0,0,-1)
  const up=new T.Vector3()
  let last=-Infinity
  return (p,t)=>{
    if(t>=last&&t-last<.075&&camera.position.distanceToSquared(p)<.029)return
    last=t
    camera.position.copy(p)
    up.copy(p).y++
    camera.lookAt(up)
    camera.updateMatrixWorld()
    u.airVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    u.mirrorPass.value=3
    const visible=v.waterSurface.visible
    v.waterSurface.visible=false
    v.prepare(camera,'mirror')
    r.setRenderTarget(target)
    r.render(v.scene,camera)
    v.waterSurface.visible=visible
    u.airColour.value=target.texture
    u.airDepth.value=target.depthTexture
    u.mirrorPass.value=0
  }
}

export function below(v){
  const {u}=v
  u.airVP={value:new T.Matrix4()}
  for(const name of ['airColour','airDepth','caustics'])u[name]={value:v.dummy}
  u.swellSize={value:patch}
  let suspendedDust,shine,above,shoals
  function prepare(){
    above=windowToAir(v)
    shine=caustics(v)
    suspendedDust=suspended(v)
    shoals=schools(v)
  }
  if(v.preload)prepare()
  return (p,t)=>{
    if(u.immersed.value){
      if(!above)prepare()
      suspendedDust.visible=false
      shine(t)
      above(p,t)
    }
    shoals?.(v.plate?.centre||p,t,!!u.immersed.value)
    if(suspendedDust)suspendedDust.visible=!!u.immersed.value
  }
}
