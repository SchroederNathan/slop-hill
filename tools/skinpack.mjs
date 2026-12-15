// Keep a portable, uncompressed master for Blender. WebGL decodes the
// quantized streams directly without allocating a second full-size copy.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {MeshoptEncoder as encoder} from 'meshoptimizer/encoder'
import {MeshoptDecoder as decoder} from 'meshoptimizer/decoder'

const [src,dest]=process.argv.slice(2)
const file=readFileSync(src)
assert.equal(file.readUInt32LE(0),0x46546c67)
assert.equal(file.readUInt32LE(8),file.length)
const length=file.readUInt32LE(12)
const gltf=JSON.parse(file.toString('utf8',20,20+length))
const binary=file.subarray(28+length)
const out=[]
let size=0,raw=0
const ext='EXT_meshopt_compression'
await Promise.all([encoder.ready,decoder.ready])
function put(bytes){
  const at=size
  out.push(bytes)
  const pad=(4-bytes.length%4)%4
  if(pad)out.push(Buffer.alloc(pad))
  size+=bytes.length+pad
  return at
}
const uses=new Map()
for(const m of gltf.meshes){
  for(const part of m.primitives){
    uses.set(part.indices,'triangles')
    for(const [usage,id] of Object.entries(part.attributes))uses.set(id,usage)
  }
}
let normalError=0,positionError=0
for(const [id,accessor] of gltf.accessors.entries()){
  const v=gltf.bufferViews[accessor.bufferView]
  const use=uses.get(id),count=accessor.count
  let bytes=binary.subarray(v.byteOffset,v.byteOffset+v.byteLength)
  if(!use){
    v.byteOffset=put(bytes)
    continue
  }
  let stride=bytes.length/count
  const mode=use==='triangles'?'TRIANGLES':'ATTRIBUTES'
  let filter='NONE',old=null
  if(use==='NORMAL'){
    old=new Float32Array(bytes.buffer,bytes.byteOffset,count*3)
    const n=new Float32Array(count*4)
    for(let i=0;i<count;i++){
      n[i*4]=old[i*3]
      n[i*4+1]=old[i*3+1]
      n[i*4+2]=old[i*3+2]
    }
    stride=8
    accessor.componentType=5122
    accessor.normalized=true
    filter='OCTAHEDRAL'
    bytes=encoder.encodeFilterOct(n,count,stride,12)
    v.byteStride=stride
    v.byteLength=bytes.length
  }
  if(use==='POSITION'||use==='TEXCOORD_0'){
    old=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
    filter='EXPONENTIAL'
    bytes=encoder.encodeFilterExp(old,count,stride,use==='POSITION'?17:16,'SharedVector')
  }
  const coded=encoder.encodeGltfBuffer(bytes,count,stride,mode)
  const test=new Uint8Array(count*stride)
  decoder.decodeGltfBuffer(test,count,stride,coded,mode,filter)
  if(use==='NORMAL'){
    const n=new Int16Array(test.buffer)
    for(let i=0;i<count;i++)for(let k=0;k<3;k++){
      normalError=Math.max(normalError,Math.abs(n[i*4+k]/32767-old[i*3+k]))
    }
  }else if(use==='POSITION'){
    const positions=new Float32Array(test.buffer)
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
    for(let i=0;i<positions.length;i++){
      const x=positions[i]
      positionError=Math.max(positionError,Math.abs(x-old[i]))
      min[i%3]=Math.min(min[i%3],x)
      max[i%3]=Math.max(max[i%3],x)
    }
    Object.assign(accessor,{min,max})
  }else if(mode==='TRIANGLES'){
    // Triangle compression may cyclically rotate each triangle.
    const Index=stride===2?Uint16Array:Uint32Array
    const a=new Index(bytes.buffer,bytes.byteOffset,count),b=new Index(test.buffer)
    for(let i=0;i<count;i+=3){
      const shift=a[i]===b[i]?0:a[i]===b[i+1]?1:2
      for(let j=0;j<3;j++)assert.equal(a[i+j],b[i+(j+shift)%3])
    }
  }else if(filter==='NONE')assert(Buffer.from(test).equals(bytes))
  v.extensions={[ext]:{buffer:0,byteOffset:put(coded),byteLength:coded.length,byteStride:stride,count,mode,filter}}
  v.buffer=1
  v.byteOffset=raw
  raw+=4*Math.ceil(v.byteLength/4)
}
assert(positionError<.00008&&normalError<.002,{positionError,normalError})
gltf.extensionsRequired=gltf.extensionsUsed=[ext,'KHR_mesh_quantization']
gltf.buffers=[{byteLength:size},{byteLength:raw,extensions:{[ext]:{fallback:true}}}]
const json=Buffer.from(JSON.stringify(gltf))
const headerSize=4*Math.ceil(json.length/4)
const result=Buffer.alloc(28+headerSize+size,32)
result.write('glTF',0)
result.writeUInt32LE(2,4)
result.writeUInt32LE(result.length,8)
result.writeUInt32LE(headerSize,12)
result.write('JSON',16)
json.copy(result,20)
result.writeUInt32LE(size,20+headerSize)
result.write('BIN\0',24+headerSize)
Buffer.concat(out).copy(result,28+headerSize)
writeFileSync(dest,result)
console.log({bytes:result.length,positionError,normalError})
