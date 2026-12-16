import * as T from 'three'

// All receiver programs use the same lighting, including the skinned
// figures and reflected scene. Share one WebGL 2 buffer so switching
// material no longer uploads the same light and shadow arrays each time.
// Keep the fields in std140 order for both GLSL and Three's UniformsGroup.
const fields=[
  'vec3 firePos[3]','vec3 fireColour[3]','vec3 origins[4]',
  'vec3 bPosition[9]','vec3 bNormal[9]','vec3 bPower[9]',
  'vec4 pads[18]','vec4 castBed[3]',
  'mat4 motionVP[4]','vec4 motionZone[4]','mat4 localVP[4]','vec4 localID','vec3 mass',
  'vec3 gridStart','vec3 gridStep','vec3 gridDims',
  'vec3 sunDir','vec3 skyGain','vec3 directGain','vec3 sunTint',
  'vec3 flashOrigin','vec3 flashColour','vec3 flashDir','vec3 flashCone',
  'mat4 sunNearVP','mat4 sunFarVP','mat4 flashVP','mat4 wheelVP','vec3 wheelHub',
]
const names=fields.map(field=>field.split(' ')[1].split('[')[0])
// An instance name keeps the fields out of the ordinary uniform list.
// The same shader chunks still supply individual uniforms in other passes.
const header=[
  'layout(std140) uniform StreetLights {',...fields.map(field=>field+';'),'} street;',
  ...names.map(name=>'#define '+name+' street.'+name),'',
].join('\n')

// Slightly outside the shader's squared-distance cutoff of 42 m².
const reach=6.5

// The per-pixel tree walk is only needed inside the uncached shadow
// volumes. Keeping the loop in every material costs GPU registers even
// when no fragment executes it. Keep the same uniforms for both shaders.
export class FireReceivers {
  constructor(){
    this.ball=new T.Sphere()
    this.lights=new T.UniformsGroup().setName('StreetLights').setUsage(T.DynamicDrawUsage)
    this.shaders=new Map()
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
  bindLights(uniforms){
    for(const name of names)this.lights.add(uniforms[name])
  }
  material(params){
    const source=params.fragmentShader
    let fragmentShader=this.shaders.get(source)
    if(!fragmentShader){
      fragmentShader=source
      for(const field of fields)fragmentShader=fragmentShader.replace('uniform '+field+';','')
      fragmentShader=header+fragmentShader
      this.shaders.set(source,fragmentShader)
    }
    params={...params,fragmentShader,uniformsGroups:[this.lights]}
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
