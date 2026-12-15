import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {start} from '../app/simulation.js'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
mkdirSync('.work/shots',{recursive:true})
const screens=[[1440,810],[390,844],[844,390],[812,720],[768,1024],[320,568],[1920,620],[1600,1050],[640,375],[1024,768],[700,710]]
async function test(saved){
  const p=await browser.newPage({viewport:{width:1440,height:810}})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1600))})
  p.on('pageerror',e=>{errors.push(String(e));console.error(e)})
  if(saved)await p.addInitScript(pose=>localStorage.setItem('the-bell-below/1',JSON.stringify({pose,progress:2**15})),start)
  const label=saved?'return':'cover'
  await p.goto(process.env.BASE||'http://127.0.0.1:5174/')
  await p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:54000})
  await p.addStyleTag({content:'*{transition:none!important}'})
  await p.evaluate(async()=>{
    await document.fonts.ready
    if(window.lab)lab.journey.update=()=>{}
  })
  assert.equal(await p.getAttribute('#intro h1 img','alt'),'SLOP HILL')
  assert.match(await p.title(),/^SLOP HILL/)
  assert.equal(await p.innerText('#enter span'),saved?'Continue':'Begin')
  assert.equal(await p.isVisible('#new'),saved)
  await p.mouse.move(3,3)
  for(const [width,height] of screens){
    await p.setViewportSize({width,height})
    const issues=await p.evaluate(({t,saved})=>{
      if(window.lab){
        lab.journey.t=t
        lab.journey.resize()
        for(let i=0;i<8;i++)lab.draw()
        const active=[...lab.view.cast.members.values()].filter(m=>m.active)
        if(active.length!==Number(saved))return ['Unexpected presence in the square']
      }
      const seen=[],problems=[]
      for(const el of document.querySelectorAll('#intro h1, #title-actions button, #headphone, #mute')){
        const b=el.getBoundingClientRect()
        if(!b.width)continue
        const id=el.id||el.tagName+' '+el.textContent
        for(const [a,x] of seen){
          if(Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1&&Math.min(a.right,b.right)>Math.max(a.left,b.left)+1)
            problems.push(id+' and '+x+' overlap')
        }
        if(b.top<0||b.left<0||b.right>innerWidth+.1||b.bottom>innerHeight+.1)problems.push(id+' clipped')
        seen.push([b,id])
      }
      return problems
    },{t:width%7+3.62,saved})
    if(issues.length)errors.push({label,width,height,issues})
    if(process.env.SHOTS)await p.screenshot({path:`.work/shots/${label}${width}.png`})
  }
  await p.close()
  console.log(label,screens.length,'screens')
}
try{
  await test(false)
  await test(true)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
