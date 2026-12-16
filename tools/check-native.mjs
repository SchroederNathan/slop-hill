// Exercise Native using a high-density desktop viewport on a production build.
// No lab object, modified clock or simulation hooks are needed.
import assert from 'node:assert/strict'
import {driver,launchRenderer} from './render-driver.mjs'
import {preset} from '../app/graphics.js'

const base=process.env.BASE||'https://slop-hill.pages.dev/'
const width=Number(process.env.W||1512),height=Number(process.env.H||982)
const dpr=Number(process.env.DPR||2)
const size=[Math.round(width*dpr),Math.round(height*dpr)]
const browser=await launchRenderer()
try{
  const errors=[]
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  page.setDefaultTimeout(90000)
  const view=()=>page.evaluate(()=>{
    const c=document.getElementById('view'),gl=c.getContext('webgl2')
    const graphics=JSON.parse(localStorage.getItem('the-bell-below/settings'))
    return {size:[gl.drawingBufferWidth,gl.drawingBufferHeight],graphics,dpr:devicePixelRatio,
      release:document.querySelector('script[type=module]').src.split('/').at(-1),gl:gl.getError()}
  })
  async function load(){
    await page.goto(base,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>document.documentElement.dataset.ready||!document.querySelector('#retry').hidden)
    assert(await page.isHidden('#retry'),await page.textContent('#load'))
    assert(!await page.evaluate(()=>!!window.lab))
  }
  await load()
  await page.click('#title-actions [data-open=settings]')
  await page.selectOption('#quality','native')
  await page.check('#counter')
  await page.waitForFunction(s=>document.getElementById('render-size').textContent===s,size.join(' × '))
  const native=preset('native')
  for(const run of ['selected','saved']){
    if(run==='saved')await load()
    else await page.click('#settings [data-back]')
    const state=await view()
    assert.equal(state.gl,0)
    assert.equal(state.dpr,dpr)
    assert.deepEqual(state.size,size)
    for(const [key,value] of Object.entries(native))assert.equal(state.graphics[key],value,key)
    assert.equal(state.graphics.counter,true)
    if(process.env.SCRIPT)assert.equal(state.release,process.env.SCRIPT)
    await page.click('#enter')
    await page.waitForSelector('html[data-mode=play]')
    const stats=await page.evaluate(async expected=>{
      const c=document.querySelector('#view')
      const next=()=>new Promise(requestAnimationFrame)
      const press=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}))
      const tap=code=>{press(code,true);press(code,false)}
      const samples=[]
      const begin=await next()
      let last=begin,flash=false,swung=false,turn=false
      press('KeyW',true);press('ShiftLeft',true)
      while(last-begin<10500){
        const now=await next(),t=now-begin
        if(c.width!==expected[0]||c.height!==expected[1])throw Error('Native scale changed')
        if(document.documentElement.dataset.mode!=='play')throw Error('Lost play mode')
        if(t>=1200&&!flash){tap('KeyF');flash=true}
        if(t>=4500&&!swung){press('ShiftLeft',false);tap('KeyJ');swung=true}
        if(t>=6100&&!turn){press('KeyW',false);press('ArrowRight',true);turn=true}
        samples.push(now-last)
        last=now
      }
      press('ArrowRight',false)
      const sorted=samples.toSorted((a,b)=>a-b)
      const cut=t=>+t.toFixed(1)
      return {frames:samples.length,fps:cut(1000*samples.length/(last-begin)),
        p99:cut(sorted[Math.floor(.99*(sorted.length-1))]),max:cut(sorted.at(-1)),
        over50:samples.filter(t=>t>50.5).length,over100:samples.filter(t=>t>100.5).length,
        counter:document.querySelector('#frame-rate').textContent}
    },size)
    assert(stats.frames>25)
    assert(stats.counter.endsWith(size.join(' × ')))
    console.log(driver,browser.version(),state.release,run,width,height,dpr,JSON.stringify(stats))
    await page.keyboard.press('Escape')
    await page.waitForSelector('#pause-menu')
    await page.click('#quit')
    await page.waitForSelector('#enter')
    assert.equal(await page.textContent('#enter span'),'Continue')
    assert.equal((await view()).gl,0)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
