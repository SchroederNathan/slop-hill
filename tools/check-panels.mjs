// Browser-level input, visibility, save bits and physical registration.
// Start each experiment at a surveyed approach. The normal walk is tested separately.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {approach} from '../world/bearings.js'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const shots=process.env.SHOTS==='1'
mkdirSync('.work/shots',{recursive:true})
const first=2**35,found=first+2+2**14+2**27,wired=found+2**15
const has=(bits,id)=>Math.floor(bits/2**id)%2===1
async function exercise(width,height,touch){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,650))})
  const press=key=>p.keyboard.press(key)
  const click=sel=>touch?p.tap(sel,{timeout:3200}):p.click(sel,{timeout:3200})
  const shot=async name=>{
    if(!shots)return
    await p.evaluate(()=>{for(let i=0;i<5;i++)lab.draw()})
    await p.screenshot({path:`.work/shots/panel${width}${name}.png`})
  }
  await p.goto('http://127.0.0.1:5174/')
  await p.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,{},{timeout:40000})
  const copy=()=>p.locator('#counterfoil').evaluate(c=>c.toDataURL())
  assert(await p.isHidden('#claim-copy'))
  const ticket=await copy()
  assert(ticket.length>10000)
  await p.addStyleTag({content:'*{transition:none!important}'})
  await click('#enter')
  if(!touch)await p.waitForFunction(()=>document.pointerLockElement,{},{timeout:3100})
  await p.evaluate(async()=>{
    const j=lab.journey
    j.update=()=>{}
    await j.audio.ready
    window.step=count=>{
      for(let t=0;t<count;t+=4){
        const dt=Math.min(4,count-t)/60
        j.t+=dt;j.tick(dt)
      }
      const f=j.frame
      if(!f.every(Number.isFinite)||j.view.r.getContext().getError())throw Error('Invalid simulation or drawing')
      const clipped=Array.from(document.querySelectorAll('#shift button,#shift h2,#shift .fine,#observations')).filter(b=>{
        const r=b.getBoundingClientRect()
        return r.width>0&&(r.left<-.01||r.top<-.01||r.right>innerWidth+.1||r.bottom>innerHeight+.1)
      }).map(el=>el.id||el.textContent)
      if(clipped.length)throw Error('Controls outside the device '+clipped)
      return {...f.panel,scene:j.coda.active,focus:f[13],event:f[14],bits:f[12],visible:!j.shift.el.hidden,
        camera:j.view.camera.fov,open:j.openField,grip:f.pulse.guard,guard:f.pulse.safe,
        swinging:f.pulse.swingSerial,kit:!!j.view.cast.members.get(-1)?.active,
        caption:j.shift.desc.textContent,saved:JSON.parse(localStorage.getItem('the-bell-below/1')).progress}
    }
  })
  const step=n=>p.evaluate(n=>window.step(n),n)
  const go=async(id,bits)=>{
    const pose=await p.evaluate(({id,bits,p})=>{
      const {journey:j,world,sim}=lab
      if(j.mode!=='play')j.resume()
      j.t=9;j.accum=0;j.call=null;j.coda.reset()
      j.shift.reset()
      j.hud.reset()
      j.input.clear()
      j.audio.stopVoice()
      j.survival.reset(true)
      const [,u,v,w]=world.signals.find(s=>s[0]===id)
      const [x,y,z]=p
      j.frame=sim.spawn([x,y,z,Math.atan2(x-u,z-w),Math.atan2(v-y-1.62,Math.hypot(x-u,z-w))],bits)
      j.view.temporal.stable=0
      return window.step(10)
    },{id,bits,p:approach[id]})
    assert.equal(pose.focus,id)
    if(touch)await click('[data-action="use"]')
    else await press('KeyE')
    const f=await step(44)
    assert.equal(f.id,id)
    assert(f.visible&&f.guard&&!f.kit)
    assert.equal(f.swinging,pose.swinging)
    await p.waitForFunction(()=>!document.pointerLockElement,{},{timeout:2500})
    return f
  }
  const command=async(c,ticks=10,force=false)=>{
    const move=typeof c==='number'
    if(touch||force)await click(move?`[data-step="${c}"]`:`[data-shift="${c}"]`)
    else await press(move?c<0?'KeyA':'KeyD':{use:'KeyE',other:'KeyR',leave:'Escape',detail:'KeyH'}[c])
    return step(ticks)
  }
  const finish=async(id,event=id)=>{
    const result=await command('use',56)
    assert.equal(result.event,event)
    assert.equal(result.id,0)
    assert(has(result.bits,id)&&has(result.saved,id))
    assert(!result.visible)
    if(id===26){
      assert(result.scene&&!result.kit)
      await p.waitForFunction(()=>!document.pointerLockElement,null,{timeout:2300})
      return result
    }
    assert(Math.abs(result.camera-result.open)<.001)
    assert(result.kit)
    if(!touch)await p.waitForFunction(()=>document.pointerLockElement,{},{timeout:2500})
    return result
  }
  const point=async(id,k)=>{
    const [x,y]=await p.evaluate(async({id,k})=>{
      const j=lab.journey
      const {jack}=await import('/world/benches.js')
      const {plus,rot}=await import('/world/build.js')
      const {p,yaw}=lab.world.benches[id]
      const a=(k-2.5)*.9
      const local=id===15?[jack(k),.084,.036]:[.267+Math.sin(a)*.081,-.012+Math.cos(a)*.081,.018]
      const v=j.view.camera.position.clone().fromArray(plus(p,rot(local,yaw))).project(j.view.camera)
      return [innerWidth*(1+v.x)/2,innerHeight*(1-v.y)/2]
    },{id,k})
    if(touch)await p.touchscreen.tap(x,y)
    else await p.mouse.click(x,y)
    return step(23)
  }

  // Both inspection and the escape key must leave the original control scheme intact.
  await go(1,first)
  assert((await command('use')).error>0)
  await command('leave')
  if(!touch){
    await p.waitForFunction(()=>document.pointerLockElement,{},{timeout:2900})
    await p.keyboard.down('KeyK')
    assert((await step(32)).grip>.92)
    await p.keyboard.up('KeyK')
  }
  await go(1,first)
  assert.equal((await point(1,3)).choice,3)
  await shot('Clinic')
  assert.match((await command('detail')).caption,/04.18/)
  await shot('Read')
  await finish(1)
  await go(14,first)
  await p.waitForFunction(()=>lab.view.reelStatus==='ready',{},{timeout:7200})
  const spin=await command('other',47)
  assert(spin.roll&&spin.choice>0)
  let s=await command('use')
  assert(!s.roll&&!s.error)
  for(let k=s.choice;k<12;k++)await command(1)
  assert.equal(await p.evaluate(()=>lab.view.reelIndex),12)
  await shot('Film')
  await finish(14)
  await go(27,first)
  assert(await p.isVisible('#claim-copy'))
  assert((await copy())===ticket,'The claim copy changed when the panel opened')
  await shot('Ticket')
  assert((await command('other',51)).roll)
  s=await command('use',119)
  assert(s.still)
  while(s.choice>0&&s.choice<=9)s=await command(1,6)
  s=await step(413)
  assert(s.choice===0&&s.still)
  await shot('Claim')
  await command('detail')
  await shot('Compare')
  await finish(27)
  await go(15,found)
  assert.deepEqual((await point(15,3)).plugs,[4,0,0])
  assert((await point(15,3)).error>0)
  await command('other')
  await point(15,3)
  await point(15,0)
  await shot('Board')
  await point(15,5)
  assert((await step(5)).error)
  await command('other')
  await command(1)
  await finish(15)
  await go(26,wired)
  await shot('Sealed')
  await command('use')
  assert.equal((await command(1)).latch,false)
  await command('leave')
  await go(26,wired+13)
  await command(-1)
  await shot('Entry')
  assert((await command('use')).latch)
  await shot('Sign')
  await finish(26,48)
  await shot('Ring')
  if(touch)await click('#halt')
  else await press('Escape')
  assert(await p.isVisible('#pause-menu'))
  assert(!await p.isVisible('#recover'))
  await click('#pause-menu [data-resume]')
  if(touch)await click('#skip')
  else await press('KeyE')
  assert(await p.isVisible('#ending'))
  assert.equal(await p.textContent('#ending h2'),'Two entries')
  await click('#ending [data-resume]')
  const restored=await step(17)
  assert(!restored.scene&&restored.kit&&Math.abs(restored.open-restored.camera)<1e-8,JSON.stringify(restored))
  if(!touch)await p.waitForFunction(()=>document.pointerLockElement,null,{timeout:2400})
  assert.deepEqual(errors,[])
  console.log('Reread, recover controls, solve all five instruments and sign for two names',width,height)
  await p.close()
}
try{
  await exercise(1440,810,false)
  await exercise(390,844,true)
  await exercise(844,390,true)
  if(process.env.COMPACT)await exercise(320,568,true)
}finally{await browser.close()}
