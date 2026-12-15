import {FramePace,preset,tiers,validInterval} from './graphics.js'

const $=id=>document.getElementById(id)
const hint={
  eco:'For slower devices. Keeps the fog and skips real-time reflections.',
  balanced:'Keeps nearby creatures sharp and refreshes reflections less often.',
  high:'Full-rate reflections and fine shadows for dedicated graphics.',
  ultra:'Dense fog lighting and finer surface detail at up to 4.9 megapixels.',
  native:'Ultra detail at the display’s pixel density. Best on powerful GPUs.',
}
const text=(id,words)=>{
  const el=$(id)
  if(el.textContent!==words)el.textContent=words
}

export class Display {
  constructor(j){
    this.j=j
    this.loadedTextures=j.settings.textures
    this.pace=new FramePace()
    this.rate=$('frame-rate')
    this.fields=Object.keys(preset('balanced'))
    for(const el of document.querySelectorAll('[data-tiers]')){
      for(const tier of tiers)el.add(new Option(tier[0].toUpperCase()+tier.slice(1),tier))
    }
    this.hold()
  }
  hold(){
    this.frames=this.elapsed=0
    this.pace.hold()
    this.rate.hidden=true
  }
  select(name){
    Object.assign(this.j.settings,preset(name,this.j.view.mobile))
    this.pace.reset()
  }
  sync(){
    const {settings:s,view:v}=this.j
    const base=preset(s.quality,v.mobile)
    const custom=this.fields.some(k=>s[k]!==base[k])
    const pending=this.loadedTextures!==s.textures
    const textureName=s.textures==='full'?'Full':'Reduced'
    $('reload-textures').hidden=!pending
    text('reload-textures',this.j.started?'Save and reload game':'Reload game')
    text('texture-status',pending?textureName+' textures load on restart.'+
      (this.j.started?' Continue from your last safe position.':' Other changes are already active.'):
      (s.textures==='full'?'Full textures keep fine details sharp.':'Reduced textures use less graphics memory.')+
      ' Lower reflections and shadows first for smoother movement.')
    const name=$('quality').selectedOptions[0].textContent
    $('modified').hidden=!custom
    $('restore-graphics').disabled=!custom
    text('restore-graphics','Restore '+name+' preset')
    text('graphics-status',custom?'Custom settings based on '+name+'. Restoring also resets render scale and adaptive resolution.':
      name+' preset active. Changes here are saved automatically.')
    const hintText=custom?'Using your adjustments to the '+name+' preset.':hint[s.quality]
    text('preset-hint',pending?hintText+' '+textureName+' textures load on restart.':hintText)
    text('adapt-hint',s.targetFps==='off'?'Resolution stays fixed at your chosen scale.':
      'Aims for '+s.targetFps+' fps by adjusting resolution while you play. Your scale sets the upper limit.')
    text('scale-value',s.renderScale+'%')
    $('renderScale').setAttribute('aria-valuetext',s.renderScale+'%')
    if(!s.counter)this.rate.hidden=true
  }
  resize(){
    const {view:v,settings:s}=this.j
    v.resize(innerWidth,innerHeight,s,devicePixelRatio,this.pace.scale)
    text('render-size',v.width+' × '+v.height)
  }
  frame(ms){
    const {view:v,settings:s,photos}=this.j
    if(photos.active||this.j.coda.active||this.j.mode!=='play'||!validInterval(ms)){
      this.hold()
      return
    }
    if(s.targetFps!=='off'&&this.pace.frame(ms,s.targetFps,v.scaleFloor))this.resize()
    if(!s.counter)return
    this.elapsed+=ms
    this.frames++
    if(this.elapsed<500)return
    const fps=Math.round(1000*this.frames/this.elapsed)
    this.frames=this.elapsed=0
    text('frame-rate',fps+' fps  ·  '+v.width+' × '+v.height)
    this.rate.hidden=false
  }
}
