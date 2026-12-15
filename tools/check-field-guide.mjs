import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
mkdirSync('.work/shots',{recursive:true})
try{
  for(const touch of [false,true]){
    const p=await browser.newPage({isMobile:touch,hasTouch:touch,viewport:touch?{width:390,height:844}:{width:1440,height:860}})
    p.on('pageerror',e=>errors.push(String(e)))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
    await p.goto(process.env.BASE||'http://127.0.0.1:5174/')
    const hit=selector=>touch?p.tap(selector):p.click(selector)
    await p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:75000})
    await hit('#enter')
    if(touch)await hit('[data-action=pause]')
    else await p.keyboard.press('Escape')
    await p.waitForSelector('#pause-menu')
    const dims=touch?[[390,844],[320,568],[844,390],[667,375],[768,1024],[1024,768]]:[[1440,860],[1280,720],[1024,600],[800,600],[640,420]]
    for(const [width,height] of dims){
      await p.setViewportSize({width,height})
      const open='#pause-menu [data-open=field-guide]'
      await hit(open)
      await p.waitForSelector('#field-guide')
      const result=await p.evaluate(async()=>{
        await document.fonts.ready
        const panel=document.querySelector('#field-guide')
        const seen={},outside=[]
        for(const el of panel.querySelectorAll('dt,dd,svg,button,h2,h3')){
          const b=el.getBoundingClientRect()
          if(b.left<0||b.right>innerWidth+.5||!b.width||!b.height||el.scrollWidth>el.clientWidth+1)
            outside.push(el.outerHTML.slice(0,100))
          if(el.tagName==='DT')seen[el.innerText]=el.nextElementSibling.innerText
        }
        return {outside,icons:[...panel.querySelectorAll('svg')].map(s=>s.getAttribute('aria-label')),seen,
          overflow:panel.scrollWidth-panel.clientWidth}
      })
      assert.deepEqual(result.outside,[],width+'x'+height+JSON.stringify(result.outside))
      assert.equal(result.overflow,0)
      assert.equal(Object.keys(result.seen).length,25)
      if(touch){
        for(const key of ['Strike','Guard','Check watch','Photo mode'])assert(result.icons.includes(key))
      }else{
        assert.equal(result.seen['Photo mode'],'X')
        assert.equal(result.seen.Guard,'Hold right click / K')
        assert.equal(result.seen.Strike,'Click / J')
      }
      if(process.env.SHOTS)await p.screenshot({path:'.work/shots/help'+width+'.png'})
      await p.locator('#guide-note').scrollIntoViewIfNeeded()
      assert(await p.locator('#guide-note').evaluate(n=>n.getBoundingClientRect().bottom<=innerHeight+1))
      if(touch)await hit('#field-guide [data-back]')
      else await p.keyboard.press('Escape')
      await p.waitForSelector('#pause-menu')
    }
    await hit('#pause-menu [data-resume]')
    await p.waitForFunction(()=>document.documentElement.dataset.mode==='play')
    console.log(touch?'Touch':'Keyboard',dims.length,'screens. All controls, scroll, back, resume passed.')
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
