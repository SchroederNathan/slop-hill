import {receivers} from './story.js'
import {band} from '../world/receivers.js'

function screen(element,{width,height}){
  const scale=Math.min(2,devicePixelRatio)
  if(element.width!==Math.round(width*scale)||element.height!==Math.round(height*scale)){
    element.width=Math.round(width*scale)
    element.height=Math.round(height*scale)
  }
  const ctx=element.getContext('2d')
  // Include the rounded outer row on fractional device scales.
  ctx.resetTransform()
  ctx.clearRect(0,0,element.width,element.height)
  ctx.setTransform(scale,0,0,scale,0,0)
  return {ctx,width,height}
}
const gold='#ffcb79',cream='#e8e1bf',grey='#9fa28a'
export class Tuner {
  constructor(){
    const $=s=>document.querySelector(s)
    this.radio=$('#radio')
    this.dial=$('#dial')
    this.wave=$('#wave')
    this.title=$('#station')
    this.freq=$('#freq')
    this.lock=$('#capture i')
    this.help=$('#tune-help')
    this.hz=0
    // Reading clientWidth immediately after revealing the tuner forces
    // synchronous layout in the middle of a frame. ResizeObserver gives
    // us the same dimensions after layout but before the first paint.
    this.resize=new ResizeObserver(entries=>{
      for(const {target,contentRect} of entries){
        const size={width:Math.round(contentRect.width),height:Math.round(contentRect.height)}
        if(!size.width||!size.height||!this.hz)continue
        if(target===this.dial){
          this.ruleSize=size
          this.ruler(this.hz)
        }else{
          this.waveSize=size
          this.signal(this.strength,this.time)
        }
      }
    })
    this.resize.observe(this.dial)
    this.resize.observe(this.wave)
  }
  render(f,time,touch){
    const id=f[121]-1
    this.radio.toggleAttribute('hidden',id<0)
    if(id<0){this.hz=0;return}
    const freq=f[122],signal=f[123],locked=f[124],delta=band[id]-freq
    if(this.hz!==freq){
      this.title.textContent=receivers[id]+'   /   RX '+String(id+1).padStart(2,'0')
      this.freq.textContent=(freq/10).toFixed(1)
      const sense=Math.abs(delta)<2?'Hold steady':(delta<0?'←  Tune lower':'Tune higher  →')
      this.help.textContent=sense+(locked?'':touch?'    ·    Drag':'    ·    Mouse or A / D')
      this.hz=freq
      if(this.ruleSize)this.ruler(freq)
    }
    this.lock.style.transform=`scaleX(${locked})`
    this.strength=signal
    this.time=time
    if(this.waveSize)this.signal(signal,time)
  }
  ruler(freq){
    const {ctx,width:w,height:h}=screen(this.dial,this.ruleSize)
    ctx.font='11px Log, monospace'
    ctx.textAlign='center'
    const spacing=Math.max(5.7,w/64)
    for(let i=Math.max(870,freq-33);i<=Math.min(1080,freq+33);i++){
      const x=Math.round(w*.5+(i-freq)*spacing)
      ctx.fillStyle=i===freq?gold:i%5===0?cream:grey
      ctx.fillRect(x,h-4,1,-(i%10===0?h*.46:i%5===0?h*.318:h*.18))
      if(i%10===0)ctx.fillText((i/10).toFixed(1),x,13)
    }
  }
  signal(strength,time){
    const {ctx,width:w,height:h}=screen(this.wave,this.waveSize)
    ctx.fillStyle='#ebf4cc1d'
    for(let y=1;y<h;y+=h/4)ctx.fillRect(0,y,w,1)
    for(let x=0;x<w;x+=w/9)ctx.fillRect(x,0,1,h)
    ctx.strokeStyle=strength>.9?gold:cream
    ctx.lineWidth=1.3
    ctx.beginPath()
    for(let x=0;x<=w;x++){
      const phase=22*x/w-time*5
      const noise=.51*Math.sin(x*18.94+time*53)+.27*Math.cos(x*7.771-time*133)+.22*Math.sin(x*7.247)
      const pulse=strength*Math.sin(phase)+(1-strength)*noise
      ctx.lineTo(x,(.5+.398*pulse)*h)
    }
    ctx.stroke()
  }
}
