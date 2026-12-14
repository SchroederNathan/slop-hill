import * as T from 'three'
import {random} from '../world/build.js'
import gas from './shaders/combustion.frag?raw'

const fireV=`
varying vec3 local;
void main(){
    local=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
function turbulence(){
  const seed=random(612)
  const data=new Uint8Array(64**3)
  for(let i=0;i<data.length;i++)data[i]=seed()*256
  const t=new T.Data3DTexture(data,64,64,64)
  t.format=T.RedFormat
  t.minFilter=t.magFilter=T.LinearFilter
  t.wrapS=t.wrapR=t.wrapT=T.RepeatWrapping
  t.needsUpdate=true
  return t
}
export function firelight(view){
  const field={value:turbulence()}
  const box=new T.BoxGeometry(1.8,2.154,1.36).translate(.22,.913,0)
  for(const f of view.fires){
    const uniforms={time:view.u.time,mirrorPass:view.u.mirrorPass,turbulence:field,
        origin:{value:new T.Vector3(...f.p)},phase:{value:f.phase},scale:{value:f.s}}
    const material=new T.ShaderMaterial({vertexShader:fireV,fragmentShader:gas,
        uniforms,defines:view.mobile?{LIGHT:1}:{},side:T.BackSide,depthWrite:false,
        transparent:true,premultipliedAlpha:true})
    const fire=new T.Mesh(box,material)
    fire.position.fromArray(f.p)
    fire.scale.setScalar(f.s)
    fire.renderOrder=202
    view.add(fire,109,false)
  }
}
