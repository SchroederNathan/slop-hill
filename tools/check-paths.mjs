import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {simulation,start} from '../app/simulation.js'
import {Harbour,distance} from '../app/routes.js'
import {approach} from '../world/bearings.js'
import {build} from '../world/index.js'
import {survey} from './survey.mjs'

const world=build(true)
const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
const sim=simulation(instance.exports,world),nav=new Harbour(survey(world))
const feet=f=>[f[0],f[16],f[2]]
const fmt=p=>p.map(v=>+v.toFixed(3)).join(',')
const run=!!+process.env.RUN
const checks=Object.keys(approach).map(id=>[-1,+id])
checks.push([0,1],[1,2],[2,3],[3,4],[4,17],[17,18],[4,18],[4,0],[19,26],[26,23],[23,21],[21,19],[20,22],[10,13],[26,19],[3,24],[19,23],[23,20],[20,9],[2,10],[24,26])
if(process.env.ALL){
  for(const a of Object.keys(approach))for(const b of Object.keys(approach)){
    if(a!==b&&!checks.some(([u,v])=>u===+a&&v===+b))checks.push([+a,+b])
  }
}
assert.deepEqual(world.signals.map(a=>a[0]).sort((a,b)=>a-b),Object.keys(approach).map(Number))
let ticks=0,count=0,errors=0,walked=0
for(let [origin,id] of checks){
  const code=origin+'→'+id
  if(process.argv[2]&&!code.endsWith('→'+process.argv[2])&&process.argv[2]!==code)continue
  count++
  const p=origin<0?start.slice(0,3):approach[origin]
  let f=sim.spawn([...p,0,0],id===18?31|(1<<17):0)
  const path=nav.path(p,approach[id])
  assert(path,code+' disconnected')
  let stuck=false,metres=0
  if(process.env.DEBUG)console.log(code,path.map(t=>fmt(t.p)).join(' / '))
  for(let k=1;k<path.length;k++){
    const target=path[k].p
    metres+=distance(path[k-1].p,target)
    let still=0
    for(let i=0;;i++){
      const dx=target[0]-f[0],dz=target[2]-f[2],d=Math.hypot(dx,dz)
      if(d<.104&&Math.abs(target[1]-f[16])<.365)break
      if(still>36||i>13440){
        stuck=true
        console.log('blocked',code,'near',fmt(feet(f)),'to',fmt(target),'at',k,'of',path.length,'from',fmt(path[k-1].p))
        break
      }
      const turn=Math.atan2(-dx,-dz)-f[3]
      sim.drive(0,Math.min(1,d*2.2),Math.atan2(Math.sin(turn),Math.cos(turn)),0,+(run&&d>1.33),0)
      ticks++
      const prev=f
      f=sim.frame()
      still=distance(feet(prev),feet(f))<.001?still+1:0
    }
    if(stuck)break
  }
  if(stuck){errors++;continue}
  walked+=metres
  for(let i=0;i<19;i++)sim.drive(0,0,0,0,0,0)
  f=sim.frame()
  const [,x,y,z]=world.signals.find(a=>a[0]===id)
  const dx=x-f[0],dy=y-f[1],dz=z-f[2]
  sim.drive(0,0,Math.atan2(-dx,-dz)-f[3],Math.atan2(dy,Math.hypot(dx,dz))-f[4],0,0)
  f=sim.frame()
  if(f[13]!==id||!f[10]){
    console.log('no focus',code,'at',fmt(feet(f)),'got',f[13])
    errors++
    continue
  }
  console.log('ok',code,Math.round(metres)+' m',path.length-1,'waypoints')
}
console.log(count,'routes',ticks,'ticks',Math.round(walked)+' m',errors,'errors')
assert(count&&!errors)

