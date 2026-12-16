// The radio must be ready on its first paint, including when first
// opened after a resize. Read canvas pixels without forcing layout
// from the game loop.
import assert from 'node:assert/strict'
import {driver,launchRenderer} from './render-driver.mjs'
const browser=await launchRenderer()
const errors=[]
try{
  for(const touch of [false,true]){
    const page=await browser.newPage({viewport:{width:1003,height:643},hasTouch:touch,
      isMobile:touch&&driver!=='firefox',deviceScaleFactor:touch?2:1.5})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
    await page.route('**/app/main.js*',r=>r.fulfill({contentType:'text/javascript',
      body:"import {Tuner} from '/app/tuner.js'; window.radioTest=new Tuner()"}))
    await page.goto('http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.radioTest)
    await page.evaluate(async touch=>{
      const $=s=>document.querySelector(s)
      $('#intro').hidden=$('#overlay').hidden=true
      $('#hud').hidden=false
      document.documentElement.dataset.mode='play'
      const t=window.radioTest
      const f=new Float64Array(136)
      f[123]=.52
      const next=()=>new Promise(requestAnimationFrame)
      window.reads=0
      for(const e of [t.dial,t.wave]){
        e.getContext('2d',{willReadFrequently:true})
        for(const name of ['clientWidth','clientHeight']){
          const get=Object.getOwnPropertyDescriptor(Element.prototype,name).get
          Object.defineProperty(e,name,{get(){window.reads++;return get.call(this)}})
        }
      }
      window.testRadio=async freq=>{
        f[121]=freq?1:0;f[122]=freq
        await next()
        const start=window.reads
        t.render(f,7.623,touch)
        await next()
        const reads=window.reads-start
        if(!freq)return {hidden:t.radio.hidden,reads}
        const pixels=e=>{
          const p=e.getContext('2d').getImageData(0,0,e.width,e.height).data
          let hash=0,count=0
          for(let i=0;i<p.length;i++){
            hash=Math.imul(hash,31)+p[i]|0
            if(p[i])count++
          }
          return {hash,count,w:e.width,h:e.height,css:[e.clientWidth,e.clientHeight]}
        }
        return {dial:pixels(t.dial),wave:pixels(t.wave),reads,frequency:t.freq.textContent,hidden:t.radio.hidden}
      }
      await document.fonts.load('11px Log')
      await document.fonts.ready
    },touch)
    for(const [width,height] of [[1252,742],[410,857],[897,426]]){
      await page.setViewportSize({width,height})
      const read=freq=>page.evaluate(freq=>window.testRadio(freq),freq)
      const first=await read(957)
      const changed=await read(960)
      const closed=await read(0)
      const again=await read(957)
      assert(!first.hidden&&closed.hidden)
      assert.equal(first.frequency,'95.7')
      assert.notEqual(first.dial.hash,changed.dial.hash)
      assert.deepEqual(first,again)
      assert.equal(first.reads+changed.reads+closed.reads,0)
      for(const item of [first.dial,first.wave]){
        assert(item.count>200)
        const factor=await page.evaluate(()=>Math.min(2,devicePixelRatio))
        assert.deepEqual([item.w,item.h],item.css.map(n=>Math.round(n*factor)))
      }
      console.log(driver,touch,width,height,first.dial.hash,first.wave.hash)
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
