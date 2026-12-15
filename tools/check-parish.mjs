// The two memorials share the player's save. Ringing the bell must not
// clear an unrelated note or lose the first radio when converting to f32.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {routes} from './routes.mjs'
import {build} from '../world/index.js'
import {strikes} from '../app/bell.js'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
const world=build(true)
assert.equal(strikes.length,2)
assert(strikes[0]>.25&&strikes[1]>1.28)
try{
  const page=await browser.newPage({viewport:{width:1350,height:760}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,450))})
  const load=async(id,p,initial=0)=>{
    const [,x,y,z]=world.signals.find(s=>s[0]===id)
    const dx=x-p[0],dz=z-p[2]
    const pose=[...p,Math.atan2(-dx,-dz),Math.atan2(y-p[1]-1.6,Math.hypot(dx,dz))]
    await page.addInitScript(({pose,initial,id})=>{
      if(location.search!=='?visit='+id)return
      const prev=JSON.parse(localStorage.getItem('the-bell-below/1')||'null')
      localStorage.setItem('the-bell-below/1',JSON.stringify({pose,progress:prev?.progress??initial}))
    },{pose,initial,id})
    await page.goto('http://127.0.0.1:5174/?visit='+id)
    await page.waitForSelector('#enter')
    await page.click('#enter')
    await page.waitForFunction(id=>lab.frame[13]===id,id,{timeout:9000})
    await page.keyboard.press('e')
    await page.waitForFunction(id=>!!(lab.frame[12]&(1<<id)),id,{timeout:5500})
    assert.equal(await page.evaluate(()=>lab.frame[14]),id)
  }
  await load(24,routes.boats.at(-2),1)
  await page.waitForFunction(()=>!document.getElementById('read').hidden)
  assert.match(await page.locator('#read').innerText(),/One boat each/i)
  await page.keyboard.press('Escape')
  await load(26,routes.chimes.at(-2))
  const data=await page.evaluate(async()=>{
    const {journey:j,view}=lab
    await j.audio.ready
    return {mask:lab.frame[12],saved:JSON.parse(localStorage.getItem('the-bell-below/1')).progress,
      stamp:view.bellAt,audio:j.audio.available}
  })
  assert.equal(data.mask,1+(1<<24)+(1<<26))
  assert.equal(data.mask,data.saved)
  assert(data.audio&&Number.isFinite(data.stamp))
  assert.deepEqual(errors,[])
  console.log('Read the vigil note, reloaded and rang the bell. Saved',data.mask,'strikes',strikes.map(t=>t.toFixed(3)))
}finally{await browser.close()}
