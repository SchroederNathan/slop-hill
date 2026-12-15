import * as T from 'three'
import {envelope,flap,postSlot,houses,satchel} from '../world/postal.js'
import {airPoint,course} from '../world/flight.js'
import {has,postCount} from './story.js'
import {clamp,PI} from '../world/build.js'

const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export function delivery(age){
  const approach=smooth(age/.793)
  const push=smooth((age-.699)/.535)
  const returning=age-1.206
  // The brass flap falls back against its stop and rebounds twice.
  const open=returning<0?smooth((age-.532)/.341):
    Math.abs(Math.cos(returning*12.17))*Math.exp(-returning*6.46)
  const on=smooth((age-1.574)/.104)
  const glow=on*(1.-.611*Math.exp(-(((age-1.747)*31)**2)))
  return {approach,push,open,glow}
}

// Two bursts separated by a short pause, then the exchange waits three
// seconds. Both the lamp and the gongs follow the same distributor.
export function ringing(bits,t){
  const phase=t%4.12
  return !has(bits,35)&&postCount(bits)===3&&(phase<.409||phase>.634&&phase<1.07)
}

export function deliveries(view,enamel,geometry){
  const model=data=>{
    const body=new T.Group()
    for(const g of data.groups.values()){
      const m=new T.Mesh(geometry(g),g.pass==='letters'?enamel:view.solids)
      m.layers.enable(2)
      body.add(m)
    }
    return body
  }
  const satchelAt=new T.Group()
  satchelAt.rotation.y=course
  satchelAt.position.fromArray(airPoint(satchel))
  view.scene.add(satchelAt)
  const flapModel=model(flap())
  const stops=houses.map((house,i)=>{
    const at=new T.Group()
    at.position.fromArray(postSlot(house))
    at.rotation.y=house.yaw
    view.scene.add(at)
    const hinge=flapModel.clone()
    hinge.position.set(0,.044,.019)
    at.add(hinge)
    const letter=model(envelope(i))
    at.add(letter)
    const spare=letter.clone()
    spare.position.set((i-1)*.111,.446,.071-(i%2)*.084)
    spare.rotation.set(PI*.398,.074*(i-1),.174*(i-1),'ZYX')
    satchelAt.add(spare)
    return {house,at,hinge,letter}
  })
  view.postTimes=[-Infinity,-Infinity,-Infinity]
  view.updatePost=(frame,time,eye)=>{
    const bits=frame[12]
    view.u.callPower.value=ringing(bits,time)?.897+.087*Math.sin(time*76.):has(bits,35)?.268:0
    satchelAt.visible=!has(bits,31)&&eye.distanceToSquared(satchelAt.position)<42*42
    for(const [i,{house,at,hinge,letter}] of stops.entries()){
      const age=time-view.postTimes[i]
      const done=has(bits,house.id)
      const {approach,push,open,glow}=delivery(Math.min(4,age))
      view.u.delivered.value.setComponent(i,done?glow:0)
      at.visible=eye.distanceToSquared(at.position)<34*34
      hinge.rotation.x=done?1.476*open:0
      letter.visible=done&&age>=0&&age<1.215
      if(!letter.visible)continue
      // Start at the player's chest. Interpolate into the horizontal slot
      // in the local frame so posting from the side works too.
      const d=eye.clone().sub(at.position).applyAxisAngle(new T.Vector3(0,1,0),-house.yaw)
      letter.position.set(d.x*.62*(1-approach),(.25*Math.sin(PI*approach)+(d.y-1.137)*(1-approach))-.012,
        Math.max(.246,d.z-.148)*(1-approach)+.163*approach-.288*push)
      letter.rotation.set(-.304*(1-approach),.261*(1-approach),-.155*Math.sin(PI*approach))
    }
  }
}
