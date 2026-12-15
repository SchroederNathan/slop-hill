import {createHash} from 'node:crypto'
import bundles from '../world/bundles.js'
import assert from 'node:assert/strict'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import {readFileSync} from 'node:fs'
import catalogue,{images} from '../world/catalogue.js'
let next=0
const buf=Buffer.concat(bundles.map(({file,offset,size})=>{
  const bytes=readFileSync('public/salvage/'+file)
  assert.equal(offset,next)
  assert.equal(size,bytes.length)
  assert.equal(file,'mesh-'+createHash('sha256').update(bytes).digest('hex').slice(0,14)+'.bin')
  next+=size
  return bytes
}))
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
  const gutter=9.5
  const x=u*4096-gutter,y=v*4096-gutter,x2=x+w*4096+2*gutter,y2=y+h*4096+2*gutter
  assert(x>=0&&y>=0&&x2<=4096&&y2<=4096,id)
  for(const a of bounds)assert(x>=a[2]||y>=a[3]||x2<=a[0]||y2<=a[1],id+' overlaps '+a[4])
  bounds.push([x,y,x2,y2,id])
}
console.log(bounds.length,'isolated prints')
