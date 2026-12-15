import assert from 'node:assert/strict'
import {fingerWheel,hammer} from '../world/exchange.js'
import {lines,turn,dialSounds} from '../app/telephone.js'

for(const part of [fingerWheel(),hammer()]){
  assert.equal(part.groups.size,1)
  const [data]=part.groups.values()
  assert(data.p.every(Number.isFinite)&&data.n.every(Number.isFinite))
  assert(data.idx.every(i=>i<data.p.length/3))
}
for(const [id,taps] of [[9,[2,1]],[15,[7,1,5]]]){
  assert.deepEqual(lines[id].map(d=>d.n),taps)
  for(const d of lines[id]){
    assert.equal(turn(id,d.at-.056),0)
    assert(Math.abs(turn(id,d.release)+d.angle)<1.e-7)
    assert(Math.abs(turn(id,d.end))<1.e-6)
    assert.equal(turn(id,d.end+.165),0)
  }
  const stats=[]
  for(const hz of [11,30,48,60,120]){
    let count=0,pulses=0
    const audio={fx(name,_,rate){count++;if(name.startsWith('metal')&&rate>2)pulses++}}
    for(let index=0;index<14*hz;index++){
      const now=index/hz
      dialSounds(audio,id,(index-1)/hz,now)
      assert(Number.isFinite(turn(id,now)))
    }
    assert.equal(pulses,taps.reduce((a,b)=>a+b))
    assert.equal(count,pulses+3*taps.length)
    stats.push(count)
  }
  console.log(id,taps,stats)
}
