// From a fresh save a straight walk leads to the phone. No patrol can
// interrupt the call or the pause while a player is learning the controls.
import assert from 'node:assert/strict'
import {simulation,start} from '../app/simulation.js'
import {Harbour} from '../app/routes.js'
import {Pilot} from '../app/pilot.js'
import {populateStreets} from '../world/haunts.js'
import {build} from '../world/index.js'
import {readFileSync} from 'node:fs'
const world=populateStreets(Object.assign(build(true),{harbour:new Harbour(readFileSync('public/trails.bin').buffer)}))
const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
const sim=simulation(instance.exports,world),pilot=new Pilot(world)

for(const run of [false,true]){
  let f=sim.spawn()
  let danger=0
  const step=(go,buttons=0,n=1)=>{
    for(let i=0;i<n;i++){
      sim.drive(0,go,0,0,buttons,0)
      f=sim.frame()
      danger=Math.max(danger,f.pulse.danger)
    }
    if(!f.every(Number.isFinite)||f.pulse.health<100)throw Error('Unsafe start')
  }
  step(0,0,7200)
  assert.equal(danger,0)
  assert(Math.abs(f[0]-start[0])+Math.abs(f[2]-start[2])<.01)
  assert.equal(pilot.bearing(f).id,35)
  let t=0
  for(;f[13]!==35&&t<240;t++)step(1,+run)
  step(0,0,14)
  assert.equal(f[13],35)
  assert(f.pulse.safe)
  step(0,4)
  assert.equal(f[14],35)
  assert.equal(f[12],2**35)
  assert.equal(pilot.bearing(f).id,14)
  step(0,0,4800)
  assert(f.pulse.safe)
  console.log(run?'Run':'Walk',t,'ticks to answer. Safe before and after the call.')
}
