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
const {decode}=await import('../app/scans.js')
const range=([start,size])=>buf.subarray(start,start+size)
await MeshoptDecoder.ready
for(let i=0;i<images;i++)for(const suffix of ['','-n']){
  const data=readFileSync('public/salvage/'+i+suffix+'.webp')
  assert.equal(data.toString('ascii',8,12),'WEBP')
}
for(const [model,{lods}] of Object.entries(catalogue)){
  const tree=/^(jacaranda_tree|tree_small_02|island_tree_0[12]|fir_tree_01|pine_tree_01)$/.test(model)
  assert(lods.length===3)
  let max=Infinity
  for(const lod of lods){
    assert(lod.count<max&&lod.count>0)
    max=lod.count
    const attributes=new Uint8Array(lod.n*16),indices=new Uint32Array(lod.count)
    MeshoptDecoder.decodeVertexBuffer(attributes,lod.n,16,range(lod.v))
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(indices.buffer),lod.count,4,range(lod.i))
    assert(indices.every(i=>i<lod.n))
    const reconstructed=decode(buf,lod)
    assert.equal(reconstructed.index.array.BYTES_PER_ELEMENT,lod.n<65536?2:4)
    assert(indices.every((i,j)=>i===reconstructed.index.array[j]))
    reconstructed.dispose()
    let open=0,shade=255,tip=0,root=255
    for(let j=9;j<attributes.length;j+=16){
      assert(attributes[j]<images)
      const sky=attributes[j+5],height=attributes[j+6]
      if(!tree)assert(!sky&&!height,model)
      else{
        open=Math.max(open,sky);shade=Math.min(shade,sky)
        tip=Math.max(tip,height);root=Math.min(root,height)
      }
    }
    if(tree){
      assert(shade>0&&shade<96&&open>207,model+' canopy transmittance')
      assert(root<12&&tip>237,model+' tree height')
    }
  }
}
console.log(Object.keys(catalogue).length,'models with three valid detail levels')
const {default:printing}=await import('../world/print.js')
const {bills,pages}=await import('../world/bills.js')
const ids=new Set()
function packed(entries,size,sheets){
  const bounds=Array.from({length:sheets},()=>[])
  for(const [id,[u,v,w,h,page=0]] of Object.entries(entries)){
    assert(!ids.has(id),'Duplicate sign '+id)
    ids.add(id)
    const gutter=9.5
    const x=u*size-gutter,y=v*size-gutter,x2=x+w*size+2*gutter,y2=y+h*size+2*gutter
    assert(x>=0&&y>=0&&x2<=size&&y2<=size,id)
    assert(bounds[page],'No page for '+id)
    for(const a of bounds[page])assert(x>=a[2]||y>=a[3]||x2<=a[0]||y2<=a[1],id+' overlaps '+a[4])
    bounds[page].push([x,y,x2,y2,id])
  }
  assert(bounds.every(items=>items.length))
}
packed(printing,4096,1)
packed(bills,1024,pages.length)
for(const name of pages){
  const data=readFileSync('public/surface/'+name+'.webp')
  assert.equal(data.toString('ascii',8,12),'WEBP')
  assert.equal(data.toString('ascii',12,16),'VP8X')
  assert.equal(data.readUIntLE(24,3),1023)
  assert.equal(data.readUIntLE(27,3),1023)
}
console.log(ids.size,'isolated prints')
