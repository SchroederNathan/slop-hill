// Verify the same fixed-step motion both in the browser and at the gate.
// The page's save anchor must never be replaced with a suspended pose.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {bearing,pierPoint,radius,spindle,suspension} from '../world/midway.js'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
try{
  mkdirSync('.work/shots',{recursive:true})
  const page=await browser.newPage({viewport:{width:1380,height:776}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
  const origin=[...pierPoint([0,.398,2.788]),bearing,-.134]
  await page.addInitScript(p=>localStorage.setItem('low-water/1',JSON.stringify({pose:p,progress:7})),origin)
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('#enter')
  await page.click('#enter')
  await page.waitForFunction(()=>window.lab.frame[13]===21)
  await page.keyboard.press('e')
  await page.waitForFunction(()=>window.lab.frame[126]>.28)
  await page.evaluate(()=>window.lab.freeze(true))
  const snap=async(t,yaw,pitch,key)=>{
    const f=await page.evaluate(({t,yaw,pitch})=>{
      const m=window.lab,j=m.journey,sim=j.sim
      let frame=sim.frame()
      const ticks=Math.round(60*(t-frame[126]))
      for(let k=0;k<ticks;k++)sim.drive(1,1,0,0,1,0)
      sim.drive(0,0,yaw-frame[3],pitch-frame[4],0,0)
      frame=j.frame=sim.frame()
      j.t=t
      j.checkpoint()
      j.view.temporal.stable=0
      for(let i=0;i<10;i++)j.draw()
      return {state:[...frame],pose:j.save.pose}
    },{t,yaw,pitch})
    const s=f.state,q=s[127]
    assert(s[126]>0)
    assert(!(s[10]||s[121]))
    assert.equal(s[12],(1<<21)|7)
    const expected=pierPoint([radius*Math.sin(q),spindle[1]-.139-radius*Math.cos(q)-suspension+1.419,0])
    assert(Math.hypot(...expected.map((x,i)=>x-s[i]))<.002)
    assert(Math.abs(f.pose[2]-origin[2])<.01)
    console.log(key,s.slice(0,3).map(x=>x.toFixed(2)),q.toFixed(3))
    await page.screenshot({path:'.work/shots/'+key+'.png'})
  }
  await snap(2.14,.843,-.066,'wheelSeat')
  await snap(13.84,1.014,-.252,'wheelOcean')
  await snap(23.99,2.405,-.292,'wheelCity')
  await snap(31.23,-2.861,-.292,'wheelMill')
  await snap(38.91,1.527,-.183,'wheelYard')
  await page.evaluate(()=>window.lab.freeze(false))
  await page.keyboard.press('e')
  await page.waitForFunction(()=>window.lab.frame[126]===0,null,{timeout:5000})
  const back=await page.evaluate(()=>window.lab.frame)
  assert(Math.hypot(back[0]-origin[0],back[2]-origin[2])<.04)
  assert(back[10])
  assert.deepEqual(errors,[])
  console.log('Disembarked and saved on the platform')
}finally{await browser.close()}
