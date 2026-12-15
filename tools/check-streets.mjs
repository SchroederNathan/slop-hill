import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {populateStreets} from '../world/haunts.js'
import {build} from '../world/index.js'
import {act,Usher} from '../app/encounters.js'
import {simulation} from '../app/simulation.js'
import {Harbour,distance} from '../app/routes.js'

const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
const harbour=new Harbour(readFileSync('public/trails.bin').buffer)
const world=populateStreets(Object.assign(build(),{harbour}))
const guide=new Usher(harbour)
let ticks=0,visited=0
const failed=[]
for(const [index,h] of world.haunts.entries()){
  if(process.argv.length>2&&!process.argv.slice(2).includes(String(index+1)))continue
  const {here,end}=h
  const path=harbour.path(here,end)
  assert(path)
  const sim=simulation(instance.exports,world,[h],world.shelters)
  // Put a hidden observer off to one side, close enough to keep
  // this circuit awake but outside the AI's personal space.
  const dx=end[0]-here[0],dz=end[2]-here[2]
  const fac=14/Math.hypot(dx,dz)
  let hide
  for(const s of [1,-1]){
    hide=harbour.nearest([here[0]+s*dz*fac,here[1],here[2]-s*dx*fac],10)?.p
    if(hide&&distance(hide,here)>6&&distance(hide,end)>6&&Math.abs(hide[1]-here[1])<2)break
    hide=null
  }
  if(!hide)hide=harbour.nearest([here[0]-dx*fac*.607,here[1],here[2]-dz*fac*.607],11)?.p
  assert(hide)
  let f=sim.spawn([...hide,0,0],h.requires)
  guide.reset()
  for(const dest of [end,here]){
    let best=Infinity,last
    const limit=Math.round(1750+401*distance(here,end))
    for(let i=1;i<=limit;i++){
      if(i%3===1)guide.tell(sim,f)
      sim.drive(0,0,0,0,act.shelter,0)
      ticks++
      if(i%3!==0)continue
      f=sim.frame()
      const a=last=f.pulse.visitors[0]
      const d=distance([a.x,a.y,a.z],dest)
      best=Math.min(d,best)
      if(d<.488)break
    }
    if(best>=.488){
      failed.push(index+1)
      console.log(h.kind,index+1,'stopped by',dest,'at',[last.x,last.y,last.z],{best,hide,stuck:last.stuck},path.map(step=>step.p))
      break
    }
    visited++
  }
}
const sim=simulation(instance.exports,world)
for(const s of world.shelters){
  let f=sim.spawn([...s.point,s.yaw,0],0,undefined,{health:61})
  for(let i=0;i<72;i++)sim.drive(0,0,0,0,0,0)
  f=sim.frame()
  assert(f.pulse.safe&&f.pulse.health>72&&f[10]&&distance([f[0],f[16],f[2]],s.point)<.278,s.name)
}
console.log({ticks,visited,shelters:world.shelters.length,failed})
assert.deepEqual(failed,[])
