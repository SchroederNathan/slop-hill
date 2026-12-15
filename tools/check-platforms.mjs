// Run against either public game without relying on instrumentation.
// With Playwright installed, pass the browser family and site name.
import {chromium,webkit,firefox} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const [driver='webkit',...names]=process.argv.slice(2)
const engine={webkit,firefox,chromium}[driver]
const options=driver==='chromium'?{channel:'chromium',args:['--enable-gpu']}:{}
if(driver==='firefox'&&process.platform==='darwin'){
  // Give Nightly a home with its own initial profile directory. Some
  // machines running the test have never launched Firefox.
  const root=process.cwd()+'/.work/fx-home'
  mkdirSync(root+'/Library/Application Support/Firefox/Profiles',{recursive:true})
  options.env={...process.env,HOME:root,CFFIXED_USER_HOME:root}
}
const browser=await engine.launch(options)
const base='.work/platforms/'
mkdirSync(base,{recursive:true})
try{
  for(const game of names.length?names:['slop-hill','low-water']){
    assert(['slop-hill','the-bell-below','low-water'].includes(game))
    const errors=[]
    const page=await browser.newPage({viewport:{width:1198,height:672}})
    page.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message.slice(0,600))})
    page.on('console',m=>{
      if(['error','warning'].includes(m.type())&&errors.length<7){
        if(m.type()==='error')errors.push(m.text())
        console.log(m.type(),m.text().slice(0,1150))
      }
    })
    page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.url(),r.status())})
    const name=base+driver+'-'+game
    const local=!!process.env.LOCAL
    const port=game==='low-water'?5173:5174
    const origin=local?'http://127.0.0.1:'+port+'/':'https://'+game+'.pages.dev/'
    const slot=game==='low-water'?'low-water/1':'the-bell-below/1'
    try{
      await page.goto(origin,{timeout:78000,waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>document.documentElement.dataset.ready||!document.getElementById('retry').hidden,null,{timeout:78000})
      if(game!=='low-water'){
        assert.match(await page.title(),/^SLOP HILL/)
        assert.equal(await page.getAttribute('#intro h1 img','alt'),'SLOP HILL')
      }
      const state=await page.evaluate(()=>{
        const gl=document.querySelector('canvas#view').getContext('webgl2')
        return {ready:!!document.documentElement.dataset.ready,load:document.getElementById('load').textContent,
          public:!window.lab,hdr:!!gl?.getExtension('EXT_color_buffer_float'),ms:Math.round(performance.now()),error:gl?.getError()}
      })
      console.log(game,driver,browser.version(),state)
      await page.screenshot({path:name+'-menu.png'})
      assert(state.ready&&state.public===!local&&state.error===0)
      await page.click('#enter')
      await page.waitForFunction(()=>document.documentElement.dataset.mode==='play')
      const saved=()=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot))?.pose,slot)
      const pose=await saved()
      await page.keyboard.down('w')
      await page.waitForTimeout(845)
      await page.keyboard.up('w')
      await page.keyboard.press('f')
      await page.waitForTimeout(440)
      const gl=await page.evaluate(()=>document.querySelector('#view').getContext('webgl2').getError())
      await page.screenshot({path:name+'-walk.png'})
      await page.keyboard.press('m')
      await page.waitForFunction(()=>document.documentElement.dataset.mode==='journal')
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>document.documentElement.dataset.mode==='play')
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>document.documentElement.dataset.mode==='pause-menu')
      await page.click('#quit')
      await page.waitForFunction(()=>document.documentElement.dataset.mode==='title')
      const then=await saved()
      const travel=Math.hypot(then[0]-pose[0],then[2]-pose[2])
      console.log('Walk',game,travel.toFixed(3),'m, torch, journal, pause, checkpoint. WebGL',gl)
      assert(travel>.32&&gl===0)
      assert.equal(errors.length,0)
    }catch(e){
      console.log('Last state',await page.evaluate(()=>[document.documentElement.dataset.mode,document.getElementById('load')?.textContent]).catch(()=>null))
      await page.screenshot({path:name+'-failure.png'}).catch(()=>{})
      throw e
    }finally{await page.close()}
  }
}finally{await browser.close()}
