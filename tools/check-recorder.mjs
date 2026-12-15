import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from '../world/index.js'
import {simulation} from '../app/simulation.js'
import {has} from '../app/story.js'
import {call,sampleRate} from '../app/calls.js'
import {transport} from '../app/recorder.js'
import {aluminium,keycap,needle,spools} from '../world/recorder.js'
import {gallery,reelDeck} from '../world/north-bank.js'

// Estimate the strongest pitch in each sweep from the central 90 ms.
for(const long of [false,true]){
  const peaks=[]
  for(const key of [1,2,3]){
    const samples=call(key,long)
    assert(samples.every(x=>Number.isFinite(x)&&Math.abs(x)<1))
    const start=Math.round(sampleRate*(long?.764:.247))
    let hz=0,power=0
    for(let freq=55;freq<490;freq+=2){
      const step=freq*Math.PI*2/sampleRate
      let a=0,b=0
      for(let j=0;j<2160;j++){
        a+=samples[start+j]*Math.cos(step*j)
        b+=samples[start+j]*Math.sin(step*j)
      }
      if(a*a+b*b>power){hz=freq;power=a*a+b*b}
    }
    const amplitude=2*Math.sqrt(power)/2160
    assert(amplitude>.32&&amplitude<.72,'central pitch level '+amplitude)
    peaks.push(hz)
  }
  assert(peaks[1]>peaks[0]*1.36&&peaks[2]>peaks[1]*1.36)
  console.log(long?'North bank':'Tape',peaks,'Hz')
}
let triangles=0
for(const district of [aluminium(),needle(),keycap(1)]){
  for(const g of district.groups.values()){
    assert([...g.p,...g.n,...g.uv].every(Number.isFinite))
    assert(g.idx.every(i=>i<g.vertices))
    triangles+=g.elements/3
  }
}
assert(triangles>4000&&spools[0].r>spools[1].r)
const world=build(true)
const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
const sim=simulation(instance.exports,world)
const before=2**45+2**43+2**37+2**16+7
const begin=(bits=before)=>sim.spawn([...gallery[reelDeck],0,-.29],bits)
const tick=(actions=0,dial=0,turn=0)=>{
  sim.drive(0,0,turn,.0,actions,dial)
  return sim.frame()
}
const key=k=>tick(128,k)
const monitor=(time=300)=>{
  const call=[]
  for(let k=0;k<time;k++){
    const f=tick(0,0,.17)
    const {lit,energy}=transport(f)
    assert.equal(f[3],0)
    if(!f[133])break
    if(lit&&f[137]===0)call.push(lit)
    assert(Number.isFinite(energy))
  }
  return call
}
begin()
assert.equal(tick()[13],44)
assert.equal(tick(4)[133],1)
assert.equal(tick(32)[133],0)
assert.equal(tick(4)[133],1)
const song=monitor()
assert.deepEqual(song,[1,3,2,1,3])
assert.equal(key(2)[133],3)
assert(transport(sim.frame()).speed<0)
assert.deepEqual(monitor(350),song)
for(let i=0;i<song.length;i++){
  const f=key(song[i])
  assert.equal(f[135],i+1)
  assert(transport(f).press>0)
  for(let j=0;j<9;j++)tick()
}
for(let j=0;j<35;j++)tick()
const after=sim.frame()
assert.equal(after[133],0)
assert.equal(after[14],44)
assert.equal(after[15],1)
assert.equal(after[12],before+2**44)
assert(has(after[12],reelDeck))
begin(after[12])
assert.equal(tick(4)[133],1)
assert.deepEqual(monitor(343),song)
const replay=sim.frame()
assert.equal(replay[12],after[12])
assert.equal(replay[133],0)
assert.equal(replay[15],1)
assert(Math.abs(tick(0,0,.17)[3]-.17)<1e-4)
console.log('Tape 08',song,'triangles',triangles,'flags',after[12])
