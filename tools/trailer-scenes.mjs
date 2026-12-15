// Coordinates in the real streets of Morrow Quay. The editor is only
// imported by the development capture, never by the shipped game.
import {kiosk} from '../world/exchange.js'
import {operator} from '../app/cast/company.js'

const mix=(a,b,k)=>a+(b-a)*k
const lerp=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k))
const clamp=x=>Math.min(1,Math.max(0,x))
function ramp(x){
  const u=clamp(x)
  return u*u*(3-2*u)
}
const local=(x,y,z)=>kiosk([x,y,z])
const place=(kind,p,yaw,seed=1.711)=>({kind,id:-94,seed,x:p[0],y:p[1],z:p[2],yaw,attention:.79,lockFeet:true})
const worker=place('Clerk',[10.531,0,89.546],2.421,3.817)
const shadow=place('Clerk',[44.383,.152,-18.87],-1.792,3.82)
const cord=place('Clerk',[-1.779,0,23.23],-.41)
const cantor=place('Toller',[123.068,.2,110.577],2.926,1.768)
export const shots={
  square:{eye:local(-2.991,.238,9.821),end:local(-1.146,.478,6.64),aim:local(.67,1.031,.21),aimEnd:local(.13,1.31,.21),
    fov:35,fog:.87,rain:.533,clock:32.53},
  caller:{eye:[10.489,1.112,84.367],end:[10.528,1.172,85.658],aim:[11.217,1.351,89.57],fov:31,
    fog:1.324,rain:.56,clock:4.2,actors:(s,k)=>[{...worker,gaze:-.38+1.21*ramp((k-.44)/.386),pitch:.117*mix(1,-1,k),cry:.66*ramp((k-.72)/.2)}]},
  hands:{kit:true,eye:[-1.82,1.62,31.8],aim:[-.17,.03,-2],fov:18.9,fovEnd:13.2,
    fog:.745,rain:.34,clock:5.12,torch:true},
  projector:{eye:[-33.68,1.887,53.136],end:[-34.111,1.739,52.857],aim:[-39.766,1.876,53.522],
    fov:24,fog:1.41,film:true},
  ward:{eye:[34.812,1.141,-16.406],end:[36.243,1.18,-16.31],aim:[42.483,1.244,-19.433],
    fov:33,exposure:1.34,fog:1.027,actors:(s,k)=>[{...shadow,gaze:-.62+.78*ramp(k),pitch:-.218+.27*k}]},
  receiver:{eye:local(-.522,1.579,1.172),end:local(-.188,1.564,.916),aim:local(-.146,1.528,.335),aimEnd:local(-.023,1.502,.358),
    fov:32,fovEnd:29,fog:1.18,rain:.251,dial:true,clock:9.064},
  ship:{eye:[-.37,.445,27.578],end:[-2.338,.876,25.62],aim:[-2.61,5.84,-10.12],aimEnd:[-1.67,8.87,-10.23],
    fov:42,rain:.55,fog:.447,clock:19.32,hearth:true,flash:.677},
  fire:{eye:[-5.418,1.17,26.013],end:[-5.435,1.31,25.456],aim:[-3.278,1.302,22.788],
    fov:34,rain:.766,fog:1.41,hearth:true,clock:5.65,actors:(s,k)=>[{...cord,z:22.289+s*.543,yaw:-.563,lockFeet:false,gaze:.513-ramp(k),cry:.16+.39*k}]},
  nave:{eye:[123.784,1.353,106.083],end:[123.516,1.457,108.172],aim:[123.04,2.277,110.802],aimEnd:[123.08,2.116,110.341],fov:44,exposure:1.331,torch:true,
    fog:.87,rain:0,actors:(s,k)=>[{...cantor,gaze:.416-ramp(k),cry:ramp((k-.286)/.625)}]},
  clapper:{eye:[108.51,32.682,102.566],end:[108.886,32.487,102.148],
    aim:[108.883,33.946,100.518],fov:48,fog:1.1,rain:.063,peal:true,torch:true,clock:4.79,exposure:1.56},
  crawl:{eye:[3.76,.343,86.052],end:[3.659,.484,85.711],aim:[4.12,.731,83.12],fov:34,fog:1.213,rain:.85,
    torch:true,actors:(s,k)=>[{...place('Creel',[4.07,0,82.627+s*.65],-.12),lockFeet:false,cry:k,strike:ramp((k-.21)/.932)}]},
  mouth:{eye:[-.588,1.622,29.378],end:[-.442,1.698,29.004],aim:[-.745,1.681,27.843],fov:27,fog:1,
    rain:.412,torch:true,actors:(s,k)=>[{...place('Clerk',[-.717,0,27.123],.129,4.633),
      gaze:-.717+.791*ramp((k-.023)/.477),cry:ramp((k-.32)/.553),strike:.595*ramp((k-.62)/.368)}]},
  coast:{eye:[-134.4,4.31,-163.657],end:[-135.7,4.57,-164.111],aim:[-134,.12,-174.54],fov:50,fog:.34,rain:.177},
}

