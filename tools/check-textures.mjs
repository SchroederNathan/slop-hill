// Observe the texture storage WebGL actually allocates, including mip
// levels. This check needs no development hooks and also runs on Pages.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const base=process.env.BASE||'http://127.0.0.1:5174/'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  page.setDefaultTimeout(90000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  const play=async()=>{
    await back()
    await page.click('#enter')
    await page.waitForSelector('html[data-mode=play]')
  }
  await page.addInitScript(()=>{
    window.arrays=[]
    const gl=WebGL2RenderingContext.prototype
    const real=gl.texStorage3D
    gl.texStorage3D=function(target,levels,format,width,height,depth){
      if(target===this.TEXTURE_2D_ARRAY&&format===this.RGBA8&&width>=256&&width===height){
        let bytes=0
        for(let i=0;i<levels;i++)bytes+=4*depth*Math.max(1,width>>i)*Math.max(1,height>>i)
        arrays.push({width,levels,depth,bytes})
      }
      return real.apply(this,arguments)
    }
  })
  const click=id=>page.click(id)
  const menu=async()=>{
    await page.waitForSelector('#enter')
    await click('#title-actions [data-open=settings]')
    await click('#settings [data-open=graphics]')
  }
  const back=async()=>{
    await click('#graphics [data-back]')
    await click('#settings [data-back]')
  }
  const measure=async reduced=>{
    const expect=[[1024,64],[512,32],[512,124],[1024,7],[1024,6]].map(([w,n])=>[reduced?w/2:w,n])
    expect.push([256,124])
    const records=await page.evaluate(()=>arrays)
    let bytes=0
    for(const [width,depth] of expect){
      const a=records.find(x=>x.width===width&&x.depth===depth)
      assert(a,JSON.stringify({width,depth,records}))
      assert.equal(a.levels,1+Math.log2(width))
      bytes+=a.bytes
    }
    console.log(reduced?'Reduced':'Full',Math.round(bytes/1048576)+' MiB in six material arrays')
    return bytes
  }
  const get=key=>page.evaluate(key=>localStorage.getItem('the-bell-below/'+key),key)
  const reload=async()=>{
    await Promise.all([page.waitForEvent('domcontentloaded'),click('#reload-textures')])
    await menu()
    assert(await page.isHidden('#reload-textures'))
  }
  await page.goto(base)
  await menu()
  assert.equal(await page.inputValue('#textures'),'full')
  const full=await measure(false)
  await page.selectOption('#textures','reduced')
  assert(await page.isVisible('#reload-textures'))
  assert.equal(await measure(false),full)
  await reload()
  const reduced=await measure(true)
  assert(reduced<.35*full)
  assert.equal(await page.inputValue('#quality'),'balanced')
  assert.equal(await page.inputValue('#textures'),'reduced')
  await play()
  await page.keyboard.press('Escape')
  await click('#pause-menu [data-open=settings]')
  await page.locator('#fog').fill('141')
  await click('#settings [data-open=graphics]')
  await page.selectOption('#textures','full')
  assert.match(await page.textContent('#reload-textures'),/Save/)
  await reload()
  assert.equal(await measure(false),full)
  assert.equal(await page.textContent('#enter span'),'Continue')
  const saved=await get('settings'),checkpoint=await get('1')
  assert(JSON.parse(checkpoint).pose)
  const lean=new URL(base)
  lean.searchParams.set('quality','performance')
  lean.searchParams.set('from','trailer')
  await page.goto(lean.href)
  await menu()
  assert.equal(await page.inputValue('#quality'),'eco')
  assert.equal(await page.inputValue('#textures'),'reduced')
  assert.equal(await page.inputValue('#fog'),'141')
  assert.equal(await measure(true),reduced)
  assert.equal(await get('settings'),saved)
  assert.equal(await get('1'),checkpoint)
  assert.equal(new URL(page.url()).search,'?from=trailer')
  await page.reload()
  await menu()
  assert.equal(await page.inputValue('#quality'),'balanced')
  assert.equal(await measure(false),full)
  assert.deepEqual(errors,[])
  console.log('Textures, pending reload, checkpoint, one-time Performance link and restored settings passed')

  // Lose the actual playing context while the pointer is captured. The
  // retry must boot with a smaller allocation and leave the save intact.
  await play()
  await page.evaluate(()=>document.querySelector('#view').getContext('webgl2')
    .getExtension('WEBGL_lose_context').loseContext())
  await page.waitForSelector('#retry')
  assert.match(await page.textContent('#retry'),/Performance/)
  await page.waitForFunction(()=>!document.pointerLockElement)
  assert.equal(await page.getAttribute('html','data-mode'),'loading')
  assert.equal(errors.length,1,JSON.stringify(errors))
  assert.match(errors.shift(),/graphics device was interrupted/)
  await Promise.all([page.waitForEvent('domcontentloaded'),click('#retry')])
  await menu()
  assert.equal(await page.inputValue('#quality'),'eco')
  assert.equal(await page.inputValue('#textures'),'reduced')
  assert.equal(await measure(true),reduced)
  assert.equal(await get('settings'),saved)
  assert.equal(await page.textContent('#enter span'),'Continue')
  assert.deepEqual(JSON.parse(await get('1')).pose,JSON.parse(checkpoint).pose)
  await play()
  assert(!await page.evaluate(()=>document.querySelector('#view').getContext('webgl2').isContextLost()))
  assert.deepEqual(errors,[])
  console.log('Device interruption, Performance retry and Continue passed')
}finally{await browser.close()}
