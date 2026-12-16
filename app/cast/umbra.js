import * as T from 'three'
const {smoothstep,clamp}=T.MathUtils

// The nearest three sets of planted soles damp reflected light under
// a foot. A separate, broader lobe accounts for low and fallen bodies.
export function pressure(view){
  const bodies=Array.from({length:3},()=>new T.Vector4())
  const pads=Array.from({length:18},()=>new T.Vector4(0,0,0,0))
  const opacity=new T.Vector3()
  Object.assign(view.u,{castBed:{value:bodies},pads:{value:pads},mass:{value:opacity}})
  view.contacts=cast=>{
    opacity.setScalar(0)
    for(const pad of pads)pad.w=0
    let i=0
    for(const a of cast){
      if(i>=3||a.distance>12)break
      const {x,z,down=0,yaw,kind,scale=1}=a.state
      const legs=a.motion.stance
      const low=kind==='Creel',wide=kind==='Toller'
      const fade=1-smoothstep(a.distance,8,12)
      const reach=scale*(low?.783:(wide?.553:.411)+down*.29)
      const advance=scale*(low?.045:.031+.151*down)
      bodies[i].set(x+advance*Math.sin(yaw),legs.height,z+advance*Math.cos(yaw),1/(reach*reach))
      opacity.setComponent(i,fade*(low?.47:wide?.361:.28)*(1+.72*down))
      for(let k=0;k<6;k++){
        const b=pads[6*i+k],f=legs.feet[k]
        if(!f)continue
        const foot=a.motion.support?.[k]||f.here
        const forward=low?0:.037*scale
        const lift=a.motion.support?Math.abs(foot.y-legs.height):f.lift
        const hold=fade*(low?.68:.933)*(1-smoothstep(lift,0,.157))
        b.set(foot.x+forward*Math.sin(f.yaw),foot.y,foot.z+forward*Math.cos(f.yaw),hold)
      }
      i++
    }
  }
}

// Four small perspective images share one motion tile. Only a light
// whose volume actually intersects a figure needs a moving occluder.
// These are in addition to the static octahedra and fire ray queries.
export function localShadows(view,lights){
  const camera=new T.PerspectiveCamera()
  camera.layers.set(8)
  // Only the rigs cast these tiles. Skip traversal of the district.
  const {r,u,actors:scene,motionAtlas:map}=view
  const vp=Array.from({length:4},()=>new T.Matrix4())
  const ids=new T.Vector4(-1,-1,-1,-1)
  Object.assign(u,{localVP:{value:vp},localID:{value:ids}})
  const bulbs=lights.map(({p,radius,colour},id)=>({
    p:new T.Vector3(...p),radius,id,power:Math.max(...colour)
  }))
  for(let i=0;i<3;i++)bulbs.push({p:u.firePos.value[i],radius:u.fireRange.value,id:-2-i,power:.8})
  const centroid=new T.Vector3()
  const candidates=[]
  const next=new Set(),previous=new Set()
  return cast=>{
    ids.setScalar(-1)
    candidates.length=0
    if(!cast?.length)return
    for(const lamp of bulbs){
      let best=.00031
      lamp.actor=null
      for(let i=0;i<cast.length;i++){
        const a=cast[i]
        if(a.distance>16)break
        const {x,y,z,kind}=a.state
        const centre=y+a.scale*(kind==='Creel'?.61:1.04)*(1-.42*(a.state.down||0))
        const d2=(lamp.p.x-x)**2+(lamp.p.z-z)**2+(lamp.p.y-centre)**2
        const range=d2/((lamp.radius+.49)**2)
        if(range>=1||d2<.018)continue
        const score=lamp.power*(1-range*range)**2/(.62+d2)/(1+a.distance*.215)
        if(score<best)continue
        lamp.actor=a
        lamp.height=centre
        lamp.d2=d2
        best=score
      }
      if(lamp.actor){
        lamp.score=best*(previous.has(lamp.id)?1.36:1)
        candidates.push(lamp)
      }
    }
    candidates.sort((a,b)=>b.score-a.score)
    next.clear()
    if(!candidates.length)return
    // Bound the vertex work across all the local passes. A shadow
    // texel is much larger than a stitch even a few steps from a light.
    for(const a of cast){
      a.primary=a.mesh.geometry
      a.mesh.geometry=a.levels[a.distance<7.3?2:3]
    }
    scene.overrideMaterial=view.depthMaterial
    const side=map.height/4
    const budget=Math.min(view.mobile?2:4,1+view.shadows)
    for(let i=0;i<Math.min(budget,candidates.length);i++){
      const {p,actor,height,d2,radius,id}=candidates[i]
      centroid.copy(actor.root.position)
      centroid.y=height
      const d=Math.sqrt(d2)
      camera.position.copy(p)
      camera.fov=clamp(2*Math.atan2(2.33,.79*d)*180/Math.PI,55,149)
      camera.near=.072
      camera.far=radius+.2
      camera.lookAt(centroid)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      vp[i].multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      ids.setComponent(i,id)
      next.add(id)
      map.viewport.set((i%2)*side,(i>>1)*side,side,side)
      map.scissor.copy(map.viewport)
      r.setRenderTarget(map)
      r.render(scene,camera)
    }
    scene.overrideMaterial=null
    for(const a of cast)a.mesh.geometry=a.primary
    previous.clear()
    for(const id of next)previous.add(id)
  }
}
