import assert from 'node:assert/strict'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import {readFileSync} from 'node:fs'
import catalogue,{images} from '../world/catalogue.js'
const buf=readFileSync('public/salvage/models.bin')
const range=([start,size])=>buf.subarray(start,start+size)
await MeshoptDecoder.ready
for(let i=0;i<images;i++)for(const suffix of ['','-n']){
  const data=readFileSync('public/salvage/'+i+suffix+'.webp')
  assert.equal(data.toString('ascii',8,12),'WEBP')
}
for(const {lods} of Object.values(catalogue)){
  assert(lods.length===3)
  let max=Infinity
  for(const lod of lods){
    assert(lod.count<max&&lod.count>0)
    max=lod.count
    const attributes=new Uint8Array(lod.n*16),indices=new Uint32Array(lod.count)
    MeshoptDecoder.decodeVertexBuffer(attributes,lod.n,16,range(lod.v))
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(indices.buffer),lod.count,4,range(lod.i))
    assert(indices.every(i=>i<lod.n))
    for(let j=9;j<attributes.length;j+=16)assert(attributes[j]<images)
  }
}
console.log(Object.keys(catalogue).length,'models with three valid detail levels')
