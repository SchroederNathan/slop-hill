// A missing line should never silence the book, even without subtitles.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1094,height:708}})
const errors=[],requests=new Map()
let unblock
const blocked=new Promise(resolve=>{unblock=resolve})
page.on('pageerror',e=>errors.push(e.message))
await page.route('**/audio/*.mp3',async route=>{
  const name=route.request().url().split('/').pop()
  const n=(requests.get(name)||0)+1
  requests.set(name,n)
  if(name==='foley.mp3')await blocked
  if(name==='call9.mp3'&&n===1||name==='call10.mp3'&&n<=3)
    return route.fulfill({contentType:'audio/mpeg',body:'corrupt'})
  if(name==='call9.mp3'&&n===2)
    return route.fulfill({path:'public/audio/call2.mp3'})
  if(name==='call7.mp3'&&n===1)return route.abort()
  return route.continue()
})
try{
  await page.goto('http://127.0.0.1:5174/')
  await page.click('#enter')
  await page.evaluate(()=>{
    const j=lab.journey
    j.update=()=>{}
    j.settings.subtitles=false
    j.audio.ready.then(()=>window.allDone=true)
    window.play=id=>j.transmission(id,0,false)
    window.at=s=>{
      j.t=j.call.at+s
      j.broadcast()
      return {line:!document.querySelector('#captions').hidden,
        reading:j.audio.voice?.buffer===j.audio.buffers['call'+j.call.id]&&!!j.audio.voice}
    }
    play(9)
  })
  await page.waitForFunction(()=>lab.journey.audio.buffers.call9&&!lab.journey.audio.loading.has('call10'))
  assert.equal(requests.get('call9.mp3'),3)
  assert.equal(requests.get('call10.mp3'),3)
  assert.equal(await page.evaluate(()=>!!window.allDone),false)
  assert.deepEqual(await page.evaluate(()=>at(.62)),{line:false,reading:true})
  assert.deepEqual(await page.evaluate(async()=>{
    await lab.journey.audio.ctx.suspend()
    return at(.8)
  }),{line:true,reading:false})
  assert.deepEqual(await page.evaluate(async()=>{
    await lab.journey.audio.ctx.resume()
    return at(1.12)
  }),{line:true,reading:true})
  assert.deepEqual(await page.evaluate(()=>{play(10);return at(.748)}),{line:true,reading:false})
  assert.deepEqual(await page.evaluate(()=>{play(9);return at(.78)}),{line:false,reading:true})
  unblock()
  await page.waitForFunction(()=>window.allDone&&lab.journey.audio.buffers.call10)
  assert.equal(requests.get('call10.mp3'),4)
  assert.equal(requests.get('call7.mp3'),2)
  const state=await page.evaluate(()=>{
    const a=lab.journey.audio
    if(a.voice.buffer!==a.buffers.call9)throw Error('A late voice took over')
    play(10)
    return at(.85)
  })
  assert.deepEqual(state,{line:false,reading:true})
  assert.deepEqual(errors,[])
  console.log('Transient failure, damaged stream, wrong length, blocked foley, suspended context, subtitle fallback, stale call and replay passed.')
}finally{
  unblock()
  await browser.close()
}
