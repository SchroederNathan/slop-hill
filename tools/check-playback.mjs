// Real-time, uninterrupted browser playback. Use after the offline
// frame and timestamp checks, with the rendering workstation idle.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'

const native=process.env.NATIVE==='1'
const url=new URL('/trailer/',process.env.BASE||'https://slop-hill.pages.dev/')
if(native)url.searchParams.set('quality','4k')
const browser=await chromium.launch({channel:'chromium',args:[
  '--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding',
]})
try{
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  await page.goto(url.href)
  await page.evaluate(()=>{
    const v=document.querySelector('video')
    const stats=window.stats={playing:0,stalled:0,waiting:0,callbacks:0,maxGap:0,last:-1,elapsed:0}
    let at
    v.addEventListener('playing',()=>{stats.playing++;at??=performance.now()})
    v.addEventListener('stalled',()=>stats.stalled++)
    v.addEventListener('waiting',()=>{if(at)stats.waiting++})
    v.addEventListener('ended',()=>stats.elapsed=(performance.now()-at)/1000)
    const record=(now,meta)=>{
      if(stats.last>=0)stats.maxGap=Math.max(stats.maxGap,meta.mediaTime-stats.last)
      stats.last=meta.mediaTime
      stats.callbacks++
      v.requestVideoFrameCallback(record)
    }
    v.requestVideoFrameCallback(record)
  })
  const start=performance.now()
  await page.click('#start')
  await page.waitForFunction(()=>window.stats.playing>0,null,{timeout:120000})
  const startup=(performance.now()-start)/1000
  await page.waitForSelector('#start:has-text("Replay trailer")',{timeout:120000})
  const r=await page.evaluate(()=>{
    const v=document.querySelector('video'),q=v.getVideoPlaybackQuality()
    return {...window.stats,frames:q.totalVideoFrames,dropped:q.droppedVideoFrames,width:v.videoWidth,
      duration:v.duration,audio:v.webkitAudioDecodedByteCount,muted:v.muted}
  })
  console.log(url.href,{startup,...r})
  assert.equal(r.width,native?3840:1920)
  assert.equal(r.duration,30)
  assert(r.last>29.9&&r.audio>0&&!r.muted)
  assert.equal(r.frames,900)
  assert.equal(r.dropped,0)
  assert.equal(r.waiting,0)
  assert.equal(r.playing,1)
  assert(Math.abs(r.elapsed-30)<.3)
}finally{await browser.close()}
