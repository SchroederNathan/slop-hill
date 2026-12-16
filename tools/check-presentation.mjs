import {launchRenderer} from './render-driver.mjs'
import {strict as assert} from 'node:assert'
import {Presentation} from '../app/presentation.js'

// Cuts, fixed cameras, collision and pause must never reuse stale motion.
const pose=new Presentation()
const frame=x=>Object.assign(new Float64Array(140),{0:x,panel:{id:0},pulse:{health:100}})
const input={turn:0,tilt:0,keyTurn:()=>0,keyTilt:()=>0}
const a=frame(0),b=frame(.04),wall=frame(.04),spawn=frame(45)
pose.update(a,b,1,.5,input,true)
assert.equal(pose.pose(b)[0],.06)
assert.equal(b[0],.04)
assert.equal(pose.pose(spawn),spawn)
pose.update(b,wall,1,.5,input,true)
assert.equal(pose.pose(wall)[0],.04)
pose.update(wall,spawn,1,.5,input,true)
assert.equal(pose.pose(spawn)[0],45)
for(const block of ['cut',121,126,133,'death','panel']){
  const other=frame(.04)
  if(block==='death')other.pulse.health=0
  if(block==='panel')other.panel.id=3
  if(typeof block==='number')other[block]=1
  pose.update(a,b,1,.75,input,true)
  pose.update(b,other,1,.25,input,block!=='cut')
  assert.equal(pose.pose(other),other)
}
pose.update(a,b,1,.5,input,true)
pose.reset()
pose.update(b,b,0,.75,input,true)
assert.equal(pose.pose(b)[0],.04)

// Round browser timestamps to 100 microseconds. Exercise real input,
// Exact, the first-person rig and the camera on each display schedule.
// DRAW=1 also submits every frame to the GPU.
const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width:976,height:549}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
  if(process.env.BUNDLE)await page.route('**/app/main.js*',route=>route.fulfill({path:process.env.BUNDLE,contentType:'text/javascript'}))
  await page.goto(process.env.BASE||'http://127.0.0.1:5174/')
  await page.waitForFunction(()=>document.documentElement.dataset.ready&&window.lab,null,{timeout:60000})
  await page.click('#enter')
  await page.waitForFunction(()=>document.documentElement.dataset.mode==='play')
  await page.evaluate(async()=>{
    const {journey:j}=lab
    j.update=()=>{}
    j.settings.sway=false
    j.settings.sensitivity=100
    j.settings.targetFps='off'
    j.apply()
    await j.audio.ready
  })
  for(const fps of [60,75,90,120,144,50,40,30]){
    const stats=await page.evaluate(({fps,realdraw})=>{
      const {journey:j,sim,view:v}=lab
      j.input.clear()
      j.t=6.2
      j.frame=sim.spawn([4.18,0,85.9,.06337,-.062])
      j.survival.reset(true)
      j.hud.reset()
      j.accum=0
      j.call=null
      const samples=[]
      const render=v.render
      if(!realdraw)v.render=()=>{}
      j.input.keys.add('KeyW')
      for(let i=0;i<36;i++){j.t+=1/60;j.tick(1/60)}
      let lastZ=v.camera.position.z,lastYaw=v.camera.rotation.y
      const begin=j.frame[17]
      let maxDrift=0,maxSteps=0,last=j.frame[17]
      for(let i=0;i<fps*2;i++){
        const time=k=>Math.round(k*10000/fps)*.0001
        const dt=time(i+1)-time(i)
        j.input.drag(dt*44,0,false)
        j.t+=dt;j.tick(dt)
        maxSteps=Math.max(maxSteps,Math.round((j.frame[17]-last)*60))
        last=j.frame[17]
        const distance=lastZ-v.camera.position.z
        const turn=lastYaw-v.camera.rotation.y
        maxDrift=Math.max(maxDrift,Math.abs(v.camera.position.z-j.frame[2]))
        samples.push({distance,turn,dt})
        lastZ=v.camera.position.z;lastYaw=v.camera.rotation.y
      }
      v.render=render
      const round=n=>+n.toFixed(4)
      const metric=name=>{
        const list=samples.map(x=>x[name]/x.dt)
        const avg=list.reduce((a,b)=>a+b)/list.length
        const rms=Math.sqrt(list.map(x=>(x-avg)**2).reduce((a,b)=>a+b)/list.length)/avg
        return {stuck:list.filter(x=>Math.abs(x)<1e-6).length,rms:round(rms),max:round(Math.max(...list)),min:round(Math.min(...list))}
      }
      return {fps,n:samples.length,maxSteps,seconds:round(j.frame[17]-begin),distance:metric('distance'),turn:metric('turn'),maxDrift:round(maxDrift),end:[j.frame[0],j.frame[2],j.frame[3],j.input.turn].map(round),gl:v.r.getContext().getError()}
    },{fps,realdraw:!!process.env.DRAW})
    console.log(JSON.stringify(stats))
    assert.equal(stats.gl,0)
    assert.equal(stats.seconds,2)
    assert.equal(stats.maxSteps,Math.ceil(60/fps))
    assert.equal(stats.distance.stuck,0)
    assert.equal(stats.turn.stuck,0)
    assert(stats.distance.rms<.01&&stats.turn.rms<.01)
    assert(stats.maxDrift<.05)
    assert(Math.abs(stats.end[2]-(.06337-88*.00226))<.0001)
    assert.equal(stats.end[3],0)
  }
  const turns=await page.evaluate(()=>{
    const {journey:j,view:v,sim}=lab
    j.frame=sim.spawn([4.18,0,85.9,0,0])
    j.input.clear()
    j.survival.reset(true)
    j.accum=0
    const angles=[]
    const half=()=>{
      j.t+=1/120
      j.tick(1/120)
      angles.push([v.camera.rotation.y,j.frame[3],j.input.turn].map(n=>+n.toFixed(5)||0))
    }
    j.input.drag(-100,0,false)
    half()
    half()
    j.input.keys.add('ArrowLeft')
    half()
    half()
    j.input.keys.clear()
    half()
    half()
    return angles
  })
  assert.deepEqual(turns,[[.226,0,.226],[.226,.226,0],[.226,.226,0],[.226,.262,0],[.244,.262,0],[.262,.262,0]])
  assert.deepEqual(errors,[])
}finally{await browser.close()}
