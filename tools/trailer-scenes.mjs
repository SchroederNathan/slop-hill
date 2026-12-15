// Staged camera moves at actual locations in Morrow Quay. Only the
// offline camera imports this file. Actors use the game's live armatures.
import {kiosk} from '../world/exchange.js'
import {parishPoint} from '../world/parish.js'
import {pierPoint} from '../world/midway.js'
import {riseAt} from '../world/parkland.js'

const mix=(a,b,k)=>a+(b-a)*k
const lerp=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k))
const clamp=x=>Math.min(1,Math.max(0,x))
function ramp(x){
  const u=clamp(x)
  return u*u*(3-2*u)
}
const local=(x,y,z)=>kiosk([x,y,z])
const path=(x,z,h)=>[x,riseAt(x,z)+h,z]
const place=(kind,[x,y,z],yaw,seed=1.711)=>({kind,id:-94,seed,x,y,z,yaw,attention:.79,lockFeet:true})
const worker=place('Clerk',[10.531,0,89.546],2.421,3.817)
const shadow=place('Clerk',[44.383,.152,-18.87],-1.792,3.82)
const cantor=place('Toller',[123.068,.2,110.577],2.926,1.768)
const crowd=[[-1.6,11.5,-1],[2.5,13.7,1],[.85,8.44,-1],[-3.5,14.8,1],[-4.9,7.7,-1],[3.7,3.2,1],[1.6,1.28,1]]

