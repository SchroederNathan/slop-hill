// Compare the transferred samples with the original synchronous generators.
// Verify the same gameplay path when a browser refuses to create a worker.
import assert from 'node:assert/strict'
import {driver,launchRenderer} from './render-driver.mjs'
const browser=await launchRenderer()
try{
  for(const blocked of [false,true]){
    const page=await browser.newPage({viewport:{width:1056,height:594}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1024))})
    if(blocked)await page.addInitScript(()=>{
      window.Worker=class{constructor(){throw Error('Workers unavailable')}}
    })
    if(process.env.BUNDLE)await page.route('**/app/main.js*',route=>route.fulfill({
      path:process.env.BUNDLE,contentType:'text/javascript',
    }))
    await page.goto('http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:90000})
    const prepared=await page.evaluate(async()=>{
      const {samples:s,ctx}=lab.journey.audio
      if(ctx)throw Error('Title opened an audio device')
      if(!s)return null
      const {mailSamples}=await import('/app/mail-sounds.js')
      const {eddies}=await import('/app/hydrophone.js')
      const {exhale}=await import('/app/offshore.js')
      const {call}=await import('/app/calls.js')
      const {roomResponse}=await import('/app/response.js')
      const {radial}=await import('/app/radial.js')
      let count=0,peak=0
      function compare(a,b){
        if(a.length!==b.length)throw Error('Truncated audio')
        for(let i=0;i<a.length;i++)peak=Math.max(peak,Math.abs(a[i]-b[i]))
        count+=a.length
      }
      for(const [key,a] of Object.entries(mailSamples()))compare(a,s.mail[key])
      compare(eddies(),s.water)
      compare(radial(),s.engine)
      for(const i of [0,1])compare(exhale(!!i),s.air[i])
      for(let i=0;i<6;i++)compare(call(i%3+1,i>=3),s.calls[i])
      for(const rate of [44100,48000])roomResponse(rate).forEach((a,i)=>compare(a,s.tails[rate][i]))
      return {count,peak}
    })
    console.log(driver,{blocked,prepared})
    if(blocked)assert.equal(prepared,null)
    else assert(prepared?.count>1000000&&prepared.peak<1e-6)
    await page.click('#enter')
    const state=await page.evaluate(async()=>{
      const {audio:a,offshore}=lab.journey
      await a.ready
      a.water.update(1)
      a.callNote(2,false)
      a.airPost(4,lab.frame,.001)
      offshore.air(1,.001,0)
      const s=a.samples
      return {ready:a.available&&!!a.engineLoop&&!!a.mail.tap&&!!offshore.clips[1],
        released:!s||!(s.mail||s.water||s.tails||s.engine||s.air[1]||s.calls[1])}
    })
    assert.deepEqual(state,{ready:true,released:true})
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close()}
