// Drive the public game menus, then inspect the real WebGL targets on a
// dev build. BASE can point at Pages, which has no internal lab object.
import {chromium,webkit,firefox} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const driver=process.env.DRIVER||'chromium'
const engine={chromium,webkit,firefox}[driver]
const options=driver==='chromium'?{channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']}:{}
if(driver==='firefox'&&process.platform==='darwin'){
  const home=process.cwd()+'/.work/fx-home'
  mkdirSync(home+'/Library/Application Support/Firefox/Profiles',{recursive:true})
  options.env={...process.env,HOME:home,CFFIXED_USER_HOME:home}
}
const browser=await engine.launch(options)
const base=process.env.BASE||'http://127.0.0.1:5174/'
const dir='.work/display/'
mkdirSync(dir,{recursive:true})
const cases=[['desktop',1480,844,1,false],['phone',390,844,2,true],['wide',844,390,1,true],['small',320,568,1,true]]
try{
  for(const [name,width,height,dpr,touch] of cases){
    if(process.env.CASE&&!process.env.CASE.includes(name))continue
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch&&driver!=='firefox',deviceScaleFactor:dpr})
    page.setDefaultTimeout(22000)
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
    const click=s=>touch?page.tap(s):page.click(s)
    const menu=()=>click('#title-actions [data-open=settings]')
    const go=async()=>{
      await page.goto(base,{timeout:90000})
      await page.waitForSelector('#enter',{timeout:90000})
      if(!touch&&!process.env.BASE){
        const frames=await page.evaluate(()=>{
          const {journey:j,view:v}=lab
          const draw=v.render,prev=j.prev
          let frames=0
          v.render=()=>frames++
          try{
            j.refresh=0
            j.coverTime=j.t
            for(let i=1;i<=120;i++)j.update(prev+i*1000/120)
            return frames
          }finally{v.render=draw;j.prev=performance.now()}
        })
        assert.equal(frames,30)
      }
      await menu()
    }
    const adv=()=>click('#settings [data-open=graphics]')
    const back=async()=>{
      const area=await page.evaluate(()=>document.documentElement.dataset.mode)
      await click('#'+area+' [data-back]')
    }
    const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/settings')))
    const select=(field,value)=>page.selectOption('#'+field,value)
    const check=async(label)=>{
      const state=await page.evaluate(async()=>{
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
        const canvas=document.querySelector('#view'),gl=canvas.getContext('webgl2')
        const current=document.getElementById(document.documentElement.dataset.mode)
        const bad=[...current.querySelectorAll('label,input,button,select')].filter(el=>{
          if(el.id==='reload-textures'&&el.hidden)return false
          const r=el.getBoundingClientRect()
          return r.width<12||r.left<-.1||r.right>innerWidth+.1||el.scrollWidth>el.clientWidth+2
        }).map(el=>el.id||el.innerText)
        const s={bad,size:[canvas.width,canvas.height],gl:gl.getError(),lost:gl.isContextLost(),mode:current.id}
        if(window.lab){
          const {view:v}=lab
          Object.assign(s,{mirror:v.mirror.width,map:v.spot.width,fog:v.fog.volume.width,detail:v.detail,
            atlas:v.motionAtlas.height,canopy:v.motionAtlas.height*v.u.canopyScale.value,
            aa:v.options.temporal,ao:v.options.ao,bloom:v.options.bloom,rays:v.options.rays,gi:v.options.bounce,
            shadow:v.nearSun.width,wet:v.options.water,reflection:v.reflectionLevel})
        }
        return s
      })
      assert.deepEqual(state.bad,[],label)
      assert(!state.lost&&state.gl===0,JSON.stringify(state))
      assert.deepEqual(errors,[])
      if(state.mode==='settings')assert.equal(await page.textContent('#render-size'),state.size.join(' × '))
      return state
    }
    const shot=k=>page.screenshot({path:dir+driver+'-'+name+'-'+k+'.png',scale:'css'})
    try{
      await go()
      assert.equal(await page.inputValue('#quality'),touch?'eco':'balanced')
      await check('opened')
      await shot('start')
      await page.locator('#fog').fill('121')
      await page.locator('#counter').check()
      let last
      for(const tier of touch?['balanced','eco']:['native','ultra','high','balanced','eco']){
        await select('quality',tier)
        const s=await check(tier)
        console.log(name,tier,s.size,s.map,s.mirror,s.fog)
        assert.equal((await stored()).fog,121)
        assert(await page.isChecked('#counter'))
        assert(await page.isHidden('#modified'))
        if(s.map){
          if(last)assert(last.map>=s.map&&last.mirror>=s.mirror&&last.fog>=s.fog)
          const i=['eco','balanced','high','ultra','native'].indexOf(tier)
          assert.equal(s.atlas,(touch?[768,1024,1024,1024,1024]:[1024,1536,2048,2048,2048])[i])
          assert.equal(s.canopy,[768,1280,1536,2048,2048][i]*(touch?.5:1))
          assert.equal(s.wet,tier!=='eco')
          if(tier==='eco')assert(s.map===448&&s.mirror===1&&s.ao===0&&!s.rays)
        }
        last=s
      }
      await select('targetFps','off')
      await page.locator('#renderScale').fill('75')
      const scaled=await check('scaled')
      assert(scaled.size.every((n,i)=>Math.abs(n-last.size[i]*.75)<=1))
      assert(await page.isVisible('#modified'))
      await adv()
      for(const [key,val] of Object.entries({detail:'high',shadows:'medium',volumetrics:'high',occlusion:'low',reflection:'reduced'})){
        await select(key,val)
      }
      for(const id of ['bloom','antiAlias','fireShadows','gi'])await click('#'+id)
      const custom=await check('custom')
      if(custom.map){
        assert.equal(custom.detail,2)
        assert.equal(custom.map,704)
        assert.equal(custom.reflection,1)
        assert(custom.mirror>1&&custom.ao===1&&custom.bloom===0&&!custom.aa&&!custom.gi&&custom.rays)
      }
      assert.equal(await page.inputValue('#textures'),'reduced')
      assert.equal(await page.isVisible('#reload-textures'),!touch)
      await shot('advanced')
      const preferences=await stored()
      await page.reload({timeout:90000})
      await page.waitForSelector('#enter',{timeout:90000})
      await menu()
      assert.deepEqual(await stored(),preferences)
      await adv()
      assert.deepEqual(await check('reload'),custom)
      assert(await page.isHidden('#reload-textures'))
      await select('textures','full')
      assert(await page.isVisible('#reload-textures'))
      await check('pending textures')
      await click('#restore-graphics')
      assert(await page.isDisabled('#restore-graphics'))
      assert.equal(await page.inputValue('#reflection'),'off')
      await back()
      assert.equal(await page.inputValue('#renderScale'),'100')
      assert.equal(await page.inputValue('#fog'),'121')
      assert(await page.isChecked('#counter'))
      await select('quality','balanced')
      await back()
      await click('#enter')
      await page.waitForSelector('#frame-rate')
      assert.match(await page.textContent('#frame-rate'),/^\d+ fps  ·  \d+ × \d+$/)
      await shot('counter')
      const collisions=await page.evaluate(()=>{
        const overlap=(a,b)=>a.right>b.left&&a.left<b.right&&a.top<b.bottom&&a.bottom>b.top
        const box=q=>document.querySelector(q).getBoundingClientRect()
        const blocked=[...document.querySelectorAll('#controls button,#task.on,#bearing-label.on')].filter(el=>{
          const r=el.getBoundingClientRect()
          return r.width&&getComputedStyle(el).visibility!=='hidden'&&overlap(box('#frame-rate'),r)
        }).map(el=>el.id||el.dataset.action)
        if(document.querySelector('#pin.on')&&overlap(box('#pin span'),box('#help')))blocked.push('help')
        return blocked
      })
      assert.deepEqual(collisions,[])
      if(!touch&&!process.env.BASE){
        const proof=await page.evaluate(()=>{
          const {journey:j,view:v}=lab
          const original=v.width
          const observer=new MutationObserver(()=>{})
          observer.observe(v.r.domElement,{attributes:true,attributeFilter:['width','height']})
          j.display.resize()
          const resets=observer.takeRecords().length
          observer.disconnect()
          const advance=(n,time)=>{for(let i=0;i<n;i++)j.display.frame(time)}
          j.display.pace.reset()
          advance(130,1000/26)
          const low=v.width
          advance(510,1000/60)
          const recovered=v.width
          j.tick(1/60)
          const t=v.mirrorTime
          j.t+=1/60
          j.tick(1/60)
          const cached=v.mirrorTime
          j.input.pulse('torch')
          j.t+=1/60
          j.tick(1/60)
          return {original,resets,low,recovered,t,cached,torch:v.mirrorTime}
        })
        console.log('Adaptive & mirror',proof)
        assert.equal(proof.resets,0)
        assert(proof.low<proof.original&&proof.recovered>proof.low&&proof.recovered<=proof.original)
        assert.equal(proof.t,proof.cached)
        assert(proof.torch>proof.cached)
      }
      if(touch)await click('[data-action=pause]')
      else await page.keyboard.press('Escape')
      await page.waitForSelector('#pause-menu')
      await click('#pause-menu [data-open=settings]')
      await click('#counter')
      await back()
      await click('#pause-menu [data-resume]')
      await page.waitForTimeout(700)
      assert(await page.isHidden('#frame-rate'))
      assert.deepEqual(errors,[])
      console.log(name,'round-trip passed')
    }catch(e){
      await shot('failure').catch(()=>{})
      console.error(name,errors)
      throw e
    }finally{await page.close()}
  }
}finally{await browser.close()}
