import {midway} from '../world/midway.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from '../world/index.js'
import {simulation} from '../app/simulation.js'
import {quay,eastPath,westPath,pierTip,eastStop} from '../world/wharf.js'

const world=build(true)
const walls=world.blocks.filter(([x,y,z,w,h,d,yaw,pitch,roll])=>
  !pitch&&!roll&&y-h*.5<.83&&y+h*.5>.93).map(([x,y,z,w,h,d,yaw])=>{
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return (u,v)=>Math.abs((u-x)*c-(v-z)*s)<=w*.5+.018&&Math.abs((u-x)*s+(v-z)*c)<=d*.5+.018
})
let count=0
function line(start,end,point){
  for(let i=start;i<=end;i+=.085){
    const p=point(i)
    assert(walls.some(fn=>fn(...p)),'Missing wall at '+p)
    count++
  }
}
for(const side of [-1,1])line(-80,158,z=>[side*158,z])
line(-158,158,x=>[x,158])
for(let [l,r] of [[-158,westPath-3.92],[westPath+3.92,-5.855],[.305,eastPath-3.92],[eastPath+3.92,midway.gate-midway.opening/2],[midway.gate+midway.opening/2,158]])
  line(l,r,x=>[x,quay+.051])
line(-5.766,.207,x=>[x,pierTip+.184])
line(eastPath-3.92,eastPath+3.8,x=>[x,eastStop])
line(midway.left,midway.right,x=>[x,midway.edge])
for(const side of [midway.left,midway.right])line(midway.edge,-80,z=>[side,z])
console.log('Sampled',count,'contacts on the boundary and quay')
const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
const sim=simulation(instance.exports,world)
for(const [x,y,z,yaw,axis,limit] of [[119,.14,-115.8,0,2,midway.edge],[149.44,.14,-94,-Math.PI/2,0,midway.right],[0,.057,pierTip+1.617,0,2,pierTip],
  [westPath,.131,-124,0,2,-125.418],[eastPath,.136,-152,0,2,eastStop],
  [-17.636,.012,-77.88,0,2,-80],[114,0,-78,0,2,-80],[-155,0,13,Math.PI/2,0,-158],
  [155,0,53,-Math.PI/2,0,158],[22,0,155,Math.PI,2,158],[109,.041,151,Math.PI,2,158]]){
  sim.spawn([x,y,z,yaw,0])
  for(let i=0;i<114;i++){
    sim.drive(0,1,0,0,1|(i===17||i===68?2:0),0)
    const f=sim.frame()
    assert(f[16]>-.081&&Math.abs(f[axis])<Math.abs(limit),JSON.stringify({x,z,i,at:[f[0],f[2],f[16]]}))
  }
}
console.log('Jump and sprint contacts stayed inside the edge')
