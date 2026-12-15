import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
const [name='walk',...args]=process.argv.slice(2)
const width=Number(process.env.W||1440),height=Number(process.env.H||810)
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width,height}})
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,3000))})
  page.on('pageerror',e=>console.log(e.message))
  page.on('response',r=>{if(r.status()>=400)console.log('bad response',r.url(),r.status())})
  await page.goto(process.env.BASE||'http://127.0.0.1:5174/')
  await page.waitForFunction(()=>document.documentElement.dataset.ready,{},{timeout:50000})
  mkdirSync('.work/shots',{recursive:true})
  const stats=await page.evaluate(args=>{
    const m=window.lab
    if(!m)return {}
    m.freeze(true)
    const r=m.view.r,gl=r.getContext()
    if(args.length>=5)m.shot(...args.slice(0,6).map(Number))
    else m.draw()
    for(let i=1;i<9;i++)m.draw()
    return {renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      info:r.info.render,size:[m.view.width,m.view.height],position:m.frame.slice(0,5),ms:performance.now()}
  },args)
  console.log(stats)
  if(process.env.EVAL)await page.evaluate(process.env.EVAL)
  await page.screenshot({path:'.work/shots/'+name+'.png',timeout:20000})
}finally{await browser.close()}
