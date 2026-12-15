import {strict as assert} from 'node:assert'
import {build} from '../world/index.js'
import {streetLevel} from '../world/ground.js'
import {firstLeaf} from '../world/leaves.js'
import {fragment} from '../world/fragments.js'

const w=build(),level=streetLevel(w)
assert.equal(level(-8.157,31.653),.15)
assert.equal(level(4,34),0)
assert.equal(level(40.232,82.128),Infinity)
assert.equal(level(17.33,15.02),Infinity)
const kinds=new Set()
let count=0
for(const {id,p:[x,y,z]} of w.pieces)if(id>=firstLeaf){
  const h=y-level(x,z)
  assert(h>=0&&h<.014,'Unsupported leaf at '+[x,y,z])
  kinds.add(id)
  count++
}
assert(count>13000&&kinds.size===5)
for(const id of kinds){
  const {idx,n,p,uv}=fragment(id)
  assert.equal(idx.length,41*3)
  assert([...p,...uv,...n].every(Number.isFinite))
}
console.log(count,'fallen leaves supported by ground under five distinct shapes')
