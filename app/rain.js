import * as T from 'three'
import {random} from '../world/build.js'
import common from './shaders/common.glsl?raw'
import vertex from './shaders/rain.vert?raw'
import fragmentShader from './shaders/rain.frag?raw'

// Two interleaved volumes. The small one resolves individual impacts around
// your feet. Both wrap in world coordinates, independent of camera rotation.
export function downpour(view){
  const {u,mobile}=view,capacity=mobile?13632:32768
  const rng=random(371336)
  const seeds=Float32Array.from({length:4*capacity},()=>rng())
  const geometry=new T.InstancedBufferGeometry()
  geometry.copy(new T.PlaneGeometry(1,1))
  geometry.setAttribute('drop',new T.InstancedBufferAttribute(seeds,4))
  const material=new T.ShaderMaterial({
    vertexShader:common+vertex,fragmentShader,uniforms:u,transparent:true,
    side:T.DoubleSide,forceSinglePass:true,depthWrite:false,premultipliedAlpha:true,
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Rain'
  mesh.renderOrder=217
  mesh.frustumCulled=false
  view.scene.add(mesh)
  return (intensity,mirror)=>{
    mesh.visible=intensity>.001&&!mirror
    geometry.instanceCount=Math.ceil(capacity*Math.min(1,.033+intensity*.967))
  }
}
