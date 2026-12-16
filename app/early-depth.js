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
export function earlyDepth(detailed=false){
  const material=new T.ShaderMaterial({vertexShader,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',
    side:T.DoubleSide,colorWrite:false,polygonOffset:true,polygonOffsetUnits:2})
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  return (mesh,g)=>{
    const {idx,ink,p,counts}=g
    const upper=[],lower=[],fine=[]
    const levels=detailed?new Uint32Array(counts.length):null
    // The first two ranges are present at every detail level. Append
    // smaller faces in level order so one draw can also cover close-ups
    // without ever testing a triangle omitted from the colour pass.
    let i=0
    for(let k=0;k<(detailed?counts.length:1);k++){
      for(;i<counts[k];i+=3){
        const x=idx[i],y=idx[i+1],z=idx[i+2]
        if(skip.has(ink[4*x+3]))continue
        a.fromArray(p,3*x)
        b.fromArray(p,3*y)
        c.fromArray(p,3*z)
        // Leave a margin above the mirror's .016 m clip threshold.
        const above=Math.min(a.y,b.y,c.y)>.018
        // Squared cross product is four times squared area. Use 0.03 m²
        // for the broad cover and 2 cm² for the nearby range.
        const crossSquared=b.sub(a).cross(c.sub(a)).lengthSq()
        if(k===0&&crossSquared>=.0036)(above?upper:lower).push(x,y,z)
        else if(detailed&&crossSquared>=.00000016)fine.push(x,y,z)
      }
      if(detailed)levels[k]=upper.length+lower.length+fine.length
    }
    const broad=upper.length+lower.length
    if(!broad&&!fine.length)return
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',mesh.geometry.attributes.position)
    geo.boundingSphere=mesh.geometry.boundingSphere
    const index=new idx.constructor(broad+fine.length)
    index.set(upper)
    index.set(lower,upper.length)
    index.set(fine,broad)
    geo.setIndex(new T.BufferAttribute(index,1))
    const mask=new T.Mesh(geo,material)
    mask.matrixAutoUpdate=false
    mask.renderOrder=-2
    mask.visible=false
    mesh.add(mask)
    return {mask,above:upper.length,broad,levels}
  }
}

// Use the colour pass's wind, geometry, UV gradients and instance order.
// Identical alpha and depth let the colour pass reject all other layers.
export function cutoutDepth(cutout,vertexShader,uniforms,defines){
  const material=new T.ShaderMaterial({
    vertexShader,uniforms,defines,side:T.DoubleSide,colorWrite:false,
    fragmentShader:`
      precision highp sampler2DArray;
      uniform sampler2DArray diffuseMaps;
      varying vec2 st;
      varying vec4 paint;
      void main(){
        vec3 uv=vec3(st,floor(paint.a+.5));
        if(textureGrad(diffuseMaps,uv,dFdx(st),dFdy(st)).a<CUTOUT_ALPHA)discard;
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
