import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  for(const temporary of [false,true]){
    const page=await browser.newPage()
    await page.route('**/test-film',route=>route.fulfill({body:'<canvas width="1234" height="714"></canvas>',contentType:'text/html'}))
    if(temporary)await page.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw new DOMException('Blocked')}}))
    await page.goto('http://127.0.0.1:5173/test-film')
    const saved=await page.evaluate(async ()=>{
      const {Roll,expose}=await import('/app/negatives.js')
      const roll=window.roll=new Roll()
      const canvas=document.querySelector('canvas')
      const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:false,alpha:false})
      gl.clearColor(.8,.2,.6,1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      const pending=expose(canvas,{place:'Quay Street',zoom:4})
      gl.clearColor(0,0,0,1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      const [info,image]=await pending
      const persisted=await roll.keep(info,image)
      const list=await roll.list()
      const thumb=await createImageBitmap(list[0].thumb)
      const full=await createImageBitmap(await roll.image(list[0].id))
      const dst=new OffscreenCanvas(1,1).getContext('2d')
      dst.drawImage(full,0,0,1,1)
      return {persisted,n:list.length,temporary:!!list[0].temporary,pixel:[...dst.getImageData(0,0,1,1).data],
        thumb:[thumb.width,thumb.height],full:[full.width,full.height],place:list[0].place}
    })
    assert.equal(saved.n,1)
    assert.equal(saved.persisted,!temporary)
    assert.equal(saved.temporary,temporary)
    assert.deepEqual(saved.full,[1234,714])
    assert.deepEqual(saved.thumb,[352,204])
    assert(saved.pixel.every((v,i)=>Math.abs(v-[204,51,153,255][i])<=2))
    assert.equal(saved.place,'Quay Street')
    if(!temporary)await page.reload()
    const after=await page.evaluate(async ()=>{
      const {Roll}=await import('/app/negatives.js')
      const roll=window.roll||new Roll()
      const [{id}]=await roll.list()
      const frame=await roll.image(id)
      await roll.remove(id)
      return [frame.type,(await roll.list()).length,Boolean(await roll.image(id))]
    })
    assert.deepEqual(after,['image/jpeg',0,false])
    console.log(temporary?'Temporary':'Persistent',saved.full,saved.pixel,'both sizes removed')
    await page.close()
  }
}finally{await browser.close()}
