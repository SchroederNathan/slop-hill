import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {phillips,patch,reverseBits} from '../world/spectrum.js'
import {passage,arrival,wallZ,cutX,berth,departure} from '../world/channel.js'

function direct(samples,n,t,x,z){
  const result=[0,0,0,0],tau=Math.PI*2
  // Independent direct DFT for a few locations, including the tile seam.
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    if(i===0&&j===0)continue
    const k=(i<n/2?i:i-n)*tau/patch,l=(j<n/2?j:j-n)*tau/patch
    const magnitude=Math.hypot(k,l),omega=Math.sqrt(9.81*magnitude)
    const u=(i*x+j*z)*tau/n-omega*t
    const a=4*(reverseBits(i,n)+n*reverseBits(j,n))
    const h=samples[a]*Math.cos(u)-samples[a+1]*Math.sin(u)
    const v=samples[a]*Math.sin(u)+samples[a+1]*Math.cos(u)
    result[0]+=2*h
    result[2]+=2*v*k/magnitude
    result[3]+=2*v*l/magnitude
  }
  return result
}
let last=departure[1]
for(let i=-30;i<41*30;i++){
  const {x,z,speed,heading,moored}=passage(i/30)
  assert(z>=last-1e-6&&z<=berth[1]+1e-6)
  if(Math.abs(z-wallZ)<10)assert(Math.abs(x-cutX)<8)
  assert(speed>=0&&speed<5&&heading<.61)
  if(i/30>=arrival)assert(moored&&x===berth[0]&&z===berth[1]&&speed===0)
  last=z
}
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:870,height:540}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,2000));console.log(errors.at(-1))}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  const output=await page.evaluate(async()=>{
    const {view}=window.lab
    window.lab.freeze(true)
    const {oceanSpectrum}=await import('/app/fft.js')
    const {DataUtils}=await import('/node_modules/three/build/three.module.js')
    const rows=[]
    for(const mobile of [false,true]){
      view.mobile=mobile
      const fft=oceanSpectrum(view)
      if(!fft)throw Error('Need EXT_color_buffer_float to verify GPU FFT')
      const n=fft.field.width
      for(const t of [0,1.31,197.39]){
        fft.update(t)
        const pixels=new Uint16Array(n*n*4)
        view.r.readRenderTargetPixels(fft.field,0,0,n,n,pixels)
        for(let [x,z] of [[0,0],[n-1,n-1],[13,81],[64,32],[82,13]]){
          const start=4*(x+n*z)
          const value=Array.from(pixels.slice(start,start+4),x=>DataUtils.fromHalfFloat(x))
          rows.push({n,x,z,t,value})
        }
      }
    }
    return rows
  })
  assert.deepEqual(errors,[])
  let high=0
  for(const {n,x,z,t,value} of output){
    const expected=direct(phillips(n),n,t,x,z)
    const err=Math.max(...expected.map((v,i)=>Math.abs(v-value[i])))
    high=Math.max(high,err)
    assert(err<.002,JSON.stringify({n,x,z,t,value,expected,err}))
  }
  console.log('Ferry approach is clear. Compared',output.length,'GPU samples to the direct transform. Max error',high)
}finally{await browser.close()}
