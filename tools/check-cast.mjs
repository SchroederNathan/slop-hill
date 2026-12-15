// Load through the same glTF decoder as the renderer. Every detail level
// must bind to the same joints and survive a pose with a compound rotation.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'meshoptimizer/decoder'

const names=process.argv.slice(2)
assert(names.length)
for(const name of names){
  const file=name==='Test'?'.work/rigs/packed.glb':'public/cast/'+name+'.glb'
  const bytes=readFileSync(file)
  const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  const lods=await gltf.parser.getDependencies('mesh')
  assert.equal(lods.length,4)
  const m=gltf.scene.children.find(o=>o.isSkinnedMesh)
  const {bones}=m.skeleton
  assert(bones.length>=2)
  assert.equal(bones.length,new Set(bones.map(v=>v.name)).size)
  const jointUse=new Set()
  const pt=new T.Vector3(),deformed=new T.Vector3()
  let error=0,old=Infinity
  const counts=[]
  for(const level of lods){
    m.geometry=level.geometry
    m.skeleton.pose()
    gltf.scene.updateMatrixWorld(true)
    const {position,normal,skinIndex,skinWeight,_surface}=m.geometry.attributes
    const index=m.geometry.index
    assert(index.count%3===0&&index.count<old)
    old=index.count
    counts.push(index.count/3)
    assert.equal(_surface.count,position.count)
    const users=new Uint32Array(position.count)
    for(let k=0;k<index.count;k++){
      const v=index.getX(k)
      assert(v<position.count)
      users[v]++
    }
    let blends=0
    for(let i=0;i<position.count;i++){
      assert(users[i]>0)
      assert(Math.abs(pt.fromBufferAttribute(normal,i).length()-1)<.001)
      let sum=0
      for(let j=0;j<4;j++){
        const w=skinWeight.getComponent(i,j)
        const b=skinIndex.getComponent(i,j)
        if(w>0)jointUse.add(b)
        assert(b>=0&&b<bones.length)
        if(j===1&&w>0)blends++
        sum+=w
      }
      assert(Math.abs(sum-1)<1.e-5)
      pt.fromBufferAttribute(position,i)
      m.getVertexPosition(i,deformed)
      error=Math.max(error,pt.distanceTo(deformed))
    }
    assert(blends>0)
    for(const [i,b] of bones.entries())if(i)b.rotation.set(Math.sin(i*5)*.14,-.11,.07)
    gltf.scene.updateMatrixWorld(true)
    let moved=0
    for(let i=0;i<position.count;i++){
      pt.fromBufferAttribute(position,i)
      m.getVertexPosition(i,deformed)
      const d=pt.distanceTo(deformed)
      if(d>.0001)moved++
      assert(d<5)
    }
    assert(moved>position.count*.3)
  }
  console.log({name,counts,bones:bones.length,weighted:jointUse.size,error})
  assert(error<.00001)
}
