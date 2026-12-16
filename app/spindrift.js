import * as T from 'three'
import {crossingSpray} from '../world/spindrift.js'
import SprayWorker from './spray-worker.js?worker&inline'
import common from './shaders/common.glsl?raw'
import plumeVertex from './shaders/exhale.vert?raw'
import plumeFragment from './shaders/exhale.frag?raw'
import sheetVertex from './shaders/fall.vert?raw'
import sheetFragment from './shaders/fall.frag?raw'

export function spray(view){
  let last=-Infinity,worker,blocked=false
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
  function install(data){
    const geo=new T.InstancedBufferGeometry()
    geo.copy(new T.PlaneGeometry(1,1))
    const stream=(a,b)=>geo.setAttribute(a,new T.InstancedBufferAttribute(data[b],4))
    stream('source','jets')
    stream('speed','shape')
    stream('seed','seeds')
    geo.instanceCount=data.seeds.length/4
    drops.geometry.dispose()
    drops.geometry=geo
    const surface=new T.BufferGeometry()
    surface.setAttribute('position',new T.BufferAttribute(data.root,3))
    surface.setAttribute('releaseSpeed',new T.BufferAttribute(data.motion,4))
    surface.setAttribute('fall',new T.BufferAttribute(data.runoff,3))
    surface.setIndex(new T.BufferAttribute(data.triangles,1))
    sheet.geometry.dispose()
    sheet.geometry=surface
  }
  function prepare(start){
    try{
      const job=worker=new SprayWorker()
      job.onmessage=e=>{
        if(worker!==job)return
        worker=null
        install(e.data)
      }
      job.onerror=e=>{
        e.preventDefault()
        if(worker!==job)return
        blocked=true
        worker=null
        last=-Infinity
      }
      job.postMessage({start,small:view.mobile})
    }catch{
      blocked=true
      worker?.terminate()
      worker=null
      install(crossingSpray(start,view.mobile))
    }
  }
  return (active,age,clock)=>{
    const start=clock-age
    drops.visible=active&&age>1.384&&age<15.25
    sheet.visible=active&&age>9.033&&age<14.651
    if(!active)return
    // The first 1.384 seconds have no spray. Prepare in parallel then,
    // and always complete immediately if a cut skips that lead time.
    if(Math.abs(start-last)>.01||(worker&&drops.visible)){
      worker?.terminate()
      worker=null
      last=start
      if(!blocked&&age<=1.384)prepare(start)
      else install(crossingSpray(start,view.mobile))
    }
    uniforms.crossing.value=age
  }
}
