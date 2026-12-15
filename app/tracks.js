import * as T from 'three'
import {makeStream} from './spray.js'
import vertexShader from './shaders/tread.vert?raw'
import fragmentShader from './shaders/tread.frag?raw'

const layer={Kit:0,Clerk:1,Toller:2,Creel:3}
const life=[19,33,42,29]

// The upper half of the rain field holds dark wet prints and salt.
// Storing their floor height keeps a bridge clear of tracks from below.
export function wetTracks(view,n){
  const {u,mobile}=view
  const span=mobile?4.864:7.424
  const area=new T.Vector4(0,0,0,0)
  u.treadArea={value:area}
  u.wash={value:0}
  const stream=makeStream(mobile?96:224,['plant','sole','load'])
  const mesh=new T.Mesh(stream.geo,new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms:u,depthTest:false,depthWrite:false,
    blending:T.NoBlending,
  }))
  mesh.frustumCulled=false
  const snap=v=>Math.round(v*n/span)*span/n
  let previous=null
  return {
    stream,mesh,
    plant(t,a,k,point){
      const f=a.motion.stance.feet[k],i=layer[a.kind]
      const style=i===3?Math.atan2(f.x*.82,f.z*1.347):0
      const yaw=(i===0&&a.state.moving>2.6?a.state.yaw+f.out:f.yaw)+style
      const weight=i===0?(a.state.crouch?.613:.873):i===2?1.097:1
      stream.append(t,[point.x,point.y,point.z,t],
        [Math.cos(yaw),Math.sin(yaw),a.scale*f.sign,i],
        [u.wash.value,point.y<.08?3.86:1.08,life[i],weight])
    },
    clear(){
      stream.clear()
      area.z=0
      u.wash.value=0
      previous=null
    },
    prepare(p,y){
      const t=u.time.value
      if(previous!==null)u.wash.value+=Math.max(0,t-previous)*u.rain.value
      previous=t
      if(!stream.active(t,43)){area.z=0;return false}
      area.set(snap(p.x),snap(p.z),1/span,Math.round(y))
      return true
    },
  }
}
