import * as T from 'three'
import {immutable} from './geometry.js'

// Start linking while the CPU unpacks the town. Compile-only meshes
// select the same instancing, skinning and output formats as real draws.
// They never touch camera history, joint palettes or the simulation.
export function warmStreet(view,dress,rays){
  const {r,scene,camera,quad,fireReceivers,depthMaterial,pendingPrograms:queue}=view
  const geometry=quad.geometry
  function compile(subject,output=view.image){
    const target=r.getRenderTarget()
    r.setRenderTarget(output)
    try{r.compile(subject,camera)}
    finally{r.setRenderTarget(target)}
  }
  function variants(material){
    const {cached,full}=fireReceivers.pairs.get(material)
    return rays?[cached,full]:[cached]
  }
  // Register releases before the opening draw. It may already include
  // one of the vehicles or the distant skyline.
  if(view.preload)for(const g of view.preload.geometry)immutable(g)
  compile(scene)
  // Separate scenes and passes can have different vertex attributes
  // from the full-screen quad. Compile their actual geometry layouts.
  if(view.preload)for(const pass of view.preload.passes)compile(pass)
  const models=[new Set(),new Set(),new Set()]
  scene.traverse(mesh=>{
    const pair=fireReceivers.pairs.get(mesh.material)
    if(!pair)return
    const list=models[mesh.instanceColor?2:mesh.isInstancedMesh?1:0]
    list.add(depthMaterial)
    if(rays)list.add(pair.full)
  })
  const passes=new T.Scene()
  const {inject,scan,resolve,returning}=view.fog
  passes.add(new T.Mesh(geometry,[...models[0],...queue.splice(0),view.final,view.blur,
    inject,scan,resolve,returning,view.temporal.resolve]))
  for(let k=1;k<3;k++){
    const mesh=new T.InstancedMesh(geometry,[...models[k]],1)
    if(k===2)mesh.setColorAt(0,new T.Color())
    passes.add(mesh)
  }
  // All three creatures share programs and texture arrays. The player's
  // hands have an additional watch attachment and a separate shader.
  for(const name of ['Clerk','Kit']){
    const {mesh,shell}=dress(view,name)
    const materials=[...variants(mesh.material),depthMaterial,shell.material]
    passes.add(new T.SkinnedMesh(mesh.geometry,materials))
  }
  compile(passes)
  compile(new T.Mesh(geometry,view.temporal.present),null)

  // The fire atlas, props and foot splashes are built after the street.
  return ({props,depth})=>{
    const materials=[...variants(props),depth]
    compile(new T.Mesh(geometry,[...materials,...queue.splice(0)]))
    const cover=view.cutoutCovers[0]
    if(cover)materials.push(cover.mask.material)
    compile(new T.InstancedMesh(geometry,materials,1))
    view.pendingPrograms=null
    // Three defers link checks and uniform discovery until first use.
    // Finish those lookups here, before any long queue of gameplay draws.
    for(const program of r.info.programs)program.getUniforms?.()
  }
}

// Spend the hidden frame on the player's view. The dry title has no
// jacket, rain depth map, ripples or full-size glass transmission copy.
// Pose the character without ticking Exact or opening the audio device.
// toTitle clears the cast and resets the camera and temporal history.
export function warmEntrance(journey,cast){
  const {view,frame}=journey
  const rain=view.options.rain
  view.camera.position.fromArray(frame)
  view.camera.rotation.set(frame[4],frame[3],0,'YXZ')
  journey.survival.animate(0)
  view.options.rain=1
  view.render(frame,0)
  view.options.rain=rain
  view.eaves.reset()
  view.resetShadows()
  warmGeometry(view,cast)
}

// A new district can expose hundreds of buffers at once. A single close
// encounter can add another 14 MiB. Transfer the heavy geometry while the
// loading screen is up, after the entrance has uploaded its own meshes.
function warmGeometry(view,cast){
  const {r,camera,depthMaterial}=view
  const pending=view.preload.geometry
  view.preload=null
  for(const g of cast)pending.add(g)
  for(const {mesh} of view.cutout)pending.add(mesh.geometry)
  // Smaller signs and trim account for thousands of buffers but only
  // about two MiB in total. Let the visible ones arrive on demand.
  for(const {mesh,cover} of view.buildings){
    const g=mesh.geometry
    if(g.attributes.position.count<=450)continue
    pending.add(g)
    if(cover)pending.add(cover.mask.geometry)
  }
  // Three uploads vertex and index buffers even for an empty draw range.
  // Use plain meshes so no armature, instance list or motion history moves.
  // The torch map is already allocated and will clear before its first use.
  const scene=new T.Scene(),ranges=[]
  const last=r.getRenderTarget()
  try{
    for(const g of pending){
      if(!g.index.array)continue
      const mesh=new T.Mesh(g,depthMaterial)
      mesh.frustumCulled=mesh.matrixAutoUpdate=false
      ranges.push([g,g.drawRange.start,g.drawRange.count])
      g.setDrawRange(0,0)
      scene.add(mesh)
    }
    r.setRenderTarget(view.spot)
    r.render(scene,camera)
  }finally{
    r.setRenderTarget(last)
    for(const [g,start,count] of ranges)g.setDrawRange(start,count)
  }
}
