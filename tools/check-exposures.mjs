import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {prints,studio,tray,contact,latent,sight} from '../world/exposures.js'
import {simulation} from '../app/simulation.js'
import {build} from '../world/index.js'
import {has,nextPrint} from '../app/story.js'
import {approach} from '../world/bearings.js'
const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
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

function examine(id,progress){
  const s=world.signals.find(([k])=>k===id)
  sim.spawn([...approach[id],0,0],progress)
  for(let i=0;i<3;i++)button()
  assert.equal(aim(s.slice(1,4))[13],id)
  return button(4)
}
const film=examine(studio,other)
assert.equal(film[14],studio)
assert.equal(film[12],other+2**studio)
assert.equal(nextPrint(other),studio)
assert.equal(nextPrint(film[12]),39)
for(const id of [studio,...prints.map(p=>p.id)]){
  const state=bits-2**id
  const missing=examine(tray,state)
  assert.equal(missing[14],tray+128)
  assert.equal(missing[12],state)
  assert.equal(nextPrint(state),id)
}
assert.equal(nextPrint(bits),tray)
const developed=examine(tray,bits)
assert.equal(developed[14],tray)
assert.equal(developed[12],bits+2**tray)
assert.equal(nextPrint(developed[12]),-1)
assert.equal(examine(tray,developed[12])[12],developed[12])
console.log('The envelope, all four missing prerequisites, darkroom and saved print')
