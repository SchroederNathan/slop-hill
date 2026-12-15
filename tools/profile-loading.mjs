// Sample Chromium's JavaScript memory during a cold start. V8 reports
// the heap and backing stores (including ArrayBuffers) separately.
// Neither driver allocations nor GPU textures are part of this metric.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  page.setDefaultTimeout(90000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
  const url=new URL(process.env.BASE||'http://127.0.0.1:5174/')
  if(process.env.QUALITY==='eco')url.searchParams.set('quality','performance')
  if(process.env.BUNDLE)await page.route('**/app/main.js*',route=>route.fulfill({
    path:process.env.BUNDLE,contentType:'text/javascript',
  }))
  const client=await page.context().newCDPSession(page)
  let sampling=true,peak=0,count=0
  async function record(){
    do{
      const {usedSize,backingStorageSize}=await client.send('Runtime.getHeapUsage')
      peak=Math.max(peak,usedSize+backingStorageSize)
      count++
      await wait(12)
    }while(sampling)
  }
  async function load(){
    try{
      await page.goto(url.href)
      await page.waitForFunction(()=>document.documentElement.dataset.ready||!document.querySelector('#retry').hidden)
      assert(await page.isHidden('#retry'),await page.textContent('#load'))
      await page.click('#enter')
      await page.waitForSelector('html[data-mode=play]')
      return await page.evaluate(async()=>{
        await new Promise(requestAnimationFrame)
        const gl=document.querySelector('#view').getContext('webgl2')
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
        return gl.getError()
      })
    }finally{sampling=false}
  }
  const [,error]=await Promise.all([record(),load()])
  assert.equal(error,0)
  assert.deepEqual(errors,[])
  assert(count>0&&peak>0)
  console.log(process.env.BUNDLE||url.origin,{textures:process.env.QUALITY==='eco'?'reduced':'full',
    samples:count,peakHeapAndBackingMiB:Math.round(peak/1048576)})
}finally{await browser.close()}
