// Compare the complete player loop at the call box, on a flooded street,
// and in arm's reach of each body. Timed frames include sound and fixed ticks.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
mkdirSync('.work/shots',{recursive:true})
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
const touch=!!process.env.TOUCH
const width=+(process.env.W||1440),height=+(process.env.H||810)
const shots=process.env.SHOTS
const preset=process.env.QUALITY||(touch?'eco':'high')
const length=+(process.env.N||126)
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,253))})
  await page.goto('http://127.0.0.1:5174/'+(preset==='eco'?'?quality=performance':''))
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:60000})
  await page.click('#enter')
  const setup=await page.evaluate(async preset=>{
    const {journey:j,view:v}=lab
    j.update=()=>{}
    await j.audio.ready
    j.display.select(preset)
    j.settings.difficulty='story'
    j.apply()
    j.resize()
    if(j.display.loadedTextures!==j.settings.textures)throw Error('Profile requires a texture reload')
    return [v.width,v.height,preset,j.display.loadedTextures,v.r.getContext().getParameter(v.r.getContext().MAX_TEXTURE_IMAGE_UNITS)]
  },preset)
  console.log('Render',setup)
  const cases=[
    ['Square',0,0,0,false,0],
    ['Clerk',6,3.45,0,true,.92],
    ['Toller',17,2.84,.126,true,.05],
    ['Creel',5,2.88,-.386,true,.32],
    ['Pier',0,0,0,false,.78,[-1.82,0,31.8,-.059,.016]],
  ]
  for(const [name,...scene] of cases){
    if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue
    const stats=await page.evaluate(async ({scene,length})=>{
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
      v.temporal.stable=0
      j.accum=0
      const timings=[],costs=[],draws=[],counts=[]
      const next=()=>new Promise(requestAnimationFrame)
      const levels=new Set()
      let then=await next()
      for(let k=-31;k<length;k++){
        const stamp=await next(),dt=1/60
        const at=performance.now()
        if(id&&k===28)j.input.keys.add('KeyK')
        if(id&&k===63)j.input.keys.delete('KeyK')
        if(id&&k===76)j.input.pulse('swing')
        j.t+=dt
        j.tick(dt)
        const end=performance.now()
        if(k>=0){
          timings.push(stamp-then)
          costs.push(end-at)
          const {calls,triangles}=v.r.info.render
          counts.push(triangles)
          draws.push(calls)
          if(id)levels.add(v.cast.members.get(id)?.lod)
        }
        then=stamp
      }
      const mean=a=>a.reduce((o,n)=>o+n)/a.length
      const q=(list,t)=>list.slice().sort((a,b)=>a-b)[Math.floor(t*list.length)]
      const dec=x=>Math.round(x*10)/10
      return {fps:dec(1000/mean(timings)),median:dec(q(timings,.5)),p95:dec(q(timings,.95)),
        submit:dec(mean(costs)),calls:Math.round(mean(draws)),triangles:Math.round(mean(counts)),
        levels:[...levels],active:v.cast.closest.length,gl:v.r.getContext().getError()}
    },{scene,length})
    console.log(name,JSON.stringify(stats))
    assert.equal(stats.gl,0)
    assert(stats.fps>0&&stats.calls>5&&stats.triangles>1000)
    if(scene[0])assert(stats.levels.every(k=>k>=0&&k<4))
    if(shots)await page.screenshot({path:'.work/shots/'+shots+name+'.png'})
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