export const shots={
  // Two bursts of the kiosk's lamp. See the same light from the other
  // side of the road after the town has answered.
  square:{eye:local(-2.991,.238,9.821),end:local(-1.146,.478,6.64),aim:local(.67,1.031,.21),aimEnd:local(.13,1.31,.21),
    fov:35,fog:.87,rain:.533,clock:32.53},
  garden:{eye:path(-97.862,84.812,.54),end:path(-100.367,83.722,.876),aim:path(-108.856,90.887,1.727),
    aimEnd:path(-108.58,91.62,1.81),fov:29,fog:1.32,rain:.43,clock:3.82,
    actors:(s,k)=>[{...place('Clerk',path(-108.717,90.638,0),1.012),gaze:-.88+1.79*ramp((k-.55)/.233),
      pitch:.42-.47*ramp((k-.489)/.19),cry:.41*ramp((k-.52)/.35)}]},
  screen:{eye:[-36.41,1.793,53.083],end:[-38.224,1.645,53.271],aim:[-43.27,1.766,53.333],
    fov:26,film:true,fog:1.27,exposure:.591,
    actors:(s,k)=>[{...place('Clerk',[-42.173,.259,53.282],-1.48,1.94),gaze:-.28+1.18*ramp((k-.647)/.209),
      yaw:-1.48+.39*ramp((k-.621)/.278),pitch:.39*ramp((k-.592)/.29)}]},
  ward:{eye:[34.823,1.413,-18.212],end:[36.976,1.416,-16.119],aim:[43.664,1.447,-19.329],
    aimEnd:[43.13,1.319,-18.96],fov:23.84,exposure:.912,fog:1.43,
    actors:(s,k)=>[{...shadow,gaze:-.837+1.39*ramp((k-.673)/.122),pitch:.316-.391*ramp((k-.637)/.234)}]},
  // Follow one bolt across the cut. The camera is now a storey higher,
  // floating over the same street in the High Water photograph.
  ship:{eye:[-1.201,.328,29.744],end:[-2.234,.813,28.116],aim:[-2.743,6.713,-10.112],
    aimEnd:[-2.671,9.187,-10.711],fov:39,rain:.637,fog:.481,clock:19.34,hearth:true,flash:2.127},
  vigil:{eye:[-2.234,6.683,28.116],end:[-1.073,6.471,26.631],aim:[-2.671,12.742,-10.711],
    aimEnd:[-1.61,8.437,-6.731],fov:39,rain:.451,fog:.457,clock:21.59,flood:true,flash:-.123},
  // Match the hub on Mercy Pier to the centre of St Clair's rose.
  wheel:{eye:pierPoint([-5.04,9.062,-74.39]),end:pierPoint([-.8,12.117,-69.173]),
    aim:pierPoint([0,14.01,0]),aimEnd:pierPoint([0,14.71,0]),fov:58,fog:.221,rain:.603,clock:18.32},
  nave:{eye:parishPoint([.08,1.415,-10.38]),end:parishPoint([.004,1.12,-7.41]),
    aim:parishPoint([0,6.331,16.325]),aimEnd:parishPoint([0,4.061,16.325]),
    fov:32,exposure:1.284,fog:.98,torch:k=>.013+.061*ramp((k-.34)/.65),
    actors:(s,k)=>[{...place('Toller',parishPoint([0,.2,-.43-.55*s]),2.931,1.768),lockFeet:false,cry:.29*ramp(k)}]},
  faces:{eye:[123.85,1.823,107.41],end:[123.54,1.971,108.212],aim:[123.217,2.373,110.678],
    aimEnd:[123.016,2.29,110.731],fov:22,torch:.084,fog:1.27,clock:11.52,exposure:1.171,
    actors:(s,k)=>[{...cantor,gaze:.47-.921*ramp(k),cry:.29+.71*ramp((k-.15)/.59)}]},
  fire:{eye:[.327,1.274,20.374],end:[-.469,1.352,20.224],aim:[-3.46,1.669,23.436],
    aimEnd:[-3.381,1.535,23.39],fov:23,rain:.72,fog:1.39,hearth:true,clock:6.986,
    actors:(s,k)=>[{...place('Clerk',[-2.739-.264*s,0,22.311+.485*s],1.146,3.214),lockFeet:false,
      gaze:-.416+1.279*ramp((k-.32)/.39),pitch:.564-.674*ramp((k-.14)/.43),cry:.84*ramp((k-.41)/.32)}]},
  crawl:{eye:[-6.775,.273,49.453],end:[-6.839,.39,49.481],aim:[-1.689,.807,45.986],
    aimEnd:[-3.624,.875,47.258],fov:24,rain:.696,fog:1.39,clock:6.814,torch:k=>.081+.46*ramp((k-.468)/.429),
    actors:(s,k)=>[{...place('Creel',[-2.987-.76*s,0,47.047+.49*s],-1.016),cry:ramp(k),
      lockFeet:false,strike:.641*ramp((k-.075)/.934)}]},
  procession:{eye:[1.716,1.341,25.126],end:[1.47,1.147,23.821],aim:[-1.328,1.328,10.827],
    fov:26,rain:.576,fog:1.016,clock:13.317,flash:.361,exposure:.954,actors:(s,k)=>crowd.map(([x,z,side],i)=>{
      const turn=ramp((k-.35-.061*(i%3))/.307)
      const yaw=Math.atan2(1.47-x,23.821-z)
      return {...place('Clerk',[x,0,z],yaw+side*(1.108-.614*turn),1.173*(i+30)),id:-60-i,
        scale:.93+.04*(i%5),gaze:side*(.4-.871*turn),pitch:.39*(1-turn),cry:.63*turn}
    })},
  caller:{eye:[10.489,1.112,84.367],end:[10.528,1.172,85.658],aim:[11.217,1.351,89.57],fov:31,
    fog:1.324,rain:.56,clock:3.815,
    actors:(s,k)=>[{...worker,gaze:-.48+1.017*ramp((k-.576)/.242),pitch:.117*mix(1,-1,k),cry:.37*ramp((k-.68)/.23)}]},
  answer:{eye:[10.521,1.668,87.498],end:[10.551,1.703,87.983],aim:[10.57,1.763,89.53],
    aimEnd:[10.546,1.626,89.576],fov:21,rain:.62,fog:1.329,clock:5.982,
    exposure:.967,torch:k=>.019+.121*(1-ramp((k-.236)*2.83)),
    actors:(s,k)=>[{...worker,yaw:2.697,cry:.39+.61*ramp(k),gaze:.39,pitch:.06,strike:.241+.429*ramp((k-.028)/.916)}]},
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
  v.highWater=!!cfg.flood
  const time=cfg.clock??9.733
  Object.assign(v.options,{weather:'still',rain:cfg.rain??0,exposure:(cfg.exposure??1)*1.85,mist:cfg.fog??1,
    flashes:false,rays:true,water:true,bounce:true,ao:1})
  const f=j.frame=sim.spawn([cfg.eye[0],Math.max(0,cfg.eye[1]-1.62),cfg.eye[2],-.059,-.035],cfg.film?1<<14:0)
  const strength=f[35]
  f[11]=+!!cfg.torch
  v.reelStart=time-.281
  v.bellAt=-Infinity
  let then=null
  function position(s){
    const k=clamp(s/seconds)
    const t=j.t=time+s
    const u=.67*k+.33*ramp(k)
    const dt=then===null?1/60:clamp((s-then)*12)/12
    then=s
    const cast=cfg.actors?.(s,k)??[]
    v.cast.step(cast.map(a=>({...a,time:t})),dt)
    const bolt=cfg.flash==null?-99:s-cfg.flash
    v.u.lightning.value=bolt<=0?0:.22*Math.exp(-bolt*6.1)+.147*Math.exp(-Math.abs(bolt-.223)*8)
    f[35]=strength*(typeof cfg.torch==='function'?cfg.torch(k):cfg.torch??1)
    cam.position.fromArray(lerp(cfg.eye,cfg.end||cfg.eye,u))
    cam.up.set(0,1,0)
    cam.lookAt(...lerp(cfg.aim,cfg.aimEnd||cfg.aim,u))
    cam.fov=cfg.fov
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
