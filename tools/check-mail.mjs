import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {build} from '../world/index.js'
import {approach} from '../world/bearings.js'
import {round} from '../world/postal.js'
import {delivery,ringing} from '../app/deliveries.js'
import {has,nextDelivery,postCount} from '../app/story.js'
import {paper,knocks,jangle,ringPower} from '../app/mail-sounds.js'

for(const [t,open,on] of [[0,0,0],[.934,1,0],[1.318,.1,0],[1.745,0,.392],[3,0,1]]){
  const d=delivery(t)
  assert(Math.abs(d.open-open)<.051&&Math.abs(d.glow-on)<.03,JSON.stringify([t,d]))
}
for(const ms of [21,371,729,1018]){
  assert(ringing(0,ms*.001))
  assert(!ringing(2**35,ms*.001))
  assert(ringing(round+2**35,ms*.001))
  for(const k of [32,33,34])assert(!ringing(round+2**35-2**k,ms*.001))
  assert(!ringing(round+2**35+2**49,ms*.001))
}
for(const ms of [517,1090,1800,3700])assert(!ringing(round,ms*.001))
for(const signal of [paper(),knocks(),jangle()]){
  assert(Math.max(...signal)<.92&&Math.min(...signal)>-.92)
  assert(signal.reduce((n,v)=>n+v*v,0)/signal.length>.002)
}
assert(ringPower(12)<ringPower(1)&&ringPower(50)===0)
const w=build(true)
function pose(id){
  const [x,y,z]=approach[id]
  const [,a,b,c]=w.signals.find(s=>s[0]===id)
  return [x,y,z,Math.atan2(x-a,z-c),Math.atan2(b-y-1.63,Math.hypot(a-x,c-z))]
}
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const p=await browser.newPage({viewport:{width:1440,height:810}})
const base=process.env.BASE||'http://127.0.0.1:5174/'
const errors=[]
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
const key=k=>p.keyboard.press(k)
const mode=m=>p.waitForFunction(m=>document.documentElement.dataset.mode===m,m)
const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/1')))
const text=(el,msg,timeout=5500)=>p.waitForFunction(([selector,str])=>document.querySelector(selector)?.textContent.includes(str),[el,msg],{timeout})
const hint=msg=>text('#hint.on span',msg)
const toast=msg=>text('#toast.on',msg)
const voice=msg=>text('#captions:not([hidden])',msg,6800)
mkdirSync('.work/shots',{recursive:true})
const shot=name=>p.screenshot({path:'.work/shots/'+name+'.png'})
const seed=1+2**5+2**25+2**30
let flags=seed
// Travel between checkpoints by changing position on the title screen.
// Every bit of quest progress is earned by interacting in the production UI.
async function arrive(id,picked=-1){
  if(await p.evaluate(()=>document.documentElement.dataset.mode==='play')){
    await key('Escape')
    await mode('pause-menu')
    await p.click('#quit')
    await mode('title')
  }
  await p.evaluate(s=>localStorage.setItem('the-bell-below/1',JSON.stringify(s)),{pose:pose(id),progress:flags,picked})
  await p.reload()
  await p.click('#enter')
  await mode('play')
  await p.waitForTimeout(334)
  assert.equal((await save()).progress,flags)
  assert.equal((await save()).picked,picked)
}
async function check(id){
  await p.waitForTimeout(115)
  const state=await save()
  if(id)flags+=2**id
  assert.equal(state.progress,flags)
  assert.equal(postCount(flags),[32,33,34].filter(k=>has(flags,k)).length)
  if(id)assert.equal(state.picked,nextDelivery(flags))
}
try{
  await p.goto(base)
  await mode('title')
  await arrive(33)
  await hint('Check the letter slot')
  await key('e')
  await toast('East Boulevard')
  await check()
  await arrive(31)
  await hint('Take the three letters')
  await shot('airLocker')
  await key('e')
  await toast('Three letters')
  await check(31)
  await key('m')
  await mode('journal')
  await p.waitForSelector('#post:not([hidden])')
  assert.equal(await p.locator('#post [data-goal]').count(),3)
  assert(await p.isVisible('[data-place="35"]'))
  await shot('chartLetters')
  await p.click('#post [data-goal="34"]')
  await mode('play')
  assert.equal((await save()).picked,34)
  await arrive(35,34)
  await hint('Answer the phone')
  await key('e')
  await voice('Kit?')
  flags+=2**35
  await check()
  for(const [id,name] of [[34,'Cable Row'],[32,'Heron Row'],[33,'Orchard Lane']]){
    await arrive(id,id)
    await hint('Post a letter')
    await key('e')
    await check(id)
    await key('e')
    await p.waitForTimeout(621)
    await shot('letter'+id)
    await voice(name)
    await shot('delivered'+id)
    await check()
    assert.equal((await save()).picked,nextDelivery(flags))
    console.log('Delivered',id,flags)
  }
  await p.reload()
  await p.click('#enter')
  await hint('Knock again')
  await shot('leftOn')
  await check()
  await key('m')
  await mode('journal')
  await p.waitForSelector('#post:not([hidden])')
  assert.equal(await p.locator('#post [data-goal]').count(),4)
  assert.equal(await p.locator('#post b',{hasText:'Delivered'}).count(),3)
  assert(await p.isVisible('[data-place="35"]'))
  await shot('chartCall')
  await p.click('#post [data-goal="35"]')
  await mode('play')
  await arrive(35,35)
  await hint('Answer flight 715')
  await key('e')
  await check(49)
  await voice('Flight 715')
  await shot('lastFlight')
  if(process.env.LONG){
    await text('#captions','yellow plane',13500)
    await p.waitForTimeout(1335)
    await shot('heardPlane')
    await p.waitForTimeout(899)
    await shot('sawPlane')
    await text('#toast.on','Round complete',15000)
    await shot('afterFlight')
  }
  await p.reload()
  await p.click('#enter')
  // The long take ends facing down the street. Check that Continue
  // preserves that turn, then use the arrow key to return to the booth.
  if(process.env.LONG){
    assert((await save()).pose[3]>.927)
    await p.keyboard.down('ArrowLeft')
  }
  await hint('Listen again')
  if(process.env.LONG)await p.keyboard.up('ArrowLeft')
  await check()
  await key('e')
  await voice('Flight 715')
  await check()
  assert.deepEqual(errors,[])
  console.log('All three deliveries, the call, map, receiver, two notes and the flight record survived reloads')
}catch(e){
  await shot('postFailure')
  console.log('Last checkpoint',await save())
  throw e
}finally{await browser.close()}
