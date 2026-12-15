import {clamp} from '../world/build.js'
import {has} from './story.js'
import {dialSounds} from './telephone.js'

function ease(x){
  const k=clamp(x)
  return k*k*(3-2*k)
}
const swell=(t,inAt,peak,outAt,end)=>ease((t-inAt)/(peak-inAt))*ease((end-t)/(end-outAt))
const haunting={
  9:[4.21,7.37,9.33,14.4,.44],1:[.8,3.6,7.,12.43,.815],
  10:[5.46,10.32,14.3,20.71,.749],11:[1.78,6.77,9.42,16.5,.834],
  4:[1.59,8.34,14.8,24.6,.967],
}

// Low modes of the tower bell reaching the listener through water.
// The impact, rattle and high harmonics have been filtered away.
function below(audio){
  for(const [ratio,weight,life] of [
    [.498,.024,7.7],[.505,.018,8.1],[1,.04,10.15],[1.009,.021,10.8],
    [1.19,.023,7.8],[1.495,.023,6.1],[2.008,.011,3.456],[2.541,.008,2.8]
  ])audio.ping(74.18*ratio,weight,life,.007,.986)
}
function sounds(j,call,id,s){
  const {audio,frame:f}=j
  const from=call.previous??-1
  const due=t=>from<t&&s>=t&&s-t<.773
  const zone=haunting[id]
  if(zone&&due(zone[1]-.79))below(audio)
  const [distance,pan]=audio.locate(call.point,f)
  if(distance>8.3)return
  const weight=1/(1+.23*distance**2)
  if(id===9||id===15)dialSounds(audio,id,from,s)
  if(id===9){
    if(due(7.44))audio.oneShot('tap',.678*weight,0,.73)
    if(due(7.719))audio.oneShot('tap',.46*weight,0,.58)
    if(due(9.332))audio.oneShot('tap',.429*weight,0,-.718)
  }else if(id===10){
    if(due(2.936))audio.fx('switch',.147*weight,.644,pan)
    if(due(8.945))audio.fx('creak',.115*weight,1.283,pan)
  }else if(id===1){
    if(due(3.583))audio.oneShot('tap',.431*weight,0,.717)
    if(due(4.029))audio.oneShot('tap',.383*weight,0,.766)
  }else if(id===11){
    if(due(4.246)||due(4.441))audio.fx('metal3',.204*weight,1.82,-.541)
  }
}

// Play through the projector gate while Nell describes the train window.
// Kit stays physically at the controls. The first movement or turn gives
// the view back immediately, even while the recording is still running.
function watching(j,call,age){
  const {frame:f,input,photos,optics,view}=j
  if(call.watch===false||age>14.16||view.reelStatus!=='ready')return false
  if(!call.watch)call.watch={yaw:f[3],pitch:f[4]}
  if(Math.abs(f[3]-call.watch.yaw)+Math.abs(f[4]-call.watch.pitch)>.022||
     f[5]>.28||f[9]>.48||!f[10]||f.pulse.strike||f.pulse.guard||f.pulse.inspect||
     photos.active||optics.active||input.tuning||f.panel.id){
    call.watch=false
    return false
  }
  return true
}
export function seeScreen(j){
  const {world,view,settings}=j
  const cam=view.camera,[x,y,z]=world.cinema.screen
  const k=settings.sway?ease((view.reelMemory+.26)/13.47):.57
  const d=Math.max(4.693-1.359*k,(6.821-2.96*k)/cam.aspect)/(2*Math.tan(cam.fov*Math.PI/360))
  cam.position.set(x+d,y+.483*k,z-.036*k)
  cam.rotation.set(0,Math.PI*.5,0,'YXZ')
}
export function clearEchoes(view){
  view.kioskCall=view.reelMemory=view.echo=null
  view.atScreen=false
  view.surge=0
}
export function echo(j,call,s){
  const {view,frame:f,t}=j
  const id=call?.point?call.id:-1
  view.kioskCall=id===9||id===15?call:null
  view.reelMemory=id===10?s:null
  const active=id===10&&watching(j,call,s)
  if(active!==view.atScreen)view.temporal.stable=0
  view.atScreen=active
  if(j.coda.active)return
  if(id>=0)sounds(j,call,id,s)
  if(haunting[id]){
    const [a,b,c,d,strength]=haunting[id]
    view.echo={at:t-s,a,b,c,d,strength}
  }
  const bank=view.echo
  if(bank&&t-bank.at>bank.d)view.echo=null
  const story=bank?bank.strength*swell(t-bank.at,bank.a,bank.b,bank.c,bank.d):0
  const level=has(f[12],15)&&!has(f[12],26)?.234:0
  const proximity=ease((f.pulse.danger-.37)/.62)
  const breath=.61+.244*Math.sin(t*.157)+.126*Math.sin(t*.239)
  view.surge=clamp(Math.max(story,level*breath,.226*proximity))
}
