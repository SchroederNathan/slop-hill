// A cold first visit to a street, three sharp turns and three close
// encounters. Deliberately cut between districts to stress first use.
// Time the start handler separately. Count every gameplay interval
// without warming up the route. INTERVALS=1 also logs the raw series.
import {driver,launchRenderer} from './render-driver.mjs'
import assert from 'node:assert/strict'

const width=Number(process.env.W||2560),height=Number(process.env.H||1440)
const browser=await launchRenderer()
try{
  const errors=[]
  const page=await browser.newPage({viewport:{width,height}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  if(process.env.BUNDLE)await page.route('**/app/main.js*',route=>route.fulfill({
    path:process.env.BUNDLE,contentType:'text/javascript',
  }))
  await page.addInitScript(()=>localStorage.setItem('the-bell-below/settings',
    JSON.stringify({difficulty:'story',quality:'native',targetFps:'off'})))
  await page.goto(process.env.BASE||'http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:60000})
  const setup=await page.evaluate(()=>{
    const {journey:j,view:v}=lab
    // The Begin handler can block before the first animation callback,
    // particularly while opening the audio device. Exclude automation
    // latency between the click and the first requestAnimationFrame.
    const enter=document.getElementById('enter')
    let start
    enter.addEventListener('click',()=>{start=performance.now()},{capture:true,once:true})
    enter.addEventListener('click',()=>{window.entryMs=performance.now()-start},{once:true})
    window.advance=j.update.bind(j)
    j.update=()=>{}
    return [v.width,v.height,j.settings.quality,j.settings.targetFps,j.display.loadedTextures]
  })
  assert.deepEqual(setup,[width,height,'native','off','full'])
  console.log('Render',setup,driver,browser.version())
  await page.click('#enter')
  const result=await page.evaluate(trace=>{
    const {journey:j,sim,world,view:v}=lab
    const gl=v.r.getContext()
    const route=[
      ['Street',[4.18,0,85.9,.06337,-.062],14],
      ['Market',[-1.82,0,31.8,-.059,-.117],3.8],
      ['Pines',[-109,4.51,90.4,.03,.07],3.8],
      ['Diner',[11.93,.152,21.84,-.87,-.038],3.8],
    ]
    for(const id of [6,17,5]){
      const {kind,here:[x,y,z],yaw,requires}=world.haunts[id-1]
      route.push([kind,[x+2.91*Math.sin(yaw),y,z+2.91*Math.cos(yaw),yaw,-.12],2.5,requires])
    }
    let bytes=0,peak=0,links=0,calls=0
    const allocate=gl.bufferData.bind(gl),link=gl.linkProgram.bind(gl)
    gl.bufferData=(...args)=>{
      calls++
      bytes+=args[1].byteLength??args[1]
      const start=performance.now()
      allocate(...args)
      peak=Math.max(peak,performance.now()-start)
    }
    gl.linkProgram=program=>{links++;link(program)}
    const next=()=>new Promise(requestAnimationFrame)
    const round=n=>Math.round(n*10)/10
    function report(dt,bytes,peak){
      const elapsed=dt.reduce((a,b)=>a+b,0)
      const times=dt.slice().sort((a,b)=>a-b)
      const q=p=>round(times[Math.floor(p*dt.length)])
      return {frames:times.length,fps:round(1000*times.length/elapsed),p95:q(.95),p99:q(.99),
        max:round(times.at(-1)),over50:dt.filter(t=>t>50.5).length,over100:dt.filter(t=>t>100.5).length,
        uploadedMiB:round(bytes/1048576),longestUploadMs:round(peak)}
    }
    async function run(){
      const stats={},all=[]
      let total=0,worst=0,then=await next()
      j.prev=then
      for(const [name,pose,duration,flags] of route){
        j.input.clear()
        j.t=6.2
        j.frame=sim.spawn(pose,flags)
        j.survival.reset(true)
        j.hud.reset()
        j.call=null
        j.accum=0
        v.options.rain=.73
        v.temporal.index=v.temporal.stable=0
        const start=j.t,street=name==='Street',samples=[]
        if(street){j.input.keys.add('KeyW');j.input.keys.add('ShiftLeft')}
        let torch=false,swing=false
        bytes=peak=0
        while(j.t-start<duration){
          const stamp=await next(),t=j.t-start,ms=stamp-then
          if(!torch&&t>=(street?1.53:.16)){j.input.pulse('torch');torch=true}
          if(!swing&&t>=(street?11.5:.46)){j.input.pulse('swing');swing=true}
          if(!street&&duration>3){
            j.input.turn+=.93*ms/1000*Math.PI*2
            j.input.tilt+=Math.sin(t*3.3)*ms/1000*.63
          }
          if(!street&&t>.91)j.input.keys.add('KeyK')
          window.advance(stamp)
          samples.push(ms)
          then=stamp
          if(samples.length>duration*500||j.mode!=='play')throw Error('Arrivals stopped advancing')
        }
        stats[name]=report(samples,bytes,peak)
        all.push(...samples)
        total+=bytes
        worst=Math.max(worst,peak)
      }
      return {stats,total:report(all,total,worst),links,gl:gl.getError(),width:v.width,height:v.height,
        entry:{startMs:round(window.entryMs),bufferDataCalls:calls},intervals:trace?all.map(round):null}
    }
    return run()
  },process.env.INTERVALS==='1')
  assert(Number.isFinite(result.entry.startMs))
  console.log('Entry',JSON.stringify(result.entry))
  for(const [name,data] of Object.entries(result.stats))console.log(name,JSON.stringify(data))
  console.log('Total',JSON.stringify(result.total))
  if(result.intervals){
    assert.equal(result.intervals.length,result.total.frames)
    console.log('Intervals',JSON.stringify(result.intervals))
  }
  assert.equal(Object.keys(result.stats).length,7)
  assert.deepEqual([result.width,result.height,result.links,result.gl],[width,height,0,0])
  assert.deepEqual(errors,[])
}finally{await browser.close()}
