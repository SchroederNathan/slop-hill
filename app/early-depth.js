import * as T from 'three'
import {finishes} from '../world/build.js'

// Prints and road paint discard fragments. Cloth, cords and the drive
// lever can move in the vertex shader. None are safe depth occluders.
const skip=new Set([44,45,46,50,51,68,finishes.STOP,finishes.BILL,finishes.DRIVE,finishes.PULL])
const vertexShader=`
void main(){
  vec3 p=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
export function earlyDepth(){
  const material=new T.ShaderMaterial({vertexShader,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',
    side:T.DoubleSide,colorWrite:false,polygonOffset:true,polygonOffsetUnits:2})
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  return (mesh,g)=>{
    const {idx,ink,p,counts}=g
    const upper=[],lower=[]
    // Only exact triangles present at every detail level are eligible.
    // Ignore faces smaller than 0.03 m² to bound the extra vertex work.
    for(let i=0;i<counts[0];i+=3){
      const x=idx[i],y=idx[i+1],z=idx[i+2]
      if(skip.has(ink[4*x+3]))continue
      a.fromArray(p,3*x)
      b.fromArray(p,3*y)
      c.fromArray(p,3*z)
      // Leave a margin above the mirror's .016 m clip threshold.
      const above=Math.min(a.y,b.y,c.y)>.018
      if(b.sub(a).cross(c.sub(a)).lengthSq()<.0036)continue
      const indices=above?upper:lower
      indices.push(x,y,z)
    }
    if(!upper.length&&!lower.length)return
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',mesh.geometry.attributes.position)
    geo.boundingSphere=mesh.geometry.boundingSphere
    const index=new idx.constructor(upper.length+lower.length)
    index.set(upper)
    index.set(lower,upper.length)
    geo.setIndex(new T.BufferAttribute(index,1))
    const mask=new T.Mesh(geo,material)
    mask.matrixAutoUpdate=false
    mask.renderOrder=-2
    mask.visible=false
    mesh.add(mask)
    return {mask,above:upper.length}
  }
}

// Use the colour pass's wind, geometry, UV gradients and instance order.
// Leave a small margin above the .365 colour cutoff at antialiased edges.
export function cutoutDepth(cutout,vertexShader,uniforms){
  const material=new T.ShaderMaterial({
    vertexShader,uniforms,defines:{SALVAGE:1},side:T.DoubleSide,colorWrite:false,
    polygonOffset:true,polygonOffsetUnits:3,
    fragmentShader:`
      precision highp sampler2DArray;
      uniform sampler2DArray diffuseMaps;
      varying vec2 st;
      varying vec4 paint;
      void main(){
        vec3 uv=vec3(st,floor(paint.a+.5));
        if(textureGrad(diffuseMaps,uv,dFdx(st),dFdy(st)).a<.37)discard;
        gl_FragColor=vec4(0.);
      }`,
  })
  const covers=[]
  function add(mesh){
    const g=mesh.geometry
    const mask=new T.InstancedMesh(g,material,0)
    mask.instanceMatrix=mesh.instanceMatrix
    mask.frustumCulled=mesh.frustumCulled
    mask.matrixAutoUpdate=false
    mask.visible=false
    mask.renderOrder=-1
    mesh.add(mask)
    covers.push({mesh,mask})
  }
  for(const {mesh} of cutout){
    if(!mesh.isInstancedMesh)continue
    add(mesh)
    if(mesh.fireBatch)add(mesh.fireBatch)
  }
  return covers
}
