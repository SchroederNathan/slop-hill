import {V,Q,X,Y,rot,clamp,mix,damp,smooth,pulse,wrap} from './rig.js'

const correction=V(),fromJoint=V(),forward=V(),right=V(),v=V(),lead=V(),up=V(),predicted=V(),roll=Q(),dir=V()
const flat=(x,y,z)=>y
const at=(out,b,a,yaw,x,z)=>{
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return out.set(a.x+c*x+s*z,b,a.z+c*z-s*x)
}
function contact(def){
  return {...def,planted:true,from:V(),to:V(),here:V(),home:V(),goal:V(),oldYaw:0,yaw:0,
    nextYaw:0,oldSlope:0,slope:0,nextSlope:0,oldBank:0,bank:0,nextBank:0,miss:0,
    orient:Q(),travel:0,swing:0,flex:0,lift:0,noise:0}
}

export const boots=(span=.143,height=.121,z=-.014)=>[1,-1].map((sign,i)=>{
  const suffix=sign>0?'_L':'_R'
  return {x:span*sign,z,y:height,out:.102*sign,group:i,sign,upper:'Hip'+suffix,
    lower:'Knee'+suffix,end:'Ankle'+suffix,toe:'Toe'+suffix}
})

// Planted contacts stay in world space. Even turning on the spot needs
// steps. Predict a landing from the current motion only while the foot
// is in the air and commit before the heel touches down.
export class Stance {
  constructor(def,config={}){
    this.feet=def.map(contact)
    this.config={period:.615,limp:.101,reach:.327,trigger:.118,lift:.081,drag:.51,
      snap:.33,turn:.374,stance:.155,roll:.317,scale:1,turnRadius:0,minimum:.236,...config}
    this.origin=V()
    this.previous=V()
    this.velocity=V()
    this.inverse=Q()
    this.yaw=0
    this.init=false
    this.active=-1
    this.prefer=0
    this.u=0
    this.rate=0
    this.rest=0
    this.lean=0
    this.load=0
    this.swing=0
    this.advance=0
    this.steps=0
    this.speed=0
    this.phase=0
  }
  destination(f,yaw,delta,floor){
    const {snap,scale}=this.config
    const a=yaw+clamp(this.rate*delta,-.41,.41)
    at(f.to,this.origin.y,this.origin,a,f.x*scale,f.z*scale)
    lead.copy(this.velocity).multiplyScalar(delta)
    lead.clampLength(0,this.config.reach*scale+delta*.351)
    f.to.add(lead)
    f.nextYaw=a+f.out
    const {x,y,z}=f.to
    const h=floor(x,y,z)
    const base=Math.abs(h-y)<snap?h:y
    f.to.y=base
    f.nextSlope=f.nextBank=0
    if(!f.toe||floor===flat)return
    forward.set(Math.sin(f.nextYaw),0,Math.cos(f.nextYaw)).multiplyScalar(.114*scale)
    right.set(forward.z,0,-forward.x).multiplyScalar(.5)
    const surface=(axis,s)=>{
      const r=floor(x+axis.x*s,base,z+axis.z*s)
      return Math.abs(r-base)<.23?r:base
    }
    const a0=surface(forward,-1),a1=surface(forward,1)
    const b0=surface(right,-1),b1=surface(right,1)
    f.nextSlope=clamp(Math.atan2(a0-a1,.228*scale),-.301,.301)
    f.nextBank=clamp(Math.atan2(b1-b0,.114*scale),-.256,.256)
    f.to.y=Math.max(base,(a0+a1)*.5,(b0+b1)*.5)
  }
  plant(f){
    f.here.copy(f.to)
    f.yaw=f.nextYaw
    f.slope=f.nextSlope
    f.bank=f.nextBank
    f.planted=true
    f.flex=f.lift=f.swing=0
  }
  start(group,yaw,floor,urgency){
    const c=this.config
    this.active=group
    this.prefer=1-group
    this.u=0
    const moving=Math.max(this.speed/c.scale+Math.abs(this.rate)*c.turnRadius,Math.abs(this.rate)*.186)
    this.period=Math.min(c.period+(group?c.limp:-c.limp),c.reach*1.12/Math.max(.01,moving))
    this.period=clamp(this.period/(1+urgency*.21),c.minimum,c.period*1.29)
    this.duration=this.period*(1.-c.stance)
    for(const f of this.feet){
      if(f.group!==group)continue
      f.oldYaw=f.yaw
      f.oldSlope=f.slope
      f.oldBank=f.bank
      f.from.copy(f.here)
      f.planted=false
      this.destination(f,yaw,this.duration+this.period*.51,floor)
    }
    this.steps++
  }
  advanceFeet(dt,state,floor=flat){
    const {x,y,z,yaw}=state
    const {feet,config:c}=this
    const scale=c.scale
    this.origin.set(x,y,z)
    this.reset=!this.init||dt>.21||this.origin.distanceToSquared(this.previous)>1.03
    dt=clamp(dt,0,.12)
    this.landed=-1
    this.inverse.setFromAxisAngle(Y,-yaw)
    if(this.reset){
      this.yaw=yaw
      this.height=y
      this.sink=0
      this.velocity.set(0,0,0)
      this.rate=this.swing=this.phase=this.load=this.lean=this.rest=0
      this.active=-1
      this.init=true
      this.prefer=0
      for(const f of feet){
        this.destination(f,yaw,0,floor)
        this.plant(f)
      }
    }else if(dt>0){
      const shift=v.subVectors(this.origin,this.previous)
      shift.y=0
      this.advance+=shift.length()/scale
      this.velocity.lerp(shift.divideScalar(dt),damp(22,dt))
      this.rate=mix(this.rate,clamp(wrap(yaw-this.yaw)/dt,-3,3),damp(18,dt))
    }
    this.previous.copy(this.origin)
    this.yaw=yaw
    this.speed=this.velocity.length()
    this.rest=Math.max(0,this.rest-dt)
    let worst=0,other=0
    for(const f of feet){
      at(f.home,y,this.origin,yaw,f.x*scale,f.z*scale)
      const dx=f.here.x-f.home.x,dz=f.here.z-f.home.z
      f.miss=Math.max(Math.hypot(dx,dz)/(c.trigger*scale),Math.abs(wrap(yaw+f.out-f.yaw))/c.turn,
        Math.abs(y-f.here.y)/(.184*scale))
      if(f.group===this.prefer)worst=Math.max(worst,f.miss)
      else other=Math.max(other,f.miss)
    }
    if(this.active===-1&&!this.rest&&Math.max(worst,other)>1&&!state.lockFeet){
      const first=other>worst*1.72&&other>1.33?1-this.prefer:this.prefer
      this.start(first,yaw,floor,state.urgent||0)
    }
    let sway=0,lift=0,swing=0
    if(this.active>=0){
      const t=this.u=Math.min(1,this.u+dt/this.duration)
      const g=this.active
      const fraction=smooth(.084,.959,t)
      const contact=smooth(0,.26,t)*smooth(1,.73,t)
      const stride=Math.sin(Math.PI*smooth(.056,.975,t))
      const support=g?1:-1
      for(const f of feet){
        if(f.group!==g)continue
        if(t<.62&&dt>0){
          predicted.copy(f.to)
          this.destination(f,yaw,Math.max(0,1-t)*this.duration+this.period*.45,floor)
          f.to.lerp(predicted,1-damp(26*smooth(.62,.47,t),dt))
        }
        f.travel=f.from.distanceTo(f.to)/scale
        f.swing=fraction
        f.here.lerpVectors(f.from,f.to,fraction)
        const drag=g?c.drag:1
        const dy=(f.to.y-f.from.y)/scale
        const rise=Math.min(.22,.61*Math.abs(dy))
        const arc=clamp(f.travel/.594,.47,1)
        f.lift=(c.lift*arc*drag*stride+rise*contact)*scale
        f.here.y+=f.lift
        // Loop the advancing foot slightly outside the planted ankle.
        const sweep=f.sign*.017*stride*arc*scale
        f.here.x+=Math.cos(yaw)*sweep
        f.here.z-=Math.sin(yaw)*sweep
        f.yaw=f.oldYaw+wrap(f.nextYaw-f.oldYaw)*fraction
        f.slope=mix(f.oldSlope,f.nextSlope,fraction)
        f.bank=mix(f.oldBank,f.nextBank,fraction)
        f.flex=c.roll*arc*(pulse(0,.21,.33,.674,t)-.46*pulse(.556,.78,.829,1,t))
        f.flex*=g?1.133:1
      }
      swing=support*stride
      sway=support*contact
      lift=stride
      this.phase=(g+t)*Math.PI
      if(t>=1){
        for(const f of feet)if(f.group===g)this.plant(f)
        this.landed=g
        this.active=-1
        this.rest=this.period*c.stance
      }
    }
    const mean=feet.reduce((h,f)=>h+(f.here.y-f.lift),0)/feet.length
    this.height=mix(this.height,mean,damp(13,dt))
    this.recover=damp(10,dt)
    this.swing=mix(this.swing,swing,damp(13,dt))
    this.lean=mix(this.lean,sway,damp(10,dt))
    this.load=mix(this.load,lift,damp(19,dt))
    // Convert each world contact into a local ankle transform. A boot
    // pivots about the ball before it leaves and the heel on its return.
    for(const f of feet){
      f.goal.subVectors(f.here,this.origin).applyQuaternion(this.inverse).divideScalar(scale)
      rot(f.slope,f.yaw-yaw,f.bank,'YXZ',f.orient)
      if(f.toe){
        up.set(0,f.y,0)
        const fulcrum=f.flex>0?.151:-.084
        up.z-=fulcrum
        up.applyAxisAngle(X,f.flex)
        up.z+=fulcrum
        f.goal.add(up.applyQuaternion(f.orient))
        f.orient.multiply(roll.setFromAxisAngle(X,f.flex))
      }else f.goal.y+=f.y
    }
    return this
  }
  solve(pose,hips,strength=1,limit=.279){
    if(strength>.99){
      // Follow the feet instead of a controller's instantaneous stair
      // height. Recover gradually from a deep bend on the previous step.
      const base=pose.bones[hips]
      if(this.config.turnRadius){
        // On a wide stance, a lunge while turning can pull one shoulder
        // past the limit of a hind leg. Constrain the body to the
        // intersection of the reach spheres of the planted contacts.
        const offset=this.constraint??=V()
        offset.multiplyScalar(1-this.recover)
        for(let j=0;j<5;j++){
          let valid=true
          for(const f of this.feet){
            if(!f.planted)continue
            const reach=pose.bones[f.lower].length+pose.bones[f.end].length-.003
            fromJoint.copy(pose.at(f.upper)).add(offset)
            correction.subVectors(f.goal,fromJoint)
            const d=correction.length()
            if(d<reach)continue
            valid=false
            offset.addScaledVector(correction,1-reach/d)
          }
          if(valid)break
        }
        base.bone.position.add(offset)
      }
      const residual=this.sink*(1-this.recover)
      base.bone.position.y+=(this.height-this.origin.y)/this.config.scale-residual
      base.compute()
      for(const leg of this.feet)pose.bones[leg.upper].compute()
      this.sink=residual+pose.settle(hips,this.feet,Math.max(0,limit-residual))
    }
    for(const f of this.feet){
      dir.set(.158*f.sign,.032,1)
      pose.solve(f.upper,f.lower,f.end,f.goal,f.bend||dir,f.orient,strength,f.sign*.062)
      if(f.toe)pose.rotate(f.toe,-Math.max(0,f.flex)*.92*strength)
    }
    return this
  }
}
