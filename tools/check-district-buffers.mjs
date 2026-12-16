// Verify packed WebGL storage against every original vertex attribute,
// every triangle and every object's independent draw range.
import * as T from 'three'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {build} from '../world/index.js'
import {makeGeometry} from '../app/geometry.js'
import {anchorBlades} from '../app/trample.js'
import {earlyDepth} from '../app/early-depth.js'
import {splitSurfaces,setSurfaceRange} from '../app/surfaces.js'
import {packDistricts,districtRange} from '../app/district-buffers.js'
import {compactDistricts} from '../app/district-vertices.js'

const digest=a=>createHash('sha256').update(a).digest('hex')
const full=new T.ShaderMaterial(),mapped=new T.ShaderMaterial(),depth=earlyDepth(true)
const buildings=[]

// Hash the original corner stream in draw order. Check all bytes of
// every triangle, including the UV and paint seams on repeated positions.
function corners(g){
  const hash=createHash('sha256').update(g.counts)
  for(const key of ['p','n','uv','ink','lm','end']){
    if(!g[key])continue
    const data=new Uint8Array(g[key].buffer)
    const stride=data.length/g.vertices
    assert(Number.isInteger(stride))
    const expanded=new Uint8Array(g.idx.length*stride)
    let off=0
    for(const i of g.idx){
      assert(i<g.vertices)
      const start=i*stride
      for(let k=0;k<stride;k++)expanded[off++]=data[start+k]
    }
    hash.update(expanded)
  }
  return hash.digest('hex')
}
const groups=[...build().groups.values()]
const originals=groups.map(corners)
const vertices=()=>groups.reduce((n,g)=>n+g.vertices,0)
const before=vertices()
compactDistricts(groups)
const after=vertices()
console.log({before,after,indices:groups.reduce((n,g)=>n+g.idx.length,0)})
assert(after<before*.82)
for(const [i,g] of groups.entries()){
  assert.equal(corners(g),originals[i])
  assert.equal(g.idx.BYTES_PER_ELEMENT,g.vertices<65535?2:4)
  const geometry=makeGeometry(g),mesh=new T.Mesh(geometry,full)
  const cover=g.pass==='solid'?depth(mesh,g):null
  if(cover){
    // Each depth range must be a subset of the triangles actually
    // available to shade at that same level, in the same winding.
    const mask=cover.mask.geometry.index.array
    assert(cover.above<=cover.broad&&cover.broad<=cover.levels[0])
    assert.equal(cover.levels.at(-1),mask.length)
    const source=new Set()
    assert(Number.isSafeInteger(g.vertices**3))
    let i=0,j=0
    const key=(a,k)=>(a[k]*g.vertices+a[k+1])*g.vertices+a[k+2]
    for(const [k,end] of g.counts.entries()){
      for(;i<end;i+=3)source.add(key(g.idx,i))
      const limit=cover.levels[k]
      assert(limit>=j&&limit%3===0)
      for(;j<limit;j+=3)assert(source.has(key(mask,j)))
    }
  }
  const split=g.pass==='solid'?splitSurfaces(mesh,g,mapped):null
  if(g.pass==='leaf')anchorBlades(geometry)
  const attributes=Object.entries(geometry.attributes).map(([name,a])=>
    ({name,hash:digest(a.array),size:a.itemSize,normalized:a.normalized,type:a.array.constructor}))
  buildings.push({mesh,cover,split,attributes,counts:g.counts,vertices:g.vertices,sphere:geometry.boundingSphere,
    indices:g.idx.slice(),mask:cover?.mask.geometry.index.array.slice()})
}
packDistricts(buildings)
const pages=new Map()
function draw(mesh,offset,count){
  const g=mesh.geometry
  mesh.onBeforeRender(null,null,null,g)
  assert.deepEqual(g.drawRange,{start:offset,count})
}
function verify(indices,mesh,base){
  const first=mesh.district?.offset||0
  const a=mesh.geometry.index.array
  for(let i=0;i<indices.length;i++)assert.equal(a[first+i],base+indices[i])
  return first
}
for(const {mesh,cover,split,attributes,counts,vertices,sphere,indices,mask} of buildings){
  const g=mesh.geometry,base=pages.get(g)||0
  assert.equal(mesh.boundingSphere||g.boundingSphere,sphere)
  for(const {name,hash,size,type,normalized} of attributes){
    const a=g.attributes[name]
    assert.equal(a.array.constructor,type)
    assert.equal(a.normalized,normalized)
    assert.equal(a.itemSize,size)
    assert.equal(digest(a.array.subarray(base*size,(base+vertices)*size)),hash)
  }
  pages.set(g,base+vertices)
  const offset=verify(indices,mesh,base)
  for(const [k,n] of counts.entries()){
    if(split){
      setSurfaceRange(mesh,split,k,n,false)
      const start=split.starts[k],extra=split.join-start
      if(extra)draw(split.special,offset+start,extra)
      draw(mesh,offset+split.join,n-extra)
      setSurfaceRange(mesh,split,k,n,true)
      draw(mesh,offset+start,n)
    }else{
      districtRange(mesh,0,n)
      draw(mesh,offset,n)
    }
  }
  if(cover){
    const start=verify(mask,cover.mask,base)
    districtRange(cover.mask,0,cover.above)
    draw(cover.mask,start,cover.above)
    for(const count of [cover.broad,...cover.levels]){
      districtRange(cover.mask,0,count)
      draw(cover.mask,start,count)
    }
    districtRange(cover.mask,0,Infinity)
    draw(cover.mask,start,cover.mask.district?mask.length:Infinity)
  }
}
for(const [g,count] of pages)assert.equal(g.attributes.position.count,count)
console.log({districts:buildings.length,pages:pages.size})
assert(pages.size<buildings.length/5)
