import {studio,tray,prints,proof} from '../world/exposures.js'
import {has} from './story.js'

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
