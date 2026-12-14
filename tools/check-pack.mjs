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
const {default:printing}=await import('../world/print.js')
const bounds=[]
for(const [id,[u,v,w,h]] of Object.entries(printing)){
  const x=u*4096-12.5,y=v*4096-12.5,x2=x+w*4096+25,y2=y+h*4096+25
  assert(x>=0&&y>=0&&x2<=4096&&y2<=4096,id)
  for(const a of bounds)assert(x>=a[2]||y>=a[3]||x2<=a[0]||y2<=a[1],id+' overlaps '+a[4])
  bounds.push([x,y,x2,y2,id])
}
console.log(bounds.length,'isolated prints')
