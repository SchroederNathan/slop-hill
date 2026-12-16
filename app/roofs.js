import {setupDepth} from './depth-target.js'
import * as T from 'three'

// A slanted orthographic camera looking down the path of the rain. A shear
// preserves world height in the depth buffer. Every point on an unbroken
// drop trajectory therefore looks up the same shelter texel.
export const drift=[.187,-.081]
export function eaves(view){
  const {u}=view
  const n=view.mobile?1024:2048,r=32,top=82,range=96
  const buffer=new T.WebGLRenderTarget(n,n,{format:T.RedFormat})
  const depth=buffer.depthTexture=new T.DepthTexture(n,n,T.UnsignedIntType)
  depth.minFilter=depth.magFilter=T.NearestFilter
  setupDepth(view.r,buffer)
  const camera=new T.OrthographicCamera(-r,r,r,-r,0,range)
  camera.up.set(0,0,-1)
  camera.layers.set(1)
  camera.layers.enable(3)
  camera.layers.enable(6)
  const shear=camera.projectionMatrix.elements
  shear[8]=drift[0]/r
  shear[9]=-drift[1]/r
  shear[12]=shear[8]*top
  shear[13]=shear[9]*top
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  const field=new T.Vector4(1e5,1e5,1/(2*r),n)
  Object.assign(u,{
    rainDrift:{value:new T.Vector2(...drift)},rainSheet:{value:field},
    rainDepth:{value:depth},rainRange:{value:new T.Vector2(top,range)}
  })
  const snap=v=>Math.round(v*n/(2*r))*(2*r)/n
  return {
    reset(){field.x=field.y=1e5},
    needs(p){
      const x=p.x+p.y*drift[0],z=p.z+p.y*drift[1]
      return Math.abs(x-field.x)>6.71||Math.abs(z-field.y)>6.71
    },
    update(p){
      const x=snap(p.x+p.y*drift[0]),z=snap(p.z+p.y*drift[1])
      field.x=x
      field.y=z
      camera.position.set(x,top,z)
      camera.lookAt(x,0,z)
      view.renderDepth(camera,buffer)
    },
  }
}
