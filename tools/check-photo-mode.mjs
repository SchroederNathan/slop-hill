// Exercise the public controls, read back the downloaded JPEG and compare
// colours to an actual browser screenshot. BASE can point at a Pages build.
import {chromium,webkit,firefox} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
const game=JSON.parse(readFileSync('package.json')).name
// SLOP HILL still reads the original saves after the title change.
const settingsKey=(game==='slop-hill'?'the-bell-below':game)+'/settings'
const base=process.env.BASE||'http://127.0.0.1:'+(game==='low-water'?5173:5174)+'/'
const dir='.work/photo-mode/'
mkdirSync(dir,{recursive:true})
const driver=process.env.DRIVER||'chromium'
const engine={chromium,webkit,firefox}[driver]
const opts=driver==='chromium'?{channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']}:{}
if(driver==='firefox'&&process.platform==='darwin'){
  const home=process.cwd()+'/.work/fx-home'
  mkdirSync(home+'/Library/Application Support/Firefox/Profiles',{recursive:true})
  opts.env={...process.env,HOME:home,CFFIXED_USER_HOME:home}
}
const browser=await engine.launch(opts)
const cases=[['desktop',1440,810,false],['tall',390,844,true],['wide',844,390,true],['tiny',320,568,true]]
try{
  for(const [name,width,height,touch] of cases){
    if(process.env.CASE&&!process.env.CASE.includes(name))continue
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,acceptDownloads:true})
    const errors=[],stem=dir+driver+'-'+name
    page.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message)})
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,512))}})
    page.setDefaultTimeout(25000)
    const click=q=>touch?page.tap(q):page.click(q)
    const key=k=>page.keyboard.press(k)
    const visible=q=>page.waitForSelector(q)
    const gone=q=>page.waitForSelector(q,{state:'hidden'})
    const mode=target=>page.waitForFunction(m=>document.documentElement.dataset.mode===m,target)
    const change=(field,value)=>page.locator('#photo-'+field).fill(String(value))
    const value=field=>page.inputValue('#photo-'+field)
    const tab=async sheet=>{
      await click('[data-sheet='+sheet+']')
      await visible('#sheet-'+sheet)
      assert.equal(await page.locator('.photo-tabs [aria-pressed=true]').count(),1)
    }
    const frame=async id=>{
      if(!process.env.BASE)await page.waitForFunction(()=>lab.journey.refresh<=0&&!lab.journey.photos.working)
      else await page.waitForTimeout(810)
      return page.screenshot({path:stem+'-'+id+'.png'})
    }
    // Use the same browser decoder for both files. Compare the central and
    // peripheral image at a low-pass scale, excluding JPEG grain differences.
    const pixels=bytes=>page.evaluate(async file=>{
      const image=new Image()
      image.src='data:image/'+file
      await image.decode()
      const canvas=document.createElement('canvas')
      canvas.width=80;canvas.height=45
      const ctx=canvas.getContext('2d')
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(image,0,0,80,45)
      return [...ctx.getImageData(0,0,80,45).data].filter((_,i)=>i%4!==3)
    },(bytes[0]===255?'jpeg':'png')+';base64,'+bytes.toString('base64'))
    const diff=(a,b)=>a.reduce((d,x,i)=>d+Math.abs(x-b[i]),0)/a.length
    const moment=()=>page.evaluate(()=>window.lab?[lab.time,...lab.frame.slice(0,18),lab.journey.frame.pulse?.health??0]:null)
    const tap=(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y)
    const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),settingsKey)
    const clean=async id=>{
      await key('h')
      await gone('#photo-tools')
      await gone('#photo-status')
      const shot=await pixels(await frame(id))
      await key('h')
      await visible('#photo-tools')
      return shot
    }
    try{
      await page.addInitScript(k=>localStorage.setItem(k,JSON.stringify({sway:false,volume:0,flashes:false})),settingsKey)
      await page.goto(base,{timeout:90000})
      await page.waitForSelector('#enter',{timeout:90000})
      await click('#enter')
      await mode('play')
      await page.waitForTimeout(365)
      if(touch){
        await click('[data-action=camera]')
        await visible('#finder')
        await click('[data-action=photo]')
      }else await key('x')
      await mode('photo')
      await visible('#photo-tools')
      const frozen=await moment()
      await gone('#thirds')
      assert.equal(await value('fog'),'100')
      await frame('scene')
      for(const sheet of ['scene','lens','film','frame']){
        await tab(sheet)
        if(sheet==='frame')await page.screenshot({path:stem+'-frame.png'})
        const bad=await page.locator('#photo button:visible,#photo select:visible,#photo input:visible').evaluateAll(items=>items.filter(el=>{
          const r=el.getBoundingClientRect()
          const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
          return r.left<-.5||r.right>innerWidth+.5||!el.contains(top)
        }).map(b=>b.id||b.textContent))
        assert.deepEqual(bad,[])
      }
      await tab('scene')
      await page.getByRole('slider',{name:'Fog density',exact:true}).press('Home')
      assert.equal(await value('fog'),'0')
      if(!process.env.BASE)await page.waitForFunction(()=>lab.view.u.mist.value===0)
      const clear=await clean('clear')
      await change('fog',250)
      const bank=await clean('bank')
      const delta=diff(clear,bank)
      console.log(name,'fog change',delta.toFixed(2))
      assert(delta>2.5)
      await change('fog',73)
      await click('#keep-fog')
      assert.equal((await saved()).fog,73)
      await change('fog',51)
      await change('rain',83)
      await change('ev',.7)
      await click('#photo-grid')
      await visible('#thirds')
      await tap(Math.floor(width*.41),Math.floor(height*.38))
      await visible('#focus-point')
      await tab('lens')
      assert.equal(await value('aperture'),'4')
      assert(Number(await value('focus'))>0)
      await change('zoom',3)
      await change('roll',-4)
      await change('focus',51)
      await change('aperture',3)
      await frame('lens')
      await tab('film')
      await page.selectOption('#photo-stock','2')
      await change('warmth',29)
      await change('bloom',164)
      await change('grain',42)
      await frame('film')
      if(!touch){
        await page.mouse.move(width*.3,height*.3)
        await page.mouse.down()
        await page.mouse.move(width*.35,height*.323,{steps:5})
        await page.mouse.up()
        await key('ArrowLeft')
        await key('Equal')
        assert.equal(await value('zoom'),'4')
        await key('Minus')
      }
      if(!process.env.BASE){
        const camera=await page.evaluate(()=>{
          const {view:v,journey:j}=lab
          return [v.u.rain.value,v.u.whiteBalance.value.x,v.options.bloom,v.temporal.u.grainAmount.value,
            j.photos.lens.u.manualFocus.value,j.photos.lens.fNumber,!!document.pointerLockElement]
        })
        assert.equal(camera[0],.83)
        assert(camera[1]>1&&camera[2]>.15)
        assert.deepEqual(camera.slice(3),[.42,8,2.8,false])
      }
      const composed=await clean('preview')
      await click('#photo-shutter')
      await visible('#photo-status')
      assert.match(await page.textContent('#photo-status'),/Saved/)
      assert.deepEqual(await moment(),frozen)
      await click('#photo-album')
      await visible('.contact')
      await click('.contact')
      await visible('#download-frame[href]')
      assert.match(await page.textContent('#photo-spec'),/f\/2.8.*Amber/)
      const data=await page.evaluate(async()=>{
        const blob=await fetch(document.getElementById('download-frame').href).then(r=>r.blob())
        return new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(blob)})
      })
      const jpg=Buffer.from(data.split(',')[1],'base64')
      assert.equal(jpg.readUInt16BE(0),0xffd8)
      writeFileSync(stem+'-print.jpg',jpg)
      const difference=diff(composed,await pixels(jpg))
      console.log(name,'print error',difference.toFixed(2))
      assert(difference<8)
      await click('#all-frames')
      await click('#album [data-back]')
      await mode('photo')
      assert.equal(await value('fog'),'51')
      assert.equal(await value('warmth'),'29')
      assert.deepEqual(await moment(),frozen)
      await click('#photo-reset')
      assert.equal(await value('fog'),'100')
      assert.equal(await value('focus'),'0')
      assert.equal(await value('roll'),'0')
      await gone('#thirds')
      await click('#photo-hide')
      await gone('#photo-tools')
      await tap(55,150)
      await visible('#photo-tools')
      if(touch)await click('#photo-exit')
      else await key('Escape')
      await mode('play')
      if(touch){
        await visible('#finder')
        await click('[data-action=camera]')
      }
      await gone('#finder')
      if(!process.env.BASE){
        await page.waitForFunction(t=>lab.time>t,frozen[0])
        assert.deepEqual(await page.evaluate(()=>{
          const v=lab.view
          return [v.options.rain,v.u.whiteBalance.value.toArray(),v.temporal.u.grainAmount.value,
            v.r.getContext().getError(),lab.journey.photos.active]
        }),[null,[1,1,1],1,0,false])
      }
      if(touch)await click('[data-action=pause]')
      else await key('Escape')
      await mode('pause-menu')
      await click('[data-open=photo]')
      await mode('photo')
      assert.equal(await value('fog'),'73')
      await click('#photo-exit')
      await mode('pause-menu')
      await click('#pause-menu [data-open=settings]')
      assert.equal(await page.inputValue('#fog'),'73')
      assert.deepEqual(errors,[])
      console.log(game,name,'held time, focus, film, album, clean JPEG and resume passed')
    }catch(e){
      await page.screenshot({path:stem+'-failure.jpg'}).catch(()=>{})
      throw e
    }finally{await page.close()}
  }
}finally{await browser.close()}
