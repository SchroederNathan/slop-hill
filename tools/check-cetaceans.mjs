import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const p=await browser.newPage({viewport:{width:963,height:613}})
  const errors=[]
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1500))})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:5174/')
  await p.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready,{},{timeout:65000})
  const data=await p.evaluate(()=>{
    const {view:v}=lab
    const gl=v.r.getContext()
    const out=[]
    const aim=(time,on)=>lab.shot(-134.4,2.59,-163.657,-.1,-.36,time,on?2**44+31:31)
    aim(.01,false)
    if(v.pod||v.bodyMap)throw Error('Pod precedes the recording')
    v.passageAt=0
    for(const t of [1.1,3.47,6.71,9.786,11.07,12.54,15.897]){
      aim(t,true)
      const m=v.bodyMap,n=m.width
      const bytes=new Uint8Array(n*n*4)
      v.r.readRenderTargetPixels(m,0,0,n,n,bytes)
      let highest=0,area=0,detail=0
      for(let j=3;j<bytes.length;j+=4){
        if(!bytes[j])continue
        highest=Math.max(highest,bytes[j])
        if(bytes[j]>127)area++
        if(bytes[j-2])detail++
      }
      out.push({t,metres:highest/25.5-5,area:area*(34/n)**2,detail})
    }
    aim(19,true)
    if(v.observing||v.pod||v.u.sounding.value!==v.dummy||v.u.whaleChart.value.z)throw Error('Stale depth after dive')
    aim(77.2,true)
    if(!v.observing)throw Error('The group did not return')
    aim(77.2,false)
    if(v.observing)throw Error('Stale after restart')
    return [gl.getError(),out]
  })
  assert.deepEqual(errors,[])
  const [error,rows]=data
  assert.equal(error,0)
  assert(rows[1].area>10&&rows[4].metres>2.8&&rows[6].area<.1)
  assert(rows.slice(0,6).every(row=>row.detail>68&&row.metres<4.99))
  for(const {t,metres,area} of rows)console.log(t,metres.toFixed(2)+' m',area.toFixed(2)+' square metres')
}finally{await browser.close()}
