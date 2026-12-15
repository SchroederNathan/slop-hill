// Reproduce a Pages edge serving the fallback document for a new script.
// Startup has to recover before the WebGL application can handle errors.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
async function simulate(failures){
  const page=await browser.newPage({viewport:{width:950,height:500}})
  const urls=[],errors=[]
  let documents=0,runtime=0
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    assert.equal(url.host,'localhost')
    if(url.pathname==='/')documents++
    if(url.pathname.endsWith('.wasm'))runtime++
    if(/^\/assets\/index-.*\.js$/.test(url.pathname)){
      urls.push(url.href)
      if(urls.length<=failures){
        if(urls.length===2)return route.abort('connectionreset')
        return route.fulfill({path:'dist/index.html',contentType:'text/html'})
      }
    }
    return route.fulfill({path:'dist'+(url.pathname==='/'?'/index.html':url.pathname)})
  })
  try{
    await page.goto('http://localhost/')
    const blocked=failures===3
    if(blocked){
      await page.waitForSelector('#retry')
      assert.equal(await page.textContent('#load'),'Could not load the game')
      assert.equal(runtime,0)
      await page.click('#retry')
    }
    await page.waitForSelector('#enter')
    await page.click('#enter')
    await page.waitForFunction(()=>document.documentElement.dataset.mode==='play')
    assert.deepEqual(errors,[])
    assert.equal(documents,1+Number(blocked))
    assert.equal(urls.length,1+failures)
    assert.equal(new Set(urls).size,Math.min(3,1+failures))
    assert.equal(runtime,1)
    console.log({failures,documents,requests:urls.length,runtime})
  }finally{await page.close()}
}
try{
  for(const n of [0,1,2,3])await simulate(n)
}finally{await browser.close()}
