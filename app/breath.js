import {Vector3,Vector4,MathUtils} from 'three'
const maximum=6
const {smoothstep}=MathUtils
const origin=new Vector3(),forward=new Vector3()
const openings={
  Clerk:['Jaw',0,.023,.105],
  Toller:['Clapper',0,-.401,.039],
  Creel:['Maw',0,0,.187],
}
const size={Clerk:1,Creel:.81,Toller:1.36,Kit:.79}

// Only while emitting does the breath share the movement of the jaw.
// Each puff takes a snapshot of the current bone pose and then drifts
// in world space. Holding a shutter or pausing leaves the mist in place.
export class Breath {
  constructor(view){
    this.v=view
    this.pending=[]
    this.live=[]
    this.clouds=Array.from({length:maximum},()=>new Vector4())
    this.flow=Array.from({length:maximum},()=>new Vector4())
    this.band=new Vector3()
    Object.assign(view.u,{breathSpheres:{value:this.clouds},breathFlow:{value:this.flow},breathBand:{value:this.band}})
  }
  reset(){
    this.live.length=this.pending.length=0
    this.band.set(0,0,0)
  }
  emit(actor,t,power=1){
    if(!actor?.active||actor.root.position.distanceToSquared(this.v.camera.position)>13**2)return
    for(let i=0;i<3;i++){
      this.pending.push({actor,at:t+i*.143,power:power*(1-i*.174),seed:t*1.137+actor.id+i*1.846})
    }
  }
  release(event){
    const {actor:a,at,power,seed}=event
    if(!a.active||this.v.cast.members.get(a.id)!==a)return
    const self=a.kind==='Kit',bell=a.kind==='Toller'
    if(self){
      const {camera}=this.v
      origin.set(0,-.138,-.072).applyQuaternion(camera.quaternion).add(camera.position)
      forward.set(0,-.126,-1).applyQuaternion(camera.quaternion)
    }else{
      const [name,x,y,z]=openings[a.kind]
      const joint=a.pose.bones[name]
      origin.set(x,y,z).applyQuaternion(joint.world).add(joint.at)
        .multiplyScalar(a.scale).applyQuaternion(a.root.quaternion).add(a.root.position)
      forward.set(0,bell?-.56:-.067,1).applyQuaternion(joint.world).applyQuaternion(a.root.quaternion)
    }
    forward.x+=.117*Math.cos(seed*3.15)
    forward.y+=.081*Math.sin(seed*2.46)
    const radius=size[a.kind]*a.scale
    const speed=self?1.57:bell?1.24:1.79
    const first=origin.clone(),velocity=forward.normalize().clone().multiplyScalar(speed*radius)
    this.live.push({at,first,velocity,seed,radius,power:power*(self?.041:.131),
      here:new Vector3(),life:(self?.891:1.426)+.179*Math.sin(seed)})
  }
  update(t){
    let n=0
    for(const e of this.pending){
      if(t>=e.at){
        if(t-e.at<.26)this.release(e)
      }else if(e.at-t<.52)this.pending[n++]=e
    }
    this.pending.length=n
    n=0
    for(const e of this.live){
      const age=t-e.at
      if(age<0||age>e.life)continue
      const f=age/e.life
      const gust=(1-Math.exp(-3.41*age))/3.41
      const p=e.here.copy(e.first).addScaledVector(e.velocity,gust)
      p.x+=age*(.221+.139*Math.sin(e.seed+age*3.21))
      p.y+=age*(.076+.203*f+.047*Math.sin(e.seed))
      p.z+=age*(-.107+.113*Math.cos(e.seed*.731+age*4.13))
      e.width=e.radius*(.081+.421*f+.065*Math.sqrt(f))
      e.amount=e.power*smoothstep(f,.003,.119)*(1-smoothstep(f,.084,1))**1.46
      e.age=age
      e.distance=p.distanceTo(this.v.camera.position)
      if(e.distance<e.width+.079)e.amount*=smoothstep(e.distance,e.width*.8,e.width+.079)
      if(e.distance<15)this.live[n++]=e
    }
    this.live.length=n
    if(n>maximum)this.live.sort((a,b)=>a.distance-b.distance||b.amount-a.amount)
  }
  gather(eye){
    let start=Infinity,end=0,n=0
    for(const e of this.live){
      if(e.amount<.001)continue
      const d=e.here.distanceTo(eye)
      start=Math.min(start,d-e.width)
      end=Math.max(end,d+e.width)
      this.clouds[n].set(e.here.x-eye.x,e.here.y-eye.y,e.here.z-eye.z,e.width)
      this.flow[n].set(e.amount,e.seed,e.age,d)
      if(++n===maximum)break
    }
    this.band.set(n?start:0,end,n)
  }
}
