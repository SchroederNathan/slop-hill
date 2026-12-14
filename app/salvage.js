import bundles from '../world/bundles.js'
import * as T from 'three'
import {MeshoptDecoder as decoder} from 'meshoptimizer/decoder'
import catalogue,{images} from '../world/catalogue.js'
import {makeGeometry} from './view.js'
import {fragment} from '../world/fragments.js'
import {stack} from './assets.js'
import worldF,{worldV} from './surface.js'
import common from './shaders/common.glsl?raw'

import {decode,placement} from './scans.js'

async function modelData(){
  const data=new Uint8Array(bundles.reduce((n,p)=>n+p.size,0))
  await Promise.all(bundles.map(async({file,offset,size})=>{
    const res=await fetch('/salvage/'+file)
    if(!res.ok)throw Error('Could not load the model library')
    const bytes=new Uint8Array(await res.arrayBuffer())
    if(bytes.length!==size)throw Error('Incomplete model download. Reload to try again.')
    data.set(bytes,offset)
  }))
  return data
}

export async function loadProps(mobile,inc){
  const names=Array.from({length:images},(_,i)=>i)
  const [raw,diffuse,normal]=await Promise.all([
    modelData(),
    stack(mobile?256:512,'',inc,names,'salvage'),stack(256,'-n',inc,names,'salvage'),decoder.ready,
  ])
  return {data:raw,diffuse,normal}
}

export function populate(view,world,pack){
  const {data,diffuse,normal}=pack
  const u={...view.u,diffuseMaps:{value:diffuse},normalMaps:{value:normal},rockMaps:view.u.diffuseMaps,rockNormals:view.u.normalMaps}
  const props=new T.ShaderMaterial({vertexShader:worldV,fragmentShader:common+worldF,defines:{SALVAGE:1},uniforms:u,side:T.DoubleSide})
  const depth=new T.ShaderMaterial({vertexShader:worldV,fragmentShader:`
    precision highp sampler2DArray;
    uniform sampler2DArray diffuseMaps;
    varying vec2 st;
    varying vec4 paint;
    void main(){
      if (texture(diffuseMaps,vec3(st,floor(paint.w+.5))).a<.35)discard;
      gl_FragColor=vec4(1.);
    }`,defines:{SALVAGE:1},uniforms:u,side:T.DoubleSide,colorWrite:false})
  depth.allowOverride=false
  for(const mesh of view.leafMeshes){
    mesh.material=props
    view.cutout.push({mesh,depth})
  }
  const sets=new Map(),groups=[]
  for(const {id,p,yaw,s,roll=0,tilt=0} of [...world.props,...world.plants,...world.pieces]){
    if(typeof id!=='number'&&!catalogue[id])throw Error('Missing model '+id)
    const matrix=placement({p,yaw,s,roll,tilt})
    if(!sets.has(id))sets.set(id,[])
    sets.get(id).push({matrix,x:p[0],y:p[1],z:p[2],scale:Array.isArray(s)?Math.max(...s):s})
  }
  for(const [id,items] of sets){
    if(typeof id==='number'){
      const mesh=new T.InstancedMesh(makeGeometry(fragment(id)),view.solids,items.length)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled=false
      mesh.count=0
      view.add(mesh,0,true)
      groups.push({items,meshes:[mesh],span:1})
      continue
    }
    const model=catalogue[id]
    const meshes=model.lods.map(lod=>{
      const geo=decode(data,lod)
      const mesh=new T.InstancedMesh(geo,props,items.length)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled=false
      mesh.count=0
      view.add(mesh,0,true)
      view.cutout.push({mesh,depth})
      return mesh
    })
    // For broad outcrops the nearest surface can be over 40 metres closer
    // than the origin. Select detail from the transformed scanned bounds.
    if(Math.max(...model.size)>10){
      meshes[0].geometry.computeBoundingBox()
      for(const item of items)item.bounds=meshes[0].geometry.boundingBox.clone().applyMatrix4(item.matrix)
    }
    if(!['fern_02','nettle_plant','shrub_01','jacaranda_tree','tree_small_02','fir_tree_01','grass_medium_02','grass_bermuda_01','wild_rooibos_bush','flower_gazania','island_tree_01','island_tree_02','pine_tree_01'].includes(id)){
      for(const item of items)view.rays.add(meshes[2].geometry,item.matrix)
    }
    groups.push({items,meshes,span:Math.max(...model.size)})
  }
  view.u.fireTree.value=view.rays.finish()
  const planes=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere()
  view.arrange=(camera,pass)=>{
    const shadow=pass==='sun'||pass==='torch'
    const mirror=pass==='mirror'
    const oc=view.occlusion
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    planes.setFromProjectionMatrix(vp)
    const p=camera.position
    for(const {items,meshes,span} of groups){
      const pieces=meshes.length===1
      for(const mesh of meshes)mesh.count=0
      for(const item of items){
        const size=item.scale*span
        const dx=item.x-p.x,dy=item.y-p.y,dz=item.z-p.z
        const d2=dx*dx+dy*dy+dz*dz
        const max=size>17?431:pieces?Math.min(77,(8+size*105)*(view.mobile?.7:1)):shadow?200:Math.min(255,20+size*38)
        if(d2>max*max)continue
        sphere.center.set(item.x,item.y+size*.32,item.z)
        sphere.radius=size*.96
        if(pass!=='sun'&&!planes.intersectsSphere(sphere))continue
        if(!shadow&&d2>9.){
          if(item.bounds?oc.box(item.bounds):oc.hides(item.x,item.y+size*.32,item.z,size,size,size))continue
        }
        if(mirror&&size<.14&&d2>10.)continue
        const d=(mirror?1.847:1.)*(item.bounds?item.bounds.distanceToPoint(p):Math.sqrt(d2))/(view.mobile?.73:1)
        const tier=pieces||d<Math.min(22,6*size+.85)?0:d<Math.min(58,16*size+6)?1:2
        if(mirror&&d>32+size*39)continue
        const mesh=meshes[tier]
        mesh.setMatrixAt(mesh.count++,item.matrix)
      }
      for(const mesh of meshes){
        mesh.visible=mesh.count>0
        if(mesh.count)mesh.instanceMatrix.needsUpdate=true
      }
    }
  }
  return {props,depth}
}
