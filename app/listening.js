import {Vector3} from 'three'
import {origin,ivoryKey} from '../world/recorder.js'
import {transport} from './recorder.js'
import {has} from './story.js'
import {reelDeck} from '../world/north-bank.js'

const name=['','Low','Mid','High']
const $=s=>document.querySelector(s)
const traces=['<path d="M4 22h42" opacity=".31"/>']
for(let key=1;key<=3;key++){
  let d=''
  for(let j=1;j<=22;j++){
    const x=2*j+2
    const y=43-key*10.4+Math.sin(.252*j+key)*1.418
    const r=1+Math.sin(j*.142)**2*(3.43+2.731*Math.sin(j*.41)**2+1.22*Math.cos(j*1.691))
    d+='M'+x+' '+(y-r).toFixed(1)+'v'+(r*2).toFixed(1)
  }
  traces.push('<path d="'+d+'"/>')
}
function mark(span,key,style){
  span.className=style
  if(span.pitch===key)return
  span.pitch=key
  span.innerHTML=`<svg viewBox="0 0 50 44" aria-hidden="true" preserveAspectRatio="none">${traces[key]}</svg>${name[key]}`
}

export class Listening {
  constructor(){
    this.log=$('#tape')
    this.heading=$('#tape-status')
    this.notes=Array.from({length:5},()=>$('#call-trace').appendChild(document.createElement('span')))
    this.buttons=Array.from(document.querySelectorAll('#tape-keys button'))
    this.faces=Array.from(document.querySelectorAll('#tape-face button'))
    this.replay=$('[data-call="4"]')
    this.from=new Vector3(...origin)
    this.at=new Vector3()
    this.reset()
  }
  reset(){
    this.log.hidden=true
    this.calls=[0,0,0,0,0]
  }
  update(game,before){
    const {frame:f,input,audio,hud,photos,optics,openField}=game
    const phase=f[133],last=before[133]
    if(!phase&&!last)return
    if(!phase||!last){
      input.tune(!!phase,!!phase)
      audio.fx('switch',.72,.794)
      this.reset()
      if(!phase)return
      this.log.hidden=false
      photos.close()
      optics.reset()
      optics.projection(openField)
      game.call=null
      audio.stopVoice()
      hud.helpTime=hud.taskTime=hud.guideTime=hud.messageTime=0
    }
    if(phase!==last){
      if(phase===1)this.calls.fill(0)
      if(phase===3)audio.fx('creak',.39,1.67,.13)
      if(phase===2||phase===4)audio.fx('switch',.51,phase===2?1.32:.727)
    }
    if(f[138]!==before[138]&&f[136]){
      if(phase===1)this.calls[Math.min(4,Math.floor(f[139]))]=f[136]
      else audio.fx('switch',.419,1.169+.116*f[136])
      audio.callNote(f[136],phase===1)
    }
  }
  draw(f,camera){
    const phase=f[133]
    if(!phase)return
    const {lit}=transport(f)
    const matched=f[135],heard=has(f[12],reelDeck)
    const guide=phase===1?heard?'Playing tape 08':'Listen to the calls':phase===2?'Repeat the five calls':
      phase===3?f[136]?'Try that again':'Rewinding…':'Tape restored'
    if(this.heading.textContent!==guide)this.heading.textContent=guide
    const n=Math.floor(f[139])
    for(let j=0;j<5;j++){
      const style=j<matched||phase===4?'echoed':phase===1&&j===n&&lit?'play':phase===3&&f[136]&&j===matched?'missed':''
      mark(this.notes[j],this.calls[j],style)
    }
    this.replay.disabled=phase>=3
    for(let i=0;i<3;i++){
      const key=this.buttons[i],face=this.faces[i]
      key.classList.toggle('heard',lit===i+1)
      key.disabled=face.disabled=phase!==2
      const point=this.at.fromArray(ivoryKey(i)).add(this.from)
      point.z+=.014
      point.project(camera)
      face.style.left=(.5+point.x*.5)*innerWidth+'px'
      face.style.top=(.5-point.y*.5)*innerHeight+'px'
      const pitch=innerWidth*camera.projectionMatrix.elements[0]*.5
      const z=this.at.fromArray(ivoryKey(i)).add(this.from).applyMatrix4(camera.matrixWorldInverse).z
      const unit=pitch/Math.max(-z,.1)
      face.style.width=.131*unit+'px'
      face.style.height=Math.max(42,.092*unit)+'px'
    }
  }
}
