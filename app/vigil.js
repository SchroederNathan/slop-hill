import * as T from 'three'
import {folded,wick} from '../world/folded.js'
import {afloat,drift,fleet} from '../world/flotilla.js'
import {crest} from '../world/flood.js'
import {patch} from '../world/spectrum.js'
import common from './shaders/common.glsl?raw'
import swell from './shaders/swell.glsl?raw'
import boatVertex from './shaders/folded.vert?raw'
import boatFragment from './shaders/folded.frag?raw'

const floats=(a,n)=>new T.Float32BufferAttribute(a,n)
function shape(){
  const g=new T.InstancedBufferGeometry()
  const {p,normal,kind,uv}=folded()
  return g.setAttribute('position',floats(p,3)).setAttribute('normal',floats(normal,3))
    .setAttribute('kind',floats(kind,1)).setAttribute('uv',floats(uv,2))
}
function quad(){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',floats([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  return g.setIndex([0,1,2,0,2,3])
}
export function vigil(v){
  const {u}=v
  // One spare imprint for the signed return at the end of the shift.
  const boats=fleet(),count=boats.length+1
  const instance=()=>new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage)
  const keel=instance(),card=instance()
  const uniforms={...u,signatures:{value:v.dummy},hasInk:{value:0},
    lastPage:{value:v.dummy},hasPage:{value:0},wick:{value:new T.Vector3(...wick)}}
  const load=(name,sampler,ready)=>{
    new T.TextureLoader().load('/surface/'+name+'.webp',page=>{
      page.flipY=false
      page.anisotropy=4
      v.r.initTexture(page)
      sampler.value=page
      ready.value=1
    })
  }
  load('folds',uniforms.signatures,uniforms.hasInk)
  load('vale',uniforms.lastPage,uniforms.hasPage)
  const model=(g,define)=>{
    const emit=!!define
    const m=new T.ShaderMaterial({
      vertexShader:swell+boatVertex,fragmentShader:common+boatFragment,uniforms,
      defines:{PATCH:patch,...(v.fp?{SPECTRUM:1}:{}),...(emit?{[define]:1}:{})},
      depthTest:define!=='SPILL',depthWrite:!emit,side:T.DoubleSide,forceSinglePass:true,
      transparent:emit,blending:emit?T.AdditiveBlending:T.NoBlending,premultipliedAlpha:emit,
    })
    g.instanceCount=count
    g.setAttribute('keel',keel)
    g.setAttribute('card',card)
    const mesh=new T.Mesh(g,m)
    mesh.name=define==='GLOW'?'Tea lights':define?'Lantern ripples':'Paper boats'
    mesh.frustumCulled=false
    return mesh
  }
  const cards=model(shape()),halo=model(quad(),'GLOW'),spill=model(quad(),'SPILL')
  cards.visible=halo.visible=false
  v.preload?.passes.push(spill)
  halo.renderOrder=154
  v.scene.add(cards,halo)
  const side=v.mobile?512:1024
  const target=new T.WebGLRenderTarget(side,side,{depthBuffer:false})
  const {data,width}=u.inundation.value.image
  let previous=-1,featured=false
  return (eye,time,raised)=>{
    cards.visible=halo.visible=raised
    if(!raised)return
    u.sheet.value.set(eye.x,eye.z,v.mobile?.02857:.02083)
    const special=v.returnBoat
    if(previous!==time||featured!==!!special){
      previous=time
      featured=!!special
      for(const mesh of [cards,halo,spill])mesh.geometry.instanceCount=boats.length+(+featured)
      for(let i=0;i<boats.length;i++){
        const b=boats[i]
        const {x,z,angle,amount}=drift(b,time)
        // Keep the close shot clear of another boat crossing its wake.
        const vis=special&&Math.hypot(x-special.x,z-special.z)<1.65?0:Math.min(amount,afloat(data,width,x,z))
        keel.setXYZW(i,x,z,b.size,angle)
        card.setXYZW(i,vis,b.name,b.tint,106*b.flicker)
      }
      if(special){
        keel.setXYZW(boats.length,special.x,special.z,special.size,special.yaw)
        card.setXYZW(boats.length,1,400,.67,6.22)
      }
      keel.needsUpdate=card.needsUpdate=true
    }
    if(eye.y<crest)return
    v.r.setRenderTarget(target)
    v.r.render(spill,v.ortho)
    u.lanterns.value=target.texture
  }
}
