import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import {spools} from '../app/spools.js'
import {decode} from '../app/scans.js'
import catalogue from '../world/catalogue.js'
import bundles from '../world/bundles.js'

await MeshoptDecoder.ready
const data=Buffer.concat(bundles.map(b=>readFileSync('public/salvage/'+b.file)))
for(const lod of catalogue.filmstrip_projector_8mm.lods){
  const geometry=decode(data,lod)
  const {position,normal}=geometry.attributes
  const before=position.array.slice(),normals=normal.array.slice()
  const turn=spools([{geometry}])
  turn(8.1)
  const moved=[],counts=[0,0]
  for(let i=0;i<position.count;i++){
    const k=i*3
    assert.equal(position.getX(i),before[k])
    const y=before[k+1],z=before[k+2],a=position.getY(i),b=position.getZ(i)
    moved[i]=y!==a||z!==b
    if(!moved[i])continue
    const top=z>0
    const radius=(p,q)=>top?Math.hypot(p-.25684,q-.09912):Math.hypot(p-.14691,q+.1174)
    assert(Math.abs(radius(y,z)-radius(a,b))<1e-6)
    counts[+top]++
  }
  // Neither reel may move part of the flexible film or tear at a UV seam.
  for(let i=0;i<geometry.index.count;i+=3){
    const face=geometry.index.array.subarray(i,i+3)
    assert(face.every(j=>moved[j]===moved[face[0]]))
  }
  assert(counts.every(n=>n>lod.n*.04))
  const stamp=position.version
  turn(8.1)
  assert.equal(position.version,stamp)
  turn(0)
  assert.deepEqual(position.array,before)
  assert.deepEqual(normal.array,normals)
  console.log('Rewound both reels without drift or split faces',counts)
}
