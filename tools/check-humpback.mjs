import {strict as assert} from 'node:assert'
import {humpback} from '../world/humpback.js'
import {sounding,place} from '../world/sounding.js'
import {tide} from '../world/channel.js'
import {unit,dot} from '../world/build.js'

const poses=Array.from({length:66},(_,i)=>sounding(i*.2339,!!(i%2)))
const outline=Array.from({length:246},(_,j)=>unit([Math.cos(j*.122677),Math.sin(j*1.772),Math.sin(j*.28102)]))
let reference=null
for(let lod=0;lod<3;lod++){
  const {pos,idx,normal,code}=humpback(lod)
  const n=pos.length/3
  assert(normal.length===pos.length&&code.length===4*n)
  assert(pos.every(Number.isFinite)&&normal.every(Number.isFinite)&&code.every(Number.isFinite))
  assert(idx.every(i=>i<n))
  const parts=new Set()
  const cloud=[]
  for(let i=0;i<n;i++){
    assert(Math.abs(Math.hypot(normal[i*3],normal[i*3+1],normal[i*3+2])-1)<.0001)
    const pt=Array.from(pos.subarray(i*3,i*3+3))
    const part=code[i*4],fin=code[i*4+1]
    assert(Math.abs(fin)<=1)
    parts.add(part)
    if(!part||part===4||part===5||part===6)cloud.push(pt)
    if((i%11===0||i%140===3)&&lod<2){
      for(const pose of poses){
        const [x,y,z]=place(pose,pt,fin)
        assert(x>-165&&x<-114&&Math.abs(y-tide)<18)
        assert(z<-165.75,'Crossed Echo Rock quay')
      }
    }
  }
  assert.deepEqual([...parts].sort(),[0,1,2,3,4,5,6,7].filter(k=>lod===0||lod===1&&k!==2||[0,4,5,6].includes(k)))
  const silhouette=outline.map(d=>cloud.reduce((v,p)=>Math.max(v,dot(p,d)),-Infinity))
  if(!reference)reference=silhouette
  const err=Math.max(...silhouette.map((h,i)=>Math.abs(reference[i]-h)))
  // Do not allow a change of shape larger than half a percent of length.
  assert(err<.069,'changed silhouette in tier '+lod+' by '+err+' m')
  console.log({lod,vertices:n,triangles:idx.length/3,error:err})
}
