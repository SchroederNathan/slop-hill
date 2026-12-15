import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Checkpoint} from '../app/save.js'
import {populateStreets} from '../world/haunts.js'
import {build} from '../world/index.js'
import {simulation,start} from '../app/simulation.js'
import {Harbour,distance} from '../app/routes.js'

const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
const harbour=new Harbour(readFileSync('public/trails.bin').buffer)
const world=populateStreets(Object.assign(build(),{harbour}))
const sim=simulation(instance.exports,world)
let file
globalThis.localStorage={setItem:(_,data)=>{file=data},getItem:()=>file}
const c=new Checkpoint(world)
assert(!c.pose)
const step=(n,buttons=0)=>{
  for(let i=0;i<n;i++)sim.drive(0,0,0,0,i?0:buttons,0)
  return sim.frame()
}
const progress=2**35+2**42+2
for(const {point,yaw,name} of world.shelters){
  sim.spawn([...point,yaw,0],progress,undefined,{health:40})
  const hurt=step(39,8)
  c.update(hurt,24)
  assert.equal(c.rest.name,name)
  assert(Math.abs(c.health-47.527)<.1)
  const copy=new Checkpoint(world)
  assert.equal(copy.picked,24)
  assert.equal(copy.rest.name,name)
  const next=copy.resume(sim)
  assert(next[11]&&next.pulse.safe&&next.pulse.health>47&&next.pulse.health<49)
  const [x,y,z]=world.haunts[0].here
  sim.spawn([x,y,z+1.21,0,0],progress,undefined,{health:17})
  const unsafe=step(22,8)
  c.update(unsafe)
  assert(c.pose&&distance(point,c.pose)<.23)
  assert(c.health===17)
  const lost=step(318)
  assert(lost.pulse.death>1)
  for(let j=0;j<4;j++)c.update(lost)
  const save=new Checkpoint(world)
  const wake=save.resume(sim,true)
  assert(wake.pulse.health===100&&wake.pulse.mercy>2&&wake.pulse.safe)
  assert(wake[11]&&wake[12]===progress&&distance(point,save.pose)<.01)
  assert.equal(save.rest.name,name)
}
assert.equal(c.losses,world.shelters.length)
c.reset()
c.update(sim.spawn())
const next=new Checkpoint(world)
assert(next.pose.every((v,i)=>Math.abs(v-start[i])<1e-5))
assert(!next.rest&&!next.losses&&next.health===100)
c.elapsed=1843.58
c.update(sim.spawn(start,progress+2**48))
assert.equal(new Checkpoint(world).elapsed,c.elapsed)
c.reset()
assert.equal(c.elapsed,0)
file='{'
assert.equal(new Checkpoint(world).pose,undefined)
globalThis.localStorage.setItem=()=>{throw Error('Quota exceeded')}
c.update(sim.spawn())
assert(!c.persisted)
console.log(world.shelters.length,'shelters. Restore wounded, avoid danger, wake with progress and light, restart and handle storage errors.')
