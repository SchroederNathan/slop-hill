import * as T from 'three'

// The near sun depth for roofs and walls stays cached while a second
// scene draws only wind-driven silhouettes. Matrices are stable until the
// orthographic cascade moves. Share the right half of the motion atlas.
export function branchShadows(view,groups,depth){
  const scene=new T.Scene()
  const cast=mesh=>{
    mesh.layers.set(1)
    scene.add(mesh)
    return mesh
  }
  const wind=mesh=>{
    mesh.layers.disable(1)
    mesh.layers.enable(6)
  }
  view.torchCamera.layers.enable(6)
  for(const mesh of view.leafMeshes){
    wind(mesh)
    const twin=cast(new T.Mesh(mesh.geometry,depth))
    // Wind shadows use the grass patch's own bounds and current LOD,
    // even if its buffer also holds neighbouring patches.
    if(mesh.district){
      twin.boundingSphere=mesh.boundingSphere
      twin.district=mesh.district
      twin.onBeforeRender=mesh.onBeforeRender
    }
  }
  view.torchCamera.layers.enable(7)
  const airborne=view.shedding.map(mesh=>{
    const twin=cast(new T.InstancedMesh(mesh.geometry,view.depthMaterial,0))
    twin.instanceMatrix=mesh.instanceMatrix
    twin.frustumCulled=false
    return {mesh,twin}
  })
  const plants=groups.map(({items,meshes,span})=>{
    const castings=meshes.map(mesh=>{
      wind(mesh)
      const twin=cast(new T.InstancedMesh(mesh.geometry,depth,items.length))
      twin.frustumCulled=false
      return twin
    })
    return {items,castings,span}
  })
  const frustum=new T.Frustum(),ball=new T.Sphere(),vp=new T.Matrix4()
  function arrange(centre){
    const low=view.mobile||view.shadows<2
    frustum.setFromProjectionMatrix(vp)
    for(const {items,castings,span} of plants){
      for(const mesh of castings)mesh.count=0
      for(const item of items){
        const size=span*item.scale
        ball.center.set(item.x,item.y+size*.32,item.z)
        ball.radius=size*.98+.2
        // A tall pine's sphere can cross the cascade even when the
        // full crown, including the wind envelope, stays outside it.
        if(!frustum.intersectsSphere(ball)||!frustum.intersectsBox(item.hull))continue
        const distance=item.bounds?item.bounds.distanceToPoint(centre):ball.center.distanceTo(centre)
        // A pixel covers 3.2 cm here. Small herbs have little impact on
        // the silhouette at that scale, even in a dense forest clearing.
        const tier=size>2.6?(!low&&distance<12.4?0:distance<51?1:2)
          :!low&&distance<13&&size>.47?1:2
        const mesh=castings[tier]
        mesh.setMatrixAt(mesh.count++,item.matrix)
      }
      for(const mesh of castings){
        mesh.visible=!!mesh.count
        if(!mesh.visible)continue
        const data=mesh.instanceMatrix
        data.clearUpdateRanges()
        data.addUpdateRange(0,mesh.count*16)
        data.needsUpdate=true
      }
    }
  }
  let stamp=-Infinity,wet=-1,side=0
  view.shadowLeaves=(time,atlas,width)=>{
    const {u,r}=view
    const requested=width*u.canopyScale.value
    const move=requested!==side||!vp.equals(u.sunNearVP.value)
    const period=1/[10.2,15.2,30.5,30.5][view.shadows]
    if(!move&&time>=stamp&&time-stamp<period&&Math.abs(u.rain.value-wet)<.08)return
    if(move){
      vp.copy(u.sunNearVP.value)
      arrange(view.lastSun)
    }
    stamp=time
    wet=u.rain.value
    side=requested
    for(const {mesh,twin} of airborne){
      twin.count=mesh.count
      twin.visible=mesh.visible
    }
    atlas.viewport.set(width,0,side,side)
    atlas.scissor.copy(atlas.viewport)
    r.setRenderTarget(atlas)
    r.render(scene,view.shadowCamera)
  }
}
