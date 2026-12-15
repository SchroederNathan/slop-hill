// Compare the JPEG returned by the album with the same rectangle in the
// preview. Include a portrait screen and a drawing buffer resize mid-shot.
import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {chromium,firefox,webkit} from 'playwright'
import {printArea} from '../app/print-frame.js'

const name=JSON.parse(readFileSync('package.json')).name
const base=process.env.BASE||'http://127.0.0.1:'+(name==='low-water'?5173:5174)+'/'
const driver=process.argv[2]||'chromium'
const engine={chromium,firefox,webkit}[driver]
const opts=driver==='chromium'?{channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']}:{}
if(driver==='firefox'&&process.platform==='darwin'){
  const home=process.cwd()+'/.work/fx-home'
  mkdirSync(home+'/Library/Application Support/Firefox/Profiles',{recursive:true})
  opts.env={...process.env,HOME:home,CFFIXED_USER_HOME:home}
}
const browser=await engine.launch(opts)
const dest='.work/print/'
mkdirSync(dest,{recursive:true})
try{
  const sizes=[['desktop',1280,720,false],['phone',390,844,true]]
  for(const [device,width,height,touch] of sizes){
    if(process.env.CASE&&!process.env.CASE.includes(device))continue
    const id=dest+driver+'-'+device+'-'
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,deviceScaleFactor:touch?2:1})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
    page.setDefaultTimeout(65000)
    const click=q=>touch?page.tap(q):page.click(q)
    const mode=value=>page.waitForFunction(value=>document.documentElement.dataset.mode===value,value)
    const key=k=>page.keyboard.press(k)
    const select=(control,choice)=>page.selectOption('#photo-'+control,choice)
    const dimensions=()=>page.evaluate(()=>{
      const canvas=document.getElementById('view')
      return [canvas.width,canvas.height]
    })
    try{
      await page.goto(base)
      await page.waitForSelector('#enter')
      await click('#enter')
      await mode('play')
      await page.waitForTimeout(450)
      await key('x')
      await mode('photo')
      await click('[data-sheet=frame]')
      const [w,h]=await dimensions()
      const settings=touch?[['cinema','high'],['tall','screen']]:
        [['square','screen'],['portrait','high'],['cinema','ultra']]
      if(touch)assert(await page.locator('#photo-size [value=ultra]').isDisabled())
      for(const [crop,size] of settings){
        await select('crop',crop)
        await select('size',size)
        const area=printArea(w,h,width/height,crop,size)
        assert.equal(await page.textContent('#print-size'),area.width+' × '+area.height)
        if(size==='ultra')assert.deepEqual([area.width,area.height],[3840,1728])
        if(touch&&size==='high')assert.deepEqual([area.width,area.height],[1920,864])
        const prefix=id+crop
        await page.waitForTimeout(370)
        await page.screenshot({path:prefix+'-frame.png'})
        await click('#photo-hide')
        const rect=await page.locator('#print-area').boundingBox()
        assert(Math.abs(rect.width/rect.height-area.width/area.height)<.006)
        const proof=await page.screenshot({clip:rect,scale:'css'})
        await page.mouse.click(width/2,height/2)
        await click('#photo-shutter')
        await page.waitForSelector('#photo-status')
        assert.match(await page.textContent('#photo-status'),/Saved/)
        assert.deepEqual(await dimensions(),[w,h])
        assert(await page.locator('#held-photo').isHidden())
        await click('#photo-album')
        await page.locator('.contact').first().click()
        await page.waitForSelector('#download-frame[href]')
        const report=await page.evaluate(async before=>{
          const loaded=async src=>{const img=new Image();img.src=src;await img.decode();return img}
          const img=await loaded(document.getElementById('download-frame').href)
          const preview=await loaded('data:image/png;base64,'+before)
          function pixels(image){
            const canvas=document.createElement('canvas')
            canvas.width=64;canvas.height=36
            const ctx=canvas.getContext('2d')
            ctx.imageSmoothingQuality='high'
            ctx.drawImage(image,0,0,64,36)
            return [...ctx.getImageData(0,0,64,36).data].filter((_,i)=>i%4!==3)
          }
          const a=pixels(preview),b=pixels(img)
          const data=await fetch(img.src).then(r=>r.blob())
          const image=await new Promise(resolve=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.readAsDataURL(data)})
          return {shape:[img.width,img.height],image,error:a.reduce((s,n,i)=>s+Math.abs(n-b[i]),0)/a.length}
        },proof.toString('base64'))
        writeFileSync(prefix+'.jpg',Buffer.from(report.image.split(',')[1],'base64'))
        console.log(name,device,crop,size,report.shape,'average error',report.error.toFixed(2))
        assert.deepEqual(report.shape,[area.width,area.height])
        assert(report.error<8,'The saved field of view differs from the crop')
        await click('#all-frames')
        await click('#album [data-back]')
        await mode('photo')
        assert.equal(await page.inputValue('#photo-crop'),crop)
      }
      await click('#photo-reset')
      assert.equal(await page.inputValue('#photo-size'),'screen')
      assert.equal(await page.inputValue('#photo-crop'),'screen')
      if(!touch){
        await select('size','high')
        await click('[data-sheet=lens]')
        await page.locator('#photo-aperture').fill('4')
        await click('#photo-shutter')
        await page.waitForSelector('#held-photo',{state:'attached'})
        await page.waitForFunction(()=>!document.getElementById('held-photo').hidden)
        await page.setViewportSize({width:912,height:660})
        await page.waitForSelector('#advance',{state:'hidden'})
        assert.deepEqual(await dimensions(),[912,660])
        await click('#photo-album')
        await page.waitForSelector('.contact')
        assert.equal(await page.locator('.contact').count(),settings.length)
        await click('#album [data-back]')
        await mode('photo')
      }
      await click('#photo-exit')
      await mode('play')
      const gl=await page.evaluate(()=>document.querySelector('#view').getContext('webgl2').getError())
      assert.equal(gl,0)
      assert.deepEqual(errors,[])
    }catch(e){
      console.log(await page.evaluate(()=>[document.documentElement.dataset.mode,document.getElementById('photo-status')?.textContent]),errors)
      await page.screenshot({path:id+'failure.jpg'}).catch(()=>{})
      throw e
    }finally{await page.close()}
  }
}finally{await browser.close()}
