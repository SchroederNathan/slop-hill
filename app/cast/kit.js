import {Matrix4} from 'three'
import {V,Q,X,Y,Z,sides,clamp,damp,mix,smooth,pulse,gauss,grip,rot,Spring} from './rig.js'
import {boots,Stance} from './stance.js'

const across=V(),vertical=V(),forward=V(),back=V(),wrist=V()
const goal=V(),guide=V(),aim=V(),elbow=V(),bend=V(),origin=V()
const from=Q(),twist=Q(),q=Q(),basis=new Matrix4()
const {cos,sin,PI}=Math
const resting=[.37,.246,.331,.459,.562]
const closed=[1.13,1.328,1.312,1.291,1.244]
const spread=[.302,.014,.129,.262,.346]
const ankle=.151
const elevation=.121
export const lead=.154
export const contact=.4667

// The camera at the eyes looks down +Z in the rig's frame. A raised
// glove follows the view while feet, hips and clothing stay in the world.
function toward(out,x,y,z,eyeY,pitch){
  return out.set(x,y*cos(pitch)+z*sin(pitch)+eyeY,z*cos(pitch)-y*sin(pitch)+lead)
}
function wristFrame(out,down,normal){
  vertical.copy(down).normalize().negate()
  forward.crossVectors(normal,vertical)
  if(forward.lengthSq()<1.e-6)forward.crossVectors(Z,vertical)
  forward.normalize()
  across.crossVectors(vertical,forward)
  return out.setFromRotationMatrix(basis.makeBasis(across,vertical,forward))
}
function thumbAim(sign){
  const chain=Q()
  const arc=(from,to)=>{
    const local=to.applyQuaternion(chain.clone().invert()).normalize()
    const q=Q().setFromUnitVectors(from.normalize(),local)
    chain.multiply(q)
    return q
  }
  const part=(x,y,z)=>V(x*sign,y,z)
  return [
    arc(part(-8,-30,21.84),part(-29,-25,9)),
    arc(part(-8,-23,13.1),part(-15,-22,3)),
    arc(part(-4,-16,6.55),part(-2,-16,-8))
  ]
}
const tucked=[thumbAim(1),thumbAim(-1)]
function handed(p,s,sign,amount,lift){
  for(let i=0;i<5;i++){
    fingers[i]=mix(resting[i],closed[i],amount)
    fingers[i]=mix(fingers[i],spread[i],lift)
  }
  grip(p,sign,s,fingers,.39*(1-amount)+.27*lift)
  const curl=smooth(.01,.955,amount)*(1-lift)
  const target=tucked[sign>0?0:1]
  for(let i=0;i<3;i++)p.q('Thumb'+(i+1)+s).slerp(target[i],curl)
}
const fingers=new Array(5)
const lower=V(0,-1,0)
const swingAt=(x)=>pulse(.029,.207,.226,.386,x)
const releaseAt=(x)=>pulse(.2,.468,.491,.92,x)
const protectAt=(x)=>pulse(0,.221,.579,.936,x)

