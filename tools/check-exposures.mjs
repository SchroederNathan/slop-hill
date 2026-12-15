import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {prints,studio,tray,contact,latent,sight} from '../world/exposures.js'
import {simulation} from '../app/simulation.js'
import {build} from '../world/index.js'
import {has} from '../app/story.js'
const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/low-water.wasm'))
const world=build(true)
const sim=simulation(instance.exports,world)
const frame=()=>sim.frame()
const button=(buttons=0,dial=0,degrees=0)=>{
  sim.drive(0,0,degrees*Math.PI/180,0,buttons,dial)
  return frame()
}
const aim=target=>{
  const f=frame(),[yaw,pitch]=sight(f,target)
  sim.drive(0,0,yaw-f[3],pitch-f[4],0,0)
  return frame()
}
const other=2**35+2**30+31
let bits=other+2**studio
for(const p of prints){
  const zoom=Math.round(p.power*100)
  const pose=contact(p)
  sim.spawn(pose,other)
  const before=button(64,zoom)
  assert.equal(before[12],other)
  assert.equal(aim(p.mark)[13],p.id)
  assert.equal(button(4)[14],128+p.id)
  sim.spawn(pose,bits)
  assert.equal(button()[132],p.id)
  assert.equal(aim(p.mark)[13],p.id)
  const inspect=button(4)
  assert.equal(inspect[14],p.id+64)
  assert.equal(inspect[12],bits)
  const composed=aim(p.subject)
  assert.equal(composed[132],p.id)
  assert.equal(button(64,zoom+1)[12],bits)
  const wide=button(64,zoom,-14)
  assert.equal(wide[132],-p.id)
  assert.equal(wide[12],bits)
  const shot=button(64,zoom,14)
  assert.equal(shot[14],p.id)
  assert.equal(button(64,zoom)[15],shot[15])
  bits+=2**p.id
  assert.equal(shot[12],bits)
  console.log(p.title,'power',p.power,'flags',bits)
}
assert.equal(bits,latent+other+2**studio)
assert(!has(bits,tray))
