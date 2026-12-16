import {picture,studio,tray} from '../world/exposures.js'
import {clamp} from '../world/build.js'
import {Tuner} from './tuner.js'
import {Pilot} from './pilot.js'
import {active,postCount,printCount,objective,interaction,heard,resolved,intercepts,evidence,collected,has,nameOf,notes,noteCount} from './story.js'
import voices from '../world/voices.js'

const $=s=>document.querySelector(s)
function text(el,value){
  if(el.textContent!==value)el.textContent=value
}
const show=(el,on)=>el.classList.toggle('on',!!on)
const desktopHelp=[['WASD','Move'],['Shift','Run'],['E','Use'],['F','Light'],['V','Glasses'],['P','Camera'],['R','Bearing'],['M','Map'],['Esc','Pause']]

export class Hud {
  constructor(world){
    this.pilot=new Pilot(world)
    this.tuner=new Tuner()
    for(const id of ['task','aim','hint','toast','pin','captions','help'])this[id]=$(`#${id}`)
    this.header=$('#task-small')
    this.goal=$('#task-big')
    this.action=$('#hint span')
    this.location=$('#bearing-label')
    this.symbol=$('#pin span')
    this.torch=$('[data-action="torch"]')
    this.use=$('[data-action="use"]')
    this.reset()
  }
  reset(){
    this.picked=-1
    this.pilot.reset()
    this.messageTime=this.taskTime=this.guideTime=this.helpTime=0
    this.helpTouch=null
    this.captions.hidden=true
    this.pin.hidden=true
    for(const el of [this.task,this.hint,this.toast,this.location,this.help,this.pin])show(el,false)
  }
  begin(time,fresh){
    this.helpTime=time+(fresh?13:5)
    this.taskTime=time+(fresh?12:6)
    this.guideTime=time+(fresh?10:5)
  }
  bearing(time,seconds=9){
    this.taskTime=this.guideTime=time+seconds
    this.pilot.reset()
    this.helpTime=0
  }
  say(message,time,duration=3.2){
    text(this.toast,message)
    this.messageTime=time+duration
  }
  speech(id,elapsed,enabled){
    const speech=voices[id]
    const line=speech&&enabled?speech.captions.find(([a,b])=>elapsed>=a&&elapsed<=b):null
    this.captions.toggleAttribute('hidden',!line)
    if(line){
      text(this.captions.firstElementChild,speech.speaker)
      text(this.captions.lastElementChild,line[2])
    }
  }
  direction(f,camera,target){
    const {point,angle,title,distance}=target
    const k=1/Math.tan(camera.fov*Math.PI/360)
    const clip=Math.atan(.866*camera.aspect/k)
    const side=angle>clip?'left':angle< -clip?'right':''
    const x=side?side==='left'?.078:.922:.5-.5*k*Math.tan(angle)/camera.aspect
    const elevation=Math.atan2(point[1]-f[1],
      Math.max(1,Math.hypot(point[0]-f[0],point[2]-f[2])*Math.cos(angle)))-f[4]
    const y=side?.44:clamp(.5-.5*k*Math.tan(clamp(elevation,-1.26,1.26))-.061,.235,.69)
    // Move the bearing with the camera without laying out the page.
    const px=clamp(x*innerWidth,86,innerWidth-86)
    this.pin.style.transform=`translate3d(${px}px,${y*innerHeight}px,0) translate(-50%,-50%)`
    this.pin.classList.toggle('left',side==='left')
    this.pin.classList.toggle('right',side==='right')
    text(this.location.firstElementChild,nameOf(target.id))
    text(this.location.lastElementChild,Math.ceil(distance)+' m')
    text(this.symbol,title+'  ·  '+Math.ceil(target.leg)+' m')
  }
  draw(f,time,camera,touch,conversation=false){
    const bits=f[12],tuning=f[121]>0||f[133]>0,focus=f[13],riding=!!f[126],interact=focus>=0&&!tuning&&!riding&&!conversation
    this.tuner.render(f,time,touch)
    this.aim.toggleAttribute('hidden',tuning||riding||!!conversation)
    this.aim.classList.toggle('active',interact)
    const p=f.pulse
    const near=p.approach>0&&p.approach<=1.89+(p.strike?.16*p.weight:0)
    this.aim.classList.toggle('close',near&&!interact&&!p.spent&&p.energy>=16&&f[10]>0)
    show(this.hint,interact||f[126]>1.8&&f[126]<6.54)
    if(riding)text(this.action,'Finish ride')
    if(interact)text(this.action,focus===4&&f[125]>0?'Let the signal fade…':interaction(focus,bits))
    this.torch.classList.toggle('active',!!f[11])
    this.use.classList.toggle('active',interact||riding)
    const nav=time<this.taskTime&&!tuning&&!riding
    show(this.task,nav)
    if(nav){
      const tracking=active(bits,this.picked)
      if(tracking>=43&&tracking<=45){
        text(this.header,'Echo Rock   /   April 6')
        text(this.goal,tracking===43?'Find the survey hall':tracking===44?'Play tape 08':'Read the watch log')
      }else if(tracking===studio||tracking===tray||picture(tracking)){
        text(this.header,'Wexler Photo   '+printCount(bits)+' / 3')
        const view=picture(tracking)
        text(this.goal,tracking===studio?'Find the film envelope':tracking===tray?
          has(bits,tray)?'Read the last print':'Return to the darkroom':
          Math.abs(f[132])===tracking?(touch?'Tap the camera':'Raise the camera  ·  P'):'Photograph '+view.title.toLowerCase())
      }else if(tracking>=31&&tracking<=34){
        text(this.header,'Air Post   '+postCount(bits)+' / 3')
        text(this.goal,tracking===31?'Find Mae’s mailbag':
          has(bits,tracking)?'Return to '+nameOf(tracking):'Deliver to '+nameOf(tracking))
      }else{
        const header=evidence.includes(tracking)?'Last return   /   '+collected(bits)+' of 3':
          intercepts.includes(tracking)?'Intercepts   /   '+heard(bits)+' of 3':
          tracking===35?'Exchange Square':tracking===15?'Coast Exchange':tracking===26?'St. Clair':
          resolved(bits)&&tracking<0?'Papers   /   '+noteCount(bits)+' of '+Object.keys(notes).length:'Morrow Quay'
        text(this.header,header)
        text(this.goal,objective(bits,tracking))
      }
    }
    const goal=!tuning&&!riding&&time<this.guideTime&&this.pilot.bearing(f,this.picked)
    show(this.location,goal)
    if(goal){
      if(this.pin.hidden)this.pin.hidden=false
      this.direction(f,camera,goal)
    }
    show(this.pin,goal&&focus!==goal.id)
    show(this.toast,!tuning&&time<this.messageTime&&this.captions.hidden)
    if(this.helpTouch!==touch){
      this.helpTouch=touch
      if(touch)this.help.textContent='Drag to look. Push the stick all the way to run.'
      else this.help.innerHTML=desktopHelp.map(([k,v])=>`<span><kbd>${k}</kbd>${v}</span>`).join('')
    }
    show(this.help,!tuning&&time<this.helpTime&&!interact&&this.captions.hidden&&time>=this.messageTime)
  }
}
