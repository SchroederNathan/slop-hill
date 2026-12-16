import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import {lightDefines} from '../lights.js'
import {asset,stack} from '../assets.js'
import common from '../shaders/common.glsl?raw'
import fixtures from '../shaders/fixtures.glsl?raw'
import probes from '../shaders/probes.glsl?raw'
import lighting from '../shaders/lighting.glsl?raw'
import vertexShader from '../shaders/pelt.vert?raw'
import surface from '../shaders/pelt.frag?raw'
import {immutable} from '../geometry.js'
import {Pose} from './rig.js'
import {castLayers as layers} from '../../world/texture-sets.js'

const fragmentShader=[
  '#define FIGURE',common,...lightDefines(),fixtures,probes,surface.replace('// direct lighting',lighting),
].join('\n')

// Every camera sees the same rig until the main draw ends. Once a
// palette reaches the main colour pass, keep that texture for motion
// vectors. Write the next pose into its partner without copying or
// uploading the previous joint matrices a second time.
function sharePose(view,mesh,uniforms){
  const skeleton=mesh.skeleton
  const update=skeleton.update
  let last=0,spare,previous
  skeleton.update=function(){
    const serial=view.drawingPose
    if(serial&&serial===last)return
    if(previous&&this.boneTexture===previous.value){
      this.boneTexture=spare
      this.boneMatrices=spare.image.data
      spare=previous.value
    }
    update.call(this)
    last=serial
  }
  if(!view.fp)return null
  const count=skeleton.bones.length
  const texture=data=>new T.DataTexture(data,4,count,T.RGBAFormat,T.FloatType)
  // One row per joint works both with Three's getBoneMatrix and
  // with the previous-frame lookup in pelt.vert.
  skeleton.boneTexture=texture(skeleton.boneMatrices)
  spare=texture(new Float32Array(count*16))
  spare.needsUpdate=true
  previous=uniforms.previousSkin={value:spare}
  uniforms.previousVP={value:view.temporal.last}
  const tracked=uniforms.tracked={value:false}
  let frame=-2
  mesh.onBeforeRender=(r,scene,camera)=>{
    tracked.value=camera===view.camera&&!view.plate&&view.options.temporal&&
      view.temporal.stable>0&&view.temporal.index===frame+1
  }
  mesh.onAfterRender=(r,scene,camera)=>{
    if(camera!==view.camera||view.plate||!view.options.temporal)return
    frame=view.temporal.index
    previous.value=skeleton.boneTexture
  }
  // Company.remove also disposes the skeleton's current texture.
  return {dispose(){spare.dispose()}}
}

async function skin(loader,name){
  const blob=await asset('/cast/'+name+'.glb','model/gltf-binary')
  const data=await blob.arrayBuffer()
  if(data.byteLength<12||new DataView(data).getUint32(8,true)!==data.byteLength)
    throw Error('Interrupted '+name+' download')
  const model=await loader.parseAsync(data,'')
  const levels=await model.parser.getDependencies('mesh')
  if(levels.length!==4)throw Error('Incomplete detail levels in '+name)
  return [name,{master:model.scene,levels:levels.map(m=>m.geometry)}]
}

export async function wardrobe(r,reduced,progress=()=>{},names=['Clerk','Creel','Toller','Kit']){
  const size=reduced?512:1024
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const pigments=names.includes('Kit')?[...layers,'dial']:layers
  let n=0
  const tick=()=>progress(++n/(layers.length+pigments.length+names.length))
  const [swatches,nap,...packed]=await Promise.all([
    stack(r,size,'',tick,pigments,'cast'),stack(r,size,'-n',tick,layers,'cast'),
    ...names.map(name=>skin(loader,name).then(asset=>{tick();return asset})),
  ])
  const models=new Map(packed)
  const depth=new T.ShaderMaterial({vertexShader,vertexColors:true,side:T.DoubleSide,
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}',colorWrite:false})
  // Slot 15 is the inside of Kit's hood. Match the main camera's
  // cutout exactly, including any interpolation across a material seam.
  const hands=new T.ShaderMaterial({vertexShader,vertexColors:true,side:T.DoubleSide,colorWrite:false,
    fragmentShader:`
      varying vec4 tissue;
      void main(){
        if(int(tissue.r*255.+.5)==15)discard;
        gl_FragColor=vec4(0.);
      }`})
  // Skinning changes the joint palette. The shared bind-pose vertices
  // and indices are immutable across every copy of a character.
  const geometry=packed.flatMap(([,model])=>model.levels)
  for(const level of geometry)immutable(level)
  function dress(view,name,seed=0){
    const {master,levels}=models.get(name)
    const root=clone(master)
    const mesh=root.children.find(o=>o.isSkinnedMesh)
    const tension=new T.Vector4()
    const tint=new T.Vector3(1+.134*Math.sin(seed*17.561),.964+.113*Math.sin(seed*6.183),.982+.142*Math.sin(seed*1.894))
    const uniforms={...view.u,swatches:{value:swatches},nap:{value:nap},
      tension:{value:tension},variation:{value:tint}}
    const own=name==='Kit'
    const cuff=own?mesh.skeleton.bones.findIndex(b=>b.name==='Cuff_L'):0
    if(cuff<0)throw Error('Missing watch attachment')
    const previous=sharePose(view,mesh,uniforms)
    mesh.material=view.fireReceivers.material({vertexShader,fragmentShader,uniforms,vertexColors:true,side:T.DoubleSide,
      defines:{OPERATOR:own,MOTION:!!previous,CUFF:cuff}})
    mesh.name=name
    mesh.geometry=levels[0]
    mesh.layers.enable(7)
    mesh.layers.enable(8)
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,name==='Creel'?.61:1.27,.21),2.16)
    // The bell, ribs and coats can cover one pixel many times over.
    // Share the exact joint palette and projection with a depth-only
    // draw before the street. Shadows and reflections use the whole rig.
    const shell=new T.SkinnedMesh(levels[0],own?hands:depth)
    shell.bind(mesh.skeleton,mesh.bindMatrix)
    shell.boundingSphere=mesh.boundingSphere
    shell.visible=false
    shell.renderOrder=-3
    root.add(shell)
    const pose=new Pose(mesh)
    return {mesh,root,levels,pose,tension,tint,shell,previous}
  }
  return {dress,geometry}
}
