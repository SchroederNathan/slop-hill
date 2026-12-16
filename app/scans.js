import * as T from 'three'
import {releaseArray} from './geometry.js'
import {MeshoptDecoder as decoder} from 'meshoptimizer/decoder'

export function decode(bytes,{n,count,factor,v,i}){
  const range=([a,b])=>bytes.subarray(a,a+b)
  const raw=new Uint8Array(n*16),idx=n<65536?new Uint16Array(count):new Uint32Array(count)
  decoder.decodeVertexBuffer(raw,n,16,range(v))
  decoder.decodeIndexBuffer(new Uint8Array(idx.buffer),count,idx.BYTES_PER_ELEMENT,range(i))
  const signed=new Int8Array(raw.buffer),short=new Int16Array(raw.buffer)
  const pos=new Float32Array(n*3),normals=new Int8Array(n*3),st=new Float32Array(n*2)
  const ink=new Uint8Array(n*4),chart=new Int16Array(n*2)
  for(let j=0;j<n;j++){
    for(let axis=0;axis<3;axis++){
      pos[j*3+axis]=short[j*8+axis]/factor
      normals[j*3+axis]=signed[j*16+6+axis]
      ink[j*4+axis]=255
    }
    ink[j*4+3]=raw[j*16+9]
    // Scans have no baked UVs. Negative chart.x keeps the probe path
    // and carries sky visibility and normalised height for live trees.
    chart[j*2]=-raw[j*16+14]*128
    chart[j*2+1]=raw[j*16+15]*128
    st[j*2]=short[j*8+5]/4096;st[j*2+1]=short[j*8+6]/4096
  }
  releaseArray(raw)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.BufferAttribute(normals,3,true))
  geo.setAttribute('ink',new T.BufferAttribute(ink,4))
  geo.setAttribute('uv',new T.BufferAttribute(st,2))
  geo.setAttribute('chart',new T.BufferAttribute(chart,2,true))
  geo.setIndex(new T.BufferAttribute(idx,1))
  return geo
}

// Bound the union of all three independently simplified meshes. Wind
// also moves vertices outside of their authored bind pose on the GPU.
export function enclose(meshes,items,span,plant){
  const union=new T.Box3()
  for(const {geometry:g} of meshes){
    g.computeBoundingBox()
    union.union(g.boundingBox)
  }
  for(const item of items){
    if(span>10)item.bounds=meshes[0].geometry.boundingBox.clone().applyMatrix4(item.matrix)
    const hull=item.hull=union.clone().applyMatrix4(item.matrix)
    if(!plant)continue
    const size=span*item.scale
    const height=Math.max(0,hull.max.y-item.y)
    // Reserve the movement of stems under a foot as well as the crown.
    const pad=span>3?.078*size+.286:height*.735+.371
    hull.expandByScalar(pad)
  }
}

export function placement({p,yaw,s,roll=0,tilt=0}){
  return new T.Matrix4().compose(new T.Vector3(...p),
      new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,roll,'YXZ')),
      Array.isArray(s)?new T.Vector3(...s):new T.Vector3(s,s,s))
}

// Retain the exact fixed-point representation that shipped on disk.
// Pack only after building the CPU bounds, shadows and leaf emitters.
// No dynamic vertex on the projector changes representation.
export function compactScan(g,factor){
  const {position,uv,ink,chart}=g.attributes
  if(!g.boundingSphere)g.computeBoundingSphere()
  const scale=factor===null?0:8192/factor
  if(!Number.isInteger(scale)||scale>255||factor!==null&&scale<=0)throw Error('Invalid scan scale')
  const count=position.count
  const code=ink.array
  const st=new Int16Array(count*2)
  for(let i=0;i<count;i++){
    st[i*2]=uv.array[i*2]*4096
    st[i*2+1]=uv.array[i*2+1]*4096
    code[i*4]=scale
    code[i*4+1]=-chart.array[i*2]/128
    code[i*4+2]=chart.array[i*2+1]/128
  }
  g.deleteAttribute('chart')
  g.setAttribute('uv',new T.BufferAttribute(st,2))
  releaseArray(uv.array)
  releaseArray(chart.array)
  if(!scale)return
  const points=new Int16Array(count*3)
  for(let i=0;i<points.length;i++)points[i]=position.array[i]*factor
  g.setAttribute('position',new T.BufferAttribute(points,3))
  releaseArray(position.array)
}
