// Read the GPU pressure field on both device profiles, compare the graded
// road at equal time and test a second deck and a passing squall.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
mkdirSync('.work/shots',{recursive:true})
try{
  for(const touch of [false,true]){
    const errors=[]
    const p=await browser.newPage({viewport:touch?{width:845,height:390}:{width:1320,height:780},hasTouch:touch,isMobile:touch})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1000))})
    await p.goto(process.env.BASE||'http://127.0.0.1:5174/')
    await p.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:66000})
    await p.click('#enter')
    await p.evaluate(()=>{
      const {view:v,journey:j}=lab
      lab.freeze(true)
      v.options.rain=0
      v.options.weather='still'
      v.options.temporal=false
      lab.shot(-1.93,0,29.81,0,-1.072,8)
      v.cast.clear()
      j.frame[11]=1
      const {tracks:t,r}=v
      const names=['Kit','Clerk','Toller','Creel']
      const actors=names.map((kind,i)=>({kind,id:i+7,time:8,x:-2.61+.45*i,y:0,z:28.93,
        yaw:Math.PI,eyeY:1.62,grounded:true,moving:0,stride:0,breath:0,impact:0,crouch:0,pitch:0}))
      v.cast.step(actors,1/60)
      const figures=names.map((_,i)=>v.cast.members.get(i+7))
      v.cast.step([],1/60)
      window.impress=(height=0)=>{
        t.clear()
        for(const [i,a] of figures.entries()){
          for(let side=0;side<2;side++){
            const f=a.motion.stance.feet[side]
            t.plant(7.51,a,side,{x:a.state.x+.043*side,y:height,z:a.state.z-.427*side})
          }
        }
        lab.draw()
      }
      window.pixels=()=>{
        const {width:w,height:h}=v.image
        const pixels=new Uint16Array(w*h*4)
        r.readRenderTargetPixels(v.image,0,0,w,h,pixels)
        return pixels
      }
      window.ink=()=>{
        const target=v.u.ringMap.value.renderTarget
        const w=target.width
        const b=new Uint8Array(w*w*4)
        r.readRenderTargetPixels(target,0,w,w,w,b)
        let count=0,total=0,salt=0
        for(let k=0;k<b.length;k+=4){
          if(b[k]>14)count++
          total+=b[k]
          salt+=b[k+2]
        }
        return {count,total,salt}
      }
      for(let i=0;i<18;i++)lab.draw()
      window.before=pixels()
      impress()
    })
    if(process.env.SHOTS)await p.evaluate(()=>lab.draw())
    if(process.env.SHOTS)await p.screenshot({path:'.work/shots/treads'+(touch?'Touch':'Wide')+'.png'})
    const result=await p.evaluate(()=>{
      const {view:v,journey:j}=lab
      const t=v.tracks
      const delta=()=>{
        const a=pixels()
        let changed=0,big=0
        for(let i=0;i<a.length;i+=4){
          const diff=Math.abs(a[i]-before[i])
          if(diff>50)changed++
          if(diff>400)big++
        }
        return {changed,big}
      }
      const fresh=ink(),diff=delta()
      const c=v.camera.position
      const dt=1/(v.u.treadArea.value.z*v.u.ringMap.value.renderTarget.width)
      const at=c.clone()
      at.x+=8*dt
      v.updateRings(0,at,0)
      const walked=ink()
      impress(.22)
      const other=delta()
      impress()
      v.u.time.value=19
      v.updateRings(0,c,0)
      const dry=ink()
      v.u.rain.value=1
      v.u.time.value=29
      v.updateRings(1,c,0)
      const washed=ink()
      j.survival.reset()
      const cleared=t.stream.geo.instanceCount===0&&v.u.treadArea.value.z===0
      return {fresh,diff,walked,other,dry,washed,cleared,error:v.r.getContext().getError()}
    })
    console.log(touch?'Touch':'Wide',result)
    assert.deepEqual(errors,[])
    assert.equal(result.error,0)
    const {fresh,walked,diff,other,dry,washed,cleared}=result
    assert(fresh.count>1200&&fresh.salt>4000&&Math.abs(walked.total/fresh.total-1)<.015)
    assert(fresh.total>dry.total&&dry.total>0&&washed.total===0&&cleared)
    assert(diff.changed>1000&&diff.big>120)
    assert(other.changed<diff.changed*.14)
    const walking=await p.evaluate(()=>{
      const {journey:j,view:v}=lab
      j.frozen=false
      j.update=()=>{}
      j.t=5
      j.start(true)
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
      for(let i=0;i<41;i++){
        j.t+=.05
        j.tick(.05)
      }
      window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
      const {geo}=v.tracks.stream
      const steps=[]
      for(let k=0;k<geo.instanceCount;k++)if(geo.attributes.sole.getW(k)===0){
        const a=geo.attributes.plant
        steps.push([a.getX(k),a.getY(k),a.getZ(k),a.getW(k),geo.attributes.sole.getZ(k)])
      }
      const {frame:f}=j
      j.sim.drive(0,0,Math.PI,-1.08-f[4],8,0)
      j.frame=j.sim.frame()
      v.cast.clear()
      j.frozen=true
      document.querySelector('#hud').hidden=true
      for(let i=0;i<5;i++)lab.draw()
      return steps
    })
    if(process.env.SHOTS)await p.screenshot({path:'.work/shots/stride'+(touch?'Touch':'Wide')+'.png'})
    assert(walking.length>3&&walking.length<10)
    for(const [i,[x,y,z,age,side]] of walking.entries()){
      assert(Math.abs(y)<.042&&Number.isFinite(x+z))
      if(!i)continue
      const last=walking[i-1]
      const separation=Math.hypot(x-last[0],z-last[2])
      assert(age>last[3]&&side*last[4]<0&&separation>.45&&separation<1.18,'foot spacing '+JSON.stringify(walking))
    }
    console.log(walking.length,'alternating contacts on the walk to the telephone.')
    assert.deepEqual(errors,[])
    await p.close()
  }
}finally{await browser.close()}
