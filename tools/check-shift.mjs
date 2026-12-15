// A single continuous night shift on the real survey. No changes to
// position, health or progress after the first frame. The only information
// used to walk is the same bearing a player gets from their exchange book.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {simulation} from '../app/simulation.js'
import {Pilot,feet} from '../app/pilot.js'
import {Harbour,distance} from '../app/routes.js'
import {Usher,act,listeningHere} from '../app/encounters.js'
import {calls,has} from '../app/story.js'
import voices from '../world/voices.js'
import {populateStreets} from '../world/haunts.js'
import {build} from '../world/index.js'
import {approach} from '../world/bearings.js'

const world=build(true)
const harbour=world.harbour=new Harbour(readFileSync('public/trails.bin').buffer)
const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
const sim=simulation(instance.exports,populateStreets(world))
const guide=new Usher(harbour),pilot=new Pilot(world)
let ticks=0,f=sim.spawn()
let origin
let span=0,hits=0,reaches=0,peril=0,near=0,minimum=100,speaking=0
const heated=new Set(),stimulated=new Set()
const walking=+process.env.WALK
const listen=+process.env.LISTEN
const difficulty=process.env.LEVEL
const mode=difficulty==='severe'?act.severe:difficulty==='story'?act.gentle:0
const quiet=act.quiet|act.shelter
const route=(process.env.ROUTE??'35 14 27 1 15 0 2 3 26').split(' ').map(Number)
function tick(move=0,yaw=0,pitch=0,action=0,dial=0){
  const old=f
  const held=old.panel.id||old[121]||speaking>0&&listeningHere(old,origin)
  if(speaking>0)speaking--
  guide.tell(sim,old)
  sim.drive(0,move,yaw,pitch,action|mode|(held?quiet:0),dial)
  f=sim.frame()
  ticks++
  span+=distance(feet(old),feet(f))
  assert(f.every(Number.isFinite))
  const p=f.pulse
  if(p.health<=0)throw Error(`Operator down ${JSON.stringify(feet(f))} at ${ticks}`)
  minimum=Math.min(minimum,p.health)
  if(p.impactSerial!==old.pulse.impactSerial)hits++
  if(p.danger>.21)peril++
  for(let i=0;i<p.visitors.length;i++){
    const a=p.visitors[i]
    if(!a.awake||!a.enabled)continue
    if(a.seen||a.heard)stimulated.add(a.id)
    if(!old.pulse.visitors[i].strike&&a.strike)reaches++
    const gap=Math.hypot(a.x-f[0],a.z-f[2],a.y-f[16])
    if(gap<.545&&!a.down)near++
    if(gap<2.94&&!a.down)heated.add(a.id)
  }
}
function wait(n){while(n-->0)tick()}
function operate(id){
  wait(16)
  const [,x,y,z,,freq]=world.signals.find(s=>s[0]===id)
  const dx=x-f[0],dz=z-f[2]
  const pitch=Math.atan2(y-f[1],Math.hypot(dx,dz))
  tick(0,Math.atan2(-dx,-dz)-f[3],pitch-f[4])
  assert.equal(f[13],id,'Off bearing '+id+' at '+feet(f).join(','))
  const press=()=>tick(0,0,0,4)
  const turn=n=>tick(0,0,0,0,n)
  press()
  if(freq){
    assert.equal(f[121],id+1)
    turn(freq-f[122]);wait(48)
  }else if(f.panel.id){
    assert.equal(f.panel.id,id)
    wait(43)
    if(id===15){
      for(const n of [3,-3,6]){turn(n);wait(18);press();wait(12)}
    }else if(id===26){
      turn(2);wait(41);press();wait(21);press()
    }else{
      turn(id===14?12:id===27?9:3)
      wait(id===27?417:26)
      press()
    }
    wait(51)
  }
  assert.equal(f[14],id===26?48:id)
  assert(has(f[12],id))
  assert.equal(f.panel.id,0)
  origin=f.slice(0,3)
  speaking=Math.ceil(60*(voices[calls[f[14]]].duration+.35))
  if(listen||id===26)wait(speaking)
}
for(const id of route){
  pilot.reset()
  const start=ticks,before=span,alarmed=stimulated.size,damage=hits,swings=reaches
  const max=2700+Math.ceil(pilot.bearing(f,id).distance*39)
  for(let k=0;;k++){
    if(f[13]===id&&distance(feet(f),approach[id])<1.14)break
    const {point,leg,angle}=pilot.bearing(f,id)
    if(k>max)throw Error(`Stuck at ${feet(f)} on the way to ${id} heading ${point}`)
    const pitch=Math.atan2(point[1]-f[1],Math.hypot(point[0]-f[0],point[2]-f[2]))
    tick(Math.min(1,leg*2.6),angle,pitch-f[4],+(!walking&&leg>1.61))
  }
  operate(id)
  console.log(id,'travel',Math.round(span-before)+'m',Math.round((ticks-start)/60)+'s',
    'alerted',stimulated.size-alarmed,'attacks',reaches-swings,'wounds',hits-damage,'hp',f.pulse.health.toFixed(1))
}
if(route.includes(26))assert(has(f[12],48))
if(!mode&&!process.env.ROUTE){
  assert(near<20&&stimulated.size>11&&heated.size>3&&reaches>=3)
  if(walking&&listen)assert(hits>=1)
}
console.log({ticks,metres:Math.round(span),minimum,hits,reaches,near,close:heated.size,
  aware:stimulated.size,dangerSeconds:Math.round(peril/60)})
