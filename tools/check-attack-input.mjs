import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {act} from '../app/encounters.js'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const errors=[]
  for(const touch of [false,true]){
    const page=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1024,height:636}})
    page.on('pageerror',e=>errors.push(String(e)))
    await page.goto(process.env.BASE||'http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,{},{timeout:50000})
    await page.click('#enter')
    await page.evaluate(()=>{lab.journey.frozen=true})
    const press=()=>page.evaluate(()=>{
      const j=lab.journey
      let b
      j.input.drive({drive(...args){b=args[4]}},8192)
      if(!(b&8192))throw Error('Lost survival mode')
      return b&~8192
    })
    if(!touch){
      const k=page.keyboard
      await k.press('KeyJ')
      assert.equal(await press(),act.swing)
      assert.equal(await press(),0)
      for(const [key,buttons] of [['KeyJ',act.hold],['KeyK',act.guard],['KeyQ',act.watch],['KeyC',16]]){
        await k.down(key)
        assert.equal(await press(),buttons|(key==='KeyJ'?act.swing:0))
        assert.equal(await press(),buttons)
        await k.up(key)
        assert.equal(await press(),0)
      }
      await page.waitForFunction(()=>document.pointerLockElement)
      for(const button of ['left','right']){
        await page.mouse.down({button})
        assert.equal(await press(),button==='left'?act.swing|act.hold:act.guard)
        assert.equal(await press(),button==='left'?act.hold:act.guard)
        await page.mouse.up({button})
        assert.equal(await press(),0)
      }
      console.log('Keyboard, locked pointer, impulses and held buttons passed')
    }else{
      const cdp=await page.context().newCDPSession(page)
      for(const [width,height] of [[390,844],[844,390],[320,568],[667,375]]){
        await page.setViewportSize({width,height})
        for(const [action,held] of [['swing',act.hold],['guard',act.guard],['watch',act.watch],['crouch',16]]){
          const b=await page.locator(`[data-action="${action}"]`).boundingBox()
          assert(b,action)
          const x=b.x+b.width*.5,y=b.y+b.height*.5
          const send=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
          await send('touchStart',[{x,y}])
          assert.equal(await press(),held|(held===act.hold?act.swing:0),action)
          await send('touchMove',[{x:x-94,y:y+17}])
          assert.equal(await press(),held,action)
          await send('touchEnd')
          assert.equal(await press(),0,action)
        }
        console.log('Touch and pointer capture',width,height)
      }
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
