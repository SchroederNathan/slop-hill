import * as T from 'three'
import vertexShader from './shaders/screen.vert?raw'
import resolve from './shaders/resolve.frag?raw'
import print from './shaders/print.frag?raw'

const target=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false})
function halton(n,base){
  let v=0,f=1
  while(n){
    f/=base
    v+=f*(n%base)
    n=Math.floor(n/base)
  }
  return v
}

// Fit the quadratic through three neighbouring taps and integrate it
// over the pixel. All pixels in a frame share these two sets of weights.
function coverage(out,s){
  const w=s*s+1/12
  return out.set(.5*(w-s),1-w,.5*(w+s))
}

export class Temporal {
  constructor(view){
    this.input=target()
    this.prev=target()
    this.out=target()
    this.last=new T.Matrix4()
    this.jitter=new T.Vector2()
    this.index=0
    this.stable=0
    this.u={
      titleShade:{value:0},pixel:view.u.pixel,film:view.u.film,grainAmount:{value:1},time:view.u.time,
      depthTex:view.u.sceneDepth,scene:view.u.sceneImage,nowTex:{value:this.input.texture},prevTex:{value:null},
      sampleShift:{value:new T.Vector2()},
      filterX:{value:new T.Vector3()},filterY:{value:new T.Vector3()},
      history:{value:0},toPrev:{value:new T.Matrix4()},sharpen:{value:.443},resolved:{value:null},eyepiece:{value:0}
    }
    const screen=fragmentShader=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:this.u,
      depthTest:false,depthWrite:false})
    this.resolve=screen(resolve)
    this.present=screen(print)
  }
  resize(w,h){
    for(const t of [this.input,this.prev,this.out])t.setSize(w,h)
    this.stable=this.index=0
  }
  begin({camera,width,height,options}){
    if(!options.temporal){this.stable=0;return}
    const offset=1+this.index%12
    this.index++
    const m=camera.projectionMatrix
    const x=halton(offset,2)-.5,y=halton(offset,3)-.5
    m.elements[8]=x*2/width
    m.elements[9]=y*2/height
    coverage(this.u.filterX.value,-x)
    coverage(this.u.filterY.value,-y)
    // Motion vectors use the sampled projection for both frames, but
    // history already estimates the colour at the centre of each pixel.
    // Remove only the change in lens jitter before looking it up.
    const old=this.jitter
    this.u.sampleShift.value.set((m.elements[8]-old.x)*.5,(m.elements[9]-old.y)*.5)
    old.set(m.elements[8],m.elements[9])
    camera.projectionMatrixInverse.copy(m).invert()
  }
  finish(view){
    const {camera,options}=view
    const u=this.u
    if(options.temporal){
      u.toPrev.value.multiplyMatrices(this.last,view.u.invVP.value)
      u.prevTex.value=this.prev.texture
      u.history.value=this.stable/(this.stable+1)
      this.stable=Math.min(12,this.stable+1)
      view.screen(this.resolve,this.out)
      u.resolved.value=this.out.texture
      const dest=this.prev
      this.prev=this.out
      this.out=dest
      this.last.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      camera.updateProjectionMatrix()
    }else u.resolved.value=this.input.texture
    u.sharpen.value=options.temporal?.254:.09
    if(view.finder)view.finder.preview(view)
    view.screen(this.present,null)
  }
}
