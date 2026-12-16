// Compare the browser's title gradients to the same print with the fade
// applied in the final pass. Freeze history and grain for each pair.
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {driver,launchRenderer} from './render-driver.mjs'

const browser=await launchRenderer()
const viewport=process.env.TALL?{width:504,height:820}:{width:1024,height:576}
try{
  const page=await browser.newPage({viewport,reducedMotion:'no-preference'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:90000})
  await page.evaluate(()=>{
    const j=lab.journey
    window.advance=j.update
    j.update=()=>{}
    document.querySelector('#intro').hidden=true
    document.querySelector('#shade').style.transition='none'
  })
  async function capture(opacity,gpu){
    await page.evaluate(async({opacity,gpu})=>{
      const v=lab.view,shade=document.querySelector('#shade')
      shade.hidden=gpu
      shade.style.opacity=String(opacity)
      v.temporal.u.titleShade.value=gpu?opacity:0
      v.screen(v.temporal.present,null)
      for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
    },{opacity,gpu})
    return sharp(await page.screenshot()).removeAlpha().raw().toBuffer()
  }
  for(const opacity of [1,.55,.1,0]){
    const reference=await capture(opacity,false),actual=await capture(opacity,true)
    let peak=0,sum=0
    for(let i=0;i<reference.length;i++){
      const d=Math.abs(actual[i]-reference[i])
      peak=Math.max(peak,d)
      sum+=d
    }
    console.log(driver,opacity,{peak,mean:sum/reference.length})
    assert(peak<=4&&sum/reference.length<1)
    if(!opacity)assert.equal(peak,0)
  }
  await page.evaluate(()=>{
    const j=lab.journey
    document.querySelector('#intro').hidden=false
    const shade=document.querySelector('#shade')
    shade.hidden=false
    shade.removeAttribute('style')
    window.values=[]
    j.update=function(now){
      advance.call(this,now)
      if(this.mode==='play')values.push(this.view.temporal.u.titleShade.value)
    }
  })
  await page.click('#enter')
  await page.waitForFunction(()=>values.length>2&&values.at(-1)===0)
  const values=await page.evaluate(()=>window.values)
  assert(values[0]>0&&values.every((v,i)=>v>=0&&v<=1&&(!i||v<=values[i-1])))
  assert(await page.isHidden('#shade'))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(()=>lab.journey.toTitle())
  assert(await page.isVisible('#shade'))
  await page.click('#enter')
  const state=await page.evaluate(()=>[!!lab.journey.entryFade,lab.view.temporal.u.titleShade.value,lab.view.r.getContext().getError()])
  assert.deepEqual(state,[false,0,0])
  assert.deepEqual(errors,[])
  console.log(driver,'entry frames',values.length,'reduced motion and return to title passed')
}finally{await browser.close()}
