// Verify the worker uses the wave phase at the start of each crossing,
// including cuts, a stale job and browsers that decline worker creation.
import assert from 'node:assert/strict'
import {driver,launchRenderer} from './render-driver.mjs'

const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width:1088,height:612}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  if(process.env.BUNDLE)await page.route('**/app/main.js*',route=>route.fulfill({
    path:process.env.BUNDLE,contentType:'text/javascript',
  }))
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:90000})
  const results=await page.evaluate(async()=>{
    lab.freeze(true)
    const {view}=lab,gl=view.r.getContext()
    const {crossingSpray}=await import('/world/spindrift.js')
    const drops=view.scene.getObjectByName('Breath and spray')
    const sheet=view.scene.getObjectByName('Fluke runoff')
    const next=()=>new Promise(requestAnimationFrame)
    const aim=(start,age)=>{
      view.passageAt=start
      lab.shot(-134.4,2.59,-163.657,-.1,-.36,start+age,2**44+31)
    }
    function check(start){
      const data=crossingSpray(start,view.mobile)
      const a=drops.geometry.attributes,b=sheet.geometry.attributes
      let total=0,peak=0
      for(const [key,attr] of Object.entries({jets:a.source,shape:a.speed,seeds:a.seed,
        root:b.position,motion:b.releaseSpeed,runoff:b.fall,triangles:sheet.geometry.index})){
        const src=data[key]
        if(src.length!==attr.array.length)throw Error('Wrong count for '+key)
        for(let i=0;i<src.length;i++)peak=Math.max(peak,Math.abs(src[i]-attr.array[i]))
        total+=src.length
      }
      if(!(peak<.00001&&drops.visible&&sheet.visible))throw Error('Spray mismatch at '+start+': '+peak)
      return {total,peak}
    }
    const first=drops.geometry
    const begin=performance.now()
    aim(8,0)
    if(first!==drops.geometry||sheet.visible||drops.visible)throw Error('Synchronous spray at cue')
    while(first===drops.geometry&&performance.now()-begin<12000)await next()
    const preparationMs=Math.round(performance.now()-begin)
    if(first===drops.geometry)throw Error('Worker did not transfer the spray')
    const prepared=drops.geometry
    aim(8,10)
    if(prepared!==drops.geometry)throw Error('Rebuilt completed spray')
    const worker=check(8)
    aim(87,0)
    aim(164,0)
    aim(164,10)
    const cut=check(164)
    // A late response from either superseded worker must not win.
    await new Promise(resolve=>setTimeout(resolve,300))
    check(164)
    window.Worker=class{constructor(){throw Error('Workers unavailable')}}
    aim(245,0)
    aim(245,10)
    return {preparationMs,worker,cut,blocked:check(245),gl:gl.getError()}
  })
  console.log(driver,results)
  assert.equal(results.gl,0)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
