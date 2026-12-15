import {studio,tray,prints,proof,picture,sight} from '../world/exposures.js'
import {has,nextPrint,printCount} from './story.js'

const $=s=>document.querySelector(s)
export function showPrints(j,id){
  const proofs=$('#proofs'),help=$('#film-help')
  proofs.replaceChildren()
  const letter=id===studio,show=letter||id===tray
  $('#read').classList.toggle('envelope',show)
  proofs.hidden=help.hidden=!show
  if(!show)return
  const add=(id,label,alt)=>{
    const fig=document.createElement('figure')
    const image=new Image()
    image.src=proof(id)
    image.alt=alt
    const caption=document.createElement('figcaption')
    caption.textContent=label
    fig.append(image,caption)
    proofs.append(fig)
  }
  const touch=j.input.touch
  if(letter){
    for(const p of prints){
      const done=has(j.frame[12],p.id)
      add(p.id,p.place+'  ·  '+p.power+'×'+(done?'  ✓':''),p.title)
    }
    help.textContent=touch?'Open Film on the field map. At each brass eye, tap the camera, match the view and tap the shutter.':
      'M  /  Film shows the brass eyes. Use P to raise the camera, scroll to zoom and press Space to take the picture.'
  }else{
    add(tray,'No. 4    /    Ruth Wexler','A folded paper boat carrying a candle and Ruth’s name')
    help.textContent=touch?'High Water film unlocked. Open your camera and tap the film name to see the tide anywhere in town.':
      'High Water film unlocked. Raise the camera with P and press T to switch film anywhere in town.'
  }
}

// These events come from the fixed step. Inspecting a camera plate and
// exposing a photograph are separate actions, as are reading a print and
// putting it in the developer.
export function filmEvent(j,id,was){
  const {audio,hud,t,frame}=j
  const bits=frame[12]
  if(id===studio){
    if(!has(was,studio)){
      hud.picked=nextPrint(bits)
      hud.bearing(t,21)
    }
    audio.rustle()
    j.read(studio)
    return true
  }
  if(picture(id-128)||id===tray+128){
    audio.fx('switch',.344,.71)
    hud.picked=nextPrint(bits)
    hud.say(!has(bits,studio)?'Wexler Photo  ·  Look for an envelope on the counter.':
      'A blank sheet. Ruth needs all three photographs.',t,5.31)
    hud.bearing(t,16)
    return true
  }
  if(picture(id-64)){
    j.photos.open(picture(id-64))
    return true
  }
  if(picture(id)){
    hud.picked=nextPrint(bits)
    hud.bearing(t,21)
    const done=printCount(bits)
    hud.say(done===3?'Three exposures. Return to the darkroom.':done+' of 3 exposures  ·  Next, '+picture(hud.picked).place,t,6.11)
    audio.ping(246.94,.037,2.27,.139,.998)
    audio.ping(369.99,.026,2.54,.483)
    return true
  }
  if(id!==tray)return false
  if(has(was,tray)){
    if(!Number.isFinite(j.printDue))j.read(tray)
    return true
  }
  hud.taskTime=hud.helpTime=hud.guideTime=hud.messageTime=0
  j.view.developAt=t
  j.printDue=t+5.93
  audio.rustle()
  audio.fx('splash1',.397,.871,.037,.14)
  audio.fx('splash0',.272,1.18,-.21,.537)
  for(let k=0;k<5;k++)audio.fx('switch',.081,1.897,0,k+1)
  for(const [i,hz] of [369.99,246.94,293.66,493.88].entries())audio.ping(hz,.035,3.437,2.67+i*.509,.996)
  return true
}
export function finalPrint(j){
  j.printDue=Infinity
  if(!j.photos.active&&!j.call&&j.frame[13]===tray)j.read(tray)
  else j.hud.say('The other shore  ·  Final print in your notes',j.t,5.18)
}

const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
function angular(f,q){
  const [yaw,pitch]=sight(f,q)
  const dx=wrap(yaw-f[3]),dy=pitch-f[4]
  return Math.abs(dx)*Math.cos(pitch)>Math.abs(dy)?dx>0?'Pan left':'Pan right':dy>0?'Tilt up':'Tilt down'
}
// The browser can guide an approach from a few metres away. Grounding,
// proximity and the angle of the final shot all come from Exact3.
export function framing(f,power,zoom,requested,touch){
  const bits=f[12]
  if(!has(bits,studio)||has(bits,tray))return null
  const at=picture(Math.abs(f[132]))
  const p=at||requested||picture(f[13])
  if(!p)return null
  const [x,y,z]=p.here
  const distance=Math.hypot(f[0]-x,f[2]-z)
  if(distance>4.9||Math.abs(f[1]-y-1.41)>1.28)return null
  const focus=power===p.power&&Math.abs(zoom-power)<.004
  const framed=f[132]===p.id
  const match=framed&&focus
  let tip
  if(!at){
    if(distance>1.56)tip='Move to the brass eye'
    else tip='Stand on solid ground'
  }else if(has(bits,p.id))tip='Exposed  ·  '+printCount(bits)+' of 3'
  else if(!focus)tip='Zoom to '+p.power+'×'
  else if(!framed)tip=angular(f,p.subject)
  else tip=touch?'High water  ·  Tap the shutter':'High water  ·  Space to expose'
  return {p,match,tip}
}

export function viewfinder(camera,guide){
  const {j}=camera
  const {view}=j
  if(camera.prompt!==guide?.p.id){
    const box=$('#match')
    box.hidden=!guide
    if(guide){
      const {p}=guide,img=box.querySelector('img')
      img.src=proof(p.id)
      img.alt=p.place
      box.querySelector('figcaption').textContent=p.title+'  ·  '+p.power+'×'
    }
    camera.prompt=guide?.p.id
  }
  if(guide&&camera.tip!==guide.tip){
    $('#guide-print').textContent=guide.tip
    camera.tip=guide.tip
  }
  const wet=camera.active&&(camera.flooded||!!guide?.match)
  const weather=guide?.match?guide.p.weather:null
  if(!!view.highWater!==wet||(view.exposureWeather??null)!==weather){
    view.highWater=wet
    view.exposureWeather=weather
    view.temporal.stable=0
  }
  if(!!guide?.match!==!!camera.matched){
    camera.matched=!!guide?.match
    camera.finder.classList.toggle('registered',camera.matched)
  }
}
