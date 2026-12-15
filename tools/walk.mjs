import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {simulation} from '../app/simulation.js'
import {has} from '../app/story.js'
import {build} from '../world/index.js'
import {routes} from './routes.mjs'
const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
const world=build(true)
const sim=simulation(instance.exports,world)
const fmt=v=>Array.from(v,x=>Number(x.toFixed(3)))
const gps=s=>fmt([s[0],s[16],s[2]])
let steps=0,fail=0
function use(id){
  const [,x,y,z,requires,frequency]=world.signals.find(a=>a[0]===id)
  const hold=n=>{for(let i=0;i<n;i++){sim.drive(0,0,0,0,0,0);steps++}}
  hold(20)
  const f=sim.frame(),dx=x-f[0],dy=y-f[1],dz=z-f[2]
  const yaw=Math.atan2(-dx,-dz),pitch=Math.atan2(dy,Math.hypot(dx,dz))
  sim.drive(0,0,yaw-f[3],pitch-f[4],4,0)
  const q=sim.frame()
  assert.equal(q[13],id,'focus at '+gps(q))
  for(let k=0;k<53;k++)if(has(requires,k))assert(has(q[12],k))
  if(frequency){
    assert.equal(q[121],id+1)
    const d=frequency-q[122]
    for(let i=0;i<Math.abs(d);i++)sim.drive(0,0,0,0,0,Math.sign(d))
    hold(55)
  }
  if(id===4){
    assert.equal(q[14],68)
    hold(148)
    sim.drive(0,0,0,0,4,0)
  }
  const end=sim.frame()
  assert.equal(end[14],id)
  assert(has(end[12],id))
  if(id===4)assert.equal(end[12]&31,31)
  console.log('Interaction',id,'at',gps(end),end[12])
  return true
}
function travel(target,run=false){
  if(typeof target==='number')return use(target)
  let prev=sim.frame(),stuck=0
  for(let i=0;i<2800;i++){
    let dx=target[0]-prev[0],dz=target[2]-prev[2],dist=Math.hypot(dx,dz)
    if(dist<.155&&Math.abs(target[1]-prev[16])<.22){
      console.log('Arrived',gps(prev),'after',i,'ticks')
      return true
    }
    const want=Math.atan2(-dx,-dz)
    const turn=Math.atan2(Math.sin(want-prev[3]),Math.cos(want-prev[3]))
    sim.drive(0,dist<.106?0:Math.min(1,dist*1.982),turn,0,+(run&&dist>1.33))
    steps++
    const s=sim.frame()
    if(!s.every(Number.isFinite))throw Error('Non-finite frame')
    if(Math.hypot(s[0]-prev[0],s[2]-prev[2],s[16]-prev[16])<.001)stuck++
    else stuck=0
    if(stuck>24)break
    if(process.env.DEBUG&&i%18===0)console.log(i,gps(s),fmt([s[5],s[10]]))
    prev=s
  }
  console.log('Blocked at',gps(prev),'to',fmt(target))
  fail++
  return false
}
for(let [name,[origin,...waypoints]] of Object.entries(routes)){
  if(process.argv[2]&&name!==process.argv[2])continue
  console.log(name)
  sim.spawn([...origin,0,0])
  for(let p of waypoints)if(!travel(p,process.env.RUN))break
}
console.log(steps,'ticks,',fail,'routes blocked')
if(fail)process.exitCode=1
