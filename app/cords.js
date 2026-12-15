import * as T from 'three'
import {jack,topY,pickupY,restY,outlets,ferrules} from '../world/benches.js'
import {clamp,finishes} from '../world/build.js'

const N=34,step=1/120,div=9
const along=new T.Vector3(),side=new T.Vector3(),normal=new T.Vector3(),dir=new T.Vector3()
const unit=new T.Vector3(1,0,0),delta=new T.Vector3()
const smooth=t=>t*t*(3-2*t)

// The cloth lead has a fixed length. It leaves each strain relief
// perpendicularly, slips across the lip and drapes in front of the desk.
export class Cord {
  constructor(view,plug,k){
    this.x=outlets[k]
    this.k=k
    this.ds=1.236/N
    this.plug=plug
    this.from=new T.Vector3()
    this.to=new T.Vector3()
    this.p=Array.from({length:N+1},(_,i)=>new T.Vector3(this.x,-.221,.1+i*.01))
    this.previous=this.p.map(v=>v.clone())
    const geo=new T.BufferGeometry()
    this.geo=geo
    const n=(N+1)*div,idx=[]
    this.pos=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
    this.ns=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
    const colour=new T.BufferAttribute(new Uint8Array(n*4),4)
    const uv=new T.BufferAttribute(new Float32Array(n*2),2)
    const tone=ferrules[k]
    for(let i=0;i<=N;i++)for(let j=0;j<div;j++){
      const a=div*i+j,b=div*i+(j+1)%div
      if(i<N)idx.push(a,b,a+div,b,b+div,a+div)
      const wear=(i+j*2)%6?.68:.451
      colour.setXYZW(a,(tone>>16)*wear,((tone>>8)&255)*wear,(tone&255)*wear,finishes.COAT)
      uv.setXY(a,j/div,i*.42)
    }
    geo.setIndex(idx)
    geo.setAttribute('normal',this.ns)
    geo.setAttribute('position',this.pos)
    geo.setAttribute('ink',colour)
    geo.setAttribute('chart',new T.BufferAttribute(new Float32Array(n*2),2))
    geo.setAttribute('uv',uv)
    const mesh=new T.Mesh(geo,view.solids)
    mesh.name='Exchange cord '+(k+1)
    mesh.frustumCulled=false
    mesh.layers.enable(2)
    plug.parent.add(mesh)
    this.clock=0
    this.clear()
  }
  clear(){this.socket=-1;this.age=9}
  anchors(){
    const {p,x,plug}=this
    p[0].set(x,pickupY,.071)
    p[1].copy(p[0]);p[1].z+=this.ds
    p[N].copy(plug.position);p[N].z+=.143
    p[N-1].copy(p[N]);p[N-1].z+=this.ds
  }
  fall(){
    const {p,previous,ds}=this
    for(let i=2;i<N-1;i++){
      const v=p[i],last=previous[i]
      delta.subVectors(v,last).multiplyScalar(.967)
      delta.y-=step*step*9.81
      last.copy(v)
      v.add(delta)
    }
    for(let k=0;k<18;k++){
      for(let j=1;j<N-1;j++){
        const i=k%2?j:N-1-j
        const a=p[i],b=p[i+1]
        dir.subVectors(b,a)
        const gain=1-ds/Math.max(.0001,dir.length())
        if(i>1)a.addScaledVector(dir,gain*(i===N-2?1:.5))
        if(i<N-2)b.addScaledVector(dir,-gain*(i===1?1:.5))
      }
      for(let i=2;i<N-1;i++){
        const v=p[i]
        const lip=.142+.014*this.k
        v.z=Math.max(v.z,.086)
        if(v.y<-.466&&v.z<lip+.24){
          if(v.z>lip+.193&&v.y<-.508)v.z=lip+.24
          else{v.y=-.466;v.z=Math.min(lip+.24,v.z+.00019)}
        }
      }
    }
  }
  deform(){
    const {p,ns,pos}=this
    side.copy(unit)
    for(let i=0;i<=N;i++){
      along.subVectors(p[Math.min(N,i+1)],p[Math.max(0,i-1)]).normalize()
      normal.crossVectors(along,side).normalize()
      side.crossVectors(normal,along).normalize()
      const rad=.0076+.0005*Math.cos(i*2.6)
      for(let j=0;j<div;j++){
        const a=j*Math.PI*2/div+i*.61,h=div*i+j
        dir.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(normal,Math.sin(a))
        ns.setXYZ(h,dir.x,dir.y,dir.z)
        delta.copy(p[i]).addScaledVector(dir,rad)
        pos.setXYZ(h,delta.x,delta.y,delta.z)
      }
    }
    ns.needsUpdate=pos.needsUpdate=true
  }
  place(){
    const {plug}=this
    const t=clamp(this.age/.366)
    plug.position.lerpVectors(this.from,this.to,smooth(clamp(1.66*t-.33)))
    if(t===1)plug.position.copy(this.to)
    else plug.position.z+=.128*Math.sin(Math.PI*t)
    this.anchors()
  }
  advance(number,dt,reset=false){
    const {plug}=this
    if(this.socket===number&&this.age>3.2&&!reset)return
    let cold=false
    if(this.socket!==number||reset){
      cold=reset||this.socket===-1
      this.socket=number
      this.from.copy(plug.position)
      this.to.set(number?jack(number-1):this.x,number?topY:restY,.026)
      this.age=cold?4:0
    }
    if(cold){
      this.place()
      for(let i=2;i<N-1;i++){
        const f=i/N,a=Math.sin(f*Math.PI),q=this.p[i]
        q.lerpVectors(this.p[1],this.p[N-1],f)
        q.y-=.306*a
        q.z+=.291*a
        this.previous[i].copy(q)
      }
      for(let k=0;k<97;k++)this.fall()
    }else{
      this.clock+=Math.min(.1,dt)
      while(this.clock>=step){
        this.age+=step
        this.place()
        this.fall()
        this.clock-=step
      }
    }
    this.deform()
  }
}
