import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {approach} from '../world/bearings.js'
import {build} from '../world/index.js'
import {request} from '../app/stop.js'
import {has} from '../app/story.js'

assert.deepEqual(request(.226).pull,1)
assert(request(.449).pull<0)
assert.equal(request(1).power,1)
assert.equal(request(26).power,0)
assert.equal(request(Infinity).pull,0)
const w=build(true)
const pose=id=>{
  const [x,y,z]=approach[id],[,a,b,c]=w.signals.find(s=>s[0]===id)
  return [x,y,z,Math.atan2(x-a,z-c),Math.atan2(b-y-1.644,Math.hypot(a-x,c-z))]
}
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const errors=[]
  const p=await browser.newPage({viewport:{width:1440,height:810}})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const wait=ms=>p.waitForTimeout(ms)
  const key=s=>p.keyboard.press(s)
  const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/1')))
  const mode=m=>p.waitForFunction(m=>document.documentElement.dataset.mode===m,m)
  mkdirSync('.work/shots',{recursive:true})
  const shot=s=>p.screenshot({path:'.work/shots/'+s+'.png'})
  async function load(id,bits){
    if(await p.evaluate(()=>document.documentElement.dataset.mode==='play')){
      await key('Escape')
      await mode('pause-menu')
      await p.click('#quit')
      await mode('title')
    }
    await p.evaluate(c=>localStorage.setItem('the-bell-below/1',JSON.stringify(c)),{pose:pose(id),progress:bits})
    await p.reload()
    await p.click('#enter')
    await mode('play')
    await p.waitForSelector('#hint.on')
    await wait(217)
  }
  await p.goto(process.env.BASE||'http://127.0.0.1:5174/')
  await p.waitForSelector('#enter')
  await load(36,2**34+1)
  assert.match(await p.textContent('#hint.on'),/Request stop/)
  await key('e')
  await mode('read')
  assert.match(await p.textContent('#read .signature'),/Lenora Bell/)
  await wait(391)
  await shot('requestCard')
  await key('Escape')
  await mode('play')
  await key('m')
  await p.waitForSelector('#sheet')
  await p.click('[data-tab="places"]')
  await p.click('#places [data-goal="36"]')
  await mode('play')
  const progress=(await save()).progress
  assert.equal(progress,2**36+2**34+1)
  await load(37,progress)
  assert.match(await p.textContent('#hint.on'),/Pull the bell cord/)
  await shot('requestOff')
  await key('e')
  await wait(773)
  await shot('requestOn')
  assert(has((await save()).progress,37))
  await wait(559)
  await key('e')
  await wait(419)
  assert.equal((await save()).progress,progress+2**37)
  assert.deepEqual(errors,[])
  console.log('Read the card, selected Route 9 and rang twice. Progress survived the reload.')
}finally{await browser.close()}
