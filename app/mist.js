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
  const a=target(),b=target(),dims=new T.Vector2()
  const left=target(),right=target(),reflected=new T.Vector2(),image=target()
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
    fogDepth:{value:view.image.depthTexture},incidentImage:{value:view.mirror.texture}
  })
  const format=fp?'':'#define BYTE_FOG\n'
  const inject=post([format,common,grid,...lightDefines(),fixtures,field].join('\n'))
  const scan=post(format+grid+sweep)
  const resolve=post(format+grid+compose)
  const returning=post('#define RETURNING\n'+format+grid+compose)
  function integrate(one,two){
    breath.gather(u.fogEye.value)
    u.scattering.value=null
    view.screen(inject,one)
    for(const n of [1,4,16]){
      u.stride.value=n
      u.scattering.value=(n===4?two:one).texture
      view.screen(scan,n===4?one:two)
    }
    u.scattering.value=two.texture
  }
  return {
    a,b,scan,inject,resolve,left,right,image,returning,breath,
    resize(w,h,detail,wet){
      const pitch=Math.max([20,15,12,8][detail],Math.sqrt(w*h/46200))
      dims.set(Math.ceil(w/pitch),Math.ceil(h/pitch))
      blocks.setSize(Math.ceil(w/4),Math.ceil(h/4))
      bounds.setSize(dims.x,dims.y)
      const step=pitch*(wet===1?3:2.2)
      reflected.set(wet?Math.ceil(w/step):1,wet?Math.ceil(h/step):1)
      if(!wet)image.setSize(1,1)
      for(const t of [a,b])t.setSize(8*dims.x,8*dims.y)
      for(const t of [left,right])t.setSize(8*reflected.x,8*reflected.y)
    },
    reflection(c){
      image.setSize(view.mirror.width,view.mirror.height)
      u.fogDepth.value=view.mirror.depthTexture
      u.fogEye.value=c.position
      u.fogVP.value=inverse.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse)
      u.fogGrid.value=reflected
      integrate(left,right)
      view.screen(returning,image)
      u.fogGrid.value=dims
      u.fogDepth.value=view.image.depthTexture
      u.fogVP.value=u.invVP.value
      u.fogEye.value=u.eye.value
      return image.texture
    },
    integrate(){
      view.screen(reduce,blocks)
      view.screen(expand,bounds)
      integrate(a,b)
      view.screen(resolve,view.haze)
    }
  }
}
