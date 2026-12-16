import * as T from 'three'
import {spindrift} from '../world/spindrift.js'
import {sampleWave} from './sea.js'
import common from './shaders/common.glsl?raw'
import plumeVertex from './shaders/exhale.vert?raw'
import plumeFragment from './shaders/exhale.frag?raw'
import sheetVertex from './shaders/fall.vert?raw'
import sheetFragment from './shaders/fall.frag?raw'

export function spray(view){
  let last=-Infinity
  const uniforms={...view.u,crossing:{value:0}}
  const add=(vertexShader,fragment,order,geometry)=>{
    const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:common+fragment,
      side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
    const mesh=new T.Mesh(geometry,material)
    mesh.name=order===115?'Fluke runoff':'Breath and spray'
    mesh.frustumCulled=false
    mesh.renderOrder=order
    view.scene.add(mesh)
    return mesh
  }
  // The shader cache distinguishes both position and normal attributes.
  const sheet=add(sheetVertex,sheetFragment,115,
    new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([],3)))
  const drops=add(plumeVertex,plumeFragment,116,new T.PlaneGeometry(1,1))
  function generate(start){
    const data=spindrift((x,z,t)=>sampleWave(x,z,start+t),view.mobile)
    const geo=new T.InstancedBufferGeometry()
    geo.copy(new T.PlaneGeometry(1,1))
    const stream=(a,b)=>geo.setAttribute(a,new T.InstancedBufferAttribute(new Float32Array(data[b]),4))
    stream('source','jets')
    stream('speed','shape')
    stream('seed','seeds')
    geo.instanceCount=data.seeds.length/4
    drops.geometry.dispose()
    drops.geometry=geo
    const surface=new T.BufferGeometry()
    surface.setAttribute('position',new T.Float32BufferAttribute(data.root,3))
    surface.setAttribute('releaseSpeed',new T.Float32BufferAttribute(data.motion,4))
    surface.setAttribute('fall',new T.Float32BufferAttribute(data.runoff,3))
    surface.setIndex(data.triangles)
    sheet.geometry.dispose()
    sheet.geometry=surface
  }
  return (active,age,clock)=>{
    const start=clock-age
    drops.visible=active&&age>1.384&&age<15.25
    sheet.visible=active&&age>9.033&&age<14.651
    if(!active)return
    if(Math.abs(start-last)>.01){
      generate(start)
      last=start
    }
    uniforms.crossing.value=age
  }
}
