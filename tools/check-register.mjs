// Approach each piece of machinery from the walkable survey and operate
// it via the browser module. Also check the locks in every visit order.
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {simulation} from '../app/simulation.js'
import {populateStreets} from '../world/haunts.js'
import {build} from '../world/index.js'
import {Harbour} from '../app/routes.js'
import {approach} from '../world/bearings.js'
import {issue,count,circuit,station} from '../world/luggage.js'
const dies=new Set()
for(let i=0;i<count;i++){
  const {ink,symbol,bands,notch,locker}=issue(i)
  dies.add([ink,symbol,bands,notch].join('/'))
  assert(locker>0&&locker<=8)
}
assert.equal(dies.size,count)
assert.deepEqual(issue(0),{ink:'#721d1e',symbol:8,bands:2,notch:0,locker:7})
const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
const harbour=new Harbour(readFileSync('public/trails.bin').buffer)
const world=populateStreets(Object.assign(build(),{harbour}))
const sim=simulation(instance.exports,world)
let ticks=0
const lookup=id=>world.signals.find(s=>s[0]===id)
function wait(n,buttons=0,dial=0){
  for(let i=0;i<n;i++)sim.drive(0,0,0,0,i?0:buttons,i?0:dial)
  ticks+=n
  const f=sim.frame()
  assert(f.every(Number.isFinite))
  return f
}
function arrive(id,progress){
  const [,x,y,z]=lookup(id)
  const [a,b,c]=approach[id]
  const pitch=Math.atan2(y-b-1.62,Math.hypot(x-a,z-c))
  sim.spawn([a,b,c,Math.atan2(a-x,c-z),pitch],progress)
  const here=wait(12)
  assert.equal(here[13],id,'focus at '+id+' got '+here[13])
  const f=wait(19,4)
  if(f.panel.id)assert(f.pulse.safe)
  return f
}
function solve(id,bits,k=0){
  const f=arrive(id,bits)
  assert.equal(f.panel.id,id)
  if(id===15){
    for(const n of [3,-3,6]){wait(17,0,n);wait(14,4)}
  }else if(id===26){
    wait(12,0,k)
    wait(16,4)
    wait(4,4)
  }else{
    assert(wait(1,4).panel.error>0)
    const dial=id===27?9:id===1?3:12
    wait(id===27?426:42,0,dial)
    const st=wait(1,4)
    assert(st.panel.accepted>0)
  }
  const end=wait(60)
  const add=2**id+(id===26?2**(46+k):0)
  assert.equal(end[12],bits+add)
  assert.equal(end[14],id===26?46+k:id)
  assert.equal(end.panel.id,0)
  return end[12]
}
for(const id of [1,14,27,15,26])assert.equal(arrive(id,0)[14],128+id)
const first=arrive(35,0)[12]
assert.equal(first,2**35)
arrive(27,first)
for(let i=0;i<count;i++){
  const f=wait(130,0,1)
  assert(f.panel.still)
  assert.equal(f.panel.choice,(count+8-i)%count)
  const {p}=station(f[128]+circuit*f.panel.choice/count)
  assert(Math.hypot(p[0]-4.340198,p[1]-4.105124,p[2]-3.543)<.001)
}
const orders=[[1,14,27],[14,1,27],[1,27,14],[14,27,1],[27,1,14],[27,14,1]]
for(const order of orders){
  let bits=first
  for(const id of order){
    assert.equal(arrive(15,bits)[14],143)
    bits=solve(id,bits)
  }
  bits=solve(15,bits)
  for(const k of [0,1,2])solve(26,k===2?bits+13:bits,k)
}
for(const id of [0,2,3]){
  const f=arrive(id,0)
  assert.equal(f[121],id+1)
  const tuned=wait(54,0,lookup(id)[5]-f[122])
  assert.equal(tuned[12],2**id)
}
console.log(ticks,'simulation ticks, six orders, three broadcasts, three endings, no inaccessible machinery.')
