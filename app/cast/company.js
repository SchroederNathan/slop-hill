import {Clerk} from './clerk.js'
import {Creel} from './creel.js'
import {Toller} from './toller.js'
import {Kit,lead} from './kit.js'
import {magnification} from '../projection.js'

export const species={Clerk,Creel,Toller,Kit}
const spans={Clerk:2.16,Creel:1.98,Toller:2.65,Kit:1.796}

// Exact gives us the eyes and feet of the player. The xz point at
// the base of the spine lies just behind the eyes in turning space.
export function operator(f,time,action){
  const yaw=f[3]+Math.PI
  return {id:-1,kind:'Kit',time,yaw,x:f[0]-lead*Math.sin(yaw),y:f[16],z:f[2]-lead*Math.cos(yaw),
    pitch:f[4],eyeY:f[1]-f[16],moving:f[5],stride:f[6],breath:f[7],impact:f[8],crouch:f[9],
    grounded:f[10]>0,...action}
}

// Each copy has a private armature. All copies use the same four mesh
// buffers. Switch those buffers independently of the simulation rate.
export class Company {
  constructor(view,dress){
    this.view=view
    this.dress=dress
    this.members=new Map()
    this.revision=0
    this.near=false
    this.closest=[]
    view.torchCamera.layers.enable(7)
  }
  add(id,kind,scale=1,seed=0){
    const item=this.dress(this.view,kind,seed)
    const motion=new species[kind](item.pose,scale)
    Object.assign(item,{id,kind,motion,seed,scale,span:spans[kind]*scale,lod:-1,active:true})
    item.root.scale.setScalar(scale)
    this.view.actors.add(item.root)
    this.members.set(id,item)
    return item
  }
  remove(id){
    const actor=this.members.get(id)
    if(!actor)return
    actor.root.removeFromParent()
    actor.mesh.skeleton.dispose()
    actor.previous?.dispose()
    this.view.fireReceivers.dispose(actor.mesh.material)
    this.members.delete(id)
  }
  clear(){
    for(const id of this.members.keys())this.remove(id)
    this.near=false
  }
  step(states,dt,floor){
    this.revision++
    for(const [i,state] of states.entries()){
      const {id=i,x,y,z,yaw=0,kind,scale=1,seed=0}=state
      let a=this.members.get(id)
      if(a&&(a.kind!==kind||a.scale!==scale)){
        this.remove(id)
        a=null
      }
      if(!a)a=this.add(id,kind,scale,seed)
      if(!a.active)a.motion.stance.init=false
      a.revision=this.revision
      a.state=state
      a.active=!state.hidden
      if(!a.active){a.motion.stance.init=false;continue}
      a.root.position.set(x,y,z)
      a.root.rotation.y=yaw
      a.motion.update(dt,state,floor)
      const m=a.motion
      a.tension.set(m.gape||0,m.ring||0,state.hurt?Math.max(0,1-state.hurt*3.6):0,state.down||0)
    }
    for(const a of this.members.values())if(a.revision!==this.revision)a.active=false
  }
  refresh(eye){
    this.near=false
    this.closest.length=0
    for(const a of this.members.values()){
      const d=a.root.position.distanceToSquared(eye)
      // Object3D updates every bone below a hidden root. Keep the rig
      // and its animation state, but traverse it only while it can draw.
      const visible=a.active&&d<102*102
      if(a.root.visible!==visible){
        a.root.visible=visible
        if(visible)this.view.actors.add(a.root)
        else a.root.removeFromParent()
      }
      if(visible&&d<21*21){
        this.near=true
        a.distance=Math.sqrt(d)
        this.closest.push(a)
      }
      if(visible){
        a.mesh.visible=true
        const coarse=this.view.shadows<2
        a.mesh.geometry=a.levels[a.kind==='Kit'?(coarse?3:2):d<4.1**2&&!coarse?1:d<11**2?2:3]
      }
    }
    this.closest.sort((a,b)=>a.distance-b.distance)
    this.view.contacts(this.closest)
  }
  prepare(camera,pass){
    if(pass==='sun'||!this.members.size)return
    const mirror=pass==='mirror'
    const scale=pass==='torch'?829:mirror?this.view.mirror.height*.641:this.view.height
    const focal=scale*magnification(camera)
    const budget=[1.69,1.22,1,.95][this.view.detail]
    for(const a of this.members.values()){
      if(!a.root.visible)continue
      if(a.kind==='Kit'){
        const s=a.state
        const colour=pass==='colour'
        const raised=!!(s.inspect||s.guard||s.strike||s.ready)
        a.mesh.visible=!colour||!s.stowed&&(raised||s.moving>3||s.pitch<-.178||camera.fov>77)
        a.mesh.geometry=a.levels[colour?(this.view.detail<2&&!s.inspect?1:0):this.view.shadows===0?3:2]
        // Raised sleeves and the jacket can fill the screen. A sliver
        // of glove at the edge of a running stride costs less to draw once.
        a.shell.visible=colour&&a.mesh.visible&&(raised||s.pitch<-.42)
        if(a.shell.visible)a.shell.geometry=a.mesh.geometry
        continue
      }
      const dist=a.root.position.distanceTo(camera.position)
      const size=focal*a.span/Math.max(.1,dist)/budget
      const bias=a.lod===-1?1:.934
      const pick=(threshold,k)=>size>=threshold*(a.lod<=k?bias:1.042)
      let level=pick(391,0)?0:pick(158,1)?1:pick(61,2)?2:3
      if(mirror)level=Math.max(this.view.reflectionLevel===1?2:1,level)
      else if(pass==='torch')level=dist<4.6&&this.view.shadows>=2?1:dist<10.6?2:3
      else{
        if(this.view.eco)level=Math.max(1,level)
        a.lod=level
      }
      a.mesh.geometry=a.levels[level]
      a.shell.visible=pass==='colour'&&level===0
      if(a.shell.visible)a.shell.geometry=a.mesh.geometry
    }
  }
}
