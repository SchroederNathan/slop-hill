import * as T from 'three'
import {lightDefines} from './lights.js'
import {Breath} from './breath.js'
import common from './shaders/common.glsl?raw'
import grid from './shaders/fog-grid.glsl?raw'
import fixtures from './shaders/fixtures.glsl?raw'
import depth from './shaders/fog-depth.frag?raw'
import limit from './shaders/fog-limit.frag?raw'
import field from './shaders/moisture.frag?raw'
import sweep from './shaders/fog-scan.frag?raw'
import compose from './shaders/fog.frag?raw'

// Inject local lighting and density in the view volume, then integrate
// all visible distances. Only the two ending layers at each pixel need
// to be sampled at full resolution, including at silhouette edges.
export function seaFog(view,post){
  const {u,fp}=view
  const breath=new Breath(view)
  const type=fp?T.HalfFloatType:T.UnsignedByteType
  const target=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,type})
  const volume=target(),dims=new T.Vector2()
  const spill=target()
  let scratch
  const reflectedVolume=target(),reflected=new T.Vector2(),image=view.mirror
  const mask=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,format:T.RedFormat})
  const blocks=mask(),bounds=mask()
  const reduce=post(depth),expand=post(limit)
  view.pendingPrograms.push(reduce,expand)
  const inverse=new T.Matrix4()
  Object.assign(u,{
    fogBlocks:{value:blocks.texture},fogLimit:{value:bounds.texture},
    fogGrid:{value:dims},fogReach:{value:96},scattering:{value:null},
    saltLight:{value:new T.Vector3(.039,.048,.051)},stride:{value:1},
    fogEye:{value:u.eye.value},fogVP:{value:u.invVP.value},
    fogDepth:{value:view.image.depthTexture},incidentImage:{value:view.image.texture}
  })
  const format=fp?'':'#define BYTE_FOG\n'
  const inject=post([format,common,grid,...lightDefines(),fixtures,field].join('\n'))
  const scan=post(format+grid+sweep)
  const resolve=post(format+grid+compose)
  const returning=post('#define RETURNING\n'+format+grid+compose)
  function integrate(field){
    breath.gather(u.fogEye.value)
    // Injection and the middle sweep only use integer texel addresses.
    // The last sweep always lands in the exact-size, filtered atlas.
    const {viewport,scissor}=scratch
    viewport.set(0,0,field.width,field.height)
    scissor.copy(viewport)
    scratch.scissorTest=true
    try{
      u.scattering.value=null
      view.screen(inject,scratch)
      for(const n of [1,4,16]){
        u.stride.value=n
        u.scattering.value=(n===4?field:scratch).texture
        view.screen(scan,n===4?scratch:field)
      }
      u.scattering.value=field.texture
    }finally{
      scratch.scissorTest=false
      viewport.set(0,0,scratch.width,scratch.height)
      scissor.copy(viewport)
    }
  }
  return {
    volume,reflectedVolume,scan,inject,resolve,image,returning,breath,
    resize(w,h,detail,wet){
      const pitch=Math.max([20,15,12,8][detail],Math.sqrt(w*h/46200))
      dims.set(Math.ceil(w/pitch),Math.ceil(h/pitch))
      blocks.setSize(Math.ceil(w/4),Math.ceil(h/4))
      bounds.setSize(dims.x,dims.y)
      const step=pitch*(wet===1?3:2.2)
      reflected.set(wet?Math.ceil(w/step):1,wet?Math.ceil(h/step):1)
      volume.setSize(8*dims.x,8*dims.y)
      reflectedVolume.setSize(8*reflected.x,8*reflected.y)
      // Reflected fog finishes before the glass copy, and main fog runs
      // after the last pane. With odd sizes the rounded atlas can exceed
      // the window by a few pixels. Only then reserve a separate target.
      scratch=volume.width<=w&&volume.height<=h?view.haze:spill
      if(scratch===spill)spill.setSize(volume.width,volume.height)
      else spill.setSize(1,1)
    },
    reflection(c){
      u.fogEye.value=c.position
      u.fogVP.value=inverse.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse)
      u.fogGrid.value=reflected
      integrate(reflectedVolume)
      view.screen(returning,image)
      u.fogGrid.value=dims
      u.fogVP.value=u.invVP.value
      u.fogEye.value=u.eye.value
      return image.texture
    },
    integrate(){
      view.screen(reduce,blocks)
      view.screen(expand,bounds)
      integrate(volume)
      view.screen(resolve,view.haze)
    }
  }
}
