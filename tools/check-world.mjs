import assert from 'node:assert/strict'
import {build} from '../world/index.js'
import {ATLAS} from '../world/build.js'

const model=build(), bake=build(true)
assert.deepEqual(model.blocks,bake.blocks)
assert.deepEqual(model.vehicles,bake.vehicles)
assert.deepEqual(model.lookouts,bake.lookouts)
assert.deepEqual(model.ground,bake.ground)
assert.deepEqual(model.deposits,bake.deposits)
assert(model.ground.samples.every(Number.isFinite))
assert.deepEqual(model.signals,bake.signals)
assert.deepEqual(model.lights,bake.lights)
assert.deepEqual(model.tuners,bake.tuners)
assert.deepEqual(model.benches,bake.benches)
for(const {s,p,yaw,roll,tilt} of model.pieces){
  assert(s.every(n=>n>0))
  assert([...p,...s,yaw,roll,tilt].every(Number.isFinite))
}
assert(model.blocks.length>100)
assert(model.texels>200000)
const plots=w=>w.charts.map(({batch,index,...p})=>p)
assert.deepEqual(plots(model),plots(bake))
assert(bake.triangles.every(Number.isFinite))
for(const b of model.blocks)assert(b.length===12 && b.every(Number.isFinite)&&Math.min(...b.slice(3,6))>0)
let triangles=0
for(const [id,g] of model.groups){
  for(const a of [g.p,g.n,g.uv,g.lm,g.ink])assert(a.every(Number.isFinite),id)
  for(const a of [g.p,g.n,g.uv,g.lm,g.ink,g.end,g.idx])if(a)assert.equal(a.byteLength,a.buffer.byteLength,id)
  const n=g.p.length/3
  assert(n===g.n.length/3&&n===g.lm.length/2&&n===g.ink.length/4&&n===g.uv.length/2)
  // A zero normal can turn an entire shaded fragment into NaNs.
  for(let i=0;i<g.n.length;i+=3)assert(g.n[i]||g.n[i+1]||g.n[i+2],id)
  assert(g.idx.every(i=>i>=0&&i<n))
  assert.equal(g.counts.at(-1),g.idx.length)
  assert(g.counts.every((v,i,a)=>v%3===0&&(!i||v>=a[i-1])))
  triangles+=g.idx.length/3
}
const occupied=new Uint8Array(ATLAS**2)
for(const c of model.charts){
  assert(c.x>=2&&c.y>=2&&c.x+c.w+2<=ATLAS&&c.y+c.h+2<=ATLAS)
  for(let y=c.y-2;y<c.y+c.h+2;y++)for(let x=c.x-2;x<c.x+c.w+2;x++)assert(!occupied[y*ATLAS+x]++)
}
console.log({triangles,fragments:model.pieces.length,colliders:model.blocks.length,charts:model.charts.length,texels:model.texels,atlas:ATLAS})
