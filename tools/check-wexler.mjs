// Start each leg from a saved standing position. Exercise the same WASM,
// camera, input, photograph store and checkpoint path as the public site.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {studio,prints,tray,contact,sight} from '../world/exposures.js'
import {approach} from '../world/bearings.js'
import {build} from '../world/index.js'
import {has} from '../app/story.js'

const base=process.env.BASE||'http://127.0.0.1:5174/'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const {signals}=build(true)
mkdirSync('.work/shots',{recursive:true})
const target=id=>{
  const [x,y,z]=approach[id]
  const q=signals.find(s=>s[0]===id).slice(1,4)
  return [x,y,z,...sight([x,y+1.62,z],q)]
}

async function play(tag,width,height,touch){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  const cdp=await page.context().newCDPSession(page)
  page.setDefaultTimeout(17000)
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,490))}})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
  const click=q=>touch?page.tap(q):page.click(q)
  const act=(label,key)=>touch?click('[data-action='+label+']'):page.keyboard.press(key)
  const mode=k=>page.waitForFunction(k=>document.documentElement.dataset.mode===k,k)
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/1')))
  const visible=q=>page.waitForSelector(q)
  const hidden=q=>page.waitForSelector(q,{state:'hidden'})
  const shot=async label=>{
    await page.waitForTimeout(240)
    await page.screenshot({path:'.work/shots/quest'+tag+label+'.png'})
  }
  const move=async pose=>{
    if(!page.url().startsWith('http'))await page.goto(base,{timeout:90000})
    else{
      await page.evaluate(p=>sessionStorage.setItem('leg',JSON.stringify(p)),pose)
      await page.reload({timeout:90000})
    }
    await page.waitForSelector('#enter',{timeout:90000})
    await click('#enter')
    await mode('play')
    await page.waitForTimeout(373)
  }
  // Touch drags arrive in CSS pixels as on the touch screen. Desktop
  // Chromium can use relative pointer motion or fall back to an arrow key.
  const swipe=async (dx,dy)=>{
    const x=Math.round(width*.44),y=Math.round(height*.51)
    const pointer=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await pointer('touchStart',[{x,y}])
    for(let j=1;j<=5;j++)await pointer('touchMove',[{x:x+j*dx/5,y:y+j*dy/5}])
    await pointer('touchEnd',[])
  }
  const use=async ()=>{
    await visible('#hint.on')
    await act('use','e')
  }
  const match=async ()=>{
    await visible('#finder.registered')
    await page.waitForTimeout(521)
  }
  try{
    const first=target(studio)
    await page.addInitScript(first=>{
      const initial={progress:2**31+2**35+31}
      const state=JSON.parse(localStorage.getItem('the-bell-below/1'))||initial
      if(!sessionStorage.getItem('entered')){
        localStorage.setItem('the-bell-below/settings',JSON.stringify({weather:'sunbreak',sway:false,volume:0}))
        sessionStorage.setItem('entered','1')
        state.pose=first
      }
      const pose=JSON.parse(sessionStorage.getItem('leg'))
      if(pose)state.pose=pose
      sessionStorage.removeItem('leg')
      localStorage.setItem('the-bell-below/1',JSON.stringify(state))
    },first)
    await move(first)
    await shot('Envelope')
    await use()
    await mode('read')
    assert.equal(await page.textContent('#read h2'),'The fourth frame')
    assert.equal(await page.locator('#proofs figure').count(),3)
    await shot('Letter')
    await click('#read [data-back]')
    await mode('play')
    assert.equal((await saved()).picked,39)
    await act('map','m')
    await visible('#negatives')
    assert.equal(await page.locator('#negatives img').count(),3)
    await shot('Film')
    await click('#negatives [data-goal="39"]')
    await mode('play')
    if(!touch){
      await move(target(tray))
      await use()
      await visible('#toast.on')
      assert.match(await page.textContent('#toast'),/blank/)
      assert(!has((await saved()).progress,tray))
    }
    for(const [k,p] of prints.entries()){
      // The first mark starts well out of alignment. The other two need
      // zoom changes, including the 1.35× step on the gallery.
      const pose=contact(p)
      if(!k)pose[3]+=.261
      await move(pose)
      if(!k){
        await act('camera','p')
        await visible('#match')
        await shot('Pan')
        assert.match(await page.textContent('#guide-print'),/Pan right/)
        if(touch)await swipe(Math.round(.261*Math.min(width,height)/2.76),0)
        else{
          await page.keyboard.down('ArrowRight')
          try{await visible('#finder.registered')}finally{await page.keyboard.up('ArrowRight')}
        }
      }else{
        await act('camera','p')
        await visible('#match')
        await shot('Zoom'+k)
        assert.match(await page.textContent('#guide-print'),/Zoom to/)
        if(k===1&&!touch){
          await act('shutter','Space')
          await visible('#photo-status')
          assert(!has((await saved()).progress,p.id))
        }
        for(let j=0;j<[0,3,1][k];j++)await act('closer','Equal')
      }
      await match()
      await shot('Match'+k)
      await act('shutter','Space')
      await visible('#photo-status')
      await shot('Done'+k)
      const state=await saved()
      assert(has(state.progress,p.id))
      assert(has(state.progress,31)&&has(state.progress,35))
      assert.equal(state.picked,p.id+1)
      await act('camera','p')
      await hidden('#finder')
      console.log(tag,p.title,'exposed and checkpointed')
    }
    await move(target(tray))
    await use()
    await page.waitForTimeout(1824)
    await shot('Wet')
    await page.waitForTimeout(2649)
    await shot('Printed')
    await mode('read')
    assert.equal(await page.textContent('#read h2'),'The other shore')
    await shot('Answer')
    await click('#read [data-back]')
    await mode('play')
    assert(has((await saved()).progress,tray))
    await move([-1.82,0,31.8,-.059,.116])
    await act('camera','p')
    for(let j=0;j<3;j++)await act('stock','t')
    await page.waitForFunction(()=>document.querySelector('.film-value').textContent==='High Water')
    await page.waitForTimeout(1231)
    await shot('Reward')
    await act('shutter','Space')
    await act('album','o')
    await mode('album')
    await visible('#contact-sheet .contact')
    assert.equal(await page.locator('.contact').count(),touch?4:5)
    await shot('Saved')
    await click('.contact')
    await visible('#download-frame[href]')
    assert.match(await page.textContent('#photo-spec'),/High Water/)
    await shot('Box')
    await click('#remove-frame')
    await click('#discard-frame')
    await hidden('#lightbox')
    await click('#album [data-back]')
    await visible('#finder')
    await act('camera','p')
    await act('map','m')
    await click('#film-tab')
    await click('#negatives [data-goal="42"]:last-child')
    await mode('read')
    await visible('#proofs img')
    assert(has((await saved()).progress,tray))
    assert.deepEqual(errors,[])
    console.log(tag,'envelope, all photos, development, reload, High Water stock, album, delete, journal')
  }catch(error){
    console.error(tag,await page.evaluate(()=>[document.documentElement.dataset.mode,...['#hint','#guide-print','#photo-status','#read h2'].map(s=>document.querySelector(s)?.textContent)]))
    await shot('Error')
    throw error
  }finally{await page.close()}
}
try{
  for(const spec of [['Wide',1324,744,false],['Tall',390,844,true],['Short',844,390,true]]){
    if(!process.env.CASE||process.env.CASE.includes(spec[0]))await play(...spec)
  }
}finally{await browser.close()}
