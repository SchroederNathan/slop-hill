const $=id=>document.getElementById(id)
const ratios={cinema:20/9,wide:16/9,classic:4/3,square:1,portrait:4/5,tall:9/16}
const sizes={high:1920,ultra:3840}

export function printArea(w,h,aspect,crop,size){
  const ratio=ratios[crop]||aspect
  const x=Math.min(1,ratio/aspect),y=Math.min(1,aspect/ratio)
  const limit=sizes[size]
  if(!limit)return {x,y,width:Math.max(1,Math.round(w*x)),height:Math.max(1,Math.round(h*y))}
  // Bound both the long edge and the area. A square plate should not use
  // twice the memory of a landscape shot at the same quality setting.
  const scale=Math.min(limit,limit/ratio,limit*Math.sqrt(9/(16*ratio)))
  return {x,y,width:Math.max(1,Math.round(scale*ratio)),height:Math.max(1,Math.round(scale))}
}

// Each section has its own drawing buffer origin (u,v), the rectangle to
// copy out of it (sx,sy,w,h) and the destination on the final print (dx,dy).
export function printTiles({width,height,x,y},split){
  const fullW=width/x,fullH=height/y
  const extent=n=>split?Math.min(n,Math.ceil(n/2)+96):n
  const tw=extent(width),th=extent(height)
  const parts=n=>split?[[0,Math.ceil(n/2)],[Math.ceil(n/2),Math.floor(n/2)]]:[[0,n]]
  const tiles=[]
  for(const [dy,h] of parts(height))for(const [dx,w] of parts(width)){
    if(!w||!h)continue
    const sx=dx?tw-w:0,sy=dy?th-h:0
    const u=(fullW-width)/2+dx-sx,v=(fullH-height)/2+dy-sy
    tiles.push({fullW,fullH,u,v,tw,th,sx,sy,dx,dy,w,h})
  }
  return tiles
}

export class PrintFrame {
  constructor(studio){
    this.studio=studio
    this.crop=$('photo-crop')
    this.size=$('photo-size')
    this.mask=$('print-area')
    this.held=$('held-photo')
    const v=studio.j.view
    this.size.disabled=!v.fp
    const ultra=this.size.querySelector('[value=ultra]')
    ultra.disabled=ultra.hidden=v.mobile||v.r.capabilities.maxTextureSize<3840
    for(const el of [this.crop,this.size])el.onchange=()=>{
      if(!studio.busy)studio.value[el.id.slice(6)]=el.value
      this.update()
    }
  }
  update(){
    const {value,j}=this.studio
    this.crop.value=value.crop
    this.size.value=value.size
    if(this.capturing)return
    const {width,height,camera}=j.view
    const area=this.area=printArea(width,height,camera.aspect,value.crop,value.size)
    this.mask.style.width=area.x*100+'%'
    this.mask.style.height=area.y*100+'%'
    $('print-size').textContent=area.width+' × '+area.height
    $('print-note').textContent=value.size!=='screen'?'Larger prints take longer to render.':
      value.crop==='screen'?'The entire view is saved without the controls.':'The shaded edges stay out of the photograph.'
  }
  prepare(v,region){
    if(this.studio.value.size==='screen')return false
    const {width,height}=this.area
    // Hold the real preview on screen while the drawing buffer is being
    // used to expose the negative. Meter focus and light before cropping.
    this.held.width=v.width
    this.held.height=v.height
    this.held.getContext('2d',{alpha:false,willReadFrequently:true}).drawImage(v.r.domElement,0,0)
    this.held.hidden=false
    this.capturing=true
    this.tile=0
    this.tiles=printTiles(this.area,this.studio.value.size==='ultra')
    this.count=this.tiles.length
    if(this.count>1){
      const canvas=document.createElement('canvas')
      canvas.width=width
      canvas.height=height
      this.paper=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
    }
    // Four overlapping subfrusta keep Ultra under 2.4 million pixels
    // per pass. Discard the fringe used for occlusion and bloom taps.
    const {tw,th}=this.tiles[0]
    v.resize(tw,th,'native',1)
    this.region=region
    this.aim(v)
    return true
  }
  aim({camera}){
    const {fullW,fullH,u,v,tw,th}=this.tiles[this.tile]
    camera.setViewOffset(fullW,fullH,u,v,tw,th)
    // The film vignette and fringing always belong to the complete lens.
    this.region.set(u/fullW,1-(v+th)/fullH,tw/fullW,th/fullH)
  }
  collect(v){
    if(!this.paper)return true
    const {sx,sy,dx,dy,w,h}=this.tiles[this.tile]
    this.paper.drawImage(v.r.domElement,sx,sy,w,h,dx,dy,w,h)
    if(++this.tile===this.count)return true
    this.aim(v)
    return false
  }
  image(canvas){
    if(this.paper)return this.paper.canvas
    const {width,height}=this.area
    if(canvas.width===width&&canvas.height===height)return canvas
    const print=document.createElement('canvas')
    print.width=width
    print.height=height
    print.getContext('2d',{alpha:false,willReadFrequently:true}).drawImage(canvas,
      -Math.floor((canvas.width-width)/2),-Math.floor((canvas.height-height)/2))
    return print
  }
  restore(){
    if(!this.capturing)return
    const {view,settings,photos}=this.studio.j
    this.capturing=false
    this.paper=null
    view.camera.clearViewOffset()
    view.resize(innerWidth,innerHeight,settings.quality)
    photos.lens.release()
    this.held.hidden=true
    this.held.width=this.held.height=1
    this.studio.refresh()
  }
}
