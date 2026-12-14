import {readFileSync} from 'node:fs'
import {simulation,start} from '../app/simulation.js'
import {build} from '../world/index.js'
import {shipOrigin,heading} from '../world/ship.js'
import {plus,rot} from '../world/build.js'
import {stairX,trackHeight,boarding,gangEnd} from '../world/access.js'

const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/low-water.wasm'))
const world=build(true)
const sim=simulation(instance.exports,world)
const fmt=v=>Array.from(v,x=>Number(x.toFixed(3)))
const gps=s=>fmt([s[0],s[16],s[2]])
let steps=0,fail=0
function travel(target,run=false){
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
const deck=(x,z,y=11.04)=>plus(shipOrigin,rot([x,y,z],heading))
const via=[stairX,trackHeight,4.57]
const track=[boarding[0],trackHeight,3.61]
const bridge=[
  deck(-6.517,-28),deck(-6.517,-46.81),deck(-6.517,-54.48,14.5455),
  deck(-6.517,-62.11,17.6905),deck(-8.878,-62.137,17.6905),deck(-8.872,-72.115,17.6905),
  deck(-6.91,-72.115,17.6905),deck(0,-70,17.6905),deck(0,-66,17.6905)
]
const routes={
  stairs:[[stairX,.03,24.63],via],
  ramp:[track,boarding,gangEnd,deck(-6.517,-26)],
  bow:[deck(0,-26.82),deck(0,-17.24,12.62)],
  pilothouse:bridge,
  return:[bridge.at(-1),...bridge.slice(0,-1).reverse(),gangEnd,boarding,track,via,[stairX,0,24.512]],
  street:[start.slice(0,3),[-6.86,0,28.65],[-9.8,.15,24.026],[stairX,0,24.63],via,track,boarding,gangEnd,...bridge],
}
for(let [name,[origin,...waypoints]] of Object.entries(routes)){
  if(process.argv[2]&&name!==process.argv[2])continue
  console.log(name)
  sim.spawn([...origin,0,0])
  for(let p of waypoints)if(!travel(p,process.env.RUN))break
}
console.log(steps,'ticks,',fail,'routes blocked')
if(fail)process.exitCode=1