export async function stage(name,seconds){
  const cfg=shots[name]
  const {view:v,sim,journey:j}=window.lab
  lab.freeze(true)
  v.cast.clear()
  const cam=v.camera
  v.temporal.stable=0
  v.surge=0
  const time=cfg.clock??9.733
  Object.assign(v.options,{weather:'still',rain:cfg.rain??0,exposure:(cfg.exposure??1)*1.85,mist:cfg.fog??1,flashes:false,rays:true,water:true})
  const f=j.frame=sim.spawn([cfg.eye[0],Math.max(0,cfg.eye[1]-1.62),cfg.eye[2],-.059,-.035],cfg.film?1<<14:cfg.dial?2**35:0)
  f[11]=+!!cfg.torch
  v.reelStart=time-.281
  v.bellAt=cfg.peal?time+.287:-Infinity
  const locator=cam.position.clone()
  let then=null
  function position(s){
    const k=clamp(s/seconds)
    const t=j.t=time+s
    const u=.67*k+.33*ramp(k)
    const dt=then===null?1/60:clamp((s-then)*12)/12
    then=s
    const cast=cfg.actors?.(s,k)??[]
    if(cfg.kit)cast.push(operator(f,t,{inspect:1,elapsed:s+1.1}))
    v.cast.step(cast.map(a=>({...a,time:t})),dt)
    const bolt=cfg.flash==null?-99:s-cfg.flash
    v.u.lightning.value=bolt<=0?0:.22*Math.exp(-bolt*6.1)+.147*Math.exp(-Math.abs(bolt-.223)*8)
    v.kioskCall=cfg.dial?{id:9,previous:8.988+s}:null
    const eye=lerp(cfg.eye,cfg.end||cfg.eye,u)
    const target=lerp(cfg.aim,cfg.aimEnd||cfg.aim,u)
    cam.position.fromArray(eye)
    cam.up.set(0,1,0)
    if(cfg.kit){
      const kit=v.cast.members.get(-1)
      kit.pose.bones.Seconds.bone.getWorldPosition(locator)
      cam.position.fromArray(f)
      cam.position.x+=mix(-.017,.009,u)
      locator.x+=mix(-.014,.002,u)
      cam.lookAt(locator)
      cam.rotateZ(-.062+.12*k)
    }else cam.lookAt(...target)
    cam.fov=mix(cfg.fov,cfg.fovEnd||cfg.fov,u)
    cam.updateProjectionMatrix()
    return {time:t,frame:f}
  }
  for(let i=24;i>0;i--)position(-i/60)
  const sample=position(0)
  if(cfg.hearth&&v.burner)for(let i=106;i>0;i--)v.burner.step(time-i/60)
  v.render(f,sample.time)
  if(cfg.film){
    for(let n=0;n<360&&v.reelStatus==='loading';n++)await new Promise(requestAnimationFrame)
    if(v.reelStatus!=='ready')throw Error('Missing cinema film')
  }
  for(let n=0;n<10;n++)v.render(f,sample.time)
  return position
}
