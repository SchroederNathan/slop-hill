import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {closeUp} from '../app/receiver-view.js'
import {fieldOfView,bearing} from '../app/projection.js'
import {mkdirSync} from 'node:fs'

for(const open of [58,61,75]){
  for(let k=1;k<=8;k++){
    const rad=Math.PI/360
    assert(Math.abs(Math.tan(rad*open)/Math.tan(rad*fieldOfView(open,k))-k)<1e-7)
  }
}
assert.equal(bearing(0),0)
assert.equal(bearing(Math.PI/2),270)
assert.equal(bearing(-Math.PI/2),90)
const base=process.env.BASE||'http://127.0.0.1:5174/'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
mkdirSync('.work/shots',{recursive:true})
try{
  for(const [name,width,height,touch] of [['scope',1440,810,false],['tallGlass',390,844,true],['slimGlass',844,390,true]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
    page.setDefaultTimeout(6000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,560))})
    const click=s=>touch?page.tap(s):page.click(s)
    const tap=k=>click('[data-action="'+k+'"]')
    const key=k=>page.keyboard.press(k)
    const glasses=()=>touch?tap('glasses'):key('v')
    const posed=async (level,receiver=false)=>{
      const label='#ocular-scale'
      if(level)await page.waitForFunction(k=>!document.querySelector('#ocular').hidden&&
        document.querySelector('#ocular-scale').textContent===k+'×',level)
      else await page.waitForSelector('#ocular',{state:'hidden'})
      await page.waitForTimeout(495)
      if(level)assert.equal(await page.textContent(label),level+'×')
      if(!process.env.BASE){
        const expected=receiver?closeUp({p:[0,0,0],yaw:0},width/height,height).fov:fieldOfView(width<height?75:61,level||1)
        await page.waitForFunction(fov=>Math.abs(lab.view.camera.fov-fov)<.1,expected)
        const result=await page.evaluate(()=>{
          const {camera,temporal}=window.lab.view
          return [camera.fov,temporal.u.eyepiece.value]
        })
        assert(Math.abs(result[0]-expected)<.1,JSON.stringify([result,expected]))
        assert.equal(result[1],level?1:0)
      }
    }
    const shot=s=>page.screenshot({path:'.work/shots/'+name+s+'.png'})
    await page.addInitScript(()=>{
      localStorage.setItem('the-bell-below/settings',JSON.stringify({weather:'still'}))
      localStorage.setItem('the-bell-below/1',JSON.stringify({pose:[11.212,0,-75.347,-.088,-.069],progress:0}))
    })
    await page.goto(base,{timeout:90000})
    await page.waitForSelector('#enter',{timeout:90000})
    await click('#enter')
    await glasses()
    await posed(4)
    await shot('Watch')
    for(let i=0;i<4;i++){
      if(touch)await tap('closer')
      else await page.mouse.wheel(0,-79)
      await page.waitForTimeout(46)
    }
    await posed(8)
    await shot('Near')
    if(touch){
      assert(await page.isDisabled('[data-action=closer]'))
      await tap('wider')
    }else await key('Minus')
    await posed(7)
    if(touch)await tap('map')
    else await key('m')
    await page.waitForSelector('#journal')
    await click('#journal [data-back]')
    await posed(0)
    if(!touch){
      await page.mouse.down({button:'right'})
      // This game's secondary button guards. Only V raises the optics.
      if(!process.env.BASE)await page.waitForFunction(()=>lab.journey.frame.pulse.guard>0)
      await posed(0)
      await page.mouse.up({button:'right'})
      await posed(0)
      await glasses()
      await key('Escape')
      await page.waitForSelector('#pause-menu')
      await click('#pause-menu [data-resume]')
      await posed(0)
    }
    if(!process.env.BASE){
      for(let i=0;i<6;i++)await key('Minus')
      await glasses()
      for(let i=0;i<6;i++)await key('Minus')
      await posed(2)
      await glasses()
      await page.evaluate(()=>{
        const j=lab.journey
        const p=[14.86,.152,15.897]
        const [,x,y,z]=j.world.signals.find(s=>s[0]===0)
        j.frame=j.sim.spawn([...p,Math.atan2(p[0]-x,p[2]-z),Math.atan2(y-p[1]-1.64,Math.hypot(p[0]-x,p[2]-z))],2**35)
      })
      await page.waitForSelector('#hint.on')
      await glasses()
      await posed(2)
      await key('e')
      await page.waitForSelector('#radio')
      await posed(0,true)
      await key('Escape')
      await page.waitForSelector('#radio',{state:'hidden'})
      await posed(0)
    }
    assert.deepEqual(errors,[])
    console.log(name,'2–8× zoom, controls and field of view restored')
    await page.close()
  }
}finally{await browser.close()}
