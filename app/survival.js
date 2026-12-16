import {act,Usher,listeningHere} from './encounters.js'
import {operator} from './cast/company.js'
import {has} from './story.js'
import {Spray} from './spray.js'
import {BodySound} from './foley-player.js'
import {clamp} from '../world/build.js'

const $=s=>document.querySelector(s)
const smooth=(a,b,x)=>{
  const v=clamp((x-a)/(b-a))
  return v*v*(3-2*v)
}
const struck=p=>['contact','graze','wall','down'].includes(p.contact)
const loss=(s)=>smooth(.092,.986,s)
export function displayTime(elapsed){
  const seconds=Math.floor(elapsed)+4*3600+17*60+30
  return [Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60]
    .slice(0,elapsed>0?3:2).map(v=>String(v).padStart(2,'0')).join('.')
}

function level(el,value){
  const n=Math.round(value*10)*.001
  if(n===el.last)return
  el.style.transform=`scaleX(${n})`
  el.parentElement.setAttribute('aria-valuenow',String(Math.round(value)))
  el.last=n
}
function opacity(el,value){
  const n=Math.round(value*80)
  if(n!==el.last)el.style.opacity=String(n*.0125)
  el.last=n
}

export class Survival {
  constructor(journey){
    this.j=journey
    this.guide=new Usher(journey.world.harbour)
    this.spray=new Spray(journey.view)
    this.noise=new BodySound(journey)
    this.health=$('#health')
    this.energy=$('#energy')
    this.meter=$('#condition')
    this.label=$('#condition span')
    this.edge=$('#injury')
    this.reset()
  }
  reset(restart=false){
    this.j.view.cast.clear()
    this.guide.reset()
    this.spray.clear()
    this.noise.reset()
    this.since=-Infinity
    this.here=null
    this.shiver=0
    this.shock=0
    this.shade=0
    this.caught=false
    this.ease=this.warn=0
    if(restart)this.tips=new Set()
    this.meter.classList.remove('on')
    $('#hud').classList.remove('falling')
    opacity(this.edge,0)
  }
  flags(){
    const {input,photos,optics,frame,call,settings}=this.j
    let code=settings.difficulty==='story'?act.gentle:settings.difficulty==='severe'?act.severe:0
    if(this.j.coda.active||input.tuning||frame.panel.id||frame[126]||listeningHere(frame,call?.point)||this.j.rail.active)code|=act.shelter|act.quiet
    if(photos.active||optics.active||optics.amount>.32)code|=act.quiet
    return code
  }
  controls(f){
    this.guide.tell(this.j.sim,f)
    return this.flags()
  }
  animate(dt){
    if(this.j.coda?.active)return
    const {frame:f,t,view,settings,photos,optics,rail}=this.j
    const p=f.pulse
    const states=[]
    // A body remains in reflections and throws a shadow when looking
    // straight ahead. A fixed puzzle camera has no body attached.
    if(!f[126]&&!rail.active&&!f[121]&&!f[133]&&!f.panel.id&&p.death<.468){
      const kit=operator(this.j.presentation.pose(f),t,{
        ...p,elapsed:this.j.save.elapsed,connect:+struck(p),jolt:this.shiver,sway:+settings.sway,
        stowed:!!(photos.active||optics.active),
      })
      states.push(kit)
    }
    for(const a of p.visitors){
      const d2=(a.x-f[0])**2+(a.z-f[2])**2+(a.y-f[16])**2
      if(!a.enabled||d2>47*47)continue
      states.push({...a,time:t,lockFeet:a.still>.17||a.down>.16})
    }
    view.cast.step(states,dt,this.guide.floor)
  }
  injury(p,dt){
    const {t,settings}=this.j
    this.shiver*=Math.exp(-24*dt)
    this.shock*=Math.exp(-6.78*dt)
    const strength=p.impactType===3?1:p.impactType===2?.432:.24
    const injury=1-smooth(12,57,p.health)
    const intensity=injury*(.43+.043*Math.sin(7*t))
    this.shade=Math.max(this.shade*Math.exp(-3.1*dt),intensity)
    this.ease=strength*smooth(0,.149,p.shock)*smooth(.96,.122,p.shock)
    const force=this.shock*(settings.flashes?1:.392)
    const source=50+Math.floor(p.side*(force*33+11*this.ease))
    if(source!==this.source){
      this.source=source
      this.edge.style.setProperty('--source',source+'%')
    }
    opacity(this.edge,Math.max(this.shade,force*.984))
  }
  camera(position){
    const {frame:f,settings}=this.j
    const p=f.pulse
    const drop=loss(p.death)
    if(!settings.sway)return [0,0,0]
    const s=p.strike,kick=this.shiver
    const hit=this.ease,d=this.shock
    const pulling=smooth(.019,.206,s)*smooth(.392,.21,s)
    const follow=smooth(.247,.476,s)*smooth(.89,.48,s)
    const swing=follow-pulling*(.63+.339*p.weight)
    const lift=p.guard
    const lean=.042*swing-.019*lift-.063*hit
    const across=-.024*p.hand*swing-.038*p.side*hit
    const y=f[3]
    position.x+=-Math.sin(y)*lean+Math.cos(y)*across
    position.z+=-Math.cos(y)*lean-Math.sin(y)*across
    position.y+=.012*swing-.031*lift-.096*hit-.017*kick-drop*(f[1]-f[16]-.284)
    const pitch=.013*follow-.006*pulling+.023*kick+.065*hit+.06*d-.014*lift-.102*drop
    const yaw=p.hand*(.027*swing-.015*kick)-p.side*(.064*hit+.038*d)
    const roll=p.hand*(.0141*swing-.019*kick)+p.side*.063*hit-.045*d+.876*drop
    return [pitch,yaw,roll]
  }
  get darkness(){
    return Math.max(smooth(.536,1.468,this.j.frame.pulse.death),this.warn)
  }
  vignette(p){
    const {t,hud,input}=this.j
    if(p.energy<89||p.danger>.16||p.guard||p.inspect||p.strike||p.health<35)this.since=t
    const visible=!p.death&&(t-this.since<2.49||this.here&&p.health<100)
    this.meter.classList.toggle('on',!!visible)
    if(visible){
      this.meter.classList.toggle('spent',p.spent)
      this.meter.classList.toggle('hurt',p.health<35)
      level(this.health,p.health)
      level(this.energy,p.energy)
      const title=p.inspect?displayTime(this.j.save.elapsed):
        this.here?(p.health<100?'Recovering':'Shelter'):p.spent?'Winded':p.health<35?'Injured':''
      if(this.label.textContent!==title)this.label.textContent=title
    }
    if(!this.tips||p.death||p.safe||this.j.call&&p.danger<.291||t<hud.messageTime||this.j.photos.active)return
    const tip=(id,msg)=>{
      this.tips.add(id)
      hud.say(msg,t,5.7)
    }
    if(p.danger>.09&&!this.tips.has('guard')){
      hud.helpTime=0
      tip('guard',input.touch?'Tap the fist when it lights up. Hold the shield to guard.':
        'Amber marks mean you’re in reach. Strike with a click or J. Guard with right click or K.')
    }else if(p.danger>.16&&!this.tips.has('creel')&&p.visitors.some(a=>a.kind==='Creel'&&a.seen)){
      tip('creel',input.touch?'Keep the six-legged one in your light.':'Keep the six-legged one in your light.   F')
    }else if(p.health<54&&!this.tips.has('rest')){
      tip('rest','Rest in a pool of warm light to recover.')
    }else if(p.danger>.16&&p.swingSerial&&!this.tips.has('hold')){
      tip('hold','Hold the strike for more weight. Step back to catch your breath.')
    }
  }
  step(dt,before){
    const j=this.j,{frame:f,t,save,view,input,hud}=j
    const p=f.pulse,q=before.pulse
    if(!j.coda.active&&has(before[12],48)){
      const then=Math.floor(save.elapsed)
      save.elapsed=(save.elapsed+dt)%86400
      if(p.inspect>.47&&then!==Math.floor(save.elapsed)){
        const parity=then%2
        j.audio.fx('metal'+(2+2*parity),.092,2.316+.175*parity,-.28)
      }
    }
    this.warn=Math.max(0,this.warn-dt*1.33)
    if(p.impactSerial!==q.impactSerial){
      this.shock=p.impactType===3?1:p.impactType===2?.461:.215
      this.shiver=this.shock*.788
      if(p.impactType===3){
        j.photos.close()
        if(j.optics.active)j.optics.reset()
        j.optics.projection(j.openField)
      }
    }
    if(p.contactSerial!==q.contactSerial&&struck(p)){
      this.shiver=(p.contact==='graze'?.291:.76)+.242*p.weight
    }
    if(!p.health&&!this.caught){
      this.caught=true
      j.photos.close()
      j.optics.reset()
      j.optics.projection(j.openField)
      input.clear()
      j.checkpoint()
      $('#hud').classList.add('falling')
    }
    if(p.death>2.37){
      j.returnToLight()
      this.warn=1
      return true
    }
    const shelter=save.shelter(f)
    if(shelter!==this.here){
      this.here=shelter
      if(shelter){
        this.since=t
        if(shelter!==save.rest)j.checkpoint()
      }
    }
    this.injury(p,dt)
    this.animate(dt)
    this.spray.tick(f,before,t,p.contactSerial!==q.contactSerial&&struck(p))
    this.noise.step(before)
    this.vignette(p)
    return false
  }
}
