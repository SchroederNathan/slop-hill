// The transform pass can skip retired armatures. Verify all bone matrices
// when an actor returns, including downed creatures and a moving camera.
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {Company} from '../app/cast/company.js'
import {Pose} from '../app/cast/rig.js'
import {character} from './character.mjs'

const models=new Map()
for(const kind of ['Creel','Clerk','Toller'])models.set(kind,await character(kind))
function create(){
  const actors=new T.Group()
  const view={actors,torchCamera:new T.PerspectiveCamera(),shadows:3,contacts(){},fireReceivers:{dispose(){}}}
  return new Company(view,(_,kind)=>{
    const {gltf,lods}=models.get(kind)
    const root=clone(gltf.scene),mesh=root.children.find(o=>o.isSkinnedMesh)
    return {root,mesh,pose:new Pose(mesh),levels:lods.map(level=>level.geometry),tension:new T.Vector4()}
  })
}
const floor=()=>0,eye=new T.Vector3()
let matrices=0
for(const kind of models.keys()){
  const test=create(),control=create()
  for(let i=0;i<120;i++){
    const state={id:1,kind,seed:2,scale:.913,time:i/60,x:1,y:0,z:i/120,yaw:i/90,
      down:i>84?.8:0,hidden:i>=48&&i<61}
    const states=i>=18&&i<35?[]:[state]
    eye.z=i>=75&&i<87?-120:3
    for(const cast of [test,control]){
      cast.step(states,1/60,floor)
      cast.refresh(eye)
      const {root,mesh}=cast.members.get(1)
      const present=!state.hidden&&states.length===1&&eye.z>0
      assert.equal(root.visible,present)
      if(cast===control&&!root.parent)cast.view.actors.add(root)
      if(cast===test)assert.equal(root.parent,present?cast.view.actors:null)
      cast.view.actors.updateMatrixWorld()
      mesh.skeleton.update()
    }
    const {root,mesh}=test.members.get(1)
    if(root.visible){
      const expected=control.members.get(1).mesh
      assert.deepEqual(mesh.skeleton.boneMatrices,expected.skeleton.boneMatrices)
      assert(mesh.skeleton.boneMatrices.every(Number.isFinite))
      assert.equal(mesh.geometry,expected.geometry)
      matrices+=mesh.skeleton.bones.length
    }
  }
  for(const cast of [test,control]){
    cast.step([],1/60,floor)
    cast.refresh(eye)
    cast.clear()
    assert.equal(cast.view.actors.children.length,0)
    assert.equal(cast.members.size,0)
  }
}
assert(matrices>10000)
console.log({matrices})
