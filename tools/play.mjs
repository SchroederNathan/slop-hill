// Complete a shift in Chromium at the normal wall clock rate. Observe
// progress for steering. Every change to the game comes from user input.
import {chromium} from 'playwright'
import {build} from 'vite'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {approach} from '../world/bearings.js'
import {has,intercepts} from '../app/story.js'

const folder='.work/rehearsal'
const bundle=process.env.BUNDLE
const dev=process.env.LIVE_DEV||bundle
const shots=process.env.SHOTS
const quality=process.env.QUALITY
const viewport={width:Number(process.env.W||1280),height:Number(process.env.H||720)}
if(!dev){
  // A separate output keeps a run alive through edits and HMR. Never
  // deploy this instrumented build. The public build has no lab object.
  await build({define:{'import.meta.env.DEV':'true'},build:{outDir:folder,emptyOutDir:true},logLevel:'error'})
}
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
mkdirSync('.work/shots',{recursive:true})
const start=Date.now()
try{
  const page=await browser.newPage({viewport})
  if(quality)await page.addInitScript(quality=>{
    const key='the-bell-below/settings'
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({quality,targetFps:'off'}))
  },quality)
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1608))})
  const shot=name=>shots&&page.screenshot({path:'.work/shots/live'+name+'.png'})
  const key=name=>page.keyboard.press(name)
  const when=(predicate,arg,timeout=17000)=>page.waitForFunction(predicate,arg,{timeout})
  // Use the same local assets and simulation for both revisions.
  if(bundle)await page.route('**/app/main.js*',r=>r.fulfill({path:bundle,contentType:'text/javascript'}))
  if(!dev)await page.route('http://localhost/**',r=>{
    const {pathname}=new URL(r.request().url())
    return r.fulfill({path:folder+(pathname==='/'?'/index.html':pathname)})
  })
  await page.goto(dev?'http://127.0.0.1:5174/':'http://localhost/')
  await when(()=>document.documentElement.dataset.ready&&window.lab,null,56000)
  // Time consecutive gameplay frames across the entire shift, including
  // conversations, close-ups and the return. Keep menu time separate.
  if(quality){
    const setup=await page.evaluate(()=>{
      const {journey:j,view:v}=lab
      const {width,height}=v,gl=v.r.getContext()
      const gaps=[],intervals=[]
      let last,links=0,resizes=0
      const link=gl.linkProgram.bind(gl)
      gl.linkProgram=program=>{links++;link(program)}
      const sample=now=>{
        if(j.mode==='play'){
          if(last!==undefined){
            const dt=now-last
            intervals.push(dt)
            if(dt>50.5)gaps.push({frame:intervals.length,ms:+dt.toFixed(1),event:j.frame[14],panel:j.frame.panel.id})
          }
          if(v.width!==width||v.height!==height)resizes++
          last=now
        }else last=undefined
        requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
      window.shiftReport=trace=>{
        const sorted=intervals.toSorted((a,b)=>a-b)
        const frames=sorted.length,total=intervals.reduce((a,b)=>a+b,0)
        const q=p=>+sorted[Math.floor((frames-1)*p)].toFixed(1)
        return {frames,wallMs:Math.round(total),fps:+(1000*frames/total).toFixed(2),
          p95:q(.95),p99:q(.99),max:q(1),over50:gaps.length,over100:gaps.filter(g=>g.ms>100.5).length,
          resizes,links,gl:gl.getError(),gaps,intervals:trace?intervals.map(t=>+t.toFixed(1)):null}
      }
      return {width,height,quality:j.settings.quality,adaptive:j.settings.targetFps,textures:j.display.loadedTextures}
    })
    console.log('Render',JSON.stringify(setup),browser.version())
    assert.equal(setup.quality,quality)
    assert.equal(setup.adaptive,'off')
    if(quality==='native')assert.deepEqual(setup,{...viewport,quality,adaptive:'off',textures:'full'})
  }
  await page.click('#enter')
  const locked=()=>when(()=>document.pointerLockElement&&!document.hidden)
  await locked()
  await shot('First')
  const measure=()=>page.evaluate(()=>{
    const j=lab.journey,f=j.frame
    return {id:f[13],event:f[14],seconds:+f[17].toFixed(1),progress:f[12],hp:+f.pulse.health.toFixed(1),
      hits:f.pulse.impactSerial,losses:j.save.losses,mode:j.mode,at:[f[0],f[16],f[2]].map(v=>+v.toFixed(2)),
      inputs:document.pointerLockElement?.id,freq:f[121]&&f[122],panel:f.panel.id&&f.panel.choice}
  })
  await page.evaluate(()=>{
    const j=window.lab.journey
    const guide=new j.hud.pilot.constructor(j.world)
    const keys=new Set()
    const hold=(code,down)=>{
      if(keys.has(code)===down)return
      if(down)keys.add(code)
      else keys.delete(code)
      window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}))
    }
    const turn=(horizontal,vertical)=>document.dispatchEvent(new MouseEvent('mousemove',{
      movementX:Math.round(-horizontal/.00226),movementY:Math.round(-vertical/.00226)
    }))
    const next=()=>new Promise(requestAnimationFrame)
    window.advance=async({id,p,run})=>{
      const [,x,y,z,,frequency]=j.world.signals.find(a=>a[0]===id)
      const pointAt=(f,p)=>{
        const a=Math.atan2(f[0]-p[0],f[2]-p[2])-f[3]
        const pitch=Math.atan2(p[1]-f[1],Math.hypot(p[0]-f[0],p[2]-f[2]))
        turn(Math.atan2(Math.sin(a),Math.cos(a)),pitch-f[4])
      }
      const begin=j.t,first=guide.bearing(j.frame,id).distance
      let last=0,previous=begin,frames=0,distance=0,minHP=100,stuck=false
      let best=Infinity,at=j.frame
      const alert=new Set(),swings=new Set()
      try{
        while(true){
          await next()
          const f=j.frame
          if(f===at)continue
          distance+=Math.hypot(f[0]-at[0],f[16]-at[16],f[2]-at[2])
          frames++
          at=f
          minHP=Math.min(minHP,f.pulse.health)
          for(const a of f.pulse.visitors){
            if(a.seen||a.heard)alert.add(a.id)
            if(a.strike>0)swings.add(a.id)
          }
          const d=Math.hypot(f[0]-p[0],f[2]-p[2],f[16]-p[1])
          if(d<1.146&&f[13]===id||d<.238)break
          const g=guide.bearing(f,id)
          if(g.distance<best-.55){
            best=g.distance
            previous=j.t
          }
          if(j.t-previous>8||j.t-begin>48+first*.775||!document.pointerLockElement||j.mode!=='play'){
            return {stuck:true,previous,first,best,g,elapsed:j.t-begin,facing:f[3]}
          }
          pointAt(f,g.point)
          hold('KeyW',true)
          hold('ShiftLeft',run&&g.leg>1.61)
        }
      }finally{
        hold('KeyW',false)
        hold('ShiftLeft',false)
      }
      const stop=j.t
      while(j.t-stop<.32||j.frame[13]!==id){
        if(j.t-stop>2.2)return {stuck:true,test:'focus',found:j.frame[13],id}
        pointAt(j.frame,[x,y,z])
        await next()
      }
      return {id,metres:Math.round(distance),seconds:Math.round(j.t-begin),fps:+(frames/(stop-begin)).toFixed(1),
        minHP:+minHP.toFixed(1),alerted:alert.size,attackers:swings.size,frequency}
    }
  })
  const move=async id=>{
    await locked()
    const record=await page.evaluate(data=>window.advance(data),{id,p:approach[id],run:!process.env.WALK})
    console.log('Walking',record)
    if(record.stuck)throw Error('Route incomplete at '+id)
    await shot('Stop'+id)
    await key('e')
    return record.frequency
  }
  const choice=n=>when(n=>lab.journey.frame.panel.choice===n&&lab.journey.frame.panel.still,n)
  const operate=async(id,frequency)=>{
    if(intercepts.includes(id)){
      await when(k=>lab.frame[121]===k,id+1)
      const count=await page.evaluate(()=>lab.frame[122])
      const delta=frequency-count
      await page.evaluate(delta=>{
        for(let i=0;i<Math.abs(delta);i++)
          window.dispatchEvent(new WheelEvent('wheel',{deltaY:-Math.sign(delta)}))
      },delta)
      await when(hz=>lab.frame[122]===hz,frequency)
    }else if(id!==35){
      await when(id=>lab.journey.frame.panel.id===id&&lab.journey.frame.panel.age>.48,id)
      if(id===15){
        for(const [i,n] of [4,1,7].entries()){
          await key(String(n));await choice(n-1);await key('e')
          await when(k=>lab.journey.frame.panel.attached===k,i+1)
        }
      }else{
        if(id===1)await key('4')
        else for(let k=0;k<({14:12,27:9,26:2})[id];k++)await key('d')
        await choice(({1:3,14:12,27:0,26:2})[id])
        await shot('Solution'+id)
        await key('e')
        if(id===26){
          await when(()=>lab.journey.frame.panel.latch)
          await key('e')
        }
      }
    }
    await when(target=>lab.frame[14]===target,id===26?48:id)
    const f=await measure()
    console.log('Received',f)
    assert(has(f.progress,id))
    if(id===26)return
    await when(()=>!document.querySelector('#captions').hidden)
    await shot('Speech'+id)
    if(process.env.LISTEN)await when(()=>!lab.journey.call,null,45000)
  }
  try{
    for(const id of [35,14,27,1,15,0,2,3,26]){
      await operate(id,await move(id))
    }
    await page.waitForSelector('#ending',{timeout:42000})
    if(quality){
      const {gaps,intervals,...stats}=await page.evaluate(trace=>window.shiftReport(trace),process.env.INTERVALS==='1')
      console.log('Shift',JSON.stringify(stats))
      console.log('Gaps',JSON.stringify(gaps))
      if(intervals)console.log('Intervals',JSON.stringify(intervals))
      assert(stats.frames>0&&stats.gl===0&&stats.resizes===0)
    }
    await shot('Saved')
    await page.click('#ending [data-resume]')
    await locked()
    const f=await measure()
    for(const id of [35,14,27,1,15,0,2,3,26,48])assert(has(f.progress,id))
    assert.equal(f.losses,0)
    await page.keyboard.down('q')
    await when(()=>lab.journey.save.elapsed>1.2&&lab.journey.frame.pulse.inspect>.94)
    await shot('Home')
    await page.keyboard.up('q')
    await key('Escape')
    await page.waitForSelector('#pause-menu')
    await page.click('#quit')
    await page.reload()
    await page.click('#enter')
    const loaded=await measure()
    assert.equal(loaded.progress,f.progress)
    assert.equal(loaded.mode,'play')
    assert.deepEqual(errors,[])
    console.log('Completed the full shift, stayed to explore and resumed in Chromium. Elapsed',Math.round((Date.now()-start)/1000),'seconds.')
  }catch(e){
    console.log('Last frame',await measure(),errors)
    await shot('Blocked')
    throw e
  }
}finally{await browser.close()}
