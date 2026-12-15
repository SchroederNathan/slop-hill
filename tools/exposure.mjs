// Inspect the ungraded HDR buffer. Spot checks include the trimmed geometric
// mean used by the meter and three linear luminance quantiles.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const subjects={
  road:{args:[-1.82,0,31.8,-.059,.116]},
  skiff:{args:[-112.241,.009,51.422,1.88,-.451]}
}
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const p=await browser.newPage({viewport:{width:864,height:486}})
  p.on('pageerror',e=>console.log(e.message))
  await p.goto('http://127.0.0.1:5173/')
  await p.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  const {book,step}=await p.evaluate(poses=>{
    const m=window.lab,v=m.view
    m.freeze(true)
    const {width:w,height:h}=v.image
    const data=new Uint16Array(w*h*4)
    const lut=Float32Array.from({length:65536},(_,i)=>{
      const exp=(i>>10)&31
      return ((i>>15)?-1:1)*(exp?(i%1024+1024)*2**(exp-25):(i%1024)/16777216)
    })
    function sample(u,v){
      const i=4*(Math.floor(u*w)+w*Math.floor(v*h))
      return (.2126*lut[data[i]]+.7152*lut[data[i+1]]+.0722*lut[data[i+2]])
    }
    const fmt=n=>Number(n.toFixed(5))
    const reading=()=>{
      const a=new Uint16Array(4)
      v.r.readRenderTargetPixels(v.u.meter.value.renderTarget,0,0,1,1,a)
      return lut[a[0]]
    }
    const book={}
    for(const [name,{args,time=2.17,progress=0}] of Object.entries(poses)){
      v.temporal.stable=0
      m.shot(...args,time,progress)
      v.r.readRenderTargetPixels(v.image,0,0,w,h,data)
      const sorted=[]
      let sum=0,total=0
      for(let j=0;j<18;j++)for(let i=0;i<32;i++){
        const x=(i+.5)/32,y=(j+.5)/18
        const light=sample(x,y)
        const weight=Math.max(.013,1.-((x-.5)**2+(y-.451)**2)*2.769)
        sum+=weight*Math.log2(Math.min(.393,Math.max(.0011,light)))
        total+=weight
        sorted.push(light)
      }
      sorted.sort((a,b)=>a-b)
      const L=2**(sum/total)
      book[name]=[...([.10,.50,.90].map(t=>fmt(sorted[Math.floor(t*sorted.length)]))),fmt(L),fmt(v.adaption),fmt(L*v.adaption),fmt(reading())]
    }
    // Change the incoming light level without changing the camera. A
    // lightning impulse must leave the exposure history undisturbed.
    v.adaption=.25
    v.updateExposure(0,true)
    const start=reading()
    v.adaption=2.43
    v.updateExposure(.025,false)
    const first=reading()
    v.u.lightning.value=.75
    v.updateExposure(.3,false)
    const held=reading()
    v.u.lightning.value=0
    v.updateExposure(.3,false)
    const recovered=reading()
    v.updateExposure(.3,true)
    return {book,step:[start,first,held,recovered,reading()]}
  },process.argv[2]?JSON.parse(process.argv[2]):subjects)
  for(let [k,values] of Object.entries(book)){
    console.log(k,values.join(' '))
    assert(values[6]>=-.428&&values[6]<=1.774)
  }
  if(!process.argv[2])assert(book.skiff[6]>book.road[6]+.43)
  console.log('EV during light change, hold, recovery and cut',step)
  assert(step[0]>step[1]&&step[1]===step[2]&&step[2]>step[3]&&step[3]>step[4])
}finally{await browser.close()}
