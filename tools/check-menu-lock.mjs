// A browser can deliver the requested pointer unlock after the player
// has already closed a menu. Only an unsolicited unlock should pause.
import assert from 'node:assert/strict'
import {driver,launchRenderer} from './render-driver.mjs'

const browser=await launchRenderer()
try{
  const page=await browser.newPage({viewport:{width:1360,height:768}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await page.addInitScript(quality=>{
    localStorage.setItem('the-bell-below/settings',JSON.stringify({quality}))
    document.addEventListener('pointerlockerror',()=>{window.captureDenied=true})
  },process.env.QUALITY||'balanced')
  await page.goto(process.env.BASE||'http://127.0.0.1:5174/',{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#enter',{timeout:90000})
  if(process.env.SCRIPT)assert.equal(await page.evaluate(()=>document.querySelector('script[type=module]').src.split('/').at(-1)),process.env.SCRIPT)
  await page.click('#enter')
  const locked=()=>document.pointerLockElement?.id==='view'
  await page.waitForFunction(()=>document.pointerLockElement||window.captureDenied)
  const capture=await page.evaluate(locked)
  // Playwright WebKit can reject pointer lock. Still exercise all of the
  // menu transitions and the keyboard pause path in that environment.
  if(!capture)assert(await page.evaluate(()=>window.captureDenied))
  async function resumed(){
    const mode=await page.evaluate(async()=>{
      for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
      return document.documentElement.dataset.mode
    })
    assert.equal(mode,'play')
    if(capture)await page.waitForFunction(locked,null,{timeout:4000})
  }
  await resumed()
  for(const [code,panel] of [['KeyX','photo'],['KeyM','journal'],['KeyX','photo'],['KeyM','journal']]){
    // Queue both inputs in the same task to force the late notification.
    const flow=await page.evaluate(code=>{
      const modes=[]
      for(const key of [code,'Escape']){
        for(const type of ['keydown','keyup']){
          document.body.dispatchEvent(new KeyboardEvent(type,{code:key,bubbles:true,cancelable:true}))
        }
        modes.push(document.documentElement.dataset.mode)
      }
      return modes
    },code)
    assert.deepEqual(flow,[panel,'play'])
    await resumed()
  }
  await page.keyboard.press('m')
  await page.waitForSelector('html[data-mode="journal"]')
  await page.waitForFunction(()=>!document.pointerLockElement)
  await page.keyboard.press('Escape')
  await resumed()
  if(capture)await page.evaluate(()=>document.exitPointerLock())
  else await page.keyboard.press('Escape')
  await page.waitForSelector('html[data-mode="pause-menu"]',{timeout:4000})
  assert.deepEqual(errors,[])
  console.log(driver,'Quick photo and journal transitions passed.',capture?
    'External pointer unlock still pauses.':'Pointer lock denied. Keyboard pause passed.')
}finally{await browser.close()}
