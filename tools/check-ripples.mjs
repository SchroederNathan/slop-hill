import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:{width:868,height:482},hasTouch:mobile,isMobile:mobile})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1178))})
    await page.goto('http://127.0.0.1:5174/')
    await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
    const data=await page.evaluate(()=>{
      const m=window.lab,v=m.view
      m.freeze(true)
      v.options.rain=1
      const shot=(x,z,t,yaw=0,step=0)=>{
        m.shot(x,.01,z,yaw,-.1,t)
        const map=v.u.ringMap.value.renderTarget
        const size=128,a=new Uint8Array(size*size*4)
        const pixel=1/(v.u.ringArea.value.z*map.width)
        v.r.readRenderTargetPixels(map,(map.width-size)/2-step,(map.height/2-size)/2,size,size,a)
        return {a,pixel}
      }
      const {a,pixel}=shot(-.313,34.167,5.74)
      const turn=shot(-.313,34.167,5.74,2.726).a
      const walk=shot(-.313+pixel*24,34.167,5.74,0,24).a
      const time=shot(-.313,34.167,5.84).a
      const inside=shot(18.921,18.137,4.81).a
      const error=x=>a.reduce((s,n,i)=>s+Math.abs(x[i]-n),0)/a.length
      return {area:a.reduce((s,x)=>s+(x>0),0),turn:error(turn),walk:error(walk),time:error(time),inside:inside.some(x=>x>0)}
    })
    console.log(mobile?'touch':'desktop',data)
    assert.deepEqual(errors,[])
    assert(data.area>=200&&!data.inside)
    assert.equal(data.turn,0)
    assert(data.walk<.018&&data.time>data.walk+.14)
    await page.close()
  }
}finally{await browser.close()}
