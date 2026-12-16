import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {approach} from '../world/bearings.js'
import {tap} from '../app/mail-sounds.js'

const knocks=tap()
assert(Math.max(...knocks)<.98&&Math.min(...knocks)>-.98)
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(-700))}})
  mkdirSync('.work/shots',{recursive:true})
  await page.goto('http://127.0.0.1:5174/')
  await page.click('#enter')
  const check=async(name,time,look=0)=>{
    const s=await page.evaluate(([s,look])=>window.peek(s,look),[time,look])
    if(process.env.SHOTS)await page.screenshot({path:`.work/shots/imprint${name}.png`})
    console.log(name,s)
    return s
  }
  await page.evaluate(async()=>{
    const j=lab.journey
    j.update=()=>{}
    const {view:v,audio}=j
    await audio.ready
    await audio.ctx.suspend() // Step picture and sound cues from the same controlled clock.
    window.calls=[]
    const play=audio.oneShot.bind(audio)
    audio.oneShot=(...args)=>{calls.push(args[0]);play(...args)}
    window.peek=(age,look)=>{
      j.t=j.call.at+age
      j.broadcast()
      if(look)j.frame[3]=look
      for(let n=0;n<9;n++)j.draw()
      if(v.r.getContext().getError())throw Error('Invalid frame')
      return {marks:v.impressions.filter(m=>m.pane.visible).length,taps:calls.filter(s=>s==='tap').length,
        locked:v.atScreen,film:v.reelIndex,fog:+v.surge.toFixed(3),inscribed:v.u.inscription.value}
    }
    j.t+=1
    j.frame=j.sim.spawn([10.515,0,88.89,-1.94,-.048],2**35)
    j.transmission(9)
    j.hud.reset()
  })
  await page.waitForFunction(()=>lab.view.u.steam.value!==lab.view.dummy)
  assert(await page.evaluate(()=>{
    const {r,u}=lab.view,tex=u.steam.value
    return r.properties.get(tex).__webglTexture&&tex.image.width===0&&tex.image.height===0
  }),'Expected the pressure chart on the GPU with its decoded bitmap released')
  assert.equal((await check('Wait',4)).marks,0)
  assert.equal((await check('One',7.466)).taps,1)
  assert.equal((await check('Two',7.751)).taps,2)
  const result=await check('Knocks',9.369)
  assert.equal(result.taps,3)
  assert.equal(result.marks,3)
  assert(result.fog>.4)
  await page.evaluate(()=>{lab.journey.frame[0]=11.127;lab.journey.frame[2]=89.067})
  await check('Print',9.45,-2.421)
  await page.evaluate(()=>{
    const j=lab.journey
    j.frame[0]=11.953;j.frame[2]=91.15;j.frame[1]=1.65
  })
  await check('Outer',9.78,-.368)
  await page.evaluate(p=>{
    const j=lab.journey
    j.frame=j.sim.spawn([...p,1.547,0],2**14+2**35)
    j.transmission(10)
    j.draw()
  },approach[14])
  await page.waitForFunction(()=>{lab.draw();return lab.view.reelStatus==='ready'})
  for(const [k,time] of [['Room',1.54],['Writing',10.2],['Nell',12.618]]){
    const s=await check(k,time)
    assert(s.locked&&s.film===12&&s.marks===0)
    assert(Math.abs(s.inscribed-time)<.01)
  }
  await page.setViewportSize({width:390,height:844})
  await page.waitForFunction(()=>lab.view.camera.aspect<.5)
  await check('Tall',12.721)
  await page.keyboard.down('w')
  const released=await page.evaluate(()=>{
    const j=lab.journey
    j.t+=.097
    j.tick(.097)
    return !j.view.atScreen&&j.view.camera.position.distanceTo(j.view.cast.members.get(-1).root.position)<2.1
  })
  await page.keyboard.up('w')
  assert(released)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
