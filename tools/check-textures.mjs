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
    window.bitmaps=[]
    for(const key of ['texImage2D','texSubImage2D']){
      const upload=gl[key]
      gl[key]=function(...args){
        const source=args.at(-1)
        if(source instanceof ImageBitmap&&!document.documentElement.dataset.ready){
          const map={width:source.width,height:source.height,closed:false}
          if(source.width===4096&&source.height===3072){
            map.levels=this.getTexParameter(this.TEXTURE_2D,this.TEXTURE_IMMUTABLE_LEVELS)
            map.wrap=this.getTexParameter(this.TEXTURE_2D,this.TEXTURE_WRAP_S)===this.REPEAT
            map.linear=this.getTexParameter(this.TEXTURE_2D,this.TEXTURE_MIN_FILTER)===this.LINEAR
          }
          bitmaps.push(map)
          queueMicrotask(()=>{map.closed=!source.width&&!source.height})
        }
        return upload.apply(this,args)
      }
    }
    const tracked=new WeakMap()
    const current=ctx=>ctx.getParameter(ctx.TEXTURE_BINDING_2D_ARRAY)
    const real=gl.texStorage3D,upload=gl.texSubImage3D,generate=gl.generateMipmap
    gl.texStorage3D=function(target,levels,format,width,height,depth){
      if(target===this.TEXTURE_2D_ARRAY&&format===this.RGBA8&&width>=256&&width===height){
        let bytes=0
        for(let i=0;i<levels;i++)bytes+=4*depth*Math.max(1,width>>i)*Math.max(1,height>>i)
        const record={width,levels,depth,bytes,layers:[],mips:[],retained:0}
        tracked.set(current(this),record)
        arrays.push(record)
      }
      return real.apply(this,arguments)
    }
    gl.texSubImage3D=function(target,level,x,y,z,w,h,d,format,type,data){
      const record=target===this.TEXTURE_2D_ARRAY&&tracked.get(current(this))
      if(record){
        if(level||x||y||w!==record.width||h!==w||d!==1||format!==this.RGBA||
           type!==this.UNSIGNED_BYTE||data?.byteLength!==4*w*h)
          throw Error('Expected a single uncompressed RGBA layer')
        record.layers.push(z)
        if(data.buffer.transfer){
          queueMicrotask(()=>{if(data.byteLength)record.retained++})
        }
      }
      return upload.apply(this,arguments)
    }
    gl.generateMipmap=function(target){
      const record=target===this.TEXTURE_2D_ARRAY&&tracked.get(current(this))
      if(record)record.mips.push(record.layers.length)
      return generate.apply(this,arguments)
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
    const {records,maps}=await page.evaluate(()=>({records:arrays,maps:bitmaps}))
    // The optional pressure chart loads independently of the title.
    const staticMaps=maps.filter(m=>m.width!==1152||m.height!==576)
    assert.equal(staticMaps.length,8,'Upload the eight static maps before showing the title')
    const sky=maps.find(m=>m.width===4096&&m.height===3072)
    assert(sky?.levels===1&&sky.wrap&&sky.linear,'Expected a full-resolution repeating sky with no mip chain')
    for(const map of maps){
      assert(map.width>0&&map.height>0,'Bitmap was already closed before upload')
      assert(map.closed,'Bitmap left open after upload '+map.width+'×'+map.height)
    }
    let bytes=0
    assert.equal(records.length,expect.length)
    for(const [width,depth] of expect){
      // The two reduced prop arrays have identical dimensions.
      const index=records.findIndex(x=>x.width===width&&x.depth===depth)
      assert(index>=0,JSON.stringify({width,depth,records}))
      const [a]=records.splice(index,1)
      assert.equal(a.levels,1+Math.log2(width))
      assert.equal(a.retained,0,'Decoded pixels retained after upload')
      assert.deepEqual(a.layers.sort((a,b)=>a-b),Array.from({length:depth},(_,i)=>i))
      assert.deepEqual(a.mips,[depth],'Build mips once after the final layer')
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
