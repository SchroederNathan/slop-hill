import {Vector3} from 'three'
import {clamp,plus,rot} from '../world/build.js'
import {kiosk,azimuth} from '../world/exchange.js'
import {crest} from '../world/flood.js'
import voices from '../world/voices.js'
import {calls,epilogues,titles,endings,noteCount,notes,has,briefing} from './story.js'
import {Lens} from './plate.js'
import {sampleWave} from '../world/waves.js'

const $=s=>document.querySelector(s)
const period=Math.PI/2
const settle=x=>{const f=clamp(x);return f*f*(3-2*f)}
const bellCut=3.411
const second={46:8.992,47:9.796,48:10.588}
const float=new Vector3()
const cutTo=(camera,pos,yaw,pitch,field)=>{
  camera.position.fromArray(pos)
  camera.rotation.set(pitch,yaw,0,'YXZ')
  camera.fov=field
  camera.updateProjectionMatrix()
}

// The lens visits three places. The operator stays at the rope with
// control of their own saved facing and lamp, even across a pause.
export class FinalReturn {
  constructor(j){
    this.j=j
    this.active=false
    this.skip=$('#skip')
    this.skip.onclick=()=>{if(this.active&&j.mode==='play')this.finish()}
    $('#halt').onclick=()=>{if(this.active&&j.mode==='play')j.command('pause')}
  }
  begin(id){
    const {j}=this,{view,t,audio,input,hud}=j
    this.active=true
    this.id=id
    this.start=this.previous=t
    this.shot=-1
    this.fired=false
    document.documentElement.classList.add('in-return')
    $('#closing').hidden=false
    hud.picked=-1
    input.cinematic=true
    input.clear()
    input.locked=false
    input.release()
    view.bellAt=t
    view.roost.flee(t,'bell')
    audio.bell()
    j.transmission(calls[id],bellCut)
    this.end=j.call.at+voices[j.call.id].duration+2.388
    this.lens??=new Lens(view)
    this.lens.wide=true
    this.listener=new Float64Array(j.frame)
  }
  reset(){
    if(!this.active)return
    const {view,input,optics,openField,frame}=this.j
    this.active=false
    document.documentElement.classList.remove('in-return')
    $('#closing').hidden=true
    this.lens.release()
    view.finder=view.returnBoat=view.gate=null
    input.cinematic=view.pealing=view.inReturn=view.highWater=false
    view.surge=0
    input.clear()
    optics.projection(openField)
    view.temporal.stable=0
    view.camera.position.fromArray(frame)
    view.camera.rotation.set(frame[4],frame[3],0,'YXZ')
    this.j.survival.animate(0)
  }
  finish(){
    const {j,id}=this,{audio,hud,frame:f}=j
    this.reset()
    j.call=null
    audio.stopVoice()
    hud.speech(-1,0,false)
    const bits=f[12]
    $('#ending h2').textContent=titles[id]
    $('#ending .place').textContent='Last return   /   '+['I','II','III'][id-46]
    $('#ending .record').textContent=epilogues[id]
    $('#homeward').textContent=briefing(bits)
    hud.bearing(j.t,17)
    $('#tally').textContent=`${endings.filter(i=>has(bits,i)).length} of 3 returns  ·  ${noteCount(bits)} of ${Object.keys(notes).length} papers`
    j.refresh=3
    j.open('ending')
  }
  tick(){
    const {t,audio}=this.j
    if(t>=this.end){this.finish();return}
    if(t>=this.end-2.167&&!this.fired){
      this.fired=true
      if(this.id===46)audio.knock()
      if(this.id===47)audio.fx('switch',.841,.619)
      if(this.id===48){
        audio.fx('metal2',.083,2.413,-.22)
        audio.fx('metal4',.083,2.311,-.22,1)
      }
    }
  }
  draw(){
    const {j,id}=this,{view,settings,t,world,audio}=j,c=view.camera
    const age=t-this.start,mid=second[id],dt=t-this.previous
    const shot=age<bellCut?0:age<mid?1:2
    this.previous=t
    const portrait=c.aspect<.952
    const movement=settle(!shot?age/bellCut:shot===1?(age-bellCut)/(mid-bellCut):
      (age-mid)/(this.end-this.start-mid))
    const k=settings.sway?movement:.5
    if(this.shot!==shot){
      this.shot=shot
      view.temporal.stable=0
      if(shot===1&&id===46){
        audio.oneShot('jangle',.146)
        audio.oneShot('jangle',.132,.616)
      }
      if(shot===2&&id===47)audio.fx('creak',.204,.658,.346,.31)
    }
    view.gate=null
    view.inReturn=true
    view.pealing=shot===0
    view.highWater=id===48&&shot!==0
    view.returnBoat=null
    view.surge=shot===0?.68*movement:shot===2&&id===46?.84*movement:0
    view.finder=null
    const cast=[]
    if(shot===0){
      const {p,yaw}=world.peal
      const x=-.363+.353*k,z=3.496-.269*k
      const pos=plus(p,rot([x,-3.019+.192*k,z],yaw))
      cutTo(c,pos,yaw+Math.atan2(x,z),.523,portrait?79:53)
    }else if(id===46){
      if(shot===1){
        const pos=kiosk([-.131,1.612,2.467-.983*k])
        cutTo(c,pos,azimuth,-.019,portrait?69:43)
      }else{
        const pos=kiosk([0,1.579,.521])
        cutTo(c,pos,azimuth+Math.PI,.039,portrait?63:41-5*k)
        const [x,,z]=kiosk([-.098,0,6.416-2.836*movement])
        cast.push({kind:'Clerk',id:-46,x,y:0,z,yaw:azimuth+Math.PI,time:t,
          attention:.8+.2*movement,gaze:.276-.254*movement,pitch:.047,cry:settle((movement-.71)/.22)})
      }
    }else if(id===47){
      if(shot===1){
        view.gate=12
        cutTo(c,[-37.64-1.318*k,1.219+.162*k,53.32],period,.09,portrait?68:44)
      }else{
        cutTo(c,[-47.189+.671*k,1.117,53.32],-period,.072,portrait?63:43)
        cast.push({kind:'Toller',id:-47,x:-41.719,y:.153,z:53.32,yaw:-period,time:t,
          attention:movement,down:.89*(1-settle(1.71*movement)),pitch:.03+.23*movement,lockFeet:true})
      }
    }else if(shot===1){
      cutTo(c,[1.524-k*.436,6.624-.241*k,35.19-1.066*k],.019,-.101,portrait?62:44)
    }else{
      const x=1.46+.182*k,z=30.95+.719*k
      view.returnBoat={x,z,yaw:-period+.112*(k-.5),size:1.45}
      sampleWave(x,z,t,float)
      const fov=portrait?Math.max(66,Math.atan(.414/c.aspect)*360/Math.PI):35-4*k
      const h=portrait?.324:.329
      const d=1.124-.19*k
      const y=crest+float.y
      cutTo(c,[float.x,y+h+.142,float.z+d],0,-Math.atan2(h,d),fov)
      view.finder=this.lens
    }
    view.cast.step(cast,dt)
    c.position.toArray(this.listener)
    this.listener[3]=c.rotation.y
    this.listener[4]=c.rotation.x
    this.listener[5]=0
    this.listener[11]=0
    // Shade just the picture. The last syllable, controls and captions
    // remain readable as the frame darkens.
    $('#closing').style.setProperty('--fade',settle((t-this.end+1.78)/1.26).toFixed(3))
  }
}
