import * as T from 'three'
import {lightDefines} from './lights.js'
import common from './shaders/common.glsl?raw'
import grid from './shaders/fog-grid.glsl?raw'
import fixtures from './shaders/fixtures.glsl?raw'
import field from './shaders/moisture.frag?raw'
import sweep from './shaders/fog-scan.frag?raw'
import compose from './shaders/fog.frag?raw'

// Inject local lighting and density in the view volume, then integrate
// all visible distances. Only the two ending layers at each pixel need
// to be sampled at full resolution, including at silhouette edges.
export function seaFog(view,post){
  const {u,fp}=view
  const type=fp?T.HalfFloatType:T.UnsignedByteType
  const target=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,type})
  const a=target(),b=target(),dims=new T.Vector2()
  Object.assign(u,{
    fogGrid:{value:dims},fogReach:{value:96},scattering:{value:null},
    saltLight:{value:new T.Vector3(.039,.048,.051)},stride:{value:1}
  })
  const format=fp?'':'#define BYTE_FOG\n'
  const inject=post([format,common,grid,...lightDefines(),fixtures,field].join('\n'))
  const scan=post(format+grid+sweep)
  const resolve=post(format+grid+compose)
  return {
    a,b,scan,inject,resolve,
    resize(w,h,low,high){
      const pitch=Math.max(low?16:high?8:12,Math.sqrt(w*h/46200))
      dims.set(Math.ceil(w/pitch),Math.ceil(h/pitch))
      for(const t of [a,b])t.setSize(8*dims.x,8*dims.y)
    },
    integrate(){
      u.scattering.value=null
      view.screen(inject,a)
      for(const n of [1,4,16]){
        u.stride.value=n
        u.scattering.value=(n===4?b:a).texture
        view.screen(scan,n===4?a:b)
      }
      u.scattering.value=b.texture
      view.screen(resolve,view.haze)
    }
  }
}
