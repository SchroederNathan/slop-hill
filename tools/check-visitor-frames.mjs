// Reuse dormant snapshots without changing Exact's state or rewriting
// the previous frame that drives footsteps, pursuit and interpolation.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readPulse,visitorCache} from '../app/encounters.js'
import {simulation} from '../app/simulation.js'

const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/slop-hill.wasm'))
const game=instance.exports
const cast=['Clerk','Creel','Toller'].map((kind,i)=>({
  kind,here:[40+i*50,0,40],end:[42+i*50,0,39],yaw:0,
}))
const sim=simulation(game,{blocks:[],signals:[],haunts:cast})
let prev=sim.spawn([0,0,0,0,0])
let reused=0,active=0
const retained=[]
for(const pos of [[0,0,0,0,0],[40,0,44,0,0],[0,0,0,0,0],[139,0,42,0,0]]){
  prev=sim.spawn(pos)
  for(let i=0;i<90;i++){
    sim.drive(0,i<32?.3:0,.001,0,0,0)
    const f=sim.frame()
    const fresh=readPulse(game,cast.length)
    assert.deepEqual(f.pulse,fresh)
    assert.notEqual(f.pulse.visitors,prev.pulse.visitors)
    for(const [k,a] of f.pulse.visitors.entries()){
      if(a.awake)active++
      if(a===prev.pulse.visitors[k]){
        assert(!a.awake&&Object.isFrozen(a)&&Object.isFrozen(a.goal))
        reused++
      }
    }
    if(i%12===0)retained.push([f.pulse,fresh])
    prev=f
  }
}
assert(active>0&&reused>450)
for(const [snapshot,reference] of retained)assert.deepEqual(snapshot,reference)

// Check every bit of a sleeping entry, including signed zeros and the
// last word, after memory growth and with a non-zero byte offset.
const memory=new WebAssembly.Memory({initial:1})
const host={memory,pulse:()=>64}
const cache=visitorCache(1)
let data=new Float32Array(memory.buffer,64,64)
data[0]=1
const one=()=>readPulse(host,1,cache).visitors[0]
let old=one()
assert.equal(old,one())
memory.grow(1)
data=new Float32Array(memory.buffer,64,64)
assert.equal(old,one())
for(let i=0;i<32;i++){
  data[32+i]=i===2?-0:1
  const next=one()
  assert.notEqual(next,old)
  assert.deepEqual(next,readPulse(host,1).visitors[0])
  if(i===24){
    assert(next.awake)
    data[32+i]=0
    assert.deepEqual(one(),old)
  }else old=next
}
console.log('Visitor snapshots match fresh WebAssembly reads',{active,reused})
