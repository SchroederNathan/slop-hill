// Use two fixed checkpoint poses to verify the optional scene on a deployed
// page. Interactions, saves, audio and focus go through the normal player UI.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {approach} from '../world/bearings.js'
import {build} from '../world/index.js'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const world=build(true),base=process.env.BASE||'http://127.0.0.1:5174/'
mkdirSync('.work/shots',{recursive:true})
const page=await browser.newPage({viewport:{width:1400,height:786}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const shot=name=>page.screenshot({path:'.work/shots/home'+name+'.png'})
const press=k=>page.keyboard.press(k)
const mode=n=>page.waitForFunction(n=>document.documentElement.dataset.mode===n,n)
const wait=ms=>page.waitForTimeout(ms)
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/1')))
const prompt=s=>page.waitForFunction(s=>document.querySelector('#hint.on span')?.textContent===s,s,{timeout:6000})
async function place(id,bits){
  const [x,y,z]=approach[id]
  const [,u,v,w]=world.signals.find(s=>s[0]===id)
  const pose=[x,y,z,Math.atan2(x-u,z-w),Math.atan2(v-y-1.62,Math.hypot(x-u,z-w))]
  await page.evaluate(({pose,progress})=>localStorage.setItem('the-bell-below/1',JSON.stringify({pose,progress})),{pose,progress:bits})
}
async function load(){
  await page.reload({timeout:90000})
  await page.waitForSelector('#enter',{timeout:60000})
  await page.click('#enter')
  await mode('play')
  await wait(510)
}
async function quit(){
  await press('Escape')
  await mode('pause-menu')
  await page.click('#quit')
  await mode('title')
}
try{
  await page.goto(base,{timeout:90000})
  await page.waitForSelector('#enter',{timeout:60000})
  await place(17,0x1001f)
  await load()
  await prompt('Take Ben’s tin boat')
  await shot('Booth')
  await press('e')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('the-bell-below/1')).progress===0x3001f)
  await wait(517)
  await shot('Stowed')
  await quit()
  const checkpoint=await saved()
  await place(18,checkpoint.progress)
  await load()
  await prompt('Send the boat to Ben')
  await shot('Quay')
  await press('e')
  await wait(682)
  await shot('Lift')
  await page.waitForSelector('#captions:not([hidden])')
  await wait(409)
  await shot('Across')
  await wait(3086)
  await shot('Delivered')
  assert.equal((await saved()).progress,0x7001f)
  await quit()
  await load()
  await prompt('Listen to Anthea')
  await shot('Moored')
  await press('m')
  await mode('journal')
  await page.click('[data-tab="targets"]')
  assert.equal(await page.textContent('[data-goal="18"] b'),'Returned')
  await shot('Home')
  assert.deepEqual(errors,[])
  console.log('The toy left the booth, crossed the line and stayed aboard after reload.')
}finally{await browser.close()}

