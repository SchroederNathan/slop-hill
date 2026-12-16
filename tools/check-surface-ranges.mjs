// All six detail levels must reproduce the original district triangles.
// A shadow camera must be able to draw the complete selection in one call.
import assert from 'node:assert/strict'
import * as T from 'three'
import {build} from '../world/index.js'
import {grades,layers} from '../world/build.js'
import {splitSurfaces,setSurfaceRange} from '../app/surfaces.js'

assert.equal(layers.length,32)
const mapped=new T.ShaderMaterial(),full=new T.ShaderMaterial()
const stats={mapped:0,special:0,mixed:0,indices:0,levels:0}
for(const group of build().groups.values()){
  if(group.pass!=='solid')continue
  const {p,ink,idx,counts}=group
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(p,3))
  geometry.setAttribute('ink',new T.BufferAttribute(ink,4))
  geometry.setIndex(new T.BufferAttribute(idx,1))
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  const mesh=new T.Mesh(geometry,full)
  mesh.layers.enable(1)
  mesh.fireBounds=geometry.boundingBox.clone().expandByScalar(.356)
  const original=idx.slice()
  const split=splitSurfaces(mesh,group,mapped)
  assert.equal(geometry.index.array,idx)
  assert.equal(counts.length,grades.length)
  assert.equal(counts.at(-1),idx.length)
  stats.indices+=idx.length
  if(split){
    const {special}=split
    stats.mixed++
    assert.equal(mesh.material,mapped)
    assert.equal(special.material,full)
    assert.equal(special.parent,mesh)
    assert.equal(special.layers.mask,mesh.layers.mask)
    assert.equal(special.fireBounds,mesh.fireBounds)
    for(const key of ['attributes','index','boundingBox','boundingSphere']){
      assert.equal(special.geometry[key],geometry[key])
    }
  }else{
    stats[mesh.material===mapped?'mapped':'special']++
    assert.deepEqual(idx,original)
    assert.equal(mesh.children.length,0)
  }

  // An independent stable partition of each grade. Concatenate special
  // grades from fine to coarse and ordinary ones from coarse to fine.
  const ordinary=[],other=[]
  let at=0
  for(const [level,count] of counts.entries()){
    const extra=[]
    for(;at<count;at+=3){
      const a=original[at],b=original[at+1],c=original[at+2]
      const finish=ink[a*4+3]
      assert.equal(ink[b*4+3],finish)
      assert.equal(ink[c*4+3],finish)
      const list=finish<layers.length?ordinary:extra
      list.push(a,b,c)
    }
    other.unshift(extra)
    const expected=new idx.constructor(count)
    let n=0
    for(const part of other){expected.set(part,n);n+=part.length}
    expected.set(ordinary,n)
    if(!split){
      if(count)assert.equal(mesh.material,ordinary.length?mapped:full)
    }else{
      setSurfaceRange(mesh,split,level,count,false)
      const {special}=split
      const {start}=geometry.drawRange
      assert.equal(geometry.drawRange.count,ordinary.length)
      assert.equal(special.visible,n>0)
      if(n)assert.deepEqual(special.geometry.drawRange,{start:start-n,count:n})
      assert.deepEqual(idx.subarray(start-n,start+ordinary.length),expected)
      setSurfaceRange(mesh,split,level,count,true)
      assert.equal(special.visible,false)
      assert.deepEqual(geometry.drawRange,{start:start-n,count})
    }
    stats.levels++
  }
}
assert(stats.mixed>100&&stats.special>0&&stats.mapped>500)
console.log(stats)
