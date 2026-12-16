import * as T from 'three'
import {random,clamp} from '../world/build.js'
import {leaf} from '../world/leaves.js'
import {magnification} from './projection.js'
import {support,release,sample,flightBuffer} from './leaf-flight.js'

// A triangle on a deciduous spray is an emitter. Never emit out of a
// trunk, a conifer, or an arbitrary volume around the camera.
export function sprays(stand){
  const sources=[],r=random(811373)
  const a=new T.Vector3(),b=a.clone(),c=a.clone()
  for(const {meshes,items,id} of stand){
    if(!['jacaranda_tree','tree_small_02','island_tree_01','island_tree_02'].includes(id))continue
    const g=meshes[0].geometry,idx=g.index.array,{ink,position,chart}=g.attributes
    const candidates=[]
    for(let j=0;j<idx.length;j+=3){
      const i=idx[j],layer=ink.getW(i)
      if((layer===33||layer===34)&&chart.getY(i)>.245)candidates.push(j)
    }
    if(!candidates.length)continue
    for(const item of items){
      const big=id==='jacaranda_tree'
      const n=Math.round((big?17:6)*Math.min(1.4,item.scale))
      for(let i=0;i<n;i++){
        const j=candidates[Math.floor(r()*candidates.length)]
        a.fromBufferAttribute(position,idx[j])
        b.fromBufferAttribute(position,idx[j+1])
        c.fromBufferAttribute(position,idx[j+2])
        const point=a.clone().add(b).add(c).multiplyScalar(1/3).applyMatrix4(item.matrix)
        const kind=Math.floor(r()*5)
        const size=r(.078,.159)*(kind===2?1.21:1)
        const cycle=r(21.38,34.165)
        const scale=new T.Vector3(size*(kind===2?.89:.571),r(.018,.061),size)
        sources.push({point,seed:Math.floor(r(0,2147483647)),kind,scale,cycle,offset:r(0,cycle)})
      }
    }
  }
  return sources
}

export function shedding(view,groups,blocks,geometry){
  const sources=sprays(groups),level=support(blocks),path=flightBuffer()
  const meshes=Array.from({length:5},(_,i)=>{
    const count=sources.reduce((n,s)=>n+(s.kind===i),0)
    const mesh=new T.InstancedMesh(geometry(leaf(i)),view.instancedSolids,count)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    mesh.layers.enable(7)
    view.add(mesh,0,false)
    return mesh
  })
  const matrix=new T.Matrix4(),position=new T.Vector3(),scale=new T.Vector3()
  const angles=new T.Euler(0,0,0,'YXZ'),rotation=new T.Quaternion(),pose=new Float64Array(6)
  const footprints=view.u.passage.value
  view.shedding=meshes
  // On full desktop, cache the first cycle during loading and check
  // six distant sources per frame as the wind changes. The visible
  // set always gets the correct path immediately, including time cuts.
  const budget=view.preload?6:0
  let cursor=0
  view.scatter=(time,eye)=>{
    const weather=view.exposureWeather??view.options.weather
    const range=(view.mobile||view.eco?31:49)*Math.min(2.5,magnification(view.camera))
    const cut=(range+22)**2
    for(const mesh of meshes)mesh.count=0
    const first=cursor
    const end=view.preload?sources.length:Math.min(sources.length,first+budget)
    cursor=end===sources.length?0:end
    for(let i=0;i<sources.length;i++){
      const s=sources[i],away=s.point.distanceToSquared(eye)>cut
      if(away&&(i<first||i>=end))continue
      const cycle=Math.floor((time+s.offset)/s.cycle)
      const start=cycle*s.cycle-s.offset,age=time-start
      if(s.cycle-age<.001)continue
      if(cycle!==s.epoch||s.weather!==weather){
        s.epoch=cycle
        s.weather=weather
        s.flight=release(s.seed+Math.imul(1744001,cycle),s.point,start,weather,level,path)
      }
      if(away||!s.flight)continue
      const elapsed=sample(s.flight,age,pose)
      position.fromArray(pose)
      const d=position.distanceToSquared(eye)
      if(d>=range*range)continue
      let lift=0,roll=0
      if(elapsed>0&&d<28){
        // A dry, settled leaf turns up on edge in the passing wake.
        // A rain-soaked one clings to the surface.
        let strongest=0
        for(let j=0;j<footprints.length-1;j++){
          const p=footprints[j]
          const weight=p.w*(1-p.w)*4*(1-s.flight.wet*.974)
          if(weight<=strongest)continue
          const dx=position.x-p.x,dy=position.y-p.y,dz=position.z-p.z
          const kick=weight*(1-(dx*dx+dy*dy+dz*dz)*2.72)
          if(kick>strongest){
            strongest=kick
            roll=dx<0?-kick:kick
          }
        }
        lift=.139*strongest*clamp(elapsed*6.3)
        position.y+=lift
        position.x+=.098*roll
      }
      const gain=clamp((range-Math.sqrt(d))*.477)*clamp(age*6)*clamp((s.cycle-age)*.204)
      if(gain<.006)continue
      angles.set(pose[4]+lift*5.19,pose[3]+roll*.86,pose[5]+roll*1.17)
      rotation.setFromEuler(angles)
      scale.copy(s.scale).multiplyScalar(gain)
      const mesh=meshes[s.kind]
      mesh.setMatrixAt(mesh.count++,matrix.compose(position,rotation,scale))
    }
    for(const mesh of meshes){
      mesh.visible=!!mesh.count
      if(mesh.visible){
        const a=mesh.instanceMatrix
        a.clearUpdateRanges()
        a.addUpdateRange(0,mesh.count*16)
        a.needsUpdate=true
      }
    }
  }
}
