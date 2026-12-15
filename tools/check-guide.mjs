// Feed only the live compass and controls back to the game. Unlike the
// survey test, the guide is free to recalculate every time we move.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {simulation,start} from '../app/simulation.js'
import {Harbour,distance} from '../app/routes.js'
import {feet,Pilot} from '../app/pilot.js'
import {approach} from '../world/bearings.js'
import {build} from '../world/index.js'
const world=build(true)
world.harbour=new Harbour(readFileSync('public/trails.bin').buffer)
const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
const sim=simulation(instance.exports,world),pilot=new Pilot(world)
const fmt=p=>p.map(v=>+v.toFixed(2)).join(',')
const pairs=Object.keys(approach).map(id=>[-1,+id])
pairs.push([0,1],[1,2],[2,3],[3,4],[4,17],[17,18],[4,18],[4,0],[19,26],[26,23],[23,21],[21,19],[20,22],[10,13],[3,24],[19,23],[20,9],[2,10],[24,26],[21,35],[30,35],[31,35],[36,35],[35,36],[36,37])
if(process.env.ALL){
  for(const a of Object.keys(approach))for(const b of Object.keys(approach)){
    if(a!==b&&!pairs.some(([u,v])=>u===+a&&v===+b))pairs.push([+a,+b])
  }
}
let errors=0,total=0
for(const [a,id] of pairs){
  const code=a+'→'+id
  if(process.argv[2]&&code!==process.argv[2])continue
  const p=approach[a]||start.slice(0,3)
  let f=sim.spawn([...p,0,0],id===18?31|(1<<17):0)
  pilot.reset()
  const cap=1500+Math.ceil(pilot.bearing(f,id).distance*36)
  let i=0,best=Infinity,stale=0
  for(;i<cap;i++){
    const b=pilot.bearing(f,id)
    if(process.env.DEBUG&&i%12===0)console.log(i,b.title,fmt(feet(f)),fmt(b.point),+(b.distance.toFixed(2)))
    if(f[13]===id&&distance(feet(f),approach[id])<1.14)break
    if(b.distance<best-.125){stale=i;best=b.distance}
    if(i-stale>338)break
    const pitch=Math.atan2(b.point[1]-f[1],Math.hypot(b.point[0]-f[0],b.point[2]-f[2]))-f[4]
    const forward=Math.min(1,b.leg*2.6)
    sim.drive(0,forward,b.angle,pitch,+(b.leg>1.6&&!process.env.WALK),0)
    f=sim.frame()
  }
  if(f[13]!==id){
    const b=pilot.bearing(f,id)
    console.error(code,'stuck at',fmt(feet(f)),'heading to',b.title,fmt(b.point))
    errors++
  }
  total+=i
}
console.log('Live bearings',total,'steps',errors,'errors')
assert(total&&!errors)

