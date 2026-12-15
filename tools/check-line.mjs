import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {circuit,station} from '../world/luggage.js'
import {approach} from '../world/bearings.js'
import {build} from '../world/index.js'
import {distance} from '../app/routes.js'
const world=build(true)
for(let j=0;j<1024;j++){
  const a=station(j*circuit/1024),b=station((j+1)*circuit/1024)
  const dist=distance(a.p,b.p)
  assert(Math.abs(dist-circuit/1024)<.0006)
  assert(a.p[1]>3.695)
  assert(Number.isFinite(a.yaw))
}
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
const page=await browser.newPage({viewport:{width:1440,height:810}})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>errors.push(e.message))
const base=process.env.BASE||'http://127.0.0.1:5174/'
const check=async s=>page.waitForFunction(s=>document.querySelector('#hint.on span')?.textContent===s,s,{timeout:4500})
const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/1')))
const press=k=>page.keyboard.press(k)
const wait=n=>page.waitForTimeout(n)
mkdirSync('.work/shots',{recursive:true})
try{
  await page.goto(base)
  await page.waitForSelector('#enter')
  const [x,y,z]=approach[27],[,u,v,w]=world.signals.find(s=>s[0]===27)
  const pose=[x,y,z,Math.atan2(x-u,z-w),Math.atan2(v-y-1.62,Math.hypot(x-u,z-w))]
  await page.evaluate(pose=>localStorage.setItem('the-bell-below/1',JSON.stringify({pose,progress:1})),pose)
  await page.reload()
  await page.click('#enter')
  await check('Start the luggage line')
  await wait(370)
  await page.screenshot({path:'.work/shots/armOff.png'})
  await press('e')
  await check('Stop the luggage line')
  await wait(1445)
  await page.screenshot({path:'.work/shots/armOn.png'})
  await press('m')
  await page.waitForSelector('#sheet')
  const checkpoint=await save()
  assert.equal(checkpoint.progress,(1<<27)|1)
  assert(checkpoint.line[0]>.33&&checkpoint.line[1]>.64)
  await page.reload()
  await page.click('#enter')
  await check('Stop the luggage line')
  await wait(715)
  await press('e')
  await check('Start the luggage line')
  await wait(1934)
  await press('m')
  await page.waitForSelector('#sheet')
  const end=await save()
  assert.equal(end.progress,1)
  assert(end.line[0]>checkpoint.line[0]+1.2&&end.line[1]===0)
  assert.deepEqual(errors,[])
  console.log('Saved the moving line at',checkpoint.line[0].toFixed(2),'m and stopped at',end.line[0].toFixed(2),'m')
}finally{await browser.close()}

