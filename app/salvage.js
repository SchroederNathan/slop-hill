import {cutoutDepth} from './early-depth.js'
import {spools} from './spools.js'
import {flamePlanes} from './incidence.js'
import bundles from '../world/bundles.js'
import * as T from 'three'
import {MeshoptDecoder as decoder} from 'meshoptimizer/decoder'
import catalogue,{images} from '../world/catalogue.js'
import {makeGeometry} from './view.js'
import {fragment} from '../world/fragments.js'
import {download,stack} from './assets.js'
import worldF,{worldV} from './surface.js'
import common from './shaders/common.glsl?raw'

import {anchorBlades,footTrail} from './trample.js'
import {shedding} from './shedding.js'
import {branchShadows} from './branch-shadow.js'
import {culler} from './visibility.js'
import {decode,placement,enclose} from './scans.js'

async function modelData(){
  const data=new Uint8Array(bundles.reduce((n,p)=>n+p.size,0))
  await Promise.all(bundles.map(async({file,offset,size})=>{
    const page=await download('/salvage/'+file,size)
    const bytes=new Uint8Array(await page.arrayBuffer())
    data.set(bytes,offset)
  }))
  return data
}

export async function loadProps(r,reduced,inc){
  const names=Array.from({length:images},(_,i)=>i)
  const [raw,diffuse,normal]=await Promise.all([
    modelData(),
    stack(r,reduced?256:512,'',inc,names,'salvage'),stack(r,256,'-n',inc,names,'salvage'),decoder.ready,
  ])
  return {data:raw,diffuse,normal}
}

// Only permanent meshes can release CPU data after WebGL consumes it.
// Unseen LODs keep their arrays. Bounds, counts and shared depth attributes
// survive the upload. Losing this context checkpoints and reloads the game.
function release(){this.array=null}
function immutable(g){
  if(!g.boundingSphere)g.computeBoundingSphere()
  for(const a of Object.values(g.attributes))a.onUpload(release)
  g.index.onUpload(release)
}

export function populate(view,world,pack){
  const {data,diffuse,normal}=pack
  const trail=footTrail()
  view.u.passage={value:trail.points}
  view.pressGrass=trail.update
  const u={...view.u,diffuseMaps:{value:diffuse},normalMaps:{value:normal},rockMaps:view.u.diffuseMaps,rockNormals:view.u.normalMaps}
  const defines={SALVAGE:1,CUTOUT_ALPHA:.365}
  const params={vertexShader:worldV,fragmentShader:common+worldF,defines,uniforms:u,side:T.DoubleSide}
  // Freestanding blades have no depth prepass. Keep their depth test
  // independent of the instanced trees, shrubs and scanned props.
  const blades=view.fireReceivers.material(params)
  const props=view.fireReceivers.material(params)
  view.coveredProps=view.fireReceivers.pairs.get(props)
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
    anchorBlades(mesh.geometry)
    mesh.material=blades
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
    if(id==='filmstrip_projector_8mm')view.turnReels=spools(meshes)
    const plant=['fern_02','nettle_plant','shrub_01','jacaranda_tree','tree_small_02','fir_tree_01','grass_medium_02','grass_bermuda_01','wild_rooibos_bush','flower_gazania','island_tree_01','island_tree_02','pine_tree_01'].includes(id)
    enclose(meshes,items,Math.max(...model.size),plant)
    if(!plant){
      for(const item of items)view.rays.add(meshes[2].geometry,item.matrix)
    }
    groups.push({id,items,meshes,span:Math.max(...model.size),plant})
  }
  shedding(view,groups,world.blocks,makeGeometry)
  branchShadows(view,groups.filter(g=>g.plant),depth)
  view.u.fireTree.value=view.rays.source=view.rays.finish()
  view.traceIncident=flamePlanes(view,view.u.fireTree.value)
  view.fireReceivers.index(groups,view.fires)
  view.cutoutCovers=cutoutDepth(view.cutout,worldV,u,defines)
  view.arrange=culler(groups,view.occlusion,view.mobile,view.fireReceivers)
  // Finish all CPU reads for rays, wind and visibility before the first draw.
  for(const {mesh,cover} of view.buildings){
    immutable(mesh.geometry)
    if(cover)immutable(cover.mask.geometry)
  }
  for(const {id,meshes} of groups){
    if(id==='filmstrip_projector_8mm')continue // spools animates the scan on the CPU
    for(const mesh of meshes)immutable(mesh.geometry)
  }
  return {props,depth}
}
