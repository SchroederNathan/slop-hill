import * as T from 'three'
import vertexShader from './shaders/screen.vert?raw'
import tone from './shaders/tone.glsl?raw'
import finder from './shaders/finder.frag?raw'

export const stocks=['Colour','Silver','Amber','High Water']
export const highStock=stocks.indexOf('High Water')
// Match the game's field of view to a 35 mm still, including portrait crops.
export function focalLength(camera){
  return .043267*.5*camera.projectionMatrix.elements[5]/Math.hypot(1,camera.aspect)
}
function lensRadius(camera,{wide,fNumber}){
  return wide?Math.min(.046,focalLength(camera)/(2*fNumber)):0
}

// The camera moves over an eight-bladed iris. Shift the projection by the
// opposite amount on the focal plane. Occlusion, reflection and the shape
// of a specular highlight are evaluated again through every part of the lens.
export function aperture(i,n){
  const a=i*2.39996323
  const r=Math.sqrt((i+.5)/n)*.92387953/Math.cos((a%(Math.PI/4))-Math.PI/8)
  return [r*Math.cos(a),r*Math.sin(a)]
}
export function through(camera,x,y,focus,jitterX=0,jitterY=0){
  camera.position.add(new T.Vector3(x,y,0).applyQuaternion(camera.quaternion))
  const matrix=camera.projectionMatrix
  matrix.elements[8]=(camera.view?.enabled?matrix.elements[8]:0)+jitterX-x*matrix.elements[0]/focus
  matrix.elements[9]=(camera.view?.enabled?matrix.elements[9]:0)+jitterY-y*matrix.elements[5]/focus
  camera.projectionMatrixInverse.copy(matrix).invert()
}

const pass=(uniforms,defines)=>new T.ShaderMaterial({vertexShader,fragmentShader:tone+finder,defines,
  uniforms,depthWrite:false,depthTest:false})
const target=(type=T.UnsignedByteType)=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
export class Lens {
  constructor(v){
    this.spot=target()
    this.proof=target()
    this.negative=target(T.HalfFloatType)
    this.u={pixel:v.u.pixel,depths:v.u.sceneDepth,point:{value:this.spot.texture},focusScale:{value:0},
      meterAt:{value:new T.Vector2(.5,.5)},manualFocus:{value:0},
      source:{value:null},stock:{value:0},clip:{value:new T.Vector2(v.camera.near,v.camera.far)},samples:{value:1}}
    this.meter=pass(this.u,{MEASURE:1})
    this.live=pass(this.u,{})
    this.print=pass(this.u,{NEGATIVE:1})
    this.region=new T.Vector4(0,0,1,1)
    this.emulsion=new T.ShaderMaterial({vertexShader,fragmentShader:v.final.fragmentShader,defines:{PLATE:1},
      uniforms:{...v.u,printWindow:{value:this.region}},depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending})
    this.centre=new T.Vector3()
    this.fNumber=2
    this.wide=false
    this.stock=0
  }
  preview(v){
    v.screen(this.meter,this.spot)
    if((!this.stock||this.stock===highStock)&&!this.wide)return
    const u=this.u,src=v.temporal.u.resolved
    u.source.value=src.value
    u.stock.value=this.stock
    u.focusScale.value=lensRadius(v.camera,this)*.5*v.height*v.camera.projectionMatrix.elements[5]
    this.proof.setSize(v.width,v.height)
    v.screen(this.live,this.proof)
    src.value=this.proof.texture
  }
  // Choose a point on the depth buffer that was just displayed. Read back
  // only after a tap or a shutter press, never for routine live focusing.
  focusAt(v,x,y){
    this.u.manualFocus.value=0
    this.u.meterAt.value.set(x,y)
    v.screen(this.meter,this.spot)
    this.u.meterAt.value.set(.5,.5)
    return this.distance(v)
  }
  distance(v){
    const bytes=new Uint8Array(4)
    v.r.readRenderTargetPixels(this.spot,0,0,1,1,bytes)
    return 2**(14*(256*bytes[0]+bytes[1])/65535-4)
  }
  begin(v,print){
    this.focus=this.distance(v)
    this.radius=lensRadius(v.camera,this)
    this.u.stock.value=this.stock
    this.index=0
    this.count=!v.fp?0:this.wide?(v.mobile?24:48):(v.mobile?6:12)
    this.u.samples.value=this.count
    this.region.set(0,0,1,1)
    this.framed=this.count&&print?.prepare(v,this.region)
    this.width=v.width
    this.height=v.height
    this.centre.copy(v.camera.position)
    if(this.count)this.negative.setSize(v.width,v.height)
  }
  get phase(){return (this.index*.61803398875)%1}
  shift(camera){
    const i=this.index
    const [x,y]=aperture(i,this.count)
    camera.position.copy(this.centre)
    through(camera,x*this.radius,y*this.radius,this.focus,
      (((i+.5)*.754877666)%1-.5)*2/this.width,(((i+.5)*.569840291)%1-.5)*2/this.height)
  }
  integrate(v){
    const reset=v.r.autoClear
    v.r.autoClear=this.index===0
    try{v.screen(this.emulsion,this.negative)}
    finally{v.r.autoClear=reset}
  }
  // A shutter holds the simulation at the moment it was pressed. Submit
  // one subframe per repaint to keep pause and resize responsive.
  sample(v,frame,time){
    if(!this.count)return true
    v.plate=this
    try{v.render(frame,time)}
    finally{
      v.plate=null
      v.camera.position.copy(this.centre)
      v.camera.updateProjectionMatrix()
      v.camera.updateMatrixWorld()
    }
    this.index++
    if(this.index<this.count)return false
    this.proof.setSize(v.width,v.height)
    this.u.source.value=this.negative.texture
    v.screen(this.print,this.proof)
    v.temporal.u.resolved.value=this.proof.texture
    v.temporal.u.sharpen.value=.383
    v.temporal.u.eyepiece.value=0
    v.screen(v.temporal.present,null)
    v.temporal.stable=0
    return true
  }
  release(){
    this.proof.setSize(1,1)
    this.negative.setSize(1,1)
  }
}
