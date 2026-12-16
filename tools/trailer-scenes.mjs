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
const cantor=place('Toller',[123.068,.2,110.577],2.926,1.768)
const church=(x,y,z)=>parishPoint([x,y,z])

export const shots={
  // The call is repeated once, from the other side of the square. Let
  // the empty space to the right of the receiver hold until the cut.
  square:{eye:local(-3.561,.35,10.219),end:local(-1.289,.527,6.938),aim:local(-2.069,1.126,.23),
    aimEnd:local(-1.271,1.289,.221),fov:34,fog:.857,rain:.581,clock:32.53},
  garden:{eye:path(-97.862,84.812,.54),end:path(-100.367,83.722,.876),aim:path(-109.514,90.887,1.727),
    aimEnd:path(-110.537,91.338,1.93),fov:29,fog:1.272,rain:.43,clock:3.82},
  // Look straight into the light. There is no audience and no operator.
  screen:{eye:[-46.328,1.513,55.482],end:[-44.589,1.192,53.446],aim:[-37.37,1.535,52.716],
    aimEnd:[-36.78,1.717,53.318],fov:29,film:true,fog:1.573,exposure:.609},
  ward:{eye:[34.823,1.383,-18.212],end:[37.326,1.411,-16.271],aim:[43.664,1.447,-19.329],
    aimEnd:[43.13,1.319,-18.96],fov:27,exposure:.952,fog:1.43,
    dim:s=>1-.72*ramp((s-1.622)/.047)+.72*ramp((s-1.733)/.07)-.947*ramp((s-2.235)/.042)},
  // Follow one bolt across the cut. The camera is now a storey higher,
  // floating over the same street in the High Water photograph.
  ship:{eye:[-1.201,.328,29.744],end:[-2.234,.813,28.116],aim:[-2.743,6.713,-10.112],
    aimEnd:[-2.671,9.187,-10.711],fov:39,rain:.637,fog:.481,clock:19.34,hearth:true,flash:2.21},
  vigil:{eye:[-2.234,6.683,28.116],end:[-1.073,6.471,26.631],aim:[-2.671,12.742,-10.711],
    aimEnd:[-1.61,8.437,-6.731],fov:39,rain:.451,fog:.457,clock:21.673,flood:true,flash:-.123},
  // Match the hub on Mercy Pier to the centre of St Clair's rose.
  wheel:{eye:pierPoint([-5.04,9.062,-74.39]),end:pierPoint([-.8,12.117,-69.173]),
    aim:pierPoint([0,14.01,0]),aimEnd:pierPoint([0,14.71,0]),fov:58,fog:.221,rain:.603,clock:18.32},
  nave:{eye:church(.05,1.458,-11.23),end:church(.008,1.348,-6.76),
    aim:church(0,7.214,16.325),aimEnd:church(0,5.163,16.325),fov:33,exposure:1.204,fog:.98},
  // Two glimpses, a different silhouette each time. Keep the five
  // faces in shadow until a tilted beam grazes the porcelain.
  faces:{eye:[124.271,1.913,107.595],end:[123.674,1.927,108.231],aim:[123.047,2.269,110.373],
    aimEnd:[123.068,2.387,110.577],fov:23,torch:k=>.009+.111*Math.exp(-(((k-.486)/.272)**2)),
    fog:1.25,clock:11.32,exposure:.883,roll:k=>-.111+.153*ramp(k),
    actors:(s,k)=>[{...cantor,gaze:.791-1.273*ramp((k-.061)/.663),pitch:.294-.417*ramp((k-.071)/.581),cry:.251+.749*ramp(k)}]},
  yard:{eye:church(12.568,.723,-11.234),end:church(11.759,.883,-15.482),
    aim:church(13.399,1.093,3.241),aimEnd:church(13.756,1.544,4.41),fov:33,fog:1.383,rain:.757,
    clock:3.88,exposure:1.054},
  span:{eye:[-115.71,1.328,3.43],end:[-110.33,.972,3.592],aim:[-138.5,2.41,4.39],
    aimEnd:[-138.5,2.63,3.589],fov:34,fog:1.253,rain:.64,exposure:1.121,
    dim:s=>1-.879*ramp((s-.976)/.077)},
  caller:{eye:[10.489,1.112,84.367],end:[10.528,1.172,85.658],aim:[11.217,1.351,89.57],fov:31,
    fog:1.324,rain:.56,clock:3.815},
  answer:{eye:[10.521,1.668,87.498],end:[10.551,1.703,87.983],aim:[10.57,1.763,89.53],
    aimEnd:[10.546,1.626,89.576],fov:21,rain:.62,fog:1.329,clock:6.282,
    exposure:.874,roll:k=>.039-.131*ramp(k),torch:k=>.009+.123*(1-ramp((k-.229)*2.8)),
    actors:(s,k)=>[{...worker,yaw:2.697,cry:.39+.61*ramp(k),gaze:.39,pitch:.06,strike:.241+.429*ramp((k-.028)/.916)}]},
  coast:{eye:[-134.4,4.31,-163.657],end:[-135.7,4.57,-164.111],aim:[-134,.12,-174.54],fov:50,fog:.34,rain:.177},
}

export async function stage(name,seconds,framing){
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
    flashes:false})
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
    if(cfg.roll)cam.rotateZ(cfg.roll(k))
    if(cfg.dim)v.options.exposure=1.85*cfg.exposure*cfg.dim(s)
    // A square gate needs its own lens and eyeline. Apply the yaw and
    // pitch in camera space at every shutter sample, including the lead-in.
    // The ship matches across the flash before we pan to the floating lights.
    if(framing){
      const [yaw,pitch]=lerp(framing.turn,framing.end??framing.turn,ramp(k))
      cam.rotateY(yaw*Math.PI/180)
      cam.rotateX(pitch*Math.PI/180)
    }
    cam.fov=framing?.fov??cfg.fov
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
