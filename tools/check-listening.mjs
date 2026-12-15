import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {gallery,reelDeck} from '../world/north-bank.js'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const base=process.env.BASE||'http://127.0.0.1:5174/'
mkdirSync('.work/shots',{recursive:true})
const song=[1,3,2,1,3]
const before=2**45+2**43+2**34+31
async function play(tag,width,height,touch){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  p.setDefaultTimeout(20000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
  p.on('console',a=>{if(a.type()==='error'){errors.push(a.text());console.warn(a.text().slice(0,335))}})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
  const shot=label=>p.screenshot({path:'.work/shots/tape'+tag+label+'.png'})
  const hit=q=>touch?p.tap(q):p.click(q)
  const act=(action,key)=>touch?hit('[data-action="'+action+'"]'):p.keyboard.press(key)
  const watching=()=>p.waitForSelector('#north-view:not([hidden])')
  const done=async()=>{
    await p.waitForSelector('#north-view[hidden]',{state:'attached',timeout:55000})
    await p.waitForSelector('#hint.on')
    assert.match(await p.locator('#hint span').textContent(),/restored tape/)
    const pose=await p.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/1')).pose)
    const [x,,z]=gallery[reelDeck]
    assert(Math.hypot(pose[0]-x,pose[2]-z)<.12)
  }
  const use=()=>touch?hit('[data-action="use"]'):p.keyboard.press('e')
  const wait=code=>p.waitForFunction(code=>document.querySelector('#tape-status').textContent.startsWith(code),code)
  const key=(i,region='keys')=>hit(`#tape-${region} [data-call="${i}"]`)
  try{
    await p.addInitScript(({pose,before,touch})=>{
      if(!localStorage.getItem('the-bell-below/1')){
        localStorage.setItem('the-bell-below/1',JSON.stringify({pose,progress:before,picked:44}))
        localStorage.setItem('the-bell-below/settings',JSON.stringify({
          weather:touch?'nightRain':'sunbreak',volume:1,sway:!touch
        }))
      }
    },{pose:[...gallery[reelDeck],0,-.329],before,touch})
    await p.goto(base,{timeout:90000})
    await p.waitForSelector('#enter',{timeout:90000})
    await hit('#enter')
    await p.waitForSelector('#hint.on')
    assert.match(await p.locator('#hint span').textContent(),/tape 08/)
    await use()
    await p.waitForSelector('#tape')
    await wait('Listen')
    await p.waitForSelector('#call-trace .play')
    await shot('Listen')
    await wait('Repeat')
    const sequence=await p.locator('#call-trace span').allTextContents()
    assert.deepEqual(sequence,['Low','High','Mid','Low','High'])
    await shot('Keys')
    if(!touch){
      await p.keyboard.press('s')
      await wait('Try')
      await wait('Repeat')
      await p.keyboard.press('r')
      await wait('Rewinding')
      await p.keyboard.press('Escape')
      await p.waitForSelector('#tape',{state:'hidden'})
      await p.waitForSelector('#hint.on')
      await use()
      await wait('Listen')
      await wait('Repeat')
    }
    for(const [i,n] of song.entries()){
      if(i===0||i===2)await key(n,'face')
      else if(touch)await key(n)
      else await p.keyboard.press(['','a','s','d'][n])
      if(i<4)await p.waitForFunction(i=>document.querySelectorAll('#call-trace .echoed').length===i+1,i)
      if(i===2)await shot('Reply')
    }
    await p.waitForSelector('#tape',{state:'hidden'})
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('the-bell-below/1')))
    assert.equal(saved.progress,before+2**44)
    assert.equal(saved.picked,-1)
    await watching()
    await p.waitForTimeout(836)
    await shot('Done')
    if(!process.env.QUICK){
      await p.waitForTimeout(1591)
      await act('camera','p')
      await p.waitForSelector('#finder')
      await p.waitForTimeout(224)
      await shot('Spout')
      await act('shutter','Space')
      await p.waitForSelector('#photo-status')
      assert.match(await p.locator('#photo-status').textContent(),/Saved/)
      await act('camera','p')
      await watching()
      await p.waitForTimeout(966)
      await shot('Answer')
      await act('glasses','v')
      await p.waitForSelector('#ocular')
      await act('glasses','v')
      await watching()
      if(tag==='Tall')await hit('[data-action="leave-watch"]')
      else{
        await p.waitForTimeout(4720)
        await shot('Flukes')
      }
      await done()
    }
    if(!touch&&!process.env.QUICK){
      await p.reload({timeout:90000})
      await p.waitForSelector('#enter',{timeout:90000})
      await hit('#enter')
      await p.waitForSelector('#hint.on')
      await use()
      await wait('Playing')
      await watching()
      await use()
      await done()
      await use()
      await wait('Playing')
      await watching()
      await p.keyboard.down('s')
      await p.waitForSelector('#north-view[hidden]',{state:'attached'})
      await p.keyboard.up('s')
      assert(!await p.locator('#tape').isVisible())
      await p.keyboard.press('o')
      await p.waitForSelector('#album .contact')
      assert.equal(await p.locator('#album .contact span').first().textContent(),'Echo Rock')
    }
    assert.deepEqual(errors,[])
    console.log('PASS',tag,sequence,saved.progress)
  }catch(e){
    await shot('Error')
    console.error(tag,await p.evaluate(()=>[document.documentElement.dataset.mode,document.querySelector('#load').textContent,
      document.querySelector('#tape-status').textContent,window.lab?.frame.slice(133)]))
    throw e
  }finally{await p.close()}
}
try{
  for(const [tag,w,h,touch] of [['Wide',1434,814,false],['Tall',390,844,true],['Phone',844,390,true]]){
    if(process.argv[2]&&!process.argv.includes(tag))continue
    await play(tag,w,h,touch)
  }
}finally{await browser.close()}
