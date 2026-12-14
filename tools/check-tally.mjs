import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {lift,low,rail} from '../world/tally.js'
import {ticks,wound} from '../app/tally.js'
import {approach} from '../world/bearings.js'
import {build} from '../world/index.js'

for(const [i,t] of ticks.entries()){
  assert(Math.abs(wound(t)-(i+1)/ticks.length)<1e-5)
}
assert(low+lift<rail-.47&&low+lift>rail-.62)
assert.equal(wound(Infinity),1)
const world=build(true)
const [x,y,z]=approach[29]
const [,u,v,w]=world.signals.find(s=>s[0]===29)
const pose=[x,y,z,Math.atan2(x-u,z-w),.037]
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
mkdirSync('.work/shots',{recursive:true})
const p=await browser.newPage({viewport:{width:1440,height:810}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const key=k=>p.keyboard.press(k)
const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('low-water/1')))
const event=msg=>p.waitForFunction(msg=>document.querySelector('#toast')?.textContent.includes(msg),msg,{timeout:5000})
const action=str=>p.waitForFunction(str=>document.querySelector('#hint.on span')?.textContent===str,str,{timeout:5700})
const reload=async progress=>{
  if(progress!=null)await p.evaluate(c=>localStorage.setItem('low-water/1',JSON.stringify(c)),{pose,progress})
  await p.reload()
  await p.click('#enter')
}
try{
  await p.goto(process.env.BASE||'http://127.0.0.1:5173/')
  await p.waitForSelector('#enter')
  const notes=(1<<28)|(1<<25)|1
  await reload(notes)
  await action('Check Anthea’s float')
  await key('e')
  await event('still beyond the reef')
  assert.equal((await save()).progress,notes)
  // Leave play first so pagehide writes the real checkpoint before we move
  // the clock forward to the rescue in this same test profile.
  await key('Escape')
  await p.click('#quit')
  await p.waitForSelector('#enter')
  await reload(notes|31)
  await action('Raise Anthea’s float')
  await key('e')
  await event('Seven boats home')
  await p.waitForTimeout(1736)
  await p.screenshot({path:'.work/shots/winding.png'})
  await p.waitForTimeout(1901)
  await key('m')
  await p.waitForSelector('#sheet')
  assert.equal((await save()).progress,notes|31|(1<<29))
  await reload()
  await action('Check the tally')
  await key('e')
  await event('Seven boats home')
  assert.equal((await save()).progress,notes|31|(1<<29))
  assert.deepEqual(errors,[])
  console.log('Harbour tally locked before rescue and raised after rescue. Restored with both notes intact.')
}finally{await browser.close()}
