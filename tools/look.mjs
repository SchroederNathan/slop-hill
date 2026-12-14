import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
const width=Number(process.env.W||1440),height=Number(process.env.H||810)
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width,height}})
  const errors=[]
  page.on('console',m=>{if(['error','warning'].includes(m.type())&&errors.length<4){errors.push(m.text());console.log(m.type(),m.text().slice(0,2800))}})
  page.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message)})
  page.on('response',r=>{if(r.status()>=400)console.log('bad response',r.url(),r.status())})
  await page.goto(process.env.BASE||'http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,{},{timeout:50000})
  await page.addStyleTag({content:'*{transition:none!important}'})
  mkdirSync('.work/shots',{recursive:true})
  const scenarios=JSON.parse(process.argv[2])
  if(process.env.EVAL)await page.evaluate(process.env.EVAL)
  for(const [name,params] of Object.entries(scenarios)){
    const stats=await page.evaluate(({args,options,fov,sun,progress=0,time=1.13,samples=9})=>{
      let m=window.lab,v=m.view,c=v.camera
      m.freeze(true)
      if(fov){c.fov=fov;c.updateProjectionMatrix()}
      if(sun){v.u.sunDir.value.fromArray(sun).normalize();v.resetShadows()}
      if(options)Object.assign(v.options,options)
      v.temporal.stable=v.temporal.index=0
      if(args)m.shot(...args,time,progress)
      else m.draw()
      for(let i=1;i<samples;i++)m.draw()
      return [m.view.r.info.render.calls,m.view.r.info.render.triangles,Math.round(performance.now())]
    },params)
    if(errors.length)throw Error('Render failed for '+name+'\n'+errors[0])
    console.log(name,stats)
    await page.screenshot({path:'.work/shots/'+name+'.png',timeout:20000})
  }
}finally{await browser.close()}
