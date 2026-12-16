import * as T from 'three'
import {clamp,TAU} from '../world/build.js'
import {propAxis} from '../world/flight.js'
import {flightModel,path} from '../world/flypast.js'

const smooth=t=>clamp(t)**2*(3.-2*clamp(t))
const shortArc=a=>Math.atan2(Math.sin(a),Math.cos(a))

// Feed small, relative look deltas to the simulation. The player remains
// free to turn or take a step at any point, just like following the tally.
export function followPlane(frame,delay){
  const [x,y,z,yaw,pitch]=frame
  let n=0,lastTurn=0,lastTilt=0
  return ()=>{
    const t=++n/60-delay
    if(t>15.671)return null
    if(t<6.731)return [0,0]
    const {p:[a,b,c]}=path(t)
    const lift=smooth((t-6.731)/1.484)
    const lower=smooth((t-12.735)/2.924)
    const azimuth=Math.atan2(x-a,z-c+7.743)
    const elevation=Math.atan2(b+1.773-y,Math.hypot(x-a,z-c))
    const turn=shortArc(azimuth-yaw)*lift
    const tilt=((1-lower)*elevation+.072*lower-pitch)*lift
    const delta=[shortArc(turn-lastTurn),tilt-lastTilt]
    lastTurn=turn
    lastTilt=tilt
    return delta
  }
}

function model(view,geometry,enamel){
  const body=new T.Group(),hub=new T.Group()
  const {airframe,blades}=flightModel()
  for(const g of airframe.groups.values()){
    const label=g.pass==='letters'
    const mesh=new T.Mesh(geometry(g),label?enamel:view.solids)
    if(!label)mesh.layers.enable(2)
    body.add(mesh)
  }
  hub.position.fromArray(propAxis)
  body.add(hub)
  for(const g of blades.groups.values()){
    const rotor=geometry(g)
    const m=new T.Mesh(rotor,view.solids)
    m.layers.set(2)
    hub.add(m)
    // Integrate the swept tips over a short exposure. Opaque blades under
    // a variable frame rate otherwise appear to turn backwards or stop.
    const mat=new T.MeshBasicMaterial({color:0x231f1a,transparent:true,opacity:.119,
      depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
    for(let i=0;i<12;i++){
      const sample=new T.Mesh(rotor,mat)
      sample.rotation.z=-i*TAU/36
      hub.add(sample)
    }
  }
  view.scene.add(body)
  return {body,hub}
}

export function flypast(view,enamel,geometry){
  view.flightAt=-Infinity
  let aircraft
  if(view.preload){
    aircraft=model(view,geometry,enamel)
    aircraft.body.visible=false
    aircraft.body.traverse(m=>{if(m.isMesh)view.preload.geometry.add(m.geometry)})
  }
  view.aircraftCentre=new T.Vector3()
  view.updateFlight=time=>{
    const age=time-view.flightAt
    view.inFlight=age>-.751&&age<19.812
    if(!view.inFlight){
      if(aircraft)aircraft.body.visible=false
      return
    }
    aircraft??=model(view,geometry,enamel)
    const {body,hub}=aircraft
    const {p,yaw,pitch,roll,spin}=path(age)
    body.visible=true
    body.position.fromArray(p)
    body.rotation.set(pitch,yaw,roll,'YXZ')
    hub.rotation.z=spin
    view.aircraftCentre.copy(body.position)
    view.aircraftCentre.y+=2.671
  }
}
