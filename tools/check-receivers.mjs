import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {build} from '../world/index.js'
import {sight} from '../world/exposures.js'
import {approach} from '../world/bearings.js'
import {band} from '../world/receivers.js'
const base=process.env.BASE||'http://127.0.0.1:5174/'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const {signals}=build(true)
const pose=id=>{
  const [x,y,z]=approach[id]
  return [x,y,z,...sight([x,y+1.62,z],signals.find(n=>n[0]===id).slice(1,4))]
}
mkdirSync('.work/shots',{recursive:true})
async function test(tag,width,height,touch){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,
    reducedMotion:tag==='Tall'?'reduce':'no-preference'})
  const cdp=await page.context().newCDPSession(page)
  const errors=[]
  page.setDefaultTimeout(16000)
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,300))}})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/1')))
  const click=q=>touch?page.tap(q):page.click(q)
  const use=()=>touch?click('[data-action=use]'):page.keyboard.press('e')
  const shot=name=>page.screenshot({path:'.work/shots/fm'+tag+name+'.png'})
  const hidden=q=>page.waitForSelector(q,{state:'hidden'})
  const show=q=>page.waitForSelector(q)
  const mhz=async ()=>Math.round(10*parseFloat(await page.textContent('#freq')))
  const drag=async n=>{
    const amount=4.7*n
    const y=height*.335,x=(width-amount)*.5
    const event=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await event('touchStart',[{x,y}])
    for(let i=1;i<=4;i++)await event('touchMove',[{x:x+i*amount/4,y}])
    await event('touchEnd',[])
  }
  try{
    await page.addInitScript(positions=>{
      if(!sessionStorage.getItem('leg'))sessionStorage.setItem('leg','0')
      const id=Number(sessionStorage.getItem('leg'))
      const data=JSON.parse(localStorage.getItem('the-bell-below/1'))||{progress:2**41}
      localStorage.setItem('the-bell-below/1',JSON.stringify({...data,pose:positions[id]}))
      localStorage.setItem('the-bell-below/settings',JSON.stringify({volume:0,weather:'still'}))
    },band.map((_,id)=>pose(id)))
    let progress=2**41
    for(const id of [0,2,3]){
      const freq=band[id]
      if(id===0)await page.goto(base,{timeout:90000})
      else{
        await page.evaluate(id=>sessionStorage.setItem('leg',String(id)),id)
        await page.reload({timeout:90000})
      }
      await page.waitForSelector('#enter',{timeout:90000})
      await click('#enter')
      await show('#hint.on')
      const before=await saved()
      await use()
      await show('#radio')
      await page.waitForTimeout(638)
      await shot('Start'+id)
      const start=await mhz(),dir=Math.sign(freq-start)
      assert.equal(start,freq>964?903:995)
      const box=await page.locator('#radio').boundingBox()
      assert(box.x+box.width<=width&&box.y+box.height<=height&&box.x>=0&&box.y>=0)
      if(!id){
        if(touch)await click('#leave-radio')
        else await page.keyboard.press('e')
        await hidden('#radio')
        await page.waitForTimeout(412)
        await show('#hint.on')
        await use()
        await show('#radio')
        await page.waitForTimeout(470)
      }
      const button='[data-tune="'+dir+'"]'
      if(touch)await click(button)
      else await page.keyboard.press(dir>0?'d':'a')
      await page.waitForFunction(f=>Number(document.querySelector('#freq').textContent)*10===f,start+dir)
      if(touch)await drag(28*dir)
      else await page.keyboard.press(dir>0?'d':'a',{delay:454})
      await page.waitForTimeout(105)
      let delta=freq-await mhz()
      assert(Math.abs(delta)<Math.abs(freq-start)-1)
      if(touch){
        while(Math.abs(delta)>10){
          await drag(dir*Math.min(Math.floor(.8*width/4.7),Math.abs(delta)-3))
          await page.waitForTimeout(85)
          const prior=delta
          delta=freq-await mhz()
          assert(Math.abs(delta)<Math.abs(prior))
        }
        for(let j=0;j<Math.abs(delta);j++)await click(button)
      }else{
        await page.evaluate(n=>{
          for(let i=0;i<Math.abs(n);i++)window.dispatchEvent(new WheelEvent('wheel',{deltaY:-Math.sign(n)}))
        },delta)
      }
      await page.waitForTimeout(248)
      await shot('Hold'+id)
      await hidden('#radio')
      await show('#captions')
      await page.waitForTimeout(351)
      const after=await saved()
      progress+=2**id
      assert.equal(after.progress,progress)
      assert(before.pose.every((v,k)=>Math.abs(v-after.pose[k])<.007))
      await shot('End'+id)
      console.log(tag,id,'tuned',freq/10,'MHz, restored camera and checkpoint')
    }
    assert.deepEqual(errors,[])
  }catch(e){await shot('Failed');throw e}
  finally{await page.close()}
}
try{
  const filter=process.argv.slice(2)
  for(const row of [['Wide',1376,774,false],['Tall',390,844,true],['Short',844,390,true],['Compact',360,568,true]]){
    if(!filter.length||filter.includes(row[0]))await test(...row)
  }
}finally{await browser.close()}
