import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Harbour} from '../app/routes.js'
import {build} from '../world/index.js'
import {simulation} from '../app/simulation.js'
import {wallZ} from '../world/channel.js'
import {deck,spur} from '../world/suspension.js'
import {westPath} from '../world/wharf.js'

const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
const sim=simulation(instance.exports,build(true))
const half=Math.PI*.5
const level=x=>deck-.382*(1-((x+118.537)/12.618)**2)
let crossed=0,leaps=0,delta=0
for(const speed of [0,1])for(const dir of [-1,1])for(const off of [-.884,0,.903]){
  const out=dir<0
  sim.spawn([out?westPath:spur,out?.13:deck,wallZ+off,-dir*half,0])
  let arrived=false
  for(let k=0;k<1130;k++){
    sim.drive(0,1,0,0,speed,0)
    const v=sim.frame()
    if(v[0]<-106.04&&v[0]>-131.02){
      assert(v[10],String(v.slice(0,17)))
      delta=Math.max(delta,Math.abs(v[16]-level(v[0])))
    }
    if(out?v[0]<spur:v[0]>westPath){
      assert(Math.abs(v[16]-(out?deck:.13))<.03)
      arrived=true
      break
    }
  }
  assert(arrived,'Blocked bridge '+[speed,dir,off,sim.frame().slice(0,4)])
  crossed++
}
assert(delta<.042,'Walking surface diverged '+delta)
for(const side of [-1,1])for(let x=-130.161;x< -106.7;x+=1.04){
  sim.spawn([x,level(x),wallZ,side>0?Math.PI:0,0])
  for(let i=0;i<85;i++){
    sim.drive(0,1,0,0,i===6?3:1,0)
    const f=sim.frame()
    assert(Math.abs(f[2]-wallZ)<1.357&&f[16]>2.1)
  }
  leaps++
}
const harbour=new Harbour(readFileSync('public/trails.bin').buffer)
const path=harbour.path([westPath,.13,-80],[spur,deck,-134])
assert(path&&path.at(-1).distance<.04)
assert(path.some(({p:[x,,z]})=>Math.abs(x+98)<4&&Math.abs(z-wallZ)<3.7))
assert(path.some(({p:[x,,z]})=>Math.abs(x-spur)<3.25&&Math.abs(z-wallZ)<3.9))
console.log({crossed,leaps,delta,route:path.length})
