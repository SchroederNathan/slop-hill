import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import {Pose} from '../app/cast/rig.js'

export async function character(name){
  const src=readFileSync('public/cast/'+name+'.glb')
  const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    src.buffer.slice(src.byteOffset,src.byteOffset+src.length),'')
  const lods=await gltf.parser.getDependencies('mesh')
  const mesh=gltf.scene.children.find(o=>o.isSkinnedMesh)
  const pose=new Pose(mesh)
  return {gltf,mesh,pose,lods}
}
