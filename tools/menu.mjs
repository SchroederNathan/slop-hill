// Exercise the same page a player receives. No dev-only hooks.
import {chromium} from 'playwright'
import {start} from '../app/simulation.js'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const base=process.env.BASE||'http://127.0.0.1:5174/'
const errors=[]
mkdirSync('.work/shots',{recursive:true})
async function menu(prefix,width,height,touch){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  page.setDefaultTimeout(8000)
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
  const click=s=>touch?page.tap(s):page.click(s)
  const key=s=>page.keyboard.press(s)
  const mode=async name=>page.waitForFunction(name=>document.documentElement.dataset.mode===name,name)
  const shot=async name=>{
    await page.waitForTimeout(370)
    await page.screenshot({path:'.work/shots/'+prefix+name+'.png'})
  }
  try{
    await page.goto(base,{timeout:90000})
    await page.waitForSelector('#enter',{timeout:90000})
    console.log(prefix,'title ready',Math.round(await page.evaluate(()=>performance.now())),'ms')
    await shot('Title')
    await click('#title-actions [data-open="settings"]')
    await mode('settings')
    await shot('Settings')
    await click('#settings [data-back]')
    await click('#enter')
    await mode('play')
    await page.waitForTimeout(400)
    await shot('Game')
    if(touch){
      await click('[data-action="torch"]')
      await page.waitForSelector('[data-action="torch"].active')
      await click('[data-action="map"]')
    }else{
      await page.keyboard.down('w')
      await page.waitForTimeout(470)
      await page.keyboard.up('w')
      await key('f')
      await key('m')
    }
    await mode('journal')
    await shot('Chart')
    await click('#targets [data-goal="35"]')
    await mode('play')
    if(touch)await click('[data-action="pause"]')
    else await key('Escape')
    await mode('pause-menu')
    await shot('Pause')
    await click('#quit')
    await mode('title')
    assert.equal(await page.textContent('#enter span'),'Continue')
    const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/1')))
    console.log(prefix,'checkpoint',state)
    assert(state.lamp)
    assert.equal(state.picked,35)
    if(!touch)assert(Math.hypot(state.pose[2]-start[2],state.pose[0]-start[0])>.32)
    await page.reload({timeout:90000})
    await page.waitForSelector('#enter',{timeout:60000})
    await click('#enter')
    await mode('play')
    await page.waitForTimeout(312)
    if(touch)await click('[data-action="pause"]')
    else await key('Escape')
    await mode('pause-menu')
    await click('#quit')
    await click('#new')
    await click('#reset')
    await mode('play')
    const empty=await page.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/1')))
    assert(!empty.progress&&!empty.lamp)
    assert(Math.hypot(empty.pose[2]-start[2],empty.pose[0]-start[0])<.01)
  }finally{
    if(!page.isClosed()){
      console.log(prefix,'at',await page.evaluate(()=>document.documentElement.dataset.mode))
      await page.close()
    }
  }
}
try{
  for(const [id,...args] of [['wide',1440,810,false],['phone',390,844,true],['pocket',844,390,true]]){
    if(!process.argv[2]||process.argv.includes(id))await menu(id,...args)
  }
  assert.deepEqual(errors,[])
  console.log('Menu, input, settings and save checks passed')
}finally{await browser.close()}
