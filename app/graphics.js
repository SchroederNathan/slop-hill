// A preset supplies the starting values and pixel budget. Changing an
// individual control keeps the other choices, including play and sound.
export const budgets={eco:921600,balanced:1536000,high:2470000,ultra:4900000,native:Infinity}
export const tiers=['low','medium','high','ultra']
export const reflections=['off','reduced','full','ultra']
export const targets=['off','30','45','60']
export function preset(quality,mobile=false){
  if(!Object.hasOwn(budgets,quality))quality=mobile?'eco':'balanced'
  const low=quality==='eco',mid=quality==='balanced'
  const i=low?0:mid?1:quality==='high'?2:3
  return {quality,textures:low||mobile?'reduced':'full',renderScale:100,targetFps:low||mid?(mobile?'30':'60'):'off',
    detail:tiers[i],shadows:tiers[i],volumetrics:tiers[i],reflection:reflections[i],
    occlusion:low?'off':tiers[i],antiAlias:true,bloom:true,gi:true,fireShadows:!low&&(!mobile||i>=2)}
}

export function graphics(saved,mobile){
  const g=preset(saved.quality,mobile)
  for(const [name,values] of Object.entries({detail:tiers,shadows:tiers,volumetrics:tiers,
    textures:['full','reduced'],reflection:reflections,occlusion:['off',...tiers],targetFps:targets})){
    if(values.includes(saved[name]))g[name]=saved[name]
  }
  // Earlier saves used a single reflection switch.
  if(saved.reflection===false)g.reflection='off'
  if(saved.reflection===true&&g.reflection==='off')g.reflection='reduced'
  for(const key of ['gi','fireShadows','antiAlias','bloom']){
    if(typeof saved[key]==='boolean')g[key]=saved[key]
  }
  if(Number.isFinite(saved.renderScale))g.renderScale=Math.max(50,Math.min(100,Math.round(saved.renderScale/5)*5))
  return {...g,counter:saved.counter===true}
}

export function dimensions(w,h,dpr,s,mobile=false,adaptive=1,limit=Infinity){
  const pixels=mobile&&s.quality==='eco'?622080:budgets[s.quality]
  const ratio=Math.min(dpr,Math.sqrt(pixels/(w*h)),limit/w,limit/h)*s.renderScale/100
  // Small mobile windows are already cheap. Never upscale to the lower
  // bound, or let adaptive scaling compound an intentionally tiny image.
  const floor=Math.min(1,Math.max(.66,Math.sqrt(256000/(w*h))/ratio))
  const scale=ratio*Math.max(floor,Math.min(1,adaptive))
  return {width:Math.max(2,Math.round(w*scale)),height:Math.max(2,Math.round(h*scale)),floor}
}

// Work from presented intervals, independent of the 60 Hz Exact clock.
// One slow upload cannot change the scale. After a reduction require a
// long run of steady frames before probing higher, with backoff if it fails.
// Repeated slow frames should still drive the controller. A tab that
// has been suspended can produce a very long interval on return.
export const validInterval=ms=>ms>0&&ms<=1000
export class FramePace {
  constructor(){this.reset()}
  reset(){
    this.scale=1
    this.backoff=0
    this.hold()
  }
  hold(){
    this.samples=this.elapsed=this.slow=this.fast=0
    this.stall=false
    this.skip=850
    this.probe=0
  }
  frame(ms,target,floor){
    if(!validInterval(ms)){this.hold();return false}
    // Ignore one isolated stall per sampling window. Repeated stalls
    // still count on devices presenting fewer than four frames a second.
    if(ms>250&&!this.stall){this.stall=true;return false}
    if(this.skip>0){this.skip-=ms;return false}
    this.samples++
    this.elapsed+=ms
    if(this.elapsed<1000)return false
    this.stall=false
    const rate=1000*this.samples/this.elapsed
    this.elapsed=this.samples=0
    if(target==='off')return false
    const fraction=rate/Number(target)
    const previous=this.scale
    this.slow=fraction<.91?this.slow+1:0
    this.fast=fraction>.978?this.fast+1:0
    if(this.slow>=3&&previous>floor){
      this.scale=Math.max(floor,previous-(fraction<.68?.16:.08))
      if(this.probe>0)this.backoff=Math.min(30,this.backoff+10)
    }else if(this.fast>=6+this.backoff&&previous<1){
      this.scale=Math.min(1,previous+.08)
      this.backoff=Math.max(0,this.backoff-2)
    }
    if(this.probe>0)this.probe--
    if(previous===this.scale)return false
    this.hold()
    if(previous<this.scale)this.probe=5
    return true
  }
}
