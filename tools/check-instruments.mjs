import assert from 'node:assert/strict'
import {impulse} from '../app/detents.js'
import {readout} from '../app/receivers.js'
import {sub,len,cross} from '../world/build.js'
import {band} from '../world/receivers.js'
import {build} from '../world/index.js'
import {dial} from '../world/instruments.js'

for(const rate of [44100,48000,96000])for(let i=0;i<5;i++){
  const click=impulse(rate,i)
  const peak=Math.max(...click.map(Math.abs))
  assert(peak>.38&&peak<1)
  assert(Math.abs(click.at(-1))<.0004)
}
const f=new Float64Array(133)
const w=build(true)
assert.deepEqual(Object.keys(w.tuners),['0','2','3'])
for(const [key,{p}] of Object.entries(w.tuners)){
  const id=+key
  const signal=w.signals.find(s=>s[0]===id)
  const distance=len(sub(p,signal.slice(1,4)))
  assert(distance<.61&&distance>.581)
  assert.equal(signal[5],band[id])
  for(let i=870;i<=1080;i++){
    f[121]=id+1
    f[122]=i
    f[123]=1/(1+Math.abs(i-band[id]))
    f[124]=Number(i===band[id])
    const state=readout(f,id,0)
    assert.equal(Math.round(870+210*state[0]),i)
    assert.equal(state[1],f[123])
    assert.equal(state[2],f[124])
    assert.equal(state[3],1)
  }
  f[121]=0
  assert.equal(Math.round(870+210*readout(f,id,0)[0]),band[id]>964?903:995)
  f[12]+=2**id
  assert.equal(Math.round(870+210*readout(f,id,0)[0]),band[id])
}
let triangles=0
for(const g of dial().groups.values()){
  const point=i=>Array.from(g.p.slice(i*3,i*3+3))
  for(let i=0;i<g.idx.length;i+=3){
    const [a,b,c]=[g.idx[i],g.idx[i+1],g.idx[i+2]].map(point)
    const area=len(cross(sub(b,a),sub(c,a)))
    assert(area>1e-10)
    triangles++
  }
}
console.log('Verified 633 frequency settings, three lock states and',triangles,'rotating triangles')

