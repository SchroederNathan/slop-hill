import * as T from 'three'

// Slightly outside the shader's squared-distance cutoff of 42 m².
const reach=6.5

// The per-pixel tree walk is only needed inside the uncached shadow
// volumes. Keeping the loop in every material costs GPU registers even
// when no fragment executes it. Keep the same uniforms for both shaders.
export class FireReceivers {
  constructor(){
    this.ball=new T.Sphere()
    this.sources=[]
    this.bits=new Map()
    this.active=0
    this.pairs=new WeakMap()
  }
  prepare(frustum,u){
    const sources=this.sources
    sources.length=0
    this.active=0
    if(!u.traceFire.value||u.highWater.value)return
    // Only the chosen emitter has four ray-traced visibility planes.
    // Keep every other visible emitter on the triangle traversal path.
    for(let i=0;i<3;i++){
      if(i===u.cachedFire.value)continue
      const root=u.fireRoot.value.getComponent(i)
      if(root<0)continue
      const p=u.firePos.value[i]
      if(!frustum.intersectsSphere(this.ball.set(p,reach)))continue
      sources.push(p)
      this.active|=this.bits.get(root)
    }
  }
  // A single spruce in the light must not send the whole forest through
  // the BVH shader. Index the stationary placements once. The emitter
  // moves by less than 8 cm around the centre used here.
  index(groups,fires){
    const lights=fires.map(({root,p},i)=>{
      this.bits.set(root,1<<i)
      const centre=new T.Vector3(...p)
      centre.y+=.4074
      return new T.Sphere(centre,reach+.1)
    })
    const centre=new T.Vector3()
    for(const {items,meshes,span} of groups){
      let capacity=0
      for(const item of items){
        const radius=span*item.scale*2
        centre.set(item.x,item.y+.16*radius,item.z)
        let bits=0
        for(let i=0;i<lights.length;i++){
          const lamp=lights[i]
          if(item.hull?item.hull.intersectsSphere(lamp):
            centre.distanceToSquared(lamp.center)<=(radius+lamp.radius)**2)bits|=1<<i
        }
        item.fireBits=bits
        if(bits)capacity++
      }
      if(!capacity||items.length===1)continue
      for(const mesh of meshes){
        // Share the full LOD geometry. Only a compact matrix buffer is
        // needed for the lit instances, and only in the colour pass.
        const lit=mesh.fireBatch=new T.InstancedMesh(mesh.geometry,mesh.material,capacity)
        lit.instanceMatrix.setUsage(T.DynamicDrawUsage)
        lit.frustumCulled=lit.matrixAutoUpdate=lit.visible=false
        mesh.parent.add(lit)
      }
    }
  }
  box(bounds){
    for(const source of this.sources)if(bounds.distanceToPoint(source)<=reach)return true
    return false
  }
  sphere(centre,radius){
    const r=reach+radius
    for(const source of this.sources)if(centre.distanceToSquared(source)<=r*r)return true
    return false
  }
  receives(mesh){
    if(!this.sources.length)return false
    if(mesh.fireBounds)return this.box(mesh.fireBounds)
    if(mesh.isInstancedMesh)return mesh.fireContact!==false
    if(mesh.isSkinnedMesh){
      const root=mesh.parent
      // Allow the entire reach of a falling or lunging rig.
      return this.sphere(root.position,4.5*root.scale.x)
    }
    // Unbounded moving scenery keeps the original shader.
    return true
  }
  material(params){
    const cached=new T.ShaderMaterial({...params,defines:{...params.defines,CACHED_FIRE_ONLY:1}})
    const full=new T.ShaderMaterial(params)
    full.defaultAttributeValues=cached.defaultAttributeValues
    const pair={full,cached}
    this.pairs.set(full,pair)
    this.pairs.set(cached,pair)
    return cached
  }
  dispose(material){
    const pair=this.pairs.get(material)
    pair.full.dispose()
    pair.cached.dispose()
  }
  select(scene,mirror){
    scene.traverseVisible(mesh=>{
      const pair=this.pairs.get(mesh.material)
      if(!pair)return
      mesh.material=mirror||!this.receives(mesh)?pair.cached:pair.full
    })
  }
}
