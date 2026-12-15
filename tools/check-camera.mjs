// Walk the public input path. No calls to the development camera.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync,readFileSync} from 'node:fs'
mkdirSync('.work/shots',{recursive:true})
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  for(const [name,width,height,touch] of [['Cam',1440,810,false],['Slim',844,390,true],['Tall',390,844,true]]){
    if(process.env.CASE&&!process.env.CASE.includes(name))continue
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,acceptDownloads:true})
    const errors=[]
    page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,960))}})
    page.setDefaultTimeout(9000)
    const click=q=>touch?page.tap(q):page.click(q)
    const act=(s,key)=>touch?click('[data-action='+s+']'):page.keyboard.press(key)
    const visible=q=>page.waitForSelector(q)
    const shot=async label=>{
      await page.waitForTimeout(210)
      await page.screenshot({path:'.work/shots/camera'+name+label+'.png'})
    }
    const clear=async q=>page.waitForSelector(q,{state:'hidden'})
    const take=async ()=>{
      await act('shutter','Space')
      await visible('#photo-status')
      assert.match(await page.textContent('#photo-status'),/Saved/)
    }
    const begin=async ()=>{
      await page.waitForSelector('#enter',{timeout:90000})
      await click('#enter')
      await visible('#hud')
    }
    const empty=async ()=>{
      if(touch){
        await act('pause','Escape')
        await click('#pause-menu [data-open="album"]')
      }else await act('album','o')
      await visible('#empty-roll')
      await click('#take-picture')
      await visible('#finder')
    }
    await page.addInitScript(()=>{
      if(!localStorage.getItem('the-bell-below/1')){
        localStorage.setItem('the-bell-below/settings',JSON.stringify({weather:'sunbreak',sway:false,volume:0}))
        localStorage.setItem('the-bell-below/1',JSON.stringify({pose:[11.212,0,-75.347,-.088,-.069],progress:0}))
      }
    })
    await page.goto(process.env.BASE||'http://127.0.0.1:5174/',{timeout:90000})
    await begin()
    await shot('Open')
    await empty()
    await act('camera','p')
    await clear('#finder')
    await act('glasses','v')
    await visible('#ocular')
    await act('camera','p')
    await visible('#finder')
    await clear('#ocular')
    assert.equal(await page.textContent('#finder-scale'),'4×')
    await act('aperture','q')
    await act('closer','Equal')
    await act('closer','Equal')
    assert.equal(await page.textContent('#finder-scale'),'6×')
    await page.waitForTimeout(440)
    await shot('Focus')
    await take()
    await shot('Saved')
    await act('stock','t')
    await act('wider','Minus')
    await page.waitForTimeout(410)
    await take()
    await act('album','o')
    await visible('.contact:nth-child(2)')
    await shot('Album')
    assert.equal(await page.locator('.contact').count(),2)
    await click('.contact')
    await visible('#download-frame[href]')
    assert.match(await page.textContent('#photo-spec'),/f\/2.*Silver/)
    await shot('Box')
    if(touch)await click('#next-frame')
    else await page.keyboard.press('ArrowRight')
    await visible('#download-frame[href]')
    assert.match(await page.textContent('#photo-spec'),/Colour/)
    if(!touch){
      const [download]=await Promise.all([page.waitForEvent('download'),click('#download-frame')])
      const bytes=readFileSync(await download.path())
      assert.equal(bytes.readUInt16BE(0),0xffd8)
      assert(bytes.byteLength>45500)
      assert(download.suggestedFilename().endsWith('.jpg'))
    }
    await click('#remove-frame')
    await click('#keep-frame')
    await clear('#discard')
    await click('#all-frames')
    await click('#album [data-back]')
    await visible('#finder')
    assert.equal(await page.textContent('#finder-scale'),'5×')
    await act('camera','p')
    await clear('#finder')
    await act('glasses','v')
    await visible('#ocular')
    await page.waitForFunction(()=>document.querySelector('#ocular-scale').textContent==='4×')
    await act('pause','Escape')
    await visible('#pause-menu')
    if(!touch){
      // Retain one old Blob print alongside the byte-backed format.
      await page.evaluate(async name=>{
        const db=await new Promise((resolve,reject)=>{
          const task=indexedDB.open(name)
          task.onsuccess=()=>resolve(task.result)
          task.onerror=()=>reject(task.error)
        })
        const tx=db.transaction(['prints','negatives'],'readwrite')
        const list=tx.objectStore('prints'),images=tx.objectStore('negatives')
        const first=list.openCursor()
        first.onsuccess=()=>{
          const record=first.result.value
          const asJpeg=bytes=>new Blob([bytes],{type:'image/jpeg'})
          record.thumb=asJpeg(record.thumb)
          first.result.update(record)
          const img=images.get(record.id)
          img.onsuccess=()=>images.put(asJpeg(img.result),record.id)
        }
        await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)})
        db.close()
      },'the-bell-below/photographs')
    }
    await page.reload({timeout:90000})
    await begin()
    await act('pause','Escape')
    await click('#pause-menu [data-open="album"]')
    for(let n=2;n>0;n--){
      await visible('.contact:nth-child('+n+')')
      await click('.contact')
      await visible('#download-frame[href]')
      await click('#remove-frame')
      await click('#discard-frame')
      await clear('#lightbox')
    }
    await visible('#empty-roll')
    await click('#album [data-back]')
    await visible('#pause-menu')
    await click('#pause-menu [data-resume]')
    await visible('#hud')
    assert.deepEqual(errors,[])
    console.log(name,'optics, two exposures, saved album, enlargement, deletion, resume')
    await page.close()
  }
}finally{await browser.close()}
