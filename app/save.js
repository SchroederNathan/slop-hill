import {graphics,preset} from './graphics.js'
import {start} from './simulation.js'
import {forecasts} from './climate.js'
import {clamp} from '../world/build.js'

const valid=p=>Array.isArray(p)&&p.length===5&&p.every(Number.isFinite)&&
  Math.abs(p[0])<=161&&p[2]>=-173&&p[2]<=161&&p[1]>=-4&&p[1]<62
// Keep the original checkpoint and preference keys for returning players.
const slot='the-bell-below/1',prefs='the-bell-below/settings'
function read(key){
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function store(key,data){
  try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}
}
export function preferences(mobile,still,performanceStart=false){
  const saved=read(prefs)||{}
  const settings={difficulty:'normal',weather:still?'still':'tide',volume:70,sensitivity:100,brightness:100,fog:100,
    sway:!still,flashes:!still,subtitles:true}
  for(const key in settings){
    if(typeof saved[key]===typeof settings[key])settings[key]=saved[key]
  }
  if(!['normal','story','severe'].includes(settings.difficulty))settings.difficulty='normal'
  if(!forecasts.includes(settings.weather))settings.weather=still?'still':'tide'
  settings.volume=clamp(settings.volume,0,100)
  settings.brightness=clamp(settings.brightness,65,165)
  settings.fog=clamp(Math.round(settings.fog),0,250)
  settings.sensitivity=clamp(settings.sensitivity,25,220)
  Object.assign(settings,graphics(saved,mobile))
  // A low-memory launch is session-only until the player makes a change.
  // Leave the game, audio and accessibility preferences as they were.
  return performanceStart?Object.assign(settings,preset('eco',mobile)):settings
}
export const savePreferences=settings=>store(prefs,settings)
export class Checkpoint {
  constructor(world){
    this.world=world
    this.reset()
    const c=read(slot),p=c?.pose
    if(valid(p)&&Number.isSafeInteger(c.progress)){
      this.health=Number.isFinite(c.health)?clamp(c.health,1,100):100
      this.rest=world?.shelters?.find(s=>s.name===c.rest)
      this.losses=Number.isSafeInteger(c.losses)?Math.max(0,c.losses):0
      this.elapsed=Number.isFinite(c.elapsed)&&c.elapsed>0?c.elapsed%86400:0
      this.pose=p
      this.progress=c.progress<0?c.progress>>>0:c.progress
      this.lamp=!!c.lamp
      if(Number.isInteger(c.picked)&&c.picked>=0&&c.picked<=52)this.picked=c.picked
      const a=c.line
      if(Array.isArray(a)&&a.length===4&&a.every(Number.isFinite)&&a[0]>=0&&a[0]<100&&
        Math.abs(a[1])<2.54&&Math.abs(a[2])<1.5&&Math.abs(a[3])<4)this.line=a
    }
  }
  reset(){
    this.persisted=true
    this.picked=-1
    this.pose=this.rest=this.line=undefined
    this.elapsed=this.progress=this.losses=0
    this.health=100
    this.lamp=this.lost=false
  }
  get wake(){
    return this.rest?[...this.rest.point,this.rest.yaw,0]:[...start]
  }
  shelter(f){
    if(!f.pulse?.safe||!f[10]||!f.pulse.health)return
    return this.world?.shelters.find(({point:p,radius:r})=>
      Math.abs(p[1]-f[16])<2.18&&Math.hypot(p[0]-f[0],p[2]-f[2])<r)
  }
  safePosition(f){
    if(!f[10]||f[16]<-3.99||f[126])return false
    if(!f.pulse)return true
    const p=f.pulse
    if(p.health<=0)return false
    if(this.shelter(f))return true
    if(p.danger>.083||p.shock||p.strike||p.safe)return false
    // A loaded game restarts the patrols. Check each home position as
    // well as the visitor's current feet before recording a place to stand.
    const close=(x,y,z)=>Math.abs(y-f[16])<2.8&&Math.hypot(x-f[0],z-f[2])<5.3
    return !p.visitors.some(a=>a.enabled&&(close(a.x,a.y,a.z)||close(...this.world.haunts[a.id-1].here)))
  }
  update(frame,picked=-1){
    this.picked=picked
    this.progress=frame[12]
    this.rest=this.shelter(frame)??this.rest
    if(!this.pose)this.pose=this.wake
    const hp=frame.pulse?.health??100
    if(hp<=0){
      if(!this.lost)this.losses++
      this.pose=this.wake
      this.health=100
    }else{
      if(this.safePosition(frame))this.pose=[frame[0],frame[16],frame[2],frame[3],frame[4]]
      this.health=hp
    }
    this.lost=hp<=0
    this.lamp=!!frame[11]
    this.line=Array.from(frame.subarray(128,132))
    this.persisted=store(slot,{pose:this.pose,progress:this.progress,lamp:this.lamp,line:this.line,
      picked:this.picked,rest:this.rest?.name,losses:this.losses,health:this.health,elapsed:this.elapsed})
  }
  resume(sim,returning=false){
    const f=sim.spawn(returning?this.wake:this.pose,this.progress,this.line,
      {health:returning?100:this.health,grace:returning?244:166})
    if(!this.lamp)return f
    sim.drive(0,0,0,0,8,0)
    return sim.frame()
  }
}
