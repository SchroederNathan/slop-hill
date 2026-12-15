import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  for(const phone of [false,true]){
    const page=await browser.newPage({hasTouch:phone,isMobile:phone,
      viewport:phone?{width:435,height:845}:{width:1144,height:638}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1100))})
    await page.goto(process.env.BASE||'http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
    const record=await page.evaluate(()=>{
      const {view:v}=lab,{cast,u,r}=v
      lab.freeze(true)
      lab.shot(-2.19,0,27.52,.39,-.194,6.2,0)
      const frame=lab.frame
      frame[11]=1
      const castAt=(x,z)=>[
        {kind:'Toller',id:1,time:2.31,x,y:0,z,yaw:.8},
        {kind:'Creel',id:2,time:3.27,x:x+2.018,y:0,z:z-1.76,yaw:.046},
      ]
      const actors=castAt(-3.88,23.686)
      cast.step(actors,1/60)
      // The touch default budgets one light. Exercise that budget, then
      // require both kinds of shadow with enough tiles available.
      v.resize(innerWidth,innerHeight,'eco')
      v.render(frame,6.2)
      const economical=u.localID.value.toArray()
      v.resize(innerWidth,innerHeight,'high')
      v.options.temporal=false // Compare shadowed and flat renders at the same sample.
      v.render(frame,6.2)
      const camera=v.torchCamera
      const target=v.camera.getWorldDirection(v.camera.position.clone()).multiplyScalar(3.2).add(v.camera.position)
      const aim=target.project(camera)
      const lights=u.localID.value.toArray()
      const sample=()=>{
        const {width,height}=v.image
        const data=new Uint16Array(width*height*4)
        r.readRenderTargetPixels(v.image,0,0,width,height,data)
        return data
      }
      const skin=sample()
      const render=v.updateShadows
      v.updateShadows=(...args)=>{render(...args);u.localID.value.setScalar(-1)}
      v.render(frame,6.2)
      const flat=sample()
      let darker=0,similar=0
      for(let i=0;i<flat.length;i+=4){
        const d=flat[i]-skin[i]
        if(d>24)darker++
        if(Math.abs(d)<3)similar++
      }
      v.updateShadows=render
      const pads=u.pads.value.filter(p=>p.w>.01).length
      let delta=0
      for(let k=0;k<2;k++){
        const a=cast.closest[k]
        for(const [i,f] of a.motion.stance.feet.entries()){
          const pad=u.pads.value[k*6+i]
          delta=Math.max(delta,Math.hypot(pad.x-f.here.x,pad.y-f.here.y,pad.z-f.here.z))
        }
      }
      cast.step([],1/60)
      v.render(frame,6.3)
      const cleared=u.mass.value.length()===0&&u.localID.value.toArray().every(i=>i===-1)&&!cast.near
      cast.clear()
      return {economical,lights,pads,delta,darker,similar,cleared,aim:Math.hypot(aim.x,aim.y),error:r.getContext().getError()}
    })
    console.log(phone?'phone':'desktop',record)
    assert.deepEqual(errors,[])
    assert(record.aim<.0004)
    assert.equal(record.economical.filter(i=>i!==-1).length,1)
    assert(record.economical[0]<-1)
    assert(record.lights.some(i=>i<-1))
    assert(record.lights.some(i=>i>=0))
    assert(record.delta<.038&&record.pads===8&&record.cleared)
    assert(record.darker>500&&record.similar>50000)
    assert.equal(record.error,0)
    await page.close()
  }
}finally{await browser.close()}
