// Exercise the full save path, including the two words of progress exported
// by WebAssembly. The first public release stored an ordinary 24-bit number.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {simulation,start} from '../app/simulation.js'
import {Checkpoint} from '../app/save.js'

const store=new Map()
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value),
}})
const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/low-water.wasm'))
const ground=[0,-.5,0,100,1,100,0,0,0,.5,.45,.47]
const sim=simulation(instance.exports,{blocks:[ground],signals:[[31,0,1.4,-1.3,1,0]]})

for(const mask of [0,1,0xffff,0x1ffff,0x800005,0xffffff,0x1000001,0x8100801f,0xffffffff]){
  const lamp=!!(mask&1)
  store.set('low-water/1',JSON.stringify({pose:start,progress:mask,lamp}))
  const prev=new Checkpoint()
  assert.equal(prev.progress,mask)
  const s=prev.resume(sim)
  assert.equal(s[12],mask)
  assert.equal(!!s[11],lamp)
  assert(s.every(Number.isFinite))
  prev.update(s)
  const reload=new Checkpoint()
  assert.equal(reload.resume(sim)[12],mask)
  assert.equal(reload.lamp,lamp)
}
// Collecting item 31 must never reset receiver 0.
sim.spawn([0,0,0,0,0],1)
for(let i=0;i<21;i++)sim.drive(0,0,0,0,i===20?4:0,0)
const frame=sim.frame()
assert.equal(frame[13],31)
assert.equal(frame[14],31)
assert.equal(frame[12],0x80000001)
new Checkpoint().update(frame)
assert.equal(new Checkpoint().resume(sim)[12],0x80000001)
console.log('Legacy, current and high-bit checkpoints round-trip through Exact3 and localStorage')
const depot=simulation(instance.exports,{blocks:[ground],signals:[],circuit:47.32})
const on=1<<27
depot.spawn([0,0,0,0,0],on)
for(let i=0;i<87;i++)depot.drive(0,0,0,0,0,0)
const before=depot.frame()
new Checkpoint().update(before)
const resumed=new Checkpoint().resume(depot)
assert(before[128]>0&&before[129]>.1&&before[130]<0)
assert.deepEqual(before.slice(128),resumed.slice(128))
console.log('Moving luggage resumes at the saved distance, speed and angle')
