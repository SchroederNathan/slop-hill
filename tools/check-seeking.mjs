// Check that a phone can seek past unloaded footage and immediately get
// the right caption. Simulate a 6 Mbps downlink with 125 ms latency.
import {launchRenderer} from './render-driver.mjs'
import assert from 'node:assert/strict'
const origin=process.env.BASE||'https://slop-hill.pages.dev/'
const browser=await launchRenderer('chromium')
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const network=await page.context().newCDPSession(page)
  await network.send('Network.enable')
  await network.send('Network.setCacheDisabled',{cacheDisabled:true})
  await network.send('Network.emulateNetworkConditions',{offline:false,latency:125,downloadThroughput:750000,uploadThroughput:150000,connectionType:'cellular4g'})
  const ranges=[],errors=[]
  page.on('response',r=>{
    if(new URL(r.url()).pathname==='/trailer.mp4')ranges.push([r.status(),r.headers()['content-range']])
    if(r.status()>=400)errors.push(r.status())
  })
  page.on('pageerror',e=>errors.push(e.message))
  const log=async(task,fn)=>{
    const mark=performance.now()
    await fn()
    const elapsed=performance.now()-mark
    console.log(task,Math.round(elapsed)+' ms')
    if(task.startsWith('seek'))assert(elapsed<10000,'Seek was too slow to be an independent range')
  }
  await log('cover',async()=>{
    await page.goto(origin+'trailer/')
    await page.waitForSelector('#start')
    await page.evaluate(()=>document.fonts.ready)
    assert.equal(ranges.length,0)
  })
  await log('startup',async()=>{
    await page.tap('#start')
    await page.waitForFunction(()=>document.querySelector('video').currentTime>.14)
  })
  for(const [target,caption] of [[22.78,/metal scrapes/],[2.40,/telephone/],[27.18,/surf/]]){
    await log('seek '+target,async()=>{
      await page.evaluate(target=>{
        const v=document.querySelector('video')
        v.pause()
        v.textTracks[0].mode='showing'
        v.currentTime=target
      },target)
      await page.waitForFunction(target=>{
        const v=document.querySelector('video')
        return !v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-target)<.06&&v.textTracks[0].activeCues?.length===1
      },target)
      const line=await page.evaluate(()=>document.querySelector('video').textTracks[0].activeCues[0].text)
      assert.match(line,caption)
    })
  }
  console.log('Range responses',ranges.slice(-12))
  assert(ranges.some(([n,r])=>n===206&&/^bytes [1-9]/.test(r)))
  await page.evaluate(()=>document.querySelector('video').play())
  await page.waitForSelector('#start:has-text("Replay trailer")')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