export class Kit {
  constructor(pose){
    this.pose=pose
    this.stance=new Stance(boots(ankle,elevation),{
      reach:.669,trigger:.196,period:.498,limp:0,lift:.137,drag:.96,turn:.434,
      stance:.17,minimum:.148,roll:.464,turnRadius:.127,
    })
    this.points=[V(),V()]
    this.extension=[0,0]
    this.cord=new Spring()
    this.balance=new Spring()
    this.air=0
    this.travel=V(0,0,1)
    this.support=[V(),V()]
  }
  legs(dt,state,floor,run){
    const g=this.stance
    const fast=smooth(1.73,3.36,state.moving||0)
    if(fast){
      // Cross from planted steps to running. Phase is measured in
      // metres walked, with a matching heel impact at each full stride.
      aim.copy(g.velocity).applyQuaternion(g.inverse)
      if(aim.lengthSq()>.08)this.travel.lerp(aim.normalize(),damp(21,dt))
      const size=.70+.074*state.moving
      const c=Math.cos(state.yaw),s=Math.sin(state.yaw)
      for(const [k,f] of g.feet.entries()){
        let t=(state.stride+k)*.5
        t-=Math.floor(t)
        const toe=.394-.091*run,mid=.5*toe
        const phase=clamp((t-toe)/(1-toe))
        const lift=sin(phase*PI)**2
        const heel=gauss((phase-.4)*4.51)*lift
        const along=(mid-t+smooth(0,1,phase))*size*2
        const x=f.x+along*this.travel.x
        const z=f.z+along*this.travel.z
        const h=floor?.(state.x+c*x+s*z,state.y,state.z+c*z-s*x)??state.y
        const rise=clamp(h-state.y,-.24,.24)+lift*(.094+.119*run)+heel*.091*run
        const flex=.397*lift+.911*run*heel-.141*lift*smooth(.47,.84,phase)
        const ankleY=f.y+rise+.043*sin(flex)
        f.goal.lerp(goal.set(x,ankleY,z),fast)
        f.orient.slerp(rot(flex,f.out,0,'YXZ',q),fast)
        f.flex=mix(f.flex,flex,fast)
      }
    }
    for(const [k,f] of g.feet.entries()){
      this.support[k].copy(f.goal).addScaledVector(guide.copy(Y).applyQuaternion(f.orient),-f.y)
      this.support[k].applyAxisAngle(Y,state.yaw).add(g.origin)
    }
  }
  update(dt,state,floor){
    const {time:t,pitch=0,strike=0,hand=-1,guard=0,ready=0,inspect=0,
      shock=0,side=1,jolt=0,impact=0,effort=0,crouch=0,breath=0,grounded=true,
      stride=0,force=0,connect=0,reach=1,moving=0,glance=0,weight=0,sway=1}=state
    const g=this.stance.advanceFeet(dt,state,floor),p=this.pose
    const walk=clamp(moving/2.37),run=smooth(2.64,5.1,moving)
    const angle=stride*PI,step=sin(angle)*walk
    const gasp=sin(t*1.89+.113*stride)*(.004+.016*breath+.011*effort)*sway
    this.air=mix(this.air,grounded?0:1,damp(15,dt))
    const jump=this.air
    const hit=pulse(0,.091,.238,.987,shock)
    const stumble=.047*hit+.06*impact+.023*jolt
    const wind=swingAt(strike),thrust=releaseAt(strike),guarding=protectAt(strike)
    const bounce=gauss((strike-.59)*14)*connect
    const lift=clamp(Math.max(ready,guard,guarding,force))
    const backstep=this.balance.drive(.33*run+.54*guard+.27*jolt+.35*lift,14.,dt)
    const lowerBody=.468*crouch+.046*run+.025*walk+.059*backstep+stumble+.067*jump
    const roll=-hand*(.463*thrust-.309*wind)+side*.234*hit-.11*step
    const lean=thrust*clamp((reach-.57)/.27)
    const heave=.024*walk*sin(angle*2)+.06*jump
    const cable=this.cord.drive(-.21*step-.38*roll+.11*hit,10.1,dt,.38)
    p.reset()
    // The clock hands share the cuff's axis. Take up slack at every
    // second, then settle a fraction back against the next tooth.
    const elapsed=state.elapsed||0
    if(elapsed){
      const whole=Math.floor(elapsed),part=elapsed-whole
      const tick=whole<1?0:whole-Math.exp(-56*part)*Math.cos(112*part)
      p.rotate('Seconds',-tick*PI/30)
      p.rotate('Minutes',-whole*PI/1800)
      p.rotate('Hours',-whole*PI/21600)
    }
    p.offset('Hips',-.019*step-.012*roll,-lowerBody+heave,-.187*crouch-.049*guard-.029*walk+.046*lean)
    p.rotate('Hips',.182*crouch,.37*roll+.15*step,-.046*step)
    p.rotate('Belly',.195*crouch+.098*run+.13*guard+.084*backstep,.304*roll,.054*step)
    p.rotate('Chest',.016+.164*crouch+.141*run-.058*thrust+.19*hit-.061*wind,
      .419*roll-.093*step,-hand*.093*thrust+.128*side*hit)
    p.offset('Chest',.036*hand*thrust,gasp+.016*thrust-.013*guard,.038*thrust-.029*wind+.04*lean)
    p.rotate('Hood',-pitch-.482*crouch-.11*guard-.15*run,-.803*roll,.04*step)
    for(const [sign,s] of sides){
      const flex=(sign===hand?thrust-.4*wind:-.34*guarding)+(sign>0?.877*inspect:0)
      p.rotate('Clavicle'+s,-.148*guard,-sign*(.373*flex+.136*guard),sign*(.113*flex+.192*guard))
      p.offset('Clavicle'+s,sign*.027*flex,.012*flex,.068*flex)
      p.rotate('Cord'+s,-.178*crouch+.176*cable+.096*heave,0,cable*.151+sign*.082*hit)
    }
    p.fk()
    this.legs(dt,state,floor,run)
    g.solve(p,'Hips',1-jump,.156)
    if(jump>.034)for(const [sign,s] of sides){
      p.q('Hip'+s).multiply(rot(-jump*(.37+.15*sign),0,0,'XYZ',q))
      p.q('Knee'+s).multiply(rot(.63*jump,0,0,'XYZ',q))
    }
    p.fk()
    const eyeY=state.eyeY??(1.62-.59*crouch)
    const liftAngle=clamp(pitch,-1.14,.966)
    // The fixed-step simulation supplies a shoulder angle for low bodies.
    // It affects the active hand, never the view, watch or guarding arm.
    const targetAngle=clamp(pitch+glance*protectAt(strike),-1.17,.888)
    for(const [k,[sign,s]] of sides.entries()){
      const main=sign===hand,watch=sign===1?inspect:0
      const attack=main?thrust:0
      const cock=main?wind:0
      const follow=main?.116*gauss((strike-.628)*6):0
      const cover=clamp(guard+(main?0:.31*guarding)-attack)
      const brace=Math.max(lift,cover)
      const shield=cover*(1-cock)
      const shake=sin(t*17.8+sign)*.0031*(effort+.767*hit)*sway
      const swing=mix(step,-cos(angle-1.063)*walk,smooth(1.73,3.36,moving))*sign
      // Relaxed arms lead the opposite foot. The crooks of both elbows
      // compress as the hands come up to shield the sides of the head.
      goal.set(sign*(.264+.016*run+.028*crouch+.011*swing),
        .913-.353*crouch+.09*walk+.171*run+.098*swing+gasp+.046*jump,
        .129+(.093+.124*run)*swing+.156*run+.04*jump+.087*crouch)
      const sideRest=sign*(.212+.013*sign+.012*step-.079*shield+.023*wind)
      toward(guide,sideRest+shake,-.179+.011*sign+.105*shield+.025*step+gasp-.027*hit+shake,
         .299+.033*sign-.038*shield+.023*swing-.051*cock-.019*hit,eyeY,liftAngle)
      goal.lerp(guide,brace)
      if(main){
        const lateral=sign*(.056+.09*wind-.014*thrust+follow*.286)
        const range=Math.min(.723,reach-.108)-.057*bounce
        toward(aim,lateral,-.031-.037*weight+.011*step-.069*bounce,range,eyeY,targetAngle)
        goal.lerp(aim,thrust)
      }
      if(watch){
        toward(guide,-.033,.009+gasp,.282,eyeY,clamp(liftAngle,-.543,.63))
        goal.lerp(guide,watch)
      }
      const a='Shoulder'+s,b='Elbow'+s,c='Wrist'+s
      // Keep the forearm outside the rib cage. With a raised wrist,
      // the elbow follows the forearm down and a little to the side.
      const liftPose=Math.max(brace,watch)
      bend.set(sign*(.313+.39*cock+.361*attack-.127*shield+.09*run),-.343-.68*liftPose,
        -.962+.778*liftPose+.481*Math.min(liftAngle,0))
      bend.lerp(guide.set(1.,-.132,-.118),watch)
      // Ease into a straight arm to avoid an elbow singularity.
      origin.copy(p.at(a))
      const length=elbow.subVectors(goal,origin).length()
      const stop=.532+.042*attack
      if(length>stop){
        const room=.589-stop
        goal.copy(origin).addScaledVector(elbow,(stop+room*Math.tanh((length-stop)/room))/length)
      }
      p.solve(a,b,c,goal,bend,null,1,.123*sign*attack)
      wrist.copy(p.at(c))
      elbow.copy(p.at(b))
      guide.subVectors(wrist,elbow).normalize()
      // Preserve the hand's back normal through forearm pronation. The
      // cuff takes the twist around the long axis, never the wrist bend.
      const axis=p.bones[b].world
      const turn=attack*1.408+brace*.38*(1-attack)+shield*.239+.23*run+.149*crouch
      back.set(1.,0.,.03*sign).applyAxisAngle(guide,turn*sign)
      back.lerp(aim.set(0.,.017,-.999),watch)
      // Swing the back of the wrist above the arm on the way to
      // the dial, away from the forearm's axis of rotation.
      back.y+=.903*sin(PI*watch)
      back.normalize()
      wristFrame(from,guide,back)
      const cuff='Cuff'+s
      p.q(cuff).copy(axis).invert().multiply(from)
      // Small flexion at rest, then a deliberate alignment as the
      // knuckles approach the point of contact.
      toward(aim,-sign*.026,-.006,1.,0,targetAngle)
      aim.z-=lead
      aim.normalize()
      guide.lerp(lower,.27*(1-liftPose)).normalize()
      guide.lerp(aim,.766*attack).normalize()
      guide.lerp(aim.set(-.996,.043,.013),watch*.886).normalize()
      // Transport the forearm frame across the flexion. Reprojecting
      // the same pole here would spin the hand at extreme elevations.
      back.copy(X).applyQuaternion(from)
      wristFrame(q,guide,back)
      q.multiply(rot(.042+.113*shield,-.058*sign,sign*.109*(1-attack),'XYZ',twist))
      p.q(c).copy(axis).invert().multiply(q)
      const close=clamp(.174*run+brace*.839+.227*shield+.248*guarding+attack+cock+.14*effort-.13*hit)
      handed(p,s,sign,close,watch*.883)
      this.extension[k]=p.at(a).distanceTo(wrist)
    }
    p.fk()
    for(const [i,[sign,s]] of sides.entries()){
      const point=this.points[i]
      point.lerpVectors(p.at('Middle1'+s),p.at('Index1'+s),.44)
      point.addScaledVector(guide.copy(lower).applyQuaternion(p.bones['Wrist'+s].world),.016)
    }
    return this
  }
}
