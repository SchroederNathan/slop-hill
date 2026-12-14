// Geometry for indirect lighting and static shadow rays. Decode the same
// compressed LODs, with precisely the same rotations, as the WebGL pass.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import bundles from '../world/bundles.js'
import catalogue,{images} from '../world/catalogue.js'
import {decode,placement} from '../app/scans.js'

export async function tracedProps(world){
  await MeshoptDecoder.ready
  const raw=Buffer.concat(bundles.map(({file})=>readFileSync('public/salvage/'+file)))
  const side=32
  // Average each face's albedo from a small mip, retaining transparency at
  // the centre of cutouts. No specular highlights are baked into the room.
  const mip=execFileSync('.work/py/bin/python',['-c',[
    'from PIL import Image',
    'import sys',
    'for i in range('+images+'):',
    '    with Image.open("public/salvage/"+str(i)+".webp") as im:',
    '        sys.stdout.buffer.write(im.convert("RGBA").resize(('+side+','+side+'),Image.Resampling.BOX).tobytes())',
  ].join('\n')])
  const linear=Array.from({length:256},(_,n)=>(n/255)**2.2)
  const geometry=new Map(),v=new Vector3()
  // Keep the smallest shells for distant furniture. The middle level retains
  // thin caster wheels, table legs and curved handles in the pool of a lamp.
  let length=0
  const instances=[]
  for(const item of world.props){
    const [x,y,z]=item.p
    const close=world.lights.some(({p})=>Math.hypot(x-p[0],y-p[1],z-p[2])<3.258)
    const lod=catalogue[item.id].lods[close?1:2]
    if(!geometry.has(lod))geometry.set(lod,decode(raw,lod))
    instances.push([geometry.get(lod),placement(item)])
    length+=lod.count*4
  }
  const out=new Float32Array(length)
  let offset=0
  for(const [g,matrix] of instances){
    const {position,ink,uv}=g.attributes,index=g.index.array
    const xyz=new Float32Array(position.count*3)
    for(let i=0;i<position.count;i++)v.fromBufferAttribute(position,i).applyMatrix4(matrix).toArray(xyz,3*i)
    for(let i=0;i<index.length;i+=3){
      const a=index[i],b=index[i+1],c=index[i+2]
      const u=(uv.getX(a)+uv.getX(b)+uv.getX(c))/3
      const t=(uv.getY(a)+uv.getY(b)+uv.getY(c))/3
      const x=Math.floor(u*side)&(side-1),y=Math.floor(t*side)&(side-1)
      const texel=4*(x+side*(y+side*ink.getW(a)))
      if(mip[texel+3]<92)continue
      for(let j=i;j<i+3;j++){
        const k=3*index[j]
        out[offset++]=xyz[k];out[offset++]=xyz[k+1];out[offset++]=xyz[k+2]
      }
      out[offset++]=linear[mip[texel]]
      out[offset++]=linear[mip[texel+1]]
      out[offset++]=linear[mip[texel+2]]
    }
  }
  return out.subarray(0,offset)
}
