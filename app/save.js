import {start} from './simulation.js'
import {forecasts} from './climate.js'
import {clamp} from '../world/build.js'

const slot='the-bell-below/1',prefs='the-bell-below/settings'
function read(key){
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function store(key,data){
  try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}
}
export function preferences(mobile,still){
  const saved=read(prefs)||{}
  const settings={weather:still?'sunbreak':'passing',quality:mobile?'eco':'high',volume:70,sensitivity:100,brightness:100,
    sway:!still,flashes:!still,subtitles:true,gi:true,reflection:true,fireShadows:!mobile}
  for(const key in settings){
    if(typeof saved[key]===typeof settings[key])settings[key]=saved[key]
  }
  if(!forecasts.includes(settings.weather))settings.weather=still?'sunbreak':'passing'
  if(!['high','ultra','eco','native'].includes(settings.quality))settings.quality='high'
  settings.volume=clamp(settings.volume,0,100)
  settings.brightness=clamp(settings.brightness,65,165)
  settings.sensitivity=clamp(settings.sensitivity,25,220)
  return settings
}
export const savePreferences=settings=>store(prefs,settings)
export class Checkpoint {
  constructor(){
    const c=read(slot),p=c?.pose
    this.persisted=true
    this.picked=-1
    if(Array.isArray(p)&&p.length===5&&p.every(Number.isFinite)&&
       Math.abs(p[0])<=161&&p[2]>=-173&&p[2]<=161&&p[1]>=-4&&p[1]<62&&Number.isSafeInteger(c.progress)){
      this.pose=p
      this.progress=c.progress<0?c.progress>>>0:c.progress
      this.lamp=!!c.lamp
      if(Number.isInteger(c.picked)&&c.picked>=0&&c.picked<=52)this.picked=c.picked
      const a=c.line
      if(Array.isArray(a)&&a.length===4&&a.every(Number.isFinite)&&a[0]>=0&&a[0]<100&&
        a[1]>=0&&a[1]<=1.54&&Math.abs(a[2])<1&&Math.abs(a[3])<3)this.line=a
    }
  }
  update(frame,picked=-1){
    this.picked=picked
    this.progress=frame[12]
    if(!this.pose)this.pose=[...start]
    if(frame[10]&&frame[16]>-4){
      this.pose=[frame[0],frame[16],frame[2],frame[3],frame[4]]
    }
    this.lamp=!!frame[11]
    this.line=Array.from(frame.subarray(128,132))
    this.persisted=store(slot,{pose:this.pose,progress:this.progress,lamp:this.lamp,line:this.line,picked:this.picked})
  }
  resume(sim){
    const f=sim.spawn(this.pose,this.progress,this.line)
    if(!this.lamp)return f
    sim.drive(0,0,0,0,8,0)
    return sim.frame()
  }
}
