// Compare the complete player loop at the call box, on a flooded street,
// and in arm's reach of each body. Timed frames include sound and fixed ticks.
import {driver,launchRenderer} from './render-driver.mjs'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
mkdirSync('.work/shots',{recursive:true})
const errors=[]
const touch=!!process.env.TOUCH
const width=+(process.env.W||1440),height=+(process.env.H||810)
const shots=process.env.SHOTS
const preset=process.env.QUALITY||(touch?'eco':'high')
const traverse=process.argv.slice(2).includes('Traverse')
const length=+(process.env.N||(traverse?840:126))
// With BATCH set, drain the GPU only on batch boundaries. This measures
// throughput above the refresh limit. Use the default mode for frame pacing.
const batch=+(process.env.BATCH||0)
const realtime=!!process.env.REALTIME
if(realtime)assert(traverse&&process.argv.length===3&&!batch,'REALTIME requires Traverse without BATCH')
assert(Number.isInteger(batch)&&batch>=0&&Number.isInteger(length)&&length>0)
const capture=process.env.CANVAS
const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch&&driver!=='firefox'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,253))})
  // A local reference bundle can be built from an earlier revision with
  // the same developer hooks. Never load the profiling hooks in production.
  if(process.env.BUNDLE)await page.route('**/app/main.js*',route=>route.fulfill({
    path:process.env.BUNDLE,contentType:'text/javascript',
  }))
  await page.goto((process.env.BASE||'http://127.0.0.1:5174/')+(preset==='eco'?'?quality=performance':''))
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:60000})
  // Optional guard against first-use shader compilation during play.
  if(process.env.CHECK_WARMUP)await page.evaluate(()=>{
    const gl=lab.view.r.getContext(),link=gl.linkProgram.bind(gl)
    window.newLinks=0
    gl.linkProgram=program=>{window.newLinks++;link(program)}
  })
  await page.click('#enter')
  const setup=await page.evaluate(async preset=>{
    const {journey:j,view:v}=lab
    window.advance=j.update.bind(j)
    j.update=()=>{}
    // Fixed-tick captures bypass the real-time update that advances the
    // entry fade. Start with an unobscured frame, even on a slow click.
    if(j.entryFade){
      j.entryFade.cancel()
      j.entryFade=null
      v.temporal.u.titleShade.value=0
    }
    await j.audio.ready
    j.display.select(preset)
    j.settings.difficulty='story'
    j.settings.targetFps='off'
    j.apply()
    j.resize()
    if(j.display.loadedTextures!==j.settings.textures)throw Error('Profile requires a texture reload')
    return [v.width,v.height,preset,j.display.loadedTextures,v.r.getContext().getParameter(v.r.getContext().MAX_TEXTURE_IMAGE_UNITS)]
  },preset)
  console.log('Render',setup,batch?'batch size '+batch:realtime?'real time':'presented',driver,browser.version())
  const cases=[
    ['Square',0,0,0,false,0],
    ['Clerk',6,3.45,0,true,.92],
    ['Toller',17,2.84,.126,true,.05],
    ['Creel',5,2.88,-.386,true,.32],
    ['Pier',0,0,0,false,.78,[-1.82,0,31.8,-.059,.016]],
    ['Walk',0,0,0,true,.63,[-1.82,0,31.8,-.059,-.117]],
    ['Pines',0,0,0,true,.5,[-109,4.51,90.4,.03,.07]],
    ['Fire',0,0,0,false,0,[-4.225,0,26.227,0,-.069]],
    ['Diner',0,0,0,true,.6,[11.93,.152,21.84,-.87,-.038]],
    ['Coast',0,0,0,false,.43,[-134.25,2.59,-158,3,-.017]],
    ['Jetty',0,0,0,false,.32,[-2.78,.12,-101,.51,-.157]],
  ]
  // A continuous sprint from the square to the market, including the
  // first torch and encounters, rain cover and several cascade changes.
  if(traverse)cases.push(['Traverse',0,0,0,false,.73,[4.18,0,85.9,.06337,-.062]])
  for(const [name,...scene] of cases){
    if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue
    const {stats,png}=await page.evaluate(async ({name,scene,length,batch,capture,realtime})=>{
      const [id,d,pitch,torch,weather,pose]=scene
      const {journey:j,world:w,sim,view:v}=lab
      const h=w.haunts[id-1]
      const spawn=id?[h.here[0]+d*Math.sin(h.yaw),h.here[1],h.here[2]+d*Math.cos(h.yaw),h.yaw,pitch]:pose
      j.input.clear()
      j.t=6.2
      j.frame=sim.spawn(spawn,h?.requires)
      j.survival.reset(true)
      j.hud.reset()
      j.call=null
      if(torch)j.input.pulse('torch')
      v.options.rain=weather
      v.temporal.stable=v.temporal.index=0
      const gl=v.r.getContext(),pixel=new Uint8Array(4)
      const drain=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      j.accum=0
      const timings=[],costs=[],draws=[],counts=[]
      const next=()=>new Promise(requestAnimationFrame)
      const levels=new Set()
      let then=await next(),start=0,travel=0,cascades=0
      const previous=v.lastSun.clone()
      const size=[v.width,v.height]
      let startTime=0,tick=-31,torchOn=false,swung=false
      for(let k=-31;tick<length;k++){
        const stamp=batch&&k>=0?0:await next(),dt=1/60
        if(batch&&k===0){drain();start=performance.now()}
        const at=performance.now()
        if(name==='Walk'&&k===0)j.input.keys.add('KeyW')
        if(name==='Traverse'){
          if(k===0){j.input.keys.add('KeyW');j.input.keys.add('ShiftLeft')}
          if(!torchOn&&tick>=92){j.input.pulse('torch');torchOn=true}
          if(!swung&&tick>=690){j.input.pulse('swing');swung=true}
        }
        if(id&&k===28)j.input.keys.add('KeyK')
        if(id&&k===63)j.input.keys.delete('KeyK')
        if(id&&k===76)j.input.pulse('swing')
        const before=j.frame
        if(realtime&&k>=0){
          // Use the live update loop, including display timing, catch-up
          // physics steps and the same stall clamp as normal play.
          window.advance(stamp)
          if(k>length*10||j.mode!=='play')throw Error('Traverse stopped advancing')
        }else{
          j.t+=dt
          j.tick(dt)
        }
        const end=performance.now()
        if(k>=0){
          if(!batch)timings.push(stamp-then)
          else if((k+1)%batch===0||k+1===length){
            drain()
            const now=performance.now(),n=k%batch+1
            timings.push(...Array(n).fill((now-start)/n))
            start=now
          }
          if(name==='Traverse'){
            travel+=Math.hypot(j.frame[0]-before[0],j.frame[2]-before[2])
            if(!v.lastSun.equals(previous))cascades++
            previous.copy(v.lastSun)
          }
          costs.push(end-at)
          const {calls,triangles}=v.r.info.render
          counts.push(triangles)
          draws.push(calls)
          if(id)levels.add(v.cast.members.get(id)?.lod)
        }
        if(k===-1){
          previous.copy(v.lastSun)
          startTime=j.t
          j.prev=stamp
        }
        tick=realtime&&k>=0?(j.t-startTime)*60:k+1
        then=stamp
      }
      const mean=a=>a.reduce((o,n)=>o+n)/a.length
      const q=(list,t)=>list.slice().sort((a,b)=>a-b)[Math.floor(t*list.length)]
      const dec=x=>Math.round(x*10)/10
      if(v.width!==size[0]||v.height!==size[1])throw Error('Render size changed during measurement')
      const png=capture?v.r.domElement.toDataURL('image/png').split(',')[1]:null
      return {png,stats:{fps:dec(1000/mean(timings)),ms:dec(mean(timings)),
        ...(realtime?{frames:timings.length,gameSeconds:dec(j.t-startTime),wallMs:Math.round(timings.reduce((a,b)=>a+b,0))}:{}),
        ...(batch?{}:{median:dec(q(timings,.5)),p95:dec(q(timings,.95)),p99:dec(q(timings,.99)),
          max:dec(Math.max(...timings)),
          over50:timings.filter(t=>t>50.5).length,submit:dec(mean(costs))}),
        ...(name==='Traverse'?{metres:dec(travel),cascades}:{}),calls:Math.round(mean(draws)),triangles:Math.round(mean(counts)),
        levels:[...levels],active:v.cast.closest.length,gl:gl.getError()}}
    },{name,scene,length,batch,realtime,capture:!!capture})
    if(png)writeFileSync('.work/shots/'+capture+name+'.png',Buffer.from(png,'base64'))
    console.log(name,JSON.stringify(stats))
    assert.equal(stats.gl,0)
    if(name==='Traverse'&&length>=840)assert(stats.metres>63&&stats.cascades>=6)
    assert(stats.fps>0&&stats.calls>5&&stats.triangles>1000)
    if(scene[0])assert(stats.levels.every(k=>k>=0&&k<4))
    if(shots)await page.screenshot({path:'.work/shots/'+shots+name+'.png'})
  }
  if(process.env.CHECK_WARMUP){
    const count=await page.evaluate(()=>window.newLinks)
    console.log('Shader links after title',count)
    assert.equal(count,0)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
