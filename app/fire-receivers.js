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
    this.pairs=new WeakMap()
  }
  prepare(frustum,u){
    const sources=this.sources
    sources.length=0
    if(!u.traceFire.value||u.highWater.value)return
    // Source zero already has the four ray-traced visibility planes
    // when the atlas is live. Prints and distant fires still trace here.
    for(let i=u.incidence.value.y>0?1:0;i<3;i++){
      if(u.fireRoot.value.getComponent(i)<0)continue
      const p=u.firePos.value[i]
      if(frustum.intersectsSphere(this.ball.set(p,reach)))sources.push(p)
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
