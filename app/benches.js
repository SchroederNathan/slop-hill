import * as T from 'three'
import {dial} from '../world/instruments.js'
import {topY,windowAt,windowSize,dialAt,outlets,plug,jack} from '../world/benches.js'
import {records,selector} from './charts.js'
import {plaque,lettering} from './printshop.js'
import {Cord} from './cords.js'
import {has} from './story.js'

function body(view,group,geometry,data,p){
  const batch=data.groups.values().next().value
  const part=new T.Mesh(geometry(batch),view.solids)
  group.add(part)
  part.layers.enable(2)
  part.position.fromArray(p)
  return part
}
function face(view,root,caption,point,width,height,options,light=.332){
  return plaque(view,root,point,width,height,lettering(caption,options),light)
}
function tracings(view,root,geometry){
  const graph=plaque(view,root,windowAt,...windowSize,records(),.34,.63)
  const scale=plaque(view,root,[.267,-.012,.018],.208,.208,selector(),.31)
  const wheel=body(view,root,geometry,dial(),[dialAt[0],dialAt[1],.022])
  wheel.scale.set(.9,.9,.767)
  const print=graph.material.uniforms
  const logo={ink:'#efdbac',paper:'#242b27',frame:true,font:'bold 61px Georgia,serif'}
  face(view,root,'M  /  Q    06', [.267,.154,.019],.163,.041,logo,.62)
  face(view,root,'BED   SELECTOR', [.267,-.127,.019],.159,.025,
    {ink:'#e0d7b8',paper:'#332e25',font:'bold 51px monospace'},.61)
  print.trim.value.w=1/6
  return (frame,s)=>{
    const n=s.id===1?s.position:has(frame[12],1)?3:0
    print.trim.value.y=(5-n)/6
    wheel.rotation.z=(2.5-n)*.9
    const rejected=s.id===1&&s.error
    const made=s.id===1&&s.accepted
    print.emissive.value.set(rejected?.122:0,made?.132:0,0)
    scale.material.uniforms.lamp.value=s.id===1?.424:.33
  }
}
function exchange(view,root,geometry){
  const cords=outlets.map((x,k)=>new Cord(view,body(view,root,geometry,plug(k),[x,0,0]),k))
  const pitch=topY+.089
  const type={font:'bold 93px Georgia,serif',width:144,height:126,frame:true}
  const bulbs=[],numbers=[]
  const surface=new T.SphereGeometry(.0158,16,12)
  for(let i=0;i<8;i++){
    const x=jack(i)
    const bulb=new T.Mesh(surface,new T.MeshBasicMaterial({color:0x392a21}))
    bulb.position.set(x,.241,.036)
    bulb.scale.z=.642
    root.add(bulb)
    bulbs.push(bulb.material.color)
    const chart=face(view,root,i+1,[x,pitch,.023],.073,.066,type,.41)
    numbers.push(chart.material.uniforms.emissive.value)
  }
  const ink={paper:'#28211c',ink:'#f6dcaa',font:'bold 41px monospace',height:78}
  face(view,root,'MORROW QUAY   /   NIGHT   EXCHANGE',[0,.327,.004],.796,.052,
    {...ink,width:1144,height:76,frame:true,font:'bold 41px Georgia,serif'},.484)
  for(const [i,line] of ['BED','CAR','LOCKER'].entries()){
    // Keep the labels above the row of parked plugs.
    face(view,root,line,[outlets[i],-.086,.024],.164,.036,
      {width:384,height:87,font:'bold 56px monospace',paper:'#d2c4a6'},.516)
  }
  const on=[4,1,7],off=[0,0,0]
  const lamps=new T.Color()
  return (frame,s,t,cold,dt)=>{
    const active=s.id===15,done=has(frame[12],15)||active&&s.accepted
    const plugged=active?s.plugs:done?on:off
    for(const [k,cord] of cords.entries())cord.advance(plugged[k],dt,cold)
    for(let i=0;i<8;i++){
      const live=active&&s.choice===i,cord=plugged.indexOf(i+1)
      let r=.039,g=.023,b=.008
      if(done&&cord!==-1){r=.087;g=.772;b=.398}
      else if(active&&s.error&&cord!==-1){r=.938;g=.035;b=.012}
      else if(live){r=2.38;g=1.036;b=.194}
      else if(cord!==-1){r=.342;g=.122;b=.029}
      lamps.setRGB(r,g,b)
      bulbs[i].lerp(lamps,cold?1:-Math.expm1(-44*dt))
      numbers[i].set(bulbs[i].r,bulbs[i].g,bulbs[i].b).multiplyScalar(live?.329:.121)
    }
  }
}

export function hardware(view,world,geometry){
  const stands=Object.entries(world.benches).map(([key,site])=>{
    const root=new T.Group()
    root.position.fromArray(site.p)
    root.rotation.y=site.yaw
    root.visible=false
    view.scene.add(root)
    // Building the six clinic charts can take several frames. Prepare the
    // desks before shader warmup without advancing the controls or cords.
    const make=()=>(Number(key)===1?tracings:exchange)(view,root,geometry)
    return {root,last:-1,make,advance:view.preload?make():null}
  })
  view.updateBench=(frame,t,eye)=>{
    for(const stand of stands){
      const {root,last}=stand
      const dt=t-last
      const cold=!root.visible||dt<0||dt>.322
      stand.last=t
      root.visible=root.position.distanceToSquared(eye)<17**2
      if(!root.visible)continue
      stand.advance??=stand.make()
      stand.advance(frame,frame.panel??{},t,cold,dt)
    }
  }
}
