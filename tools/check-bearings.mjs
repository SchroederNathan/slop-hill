// Compare every fixed landmark pair to unrestricted A*. Require the
// actual sequence of doors and stair landings, including equal-cost ties.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Harbour,loadHarbour} from '../app/routes.js'
import {approach} from '../world/bearings.js'

const survey=readFileSync('public/trails.bin')
const packed=readFileSync('public/bearings.bin')
const bytes=gunzipSync(packed)
const direct=new Harbour(survey.buffer)
const fast=new Harbour(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
assert(packed.length<survey.length)
assert.throws(()=>new Harbour(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length-2)),/Incomplete/)
const targets=new Set(Object.values(approach).map(p=>direct.nearest(p,4).id))
assert.deepEqual(new Set(fast.destinations.keys()),targets)
let routes=0,nodes=0,visits=0
for(const h of [direct,fast]){
  const pop=h.pop
  h.pop=function(){
    if(h===fast)visits++
    else nodes++
    return pop.call(this)
  }
}
for(const from of targets){
  for(const to of targets){
    assert.deepEqual(fast.corridor(from,to),direct.corridor(from,to))
    routes++
  }
}
assert(visits<nodes*.1)
// A moving target rarely stops in an indexed region.
for(let i=1;i<fast.regions.length-5;i+=1031){
  if(!targets.has(i))assert.deepEqual(fast.corridor(i+5,i),direct.corridor(i+5,i))
}
console.log({routes,nodes,visits,bytes:packed.length})

for(const broken of ['none','missing','interrupted']){
  const files=[]
  const request=async path=>{
    files.push(path)
    if(path==='/trails.bin')return new Response(survey)
    assert.equal(path,'/bearings.bin')
    if(broken==='missing')return new Response(null,{status:404})
    return new Response(broken==='interrupted'?packed.subarray(0,1024):packed)
  }
  const nav=await loadHarbour(request)
  assert.equal(nav.destinations.size,broken==='none'?targets.size:0)
  assert.deepEqual(nav.path(approach[0],approach[26]),direct.path(approach[0],approach[26]))
  assert.equal(files.length,broken==='none'?1:2)
}
