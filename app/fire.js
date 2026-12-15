import * as T from 'three'
import {random} from '../world/build.js'
import plumeV from './shaders/plume.vert?raw'
import plumeF from './shaders/plume.frag?raw'
import gas from './shaders/combustion.frag?raw'

const fireV=`
varying vec3 local;
void main(){
    local=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
export function turbulence(){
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
function puffs(embers){
  const r=random(1751)
  const positions=[],params=[],indices=[]
  const n=embers?62:26
  for(let i=0;i<n;i++){
    const q=[i/n,r(),r(),embers?r(.43,1.627):r(.18,.32)]
    const base=positions.length/3
    for(const [x,y] of [[-.5,.5],[-.5,-.5],[.5,-.5],[.5,.5]]){
      positions.push(x,y,0)
      params.push(...q)
    }
    indices.push(base,base+1,base+2,base,base+2,base+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('params',new T.Float32BufferAttribute(params,4))
  g.setIndex(indices)
  g.boundingSphere=new T.Sphere(new T.Vector3(1.7,3,.75),6.26)
  return g
}
export function firelight(view){
  const sparks=puffs(true),smoke=puffs(false)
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
    for(const ember of [false,true]){
      const mat=new T.ShaderMaterial({
        vertexShader:plumeV,fragmentShader:plumeF,defines:ember?{EMBER:1}:{},
        uniforms:{...uniforms,grainMap:view.u.grainMap},depthWrite:false,
        transparent:true,premultipliedAlpha:true
      })
      const mesh=new T.Mesh(ember?sparks:smoke,mat)
      mesh.position.copy(fire.position)
      mesh.scale.copy(fire.scale)
      mesh.renderOrder=ember?204:203
      view.add(mesh,ember?34:87,false)
    }
  }
}
