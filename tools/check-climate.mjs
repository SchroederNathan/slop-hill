import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'
import {forecasts,forecast} from '../app/climate.js'
for(const choice of forecasts){
  let prev=0,lo=1,hi=0
  for(let i=0;i<36000;i++){
    const {rain,cloud,night}=forecast(i*.1,choice)
    for(const k of [rain,cloud,night])assert(k>=0&&k<=1)
    if(i)assert(Math.abs(rain-prev)<.031)
    prev=rain
    lo=Math.min(lo,rain)
    hi=Math.max(hi,rain)
  }
  if(choice==='passing')assert(lo===0&&hi>.995)
  if(choice==='sunbreak'||choice==='moonlight')assert(hi===0)
  if(choice==='squall'||choice==='nightRain')assert(lo>.785)
}

const base=process.env.BASE||'http://127.0.0.1:5174/'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1238,height:726},
      isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1460))})
    const click=selector=>mobile?page.tap(selector):page.click(selector)
    const menu=()=>click('#title-actions [data-open=settings]')
    const expectation=mobile?'sunbreak':'passing'
    await page.goto(base,{timeout:90000})
    await page.waitForSelector('#enter',{timeout:90000})
    await menu()
    assert.equal(await page.inputValue('#weather'),expectation)
    assert.deepEqual(await page.locator('#weather option').evaluateAll(items=>items.map(i=>i.value)),forecasts)
    for(const choice of forecasts){
      await page.selectOption('#weather',choice)
      await page.waitForTimeout(282)
      const s=await page.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/settings')))
      assert.equal(s.weather,choice)
      if(mobile)assert(!s.flashes)
      if(!process.env.BASE){
        const light=await page.evaluate(()=>{
          const v=window.lab.view
          return [v.u.night.value,v.u.rain.value,v.u.sunTint.value.x,v.rain.visible]
        })
        if(choice==='nightRain'||choice==='moonlight')assert.equal(light[0],1)
        if(choice==='nightRain'||choice==='squall')assert(light[1]>.789&&light[3]&&light[2]<.109)
        if(choice==='sunbreak')assert(light[1]===0&&!light[3]&&light[2]>.99)
      }
    }
    await page.reload({timeout:90000})
    await page.waitForSelector('#enter',{timeout:90000})
    await menu()
    assert.equal(await page.inputValue('#weather'),'nightRain')
    await click('#settings [data-back]')
    await click('#enter')
    await page.waitForTimeout(615)
    await page.screenshot({path:'.work/shots/'+(mobile?'touch':'desktop')+'NightRain.png'})
    assert.deepEqual(errors,[])
    console.log(mobile?'touch':'desktop',expectation,'→ night rain, restored and playable')
    await page.close()
  }
}finally{await browser.close()}
