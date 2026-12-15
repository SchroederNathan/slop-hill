// Use a controlled presentation clock but send all actions through real
// browser inputs. No mock physics, posed meshes or health injections.
import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const shots=process.env.SHOTS==='1'
mkdirSync('.work/shots',{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1376,height:774}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
  await page.goto(process.env.BASE||'http://127.0.0.1:5174/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,{},{timeout:50000})
  await page.addStyleTag({content:'*{transition:none!important}'})
  await page.click('#enter')
  await page.waitForFunction(()=>document.pointerLockElement)
  await page.evaluate(async()=>{
    await lab.journey.audio.ready
    if(!lab.journey.audio.buffers.foley)throw Error('Missing foley')
    window.played=[]
    const sound=lab.journey.survival.noise
    const play=sound.play.bind(sound)
    sound.play=(...args)=>{played.push(args[0]);return play(...args)}
  })
  const press=key=>page.keyboard.press(key)
  const start=async(id,d,pitch=0,extra=0)=>page.evaluate(([id,d,pitch,extra])=>{
    const {journey:j,world,sim}=lab
    const h=world.haunts[id-1]
    const [x,y,z]=h.here
    j.update=()=>{}
    j.input.clear()
    j.t=8
    j.frame=sim.spawn([x+d*Math.sin(h.yaw),y,z+d*Math.cos(h.yaw),h.yaw,pitch],h.requires+extra)
    j.survival.reset(true)
    j.view.temporal.stable=0
    j.accum=0
    j.hud.reset()
    j.call=null
    window.target=id
    window.step=function(ticks){
      for(let t=0;t<ticks;){
        const step=Math.min(ticks-t,3)
        j.t+=step/60
        j.tick(step/60)
        t+=step
      }
      const f=j.frame,p=f.pulse,a=p.visitors[id-1],body=j.view.cast.members.get(-1)
      const player=body?.motion.points[p.hand>0?0:1]?.clone()
      if(player)body.root.localToWorld(player)
      const gl=j.view.r.getContext()
      if(gl.getError())throw Error('Drawing the company failed')
      if(!f.every(Number.isFinite))throw Error('Invalid observer')
      const fields=['strike','health','energy','side','impactType','impactSerial','danger','contact','contactSerial',
        'swingSerial','hand','guard','inspect','weight','death','safe','mercy','target','glance','approach']
      return {...Object.fromEntries(fields.map(k=>[k,p[k]])),pose:[f[0],f[16],f[2]],progress:f[12],
        look:[f[3],f[4]],close:j.hud.aim.classList.contains('close'),
        visitor:a,player:player?.toArray(),jolt:j.survival.shiver,light:f[11],members:j.view.cast.closest.length}
    }
    return window.step(1)
  },[id,d,pitch,extra])
  const shot=async name=>{
    if(!shots)return
    await page.evaluate(()=>{for(let i=0;i<6;i++)lab.draw()})
    await page.screenshot({path:'.work/shots/street'+name+'.png'})
  }
  const step=n=>page.evaluate(n=>window.step(n),n)
  let f=await start(6,6.68)
  await step(37)
  await shot('Meet')
  await press('KeyF')
  await step(80)
  await shot('Lamp')
  await page.keyboard.down('KeyQ')
  f=await step(34)
  assert(f.inspect>.96)
  await shot('Watch')
  await page.keyboard.up('KeyQ')
  await step(15)
  await page.mouse.down({button:'right'})
  f=await step(23)
  assert(f.guard>.99)
  await shot('Guard')
  await page.mouse.up({button:'right'})
  // Check real street geometry, animation and the on-screen range cue
  // together. A level look must also let the operator follow a low body.
  for(const id of [6,17,5]){
    const a=await start(id,1.84)
    console.log('Ready',a.visitor.kind,a.approach,a.close,a.look)
    assert(a.close&&a.approach>1.7)
    await shot('Aim'+id)
    await page.mouse.down()
    await page.mouse.up()
    for(let k=0;k<21;k++){
      f=await step(1)
      if(f.contactSerial)break
    }
    const travel=Math.hypot(a.pose[0]-f.pose[0],a.pose[2]-f.pose[2])
    const glove=f.player[1]-f.pose[1]
    console.log('Step',f.contact,f.target,travel,glove,f.glance,f.look)
    assert.equal(f.target,id)
    assert.equal(f.contact,'contact')
    assert(f.visitor.resistance<a.visitor.resistance)
    assert(travel>.34&&travel<.78)
    assert.deepEqual(f.look,a.look)
    assert(id===5?glove<1.25&&f.glance<-.4:glove>1.28)
    await shot('Step'+id)
    f=await step(24)
    assert.equal(f.contactSerial,1)
  }
  const far=await start(6,3.13)
  assert(!far.close)
  await press('KeyJ')
  f=await step(24)
  assert.equal(f.contact,'miss')
  assert.equal(f.approach,0)
  assert.equal(f.visitor.resistance,far.visitor.resistance)
  f=await start(6,1.186,-.037)
  await press('KeyF')
  const impacts=[]
  for(const i of [1,2]){
    await page.mouse.down()
    f=await step(31)
    assert(f.weight>.86&&f.strike>.19&&f.strike<.22)
    await shot('Wind'+i)
    await page.mouse.up()
    for(let k=0;k<13&&f.contactSerial<i;k++)f=await step(1)
    console.log('Strike',f.contact,f.hand,f.strike,f.player)
    assert(f.player.every(Number.isFinite))
    impacts.push(f.contact)
    assert(f.contactSerial===i&&f.hand===(i===1?-1:1))
    await shot('Hit'+i)
    await step(7)
    const brine=await page.evaluate(()=>{
      const spray=lab.journey.survival.spray
      return spray.mesh.visible&&spray.cloud.geo.instanceCount
    })
    assert(brine>30)
    await shot('Spray'+i)
    await step(27)
  }
  assert.deepEqual(impacts,['contact','down'])
  f=await step(43)
  assert(f.visitor.down>.96)
  await shot('Fallen')
  f=await start(5,3.62,-.354)
  await press('KeyF')
  f=await step(55)
  assert(f.visitor.still>.97)
  await shot('Stopped')
  await press('KeyF')
  for(let i=0;i<100&&f.visitor.strike<.51;i++)f=await step(4)
  assert(f.visitor.strike>.5)
  await page.keyboard.down('KeyK')
  f=await step(12)
  assert(f.impactType===1&&f.health===100)
  await shot('Parry')
  await page.keyboard.up('KeyK')
  console.log('Creel',f.impactType,f.health,f.visitor.stun)
  f=await start(17,2.37,.08,2**35)
  await press('KeyF')
  await step(51)
  await shot('Toller')
  for(let i=0;i<50&&f.impactSerial===0;i++)f=await step(6)
  console.log('Toller',f.impactType,f.health)
  assert(f.health===55)
  await shot('Hurt')
  for(let i=0;i<83&&!f.death;i++)f=await step(9)
  assert(f.death&&f.health===0)
  await step(42)
  await shot('Fall')
  f=await step(119)
  assert(f.health===100&&f.mercy>2.46&&f.progress===2**35&&f.light)
  await step(44)
  await shot('Wake')
  console.log('Woke at',f.pose,f.health,f.mercy)
  await start(6,7.61)
  await page.keyboard.down('KeyW')
  await step(61)
  await page.keyboard.up('KeyW')
  const footfalls=await page.evaluate(()=>lab.view.steps.geo.instanceCount)
  assert(footfalls>0)
  console.log(footfalls,'water impacts')
  const playback=await page.evaluate(()=>window.played)
  for(const cue of ['swing','strike','boot','catch','creelHeard','tollerCall','hurt','collapse','heart']){
    assert(playback.some(name=>name.startsWith(cue)),cue+' '+playback)
  }
  console.log(playback.length,'positional and operator cues')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
