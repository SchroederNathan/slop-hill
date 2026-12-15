import {strict as assert} from 'node:assert'
import {build} from '../world/index.js'
import {crest,wake,span,soundings} from '../world/flood.js'
const blocks=build(true).blocks

for(const size of [1024,2048]){
  const pixels=soundings(blocks,size)
  const index=x=>Math.floor((x/span+.5)*size)
  const sample=(p,x,z)=>p[index(x)+size*index(z)]*wake/255
  assert.equal(sample(pixels,.22,31.8),wake)
  assert(sample(pixels,94.79,40.1)>4.96)
  assert.equal(sample(pixels,22.737,101.6),0)
  assert.equal(sample(pixels,-34.21,-137),wake)
  assert(sample(pixels,11.83,6.027)<3.77)
  const field=soundings([[0,crest,0,10,2,4,Math.PI/4,0,0],[0,.75,10,6,1,6,0,0,0],
    [18,crest+1.2,10,6,.28,10,.0,.448,0],[33,crest+7,10,11,1,11,.0,0,0]],size)
  assert.equal(sample(field,0,0),0)
  assert.equal(sample(field,0,11),wake)
  assert.equal(sample(field,33,10),wake)
  assert(sample(field,18,12.5)<.28)
  assert(sample(field,18,6)>2.2)
  assert(Math.abs(sample(field,3,3)-(Math.hypot(3,3)-2))<.23)
  const surf=pixels.filter(x=>x>0&&x<254).length/pixels.length
  assert(surf>.14&&surf<.55)
  console.log(size,'pixels per side,',Math.round(100*surf)+'% near a crest-level shore')
}
