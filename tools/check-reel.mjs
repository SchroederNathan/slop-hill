import {driver,launchRenderer} from './render-driver.mjs'
import assert from 'node:assert/strict'
const browser=await launchRenderer()
async function project(blocked){
  const p=await browser.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  let requests=0
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  if(process.env.BUNDLE)await p.route('**/app/main.js*',r=>r.fulfill({path:process.env.BUNDLE,contentType:'text/javascript'}))
  await p.route('**/studio/west-shore.webp',route=>{
    if(++requests===1)return route.fulfill({body:'truncated image',contentType:'image/webp'})
    return route.continue()
  })
  await p.goto('http://127.0.0.1:5174')
  await p.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,null,{timeout:90000})
  await p.evaluate(blocked=>{
    // The corrupt attempt exits immediately. Its replacement can stay
    // idle until the tab is hidden, so cleanup never drains the GPU here.
    window.retired=0
    const stop=Worker.prototype.terminate
    Worker.prototype.terminate=function(){window.retired++;stop.call(this)}
    if(blocked)window.Worker=class{constructor(){throw Error('Workers unavailable')}}
    window.reads=0
    const proto=CanvasRenderingContext2D.prototype,read=proto.getImageData
    proto.getImageData=function(x,y,w,h){
      if(w===1152&&h===512)window.reads++
      return read.apply(this,arguments)
    }
    lab.shot(-37,.48,53.32,Math.PI/2,0,4,0)
  },blocked)
  await p.waitForFunction(()=>{
    lab.draw()
    return lab.view.reelStatus==='ready'
  },{},{timeout:12000})
  const survey=await p.evaluate(async()=>{
    const j=lab.journey,v=j.view
    const before=window.retired
    document.dispatchEvent(new Event('visibilitychange'))
    document.dispatchEvent(new Event('visibilitychange'))
    const {frameEvidence}=await import('/app/inspection.js')
    const draw=(i,t=i+.21)=>{
      j.frame.panel={id:14,choice:i,position:i,age:3}
      frameEvidence(j)
      j.frame.set([...v.camera.position,v.camera.rotation.y,v.camera.rotation.x])
      j.t=t;j.draw()
      const img=v.u.reelImage.value.image
      let hash=0
      for(let j=0;j<img.data.length;j++)hash=Math.imul(hash^img.data[j],16777619)
      return [v.reelIndex,hash,img.width,img.height,img.data.length]
    }
    const ids=Array.from({length:21},(_,i)=>draw(i))
    const repeat=draw(12)
    const at=j.t
    j.frame.panel={id:0}
    j.frame[12]=2**14
    const run=[]
    for(let i=0;i<21;i++){
      j.t=at+i/6+.00001*i
      j.draw()
      run.push(v.reelIndex)
    }
    j.frame[12]=0
    j.draw()
    return {ids,repeat,run,off:v.u.reelGlow.value===0,reads:window.reads,
      retired:[before,window.retired],gl:v.r.getContext().getError()}
  })
  assert.equal(survey.gl,0)
  assert.equal(survey.reads,blocked?21:0)
  assert.deepEqual(survey.retired,blocked?[0,0]:[1,2])
  assert.equal(requests,2)
  assert(survey.off)
  assert.equal(new Set(survey.ids.map(a=>a[1])).size,21)
  for(const [i,[k,,w,h,len]] of survey.ids.entries()){
    assert.equal(i,k)
    assert.equal(w*4,h*9)
    assert.equal(len,w*h)
    assert.equal(survey.run[i],(i+12)%21)
  }
  assert.deepEqual(survey.ids[12],survey.repeat)
  assert.deepEqual(errors,[])
  console.log(driver,{blocked,requests,mainThreadReads:survey.reads,bytes:survey.repeat.at(-1)})
  await p.close()
  return survey.ids
}
try{
  assert.deepEqual(await project(false),await project(true))
  console.log('Recovered a damaged download. All 21 projected frames match with and without a worker.')
}finally{
  await browser.close()
}
