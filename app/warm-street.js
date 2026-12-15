import * as T from 'three'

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
  compile(scene)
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
    const materials=[...variants(mesh.material),depthMaterial]
    if(shell){
      const {swatches,nap}=mesh.material.uniforms
      r.initTexture(swatches.value)
      r.initTexture(nap.value)
      materials.push(shell.material)
    }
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
