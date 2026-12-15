// Exercise locks, collecting a note, replay, and a fully populated book
// with the browser in charge of both input and layout.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {approach} from '../world/bearings.js'
import {calls,records,notes,archive,has,briefing,current,available} from '../app/story.js'
import voices from '../world/voices.js'
const b=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const all=(2**50-1)-2**4-2**16
assert.deepEqual(archive(all),records)
assert.deepEqual(Object.values(calls).sort((a,b)=>a-b),voices.map((_,n)=>n))
assert(records.every(k=>has(all,k)))
assert.equal(current(0),35)
assert.equal(current(all),-1)
assert.equal(available(0,1),false)
assert.equal(available(2**35,27),true)
assert.equal(available(2**35+2,15),false)
assert.equal(available(all,26),true)
mkdirSync('.work/shots',{recursive:true})
async function run(width,height,touch){
  const p=await b.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const err=[]
  p.on('pageerror',e=>{err.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')err.push(m.text().slice(0,711))})
  const click=s=>touch?p.tap(s,{timeout:5000}):p.click(s,{timeout:5000})
  const shot=name=>process.env.SHOTS?p.screenshot({path:`.work/shots/book${width}${name}.png`}):null
  await p.goto('http://127.0.0.1:5174/')
  await p.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:44000})
  await p.addStyleTag({content:'*{transition:none!important}'})
  await click('#enter')
  await p.evaluate(async()=>{
    const j=lab.journey
    j.update=()=>{}
    await j.audio.ready
    window.advance=()=>{
      const dt=.05
      j.t+=dt
      j.tick(dt)
    }
  })
  const move=async(id,bits=0)=>p.evaluate(({id,bits,a})=>{
    const {world,sim,journey:j}=lab
    const [,x,y,z]=world.signals.find(s=>s[0]===id)
    const [u,v,w]=a
    if(j.mode!=='play')j.resume()
    j.input.clear();j.audio.stopVoice();j.call=null;j.hud.reset()
    j.survival.reset(true);j.accum=0
    j.frame=sim.spawn([u,v,w,Math.atan2(u-x,w-z),Math.atan2(y-v-1.62,Math.hypot(u-x,w-z))],bits)
    for(let k=0;k<4;k++)advance()
    if(j.frame[13]!==id)throw Error('Wrong focus '+id+' got '+j.frame[13])
  },{id,bits,a:approach[id]})
  const use=async()=>{
    if(touch)await click('[data-action="use"]')
    else await p.keyboard.press('e')
    return p.evaluate(()=>{
      advance()
      const j=lab.journey
      return [j.frame[14],j.hud.picked,j.mode,j.call?.id,j.frame[12]]
    })
  }
  const map=async()=>{
    if(touch)await click('[data-action="map"]')
    else await p.keyboard.press('m')
  }
  for(const [id,goal] of [[15,35],[29,28],[18,17],[26,15],[1,35],[14,35],[27,35]]){
    await move(id)
    assert.deepEqual((await use()).slice(0,3),[128+id,goal,'play'])
  }
  await move(35)
  await map()
  assert.equal(await p.textContent('.briefing'),briefing(0))
  assert.equal(await p.locator('#targets button:disabled').count(),5)
  await shot('First')
  await click('[data-goal="35"]')
  assert.deepEqual(await use(),[35,-1,'play',9,2**35])
  await p.evaluate(()=>{lab.journey.t+=1.27;advance()})
  assert(await p.evaluate(()=>!!lab.journey.call.point))
  await shot('Call')
  await map()
  assert.equal(await p.locator('#targets button:disabled').count(),2)
  await click('[data-record="35"]')
  assert((await p.textContent('#read .writing')).includes('I was still here.'))
  await shot('Transcript')
  await click('#replay')
  assert.deepEqual(await p.evaluate(()=>[lab.journey.mode,lab.journey.call.id]),['play',9])
  assert.equal(await p.evaluate(()=>lab.journey.call.point),null)
  await move(9)
  assert.deepEqual((await use()).slice(0,3),[9,-1,'read'])
  assert(await p.isHidden('#replay'))
  assert.equal(await p.textContent('#read h2'),notes[9][0])
  await click('#paper-actions [data-back]')
  await move(35,all)
  await map()
  assert.equal(await p.textContent('.briefing'),briefing(all))
  assert.equal(await p.locator('[data-record]').count(),records.length)
  assert.equal(await p.locator('#papers button').count(),Object.keys(notes).length)
  assert.equal(await p.locator('#targets button:disabled').count(),0)
  await shot('Complete')
  for(const id of records){
    await click(`[data-record="${id}"]`)
    const track=voices[calls[id]]
    assert.equal(await p.textContent('#read .place'),track.speaker)
    assert.equal(await p.textContent('#read .writing'),track.captions.map(r=>r[2]).join('\n\n'))
    assert(await p.isVisible('#replay'))
    await click('#paper-actions [data-back]')
  }
  await click('[data-record="48"]')
  await click('#replay')
  assert.equal(await p.evaluate(()=>lab.journey.call.id),14)
  assert.deepEqual(err,[])
  console.log(width,height,'Seven locks, first call, note, all sixteen transcripts, and replay verified')
  await p.close()
}
try{
  await run(1440,810,false)
  await run(390,844,true)
  if(process.env.COMPACT)await run(844,390,true)
}finally{await b.close()}
