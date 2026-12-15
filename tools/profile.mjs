// Measure the real composited view. Skip loading, shader compilation and warmup.
import {chromium} from 'playwright'
const [frames='100',preset='high',...pose]=process.argv.slice(2)
const width=Number(process.env.W||1440),height=Number(process.env.H||810)
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width,height}})
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,1600))})
  page.on('pageerror',e=>console.log('page error',e.message))
  await page.goto(process.env.BASE||'http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,{},{timeout:50000})
  if(process.env.EVAL)await page.evaluate(process.env.EVAL)
  const stats=await page.evaluate(async ({n,preset,pose})=>{
    const m=window.lab,v=m.view,c=v.camera,gl=v.r.getContext()
    m.freeze(true)
    v.resize(innerWidth,innerHeight,preset)
    if(pose.length===5)m.shot(...pose)
    const frame=m.frame
    const times=[],work=[]
    let prev=0
    for(let i=-20;i<n;i++){
      const now=await new Promise(requestAnimationFrame)
      c.rotation.y=frame[3]+Math.sin(i*.015)*.35
      c.position.z=frame[2]-i*.029
      const a=performance.now()
      v.render(frame,Math.max(0,i)/60)
      if(i>=0){times.push(now-prev);work.push(performance.now()-a)}
      prev=now
    }
    const q=(v,p)=>v.slice().sort((x,y)=>x-y)[Math.floor(p*v.length)]
    const mean=a=>a.reduce((x,y)=>x+y)/a.length
    return {renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      screen:[v.width,v.height],draws:v.r.info.render.calls,triangles:v.r.info.render.triangles,resources:v.r.info.memory,
      fps:(1000/mean(times)).toFixed(1),median:q(times,.5).toFixed(2),p95:q(times,.95).toFixed(2),cpu:mean(work).toFixed(2)}
  },{n:Number(frames),preset,pose:pose.map(Number)})
  console.log(stats)
}finally{await browser.close()}
