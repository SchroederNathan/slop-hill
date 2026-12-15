// Rest axes point down the same axes as the model. Resolve in model
// space so an identical pose can be reused in play and in an exported clip.
import {Vector3,Quaternion,Euler} from 'three'

export const V=(...a)=>new Vector3(...a)
export const Q=()=>new Quaternion()
export const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1)
export const sides=[[1,'_L'],[-1,'_R']]
export const tau=Math.PI*2
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const mix=(a,b,x)=>a+(b-a)*x
export const damp=(hz,dt)=>1-Math.exp(-hz*dt)
export function smooth(a,b,x){
  const t=clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
export const pulse=(a,b,c,d,x)=>smooth(a,b,x)*smooth(d,c,x)
export const gauss=x=>Math.exp(-x*x)
export const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const euler=new Euler()
export function rot(x,y,z,order='XYZ',out=Q()){
  return out.setFromEuler(euler.set(x,y,z,order))
}
const line=V(),pole=V(),axis=V(),joint=V(),startA=Q(),startB=Q(),local=Q(),parentQ=Q()
const turn=Q(),prior=Q(),normal=V(),tangent=V()
function aim(b,delta,rest){
  local.setFromUnitVectors(axis.copy(rest).normalize(),delta.normalize())
  b.bone.quaternion.copy(parentQ.copy(b.parent.world).invert()).multiply(local)
  b.compute()
}

class Joint{
  constructor(bone,parent){
    this.bone=bone
    this.parent=parent
    this.rest=bone.position.clone()
    this.length=this.rest.length()
    this.at=V()
    this.world=Q()
  }
  compute(){
    this.at.copy(this.bone.position)
    this.world.copy(this.bone.quaternion)
    const p=this.parent
    if(p){
      this.at.applyQuaternion(p.world).add(p.at)
      this.world.premultiply(p.world)
    }
    return this
  }
}

export class Pose {
  constructor(mesh){
    this.mesh=mesh
    this.bones=Object.create(null)
    this.order=mesh.skeleton.bones.map(b=>{
      const p=this.bones[b.parent.name]
      if(!p&&b.name!=='Root')throw Error('Missing parent of '+b.name)
      return (this.bones[b.name]=new Joint(b,p))
    })
    this.fk()
  }
  reset(){
    for(const j of this.order){
      j.bone.quaternion.identity()
      j.bone.position.copy(j.rest)
    }
    return this
  }
  fk(){
    for(const j of this.order)j.compute()
    return this
  }
  at(name){return this.bones[name].at}
  q(name){return this.bones[name].bone.quaternion}
  rest(name){return this.bones[name].rest}
  rotate(name,x,y=0,z=0,order='XYZ'){
    return rot(x,y,z,order,this.q(name))
  }
  offset(name,x,y,z){
    const j=this.bones[name]
    return j.bone.position.set(x,y,z).add(j.rest)
  }
  // Solve a two-link chain with an anatomical bending plane. Only the
  // shoulder or hip may have an extra axial rotation. Compensate it at
  // the next joint to keep the end point exactly at the contact.
  solve(upper,lower,end,goal,bend,orientation=null,weight=1,twist=0){
    const a=this.bones[upper],b=this.bones[lower],c=this.bones[end]
    a.compute()
    const p=a.at,l1=b.length,l2=c.length
    if(weight<1){
      startA.copy(a.bone.quaternion)
      startB.copy(b.bone.quaternion)
    }
    line.subVectors(goal,p)
    let d=line.length()
    if(d<1e-13){line.copy(Y);d=1e-13}
    else line.multiplyScalar(1/d)
    d=clamp(d,Math.abs(l1-l2)+.00001,l1+l2-.00001)
    pole.copy(bend).addScaledVector(line,-line.dot(bend))
    if(pole.lengthSq()<.00001)pole.crossVectors(line,Math.abs(line.y)>.9?X:Y)
    pole.normalize()
    const x=(l1*l1+d*d-l2*l2)/(2*d)
    const y=Math.sqrt(Math.max(0,l1*l1-x*x))
    joint.copy(p).addScaledVector(line,x).addScaledVector(pole,y)
    aim(a,normal.subVectors(joint,p),b.rest)
    if(twist){
      turn.setFromAxisAngle(axis.copy(b.rest).normalize(),twist)
      a.bone.quaternion.multiply(turn)
      a.compute()
    }
    aim(b,tangent.copy(p).addScaledVector(line,d).sub(joint),c.rest)
    if(orientation){
      if(weight<1)prior.copy(c.bone.quaternion)
      c.bone.quaternion.copy(b.world).invert().multiply(orientation)
      if(weight<1)c.bone.quaternion.slerp(prior,1-weight)
    }
    if(weight<1){
      a.bone.quaternion.slerp(startA,1-weight)
      b.bone.quaternion.slerp(startB,1-weight)
      a.compute()
      b.compute()
    }
    c.compute()
    return c.at
  }
  // Choose the amount the body must settle to keep both feet reachable.
  settle(hips,list,sink=.22){
    let drop=0
    for(const limb of list){
      const {upper,lower,end,goal}=limb
      const p=this.at(upper),limit=this.bones[lower].length+this.bones[end].length-.001
      const horizontal=(p.x-goal.x)**2+(p.z-goal.z)**2
      const free=Math.sqrt(Math.max(.0001,limit*limit-horizontal))
      drop=Math.max(drop,p.y-goal.y-free)
    }
    drop=Math.min(drop,sink)
    if(drop>0){
      this.bones[hips].bone.position.y-=drop
      this.bones[hips].compute()
      for(const leg of list)this.bones[leg.upper].compute()
    }
    return drop
  }
}

export const fingers=['Thumb','Index','Middle','Ring','Little']
export function grip(pose,side,s,curl,spread=0,tremor=0,at=0){
  for(let i=0;i<5;i++){
    const key=fingers[i],amount=(Array.isArray(curl)?curl[i]:curl)+tremor*Math.sin(at+2.25*i)
    if(!i){
      pose.rotate('Thumb1'+s,.32*amount,.15*side*amount,-.24*side*amount)
      pose.rotate('Thumb2'+s,.53*amount,.19*side*amount,-.28*side*amount)
      pose.rotate('Thumb3'+s,.48*amount,.035*side*amount,-.31*side*amount)
    }else{
      pose.rotate(key+'1'+s,spread*(i-2.11)*.107,.059*side*(i-2)*amount,-side*.91*amount)
      pose.rotate(key+'2'+s,.037*amount,0,-side*1.19*amount)
      pose.rotate(key+'3'+s,.01*amount,0,-side*.721*amount)
    }
  }
}

// A critically damped limit is approached continuously at small time
// steps, including when motion and post processing run at different rates.
export class Spring{
  constructor(){this.x=this.v=0}
  drive(target,frequency,dt,damping=.65){
    let t=Math.min(.18,dt)
    while(t>0){
      const step=Math.min(1/120,t)
      this.v+=((target-this.x)*frequency*frequency-2*damping*frequency*this.v)*step
      this.x+=this.v*step
      t-=step
    }
    return this.x
  }
}
