import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {titles,calls} from '../app/story.js'
import {approach} from '../world/bearings.js'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const progress=[0,1,2,3,14,15,27,35].reduce((a,b)=>a+2**b,0)
mkdirSync('.work/shots',{recursive:true})
const p=await browser.newPage()
const errors=[]
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,2048))})
p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
const when=check=>p.waitForFunction(check,null,{timeout:40000})
async function run(width,height,steady){
  await p.setViewportSize({width,height})
  const picture=async(id,part)=>{
    if(!process.env.SHOTS)return
    await p.screenshot({path:`.work/shots/ending${width}x${id}${part}.png`})
  }
  for(const id of [46,47,48]){
    const setup=await p.evaluate(({approach,progress,id,steady})=>{
      const {sim,world,journey:j}=lab
      if(j.mode!=='play')j.resume()
      j.t=5.91
      j.save.elapsed=0
      j.settings.sway=!steady
      j.input.clear()
      j.accum=0
      j.hud.reset()
      j.survival.reset(true)
      const [x,y,z]=approach
      const [,u,v,w]=world.signals.find(a=>a[0]===26)
      j.frame=sim.spawn([x,y,z,Math.atan2(x-u,z-w),Math.atan2(v-y-1.62,Math.hypot(x-u,z-w))],progress)
      window.advance=(n=4)=>{
        for(let k=0;k<n;k+=4){
          const dt=Math.min(n-k,4)/60
          j.t+=dt
          j.tick(dt)
        }
      }
      advance(9)
      if(j.frame[13]!==26)throw Error('No bell at tower')
      j.input.pulse('use');advance(20)
      j.input.switches.send(id-46)
      j.input.switches.send('use')
      j.input.switches.send('use')
      advance(44)
      return {track:j.call.id,active:j.coda.active,pose:Array.from(j.frame.slice(0,5)),at:j.coda.start}
    },{approach:approach[26],progress,id,steady})
    assert.equal(setup.track,calls[id])
    assert(setup.active)
    await p.keyboard.down('w')
    await p.keyboard.down('j')
    await p.keyboard.press('m')
    await p.keyboard.press('p')
    for(const [age,name,expected] of [[.67,'Bell',0],[5.18,'First',1],[10.93,'Turn',2],[14.189,'Last',2]]){
      const s=await p.evaluate(({age,pos})=>{
        const j=lab.journey,v=j.view
        j.t=j.coda.start+age-4/60
        window.advance(4)
        for(let n=0;n<6;n++)j.draw()
        const f=j.frame
        if(!j.coda.active||j.mode!=='play'||f.pulse.strike||!f.pulse.safe)throw Error('Lost cinematic control')
        if(pos.some((val,k)=>Math.abs(f[k]-val)>.001))throw Error('Operator moved during shot')
        if(!v.camera.matrixWorld.elements.every(Number.isFinite)||v.r.getContext().getError())throw Error('Bad render')
        if(v.cast.members.get(-1)?.active)throw Error('Kit should be out of shot')
        const caption=document.getElementById('captions')
        const bounds=caption.getBoundingClientRect()
        if(bounds.width&&(bounds.left<0||bounds.right>innerWidth||bounds.top<0||bounds.bottom>innerHeight))throw Error('Caption clipped')
        return {shot:j.coda.shot,actor:v.cast.closest[0]?.kind??'',water:!!v.highWater,
          light:v.u.flashOn.value,caption:caption.hidden?'':caption.lastElementChild.textContent}
      },{age,pos:setup.pose})
      assert.equal(s.shot,expected)
      assert.equal(s.light,+!expected)
      assert.equal(s.water,id===48&&expected>0)
      assert.equal(s.actor,expected===2?({46:'Clerk',47:'Toller',48:''})[id]:'')
      if(name==='First'){
        assert(s.caption)
        if(id===47)await when(()=>lab.view.reelStatus==='ready')
      }
      if(name==='First'||name==='Last')await p.evaluate(()=>{for(let n=0;n<6;n++)lab.draw()})
      await picture(id,name)
    }
    await p.keyboard.up('j');await p.keyboard.up('w')
    const out=await p.evaluate(()=>{
      const j=lab.journey
      j.t=j.coda.end
      advance()
      for(let i=0;i<6;i++)j.draw()
      return [j.mode,j.view.highWater,j.view.inReturn,j.view.camera.fov,j.openField,j.input.cinematic,j.view.finder,
        JSON.parse(localStorage.getItem('the-bell-below/1')).progress]
    })
    assert.deepEqual(out.slice(0,3),['ending',false,false])
    assert(Math.abs(out[3]-out[4])<1e-7)
    assert.deepEqual(out.slice(5),[false,null,progress+2**26+2**id])
    assert.equal(await p.textContent('#ending h2'),titles[id])
    await picture(id,'Book')
    await p.click('#ending [data-resume]')
    await p.keyboard.down('q')
    const time=await p.evaluate(()=>{
      const j=lab.journey
      advance(94)
      j.checkpoint()
      const hand=j.view.cast.members.get(-1).pose.q('Seconds')
      return {angle:2*Math.asin(hand.x),time:document.querySelector('#condition span').textContent,
        saved:JSON.parse(localStorage.getItem('the-bell-below/1')).elapsed}
    })
    assert.equal(time.time,id===48?'04.17.31':'04.17')
    assert(Math.abs(time.angle+(id===48?Math.PI/30:0))<.0001)
    assert(id===48?time.saved>1.55:time.saved===0)
    await p.keyboard.up('q')
    console.log('Signed',width,height,id,steady?'locked camera':'moving camera',out.at(-1),time)
  }
}
try{
  await p.goto('http://127.0.0.1:5174/')
  await when(()=>document.documentElement.dataset.ready&&window.lab)
  await p.click('#enter')
  await p.evaluate(async()=>{lab.journey.update=()=>{};await lab.journey.audio.ready})
  await run(1440,810,false)
  if(!process.env.DESKTOP){
    await run(390,844,false)
    await run(844,390,true)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
