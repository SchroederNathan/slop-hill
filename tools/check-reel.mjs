import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const p=await browser.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  let requests=0
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.route('**/studio/west-shore.webp',route=>{
    if(++requests===1)return route.fulfill({body:'truncated image',contentType:'image/webp'})
    return route.continue()
  })
  await p.goto('http://127.0.0.1:5174')
  await p.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  await p.evaluate(()=>lab.shot(-37,.48,53.32,Math.PI/2,0,4,0))
  await p.waitForFunction(()=>{
    lab.draw()
    return lab.view.reelStatus==='ready'
  },{},{timeout:12000})
  const survey=await p.evaluate(async()=>{
    const j=lab.journey,v=j.view
    const {frameEvidence}=await import('/app/inspection.js')
    const draw=(i,t=i+.21)=>{
      j.frame.panel={id:14,choice:i,position:i,age:3}
      frameEvidence(j)
      j.frame.set([...v.camera.position,v.camera.rotation.y,v.camera.rotation.x])
      j.t=t;j.draw()
      const img=v.u.reelImage.value.image
      let hash=0
      for(let j=0;j<img.data.length;j+=121)hash=Math.imul(hash^img.data[j],16777619)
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
    return {ids,repeat,run,off:v.u.reelGlow.value===0}
  })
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
  console.log('Recovered a damaged download. Projected 21 unique frames in both modes through a',
    survey.repeat.at(-1),'byte texture.')
}finally{
  await browser.close()
}
