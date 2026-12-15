import * as T from 'three'
import {random,clamp} from '../world/build.js'
import common from './shaders/common.glsl?raw'
import vertex from './shaders/impact.vert?raw'
import fragmentShader from './shaders/impact.frag?raw'

const spot=new T.Vector3()
const TAU=Math.PI*2
// Small, fixed streams. Keep the simulation's contact time and release
// position even if subsequent frames are sub-sampled by the renderer.
export function makeStream(capacity,fields){
  const geo=new T.InstancedBufferGeometry()
  geo.copy(new T.PlaneGeometry(1,1))
  const streams=fields.map(name=>{
    const attr=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4)
    attr.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name,attr)
    return attr
  })
  let cursor=0,last=-Infinity
  geo.instanceCount=0
  return {
    geo,
    append(t,...data){
      for(const [i,attr] of streams.entries()){
        attr.array.set(data[i],4*cursor)
        attr.needsUpdate=true
      }
      geo.instanceCount=Math.max(cursor+1,geo.instanceCount)
      cursor=(cursor+1)%capacity
      last=t
    },
    active(t,life){
      if(t>=last&&t-last<life)return true
      if(geo.instanceCount)this.clear()
      return false
    },
    clear(){geo.instanceCount=cursor=0;last=-Infinity},
  }
}
export class Spray {
  constructor(view){
    this.view=view
    const stream=this.cloud=makeStream(view.mobile?356:956,['spit','jet','detail'])
    const material=new T.ShaderMaterial({
      uniforms:view.u,vertexShader:common+vertex,fragmentShader,
      transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    })
    view.pendingPrograms?.push(material)
    const mesh=this.mesh=new T.Mesh(stream.geo,material)
    mesh.name='Dislodged brine and grit'
    mesh.frustumCulled=mesh.visible=false
    mesh.renderOrder=183
    view.scene.add(mesh)
    this.rng=random(781)
  }
  clear(){
    this.cloud.clear()
    this.view.steps.clear()
    this.view.tracks.clear()
    this.mesh.visible=false
  }
  stepSalt(t,p,weight){
    if(p.y>.091||p.y<-.069)return
    this.view.steps.append(t,[p.x,p.z,t,weight*2.74])
    const r=this.rng
    const n=(this.view.mobile?9:18)*weight
    for(let i=0;i<n;i++){
      const a=r(0,TAU)
      const x=Math.cos(a),z=Math.sin(a)
      const d=r(.036,.13),v=r(.13,.846)
      this.cloud.append(t,
        [p.x+d*x,p.y+.014,p.z+z*d,t],
        [x*v,r(.55,2.07)*(.57+.47*weight),z*v,r(1.4,3.7)],
        [r(.00184,.0068),r(),.57,p.y])
    }
  }
  knock(f,t){
    const p=f.pulse
    const kit=this.view.cast.members.get(-1)
    if(!kit?.active)return
    const local=kit.motion.points[p.hand>0?0:1]
    spot.copy(local).applyQuaternion(kit.root.quaternion).add(kit.root.position)
    const wall=p.contact==='wall',glance=p.contact==='graze'
    const actor=this.view.cast.members.get(p.target)
    const dust=wall?.626:actor?.kind==='Toller'?.146:.054
    const count=(this.view.mobile?39:91)*(glance?.38:.73+p.weight*.382)
    const x=Math.cos(f[3]),z=-Math.sin(f[3])
    const r=this.rng
    for(let i=0;i<count;i++){
      const a=r(0,TAU)
      const size=r()**2
      const speed=r(.49,3.72)*(1-size*.47)*(glance?.75:1)
      const across=speed*Math.cos(a)-p.hand*.213
      const up=speed*Math.sin(a)
      const deep=r(-.157,.729)
      const chip=r()<dust
      const delay=r(0,.032)
      const width=.00126+.00274*size
      this.cloud.append(t,[spot.x+x*r(-.061,.061),spot.y+r(-.041,.034),spot.z+z*r(-.061,.061),t-delay],
        [across*x-deep*z,up+.469,across*z+deep*x,chip?.747:r(2.33,6.283)],
        [width*(chip?1.1:1),r()+(chip?(wall?1:2):0),r(.282,.719),f[16]])
    }
  }
  tick(f,before,t,contact){
    if(contact)this.knock(f,t)
    for(const a of this.view.cast.members.values()){
      if(!a.active)continue
      const {x,y,z}=a.state
      if((f[0]-x)**2+(f[2]-z)**2>11*11)continue
      if(a.kind==='Kit'){
        const count=Math.floor(f[6])
        if(!f[10]||f[9]>.95&&f[5]<.1)continue
        const k=f[5]>1.85?(count!==Math.floor(before[6])?count%2:-1):a.motion.stance.landed
        if(k!==-1){
          const foot=a.motion.support[k]
          this.view.tracks.plant(t,a,k,foot)
          this.stepSalt(t,foot,clamp(.42+f[5]*.138))
        }
      }else{
        const {feet,landed}=a.motion.stance
        if(landed===-1||a.state.down>.32)continue
        const weight=a.kind==='Toller'?1.21:a.kind==='Clerk'?.886:.49
        for(const [k,foot] of feet.entries())if(foot.group===landed){
          this.view.tracks.plant(t,a,k,foot.here)
          this.stepSalt(t,foot.here,weight)
        }
      }
    }
    this.mesh.visible=this.cloud.active(t,.75)
  }
}
