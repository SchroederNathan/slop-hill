import * as T from 'three'
import {random} from '../world/build.js'
import common from './shaders/common.glsl?raw'
import vertex from './shaders/rain.vert?raw'
import fragmentShader from './shaders/rain.frag?raw'
import rings from './shaders/rings.frag?raw'
import imprint from './shaders/footfall.vert?raw'
import {wetTracks} from './tracks.js'
import {makeStream} from './spray.js'

// Two interleaved volumes. The small one resolves individual impacts around
// your feet. Both wrap in world coordinates, independent of camera rotation.
export function downpour(view){
  const {u,mobile}=view,capacity=mobile?13632:32768
  const rng=random(371336)
  const seeds=Float32Array.from({length:4*capacity},()=>rng())
  const geometry=new T.InstancedBufferGeometry()
  geometry.copy(new T.PlaneGeometry(1,1))
  geometry.setAttribute('drop',new T.InstancedBufferAttribute(seeds,4))
  view.preload?.geometry.add(geometry)
  const material=new T.ShaderMaterial({
    vertexShader:common+vertex,fragmentShader,uniforms:u,transparent:true,
    side:T.DoubleSide,forceSinglePass:true,depthWrite:false,premultipliedAlpha:true,
    // Leave the motion of the opaque surface under each streak intact.
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Rain'
  mesh.renderOrder=217
  mesh.frustumCulled=false
  view.scene.add(mesh)
  const ring=new T.Mesh(geometry,new T.ShaderMaterial({
    vertexShader:common+vertex,defines:{RINGS:1},fragmentShader:rings,uniforms:u,
    depthWrite:false,depthTest:false,premultipliedAlpha:true,transparent:true,blending:T.AdditiveBlending,
  }))
  ring.frustumCulled=false
  const steps=view.steps=makeStream(58,['mark'])
  const waves=new T.Mesh(steps.geo,new T.ShaderMaterial({
    vertexShader:imprint,fragmentShader:rings,uniforms:u,
    depthWrite:false,depthTest:false,premultipliedAlpha:true,transparent:true,blending:T.AdditiveBlending,
  }))
  waves.frustumCulled=false
  ring.add(waves)
  const n=mobile?512:1280,span=mobile?12:22
  const tracks=view.tracks=wetTracks(view,n)
  view.pendingPrograms?.push(ring.material,waves.material,tracks.mesh.material)
  // Two independent scissored viewports share a sampler on 16-unit devices.
  const field=new T.WebGLRenderTarget(n,2*n,{depthBuffer:false})
  field.scissorTest=true
  const at=new T.Vector3(0,0,1/span)
  u.ringArea={value:at}
  u.ringMap={value:view.dummy}
  // Draw the impacts into a ground-aligned patch. Snap to its texel grid
  // so that ripples stay anchored to the wet asphalt as the viewer walks.
  const snap=v=>Math.round(v*n/span)*span/n
  view.updateRings=(amount,p,floor)=>{
    const fraction=[.45,.72,1,1][view.detail]
    geometry.instanceCount=Math.ceil(capacity*fraction*Math.min(1,.033+amount*.967))
    waves.visible=steps.active(u.time.value,1)
    const wet=(amount>.001||waves.visible)&&p.y<=10.5
    const prints=tracks.prepare(p,floor)
    at.x=wet?snap(p.x):1e4
    at.y=wet?snap(p.z):1e4
    u.ringMap.value=view.dummy
    if(!wet&&!prints)return
    const r=view.r,alpha=r.getClearAlpha()
    r.setClearAlpha(0)
    function update(mesh,y){
      field.viewport.set(0,y,n,n)
      field.scissor.copy(field.viewport)
      r.setRenderTarget(field)
      r.render(mesh,view.ortho)
    }
    if(wet)update(ring,0)
    if(prints)update(tracks.mesh,n)
    r.setClearAlpha(alpha)
    u.ringMap.value=field.texture
  }
  return mesh
}
