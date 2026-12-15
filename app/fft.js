import * as T from 'three'
import {patch,phillips} from '../world/spectrum.js'
import vertexShader from './shaders/screen.vert?raw'
import fragmentShader from './shaders/fft.frag?raw'

export function oceanSpectrum(view){
  if(!view.fp)return null
  const n=view.mobile?128:256
  const seed=new T.DataTexture(phillips(n),n,n,T.RGBAFormat,T.FloatType)
  seed.needsUpdate=true
  const target=mips=>new T.WebGLRenderTarget(n,n,{
    type:T.HalfFloatType,depthBuffer:false,generateMipmaps:mips,
    wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,
    minFilter:mips?T.LinearMipMapLinearFilter:T.LinearFilter,
  })
  const input=target(false),aux=target(false),normal=target(true)
  const vars={field:{value:seed},t:{value:0},band:{value:0},horizontal:{value:1}}
  const material=new T.ShaderMaterial({
    vertexShader,fragmentShader,depthWrite:false,depthTest:false,uniforms:vars,
    defines:{N:n,LOG_N:Math.log2(n),PATCH:patch},
  })
  // The inland title view can hide the sea until the first coastal vista.
  view.pendingPrograms?.push(material)
  let previous=-Infinity
  return {
    height:input.texture,slope:normal.texture,field:input,
    update(t){
      if(Math.abs(t-previous)<(view.mobile?.038:.025))return
      previous=t
      vars.field.value=seed;vars.band.value=0;vars.t.value=t
      view.screen(material,input)
      let from=input,to=aux
      for(const x of [1,0]){
        vars.horizontal.value=x
        for(let count=2;count<=n;count*=2){
          vars.band.value=count
          vars.field.value=from.texture
          view.screen(material,to)
          const temp=from;from=to;to=temp
        }
      }
      vars.field.value=input.texture
      vars.band.value=-1
      view.screen(material,normal)
    }
  }
}
