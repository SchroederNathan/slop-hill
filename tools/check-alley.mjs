// Go through the same WebAssembly ABI, route finder and floor survey as play.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {simulation} from '../app/simulation.js'
import {act,Usher} from '../app/encounters.js'
import {build} from '../world/index.js'
import {Harbour} from '../app/routes.js'
import {approach} from '../world/bearings.js'

const {instance}=await WebAssembly.instantiate(readFileSync('public/runtime/the-bell-below.wasm'))
const world=build()
const map=new Harbour(readFileSync('public/trails.bin').buffer)
const guide=new Usher(map)
let ticks=0
const kit=[-1.82,0,31.8,0,0]
function stage(actors,location=kit,progress=0,life={},shelters=[]){
  const sim=simulation(instance.exports,world,actors,shelters)
  guide.reset()
  let f=sim.spawn(location,progress,[0,0,0,0],life)
  const step=(buttons=0,right=0,forward=0,turn=0,tilt=0)=>{
    guide.tell(sim,f)
    sim.drive(right,forward,turn,tilt,buttons,0)
    f=sim.frame()
    ticks++
    assert(f.every(Number.isFinite))
    assert.equal(f.pulse.visitors.length,actors.length)
    return f.pulse
  }
  return {step,sim,get frame(){return f}}
}
{
  const st=stage([{kind:'Clerk',here:[-1.82,0,30.62]},{kind:'Toller',here:[-1.817,0,24.2],requires:8}])
  const events=[]
  for(let i=0;i<130;i++){
    const p=st.step(i%65===0?act.swing|act.hold:i%65<32?act.hold:0)
    assert(p.visitors[0].enabled&&!p.visitors[1].enabled)
    if(p.contactSerial>events.length){
      assert.equal(p.target,1)
      events.push(p.contact)
    }
  }
  assert.deepEqual(events,['contact','down'])
  assert(st.frame.pulse.visitors[0].sleep>1300)
  console.log('Street',events,st.frame.pulse.health,st.frame.pulse.energy)
}
{
  const st=stage([{kind:'Creel',here:[-1.82,0,29.05]}],[...kit.slice(0,4),-.328])
  let p=st.step(8)
  for(let i=0;i<105;i++)p=st.step()
  assert(p.visitors[0].still>.99&&p.visitors[0].seen)
  p=st.step(8)
  let strike=0
  for(let i=0;i<370&&p.impactSerial===0;i++){
    p=st.step(strike>.532?act.guard:0)
    strike=p.visitors[0].strike
  }
  console.log('Timed brace',strike,p.impactType,p.health,p.visitors[0].notice)
  assert.equal(p.impactType,1)
  assert(p.health===100&&p.visitors[0].stun>0)
}
{
  const st=stage([{kind:'Clerk',here:[-1.82,0,30.18]}],kit,0,{health:18,grace:209})
  for(let i=0;i<201;i++)assert.equal(st.step().health,18)
  for(let i=0;i<420;i++)st.step()
  assert(st.frame.pulse.death>0)
  const safe=stage([],kit,0,{health:47},[{point:kit.slice(0,3),radius:2}])
  for(let i=0;i<370;i++)safe.step()
  assert.equal(safe.frame.pulse.health,100)
  assert(safe.frame.pulse.safe)
}
// Walk straight at each of the three silhouettes. Wait for a visible wind-up,
// then change course. A committed animation must never follow a sidestep.
for(const kind of ['Clerk','Creel','Toller']){
  for(const reaction of ['continue','halt','step']){
    const st=stage([{kind,here:[-1.82,0,20.94]}])
    let begun=-1,marked=false,range
    for(let i=0;i<281;i++){
      const react=begun>=0&&i>begun+9
      const p=st.step(0,+(react&&reaction==='step'),+(!react||reaction==='continue'))
      const a=p.visitors[0]
      if(a.strike&&begun<0){
        begun=i
        range=Math.hypot(st.frame[0]-a.x,st.frame[2]-a.z)
        assert(range>3.3&&a.seen)
      }
      if(a.strike>.67){marked=true;break}
    }
    assert(marked)
    assert.equal(st.frame.pulse.impactType,reaction==='continue'?3:0)
    console.log(kind,reaction,range.toFixed(2),'metres at the tell, health',st.frame.pulse.health)
  }
}
const paths=[
  [[6,0,20.6],approach[0]],
  [[32,0,-1.6],approach[1]],
  [[-6,0,25.5],[1,0,19.52]]
]
for(const [a,b] of paths){
  const from=map.nearest(a).p,to=map.nearest(b).p
  const hide=map.nearest([from[0],from[1],from[2]+12])?.p??kit.slice(0,3)
  const st=stage([{kind:'Clerk',here:from,end:to}], [...hide,0,0])
  const route=map.path(from,to)
  let best=1e3,used=0,last
  for(let i=0;i<5400;i++){
    const [agent]=st.step(act.shelter).visitors
    const d=Math.hypot(agent.x-to[0],agent.y-to[1],agent.z-to[2])
    if(agent.route>0)used++
    if(d<best)best=d
    last=agent
    if(d<.485)break
  }
  console.log('Patrol',from,'→',to,'waypoints',route.length,'steered',used,'remaining',best)
  if(best>.485)console.log(last)
  assert(best<.485)
}
console.log(ticks,'ticks')
