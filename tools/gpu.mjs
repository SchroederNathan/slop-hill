// Measure the steady throughput of individual passes on a still shot.
// ANGLE on Metal can include adjacent draws in EXT_disjoint_timer_query.
// Place a readback on either side of a batch instead. For end-to-end
// frame times including the draw list, use profile.mjs.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const [count='16',preset='high',...pose]=process.argv.slice(2)
const viewport={width:+(process.env.W||1440),height:+(process.env.H||810)}
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
try{
  const page=await browser.newPage({viewport})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  if(process.env.EVAL)await page.evaluate(process.env.EVAL)
  const result=await page.evaluate(async({count,preset,pose})=>{
    const m=window.lab,v=m.view,r=v.r,gl=r.getContext()
    m.freeze(true)
    v.resize(innerWidth,innerHeight,preset)
    if(pose.length===5)m.shot(...pose,0)
    const frame=m.frame
    const advance=()=>new Promise(requestAnimationFrame)
    const names=new Map()
    for(const obj of [v,v.temporal]){
      for(const [k,t] of Object.entries(obj))if(t?.isWebGLRenderTarget)names.set(t,k)
    }
    const label=()=>{
      const t=r.getRenderTarget()
      if(!t)return 'screen'
      if(t===v.motionAtlas)return t.viewport.x>=t.height?'branches':'machinery'
      if(t===v.temporal.out||t===v.temporal.prev)return 'history'
      if(t===v.temporal.input)return 'grade'
      return names.get(t)||'other'
    }
    const draw=r.render.bind(r),times={}
    const rgba=new Uint8Array(4),float=new Float32Array(4),half=new Uint16Array(4)
    function fence(){
      const t=r.getRenderTarget()
      const type=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE)
      const format=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT)
      const data=type===gl.HALF_FLOAT?half:type===gl.FLOAT?float:rgba
      gl.readPixels(t?.viewport.x||0,t?.viewport.y||0,1,1,format,type,data)
    }
    for(let i=0;i<15;i++){
      await advance()
      v.render(frame,i/60)
    }
    r.render=(scene,camera)=>{
      const kind=label()
      draw(scene,camera)
      if(kind==='other'||kind==='machinery')return
      const ms=times[kind]??=[]
      if(ms.length===3)return
      fence()
      const t=performance.now()
      for(let cycle=0;cycle<count;cycle++)draw(scene,camera)
      fence()
      ms.push((performance.now()-t)/count)
    }
    for(let i=0;i<3;i++){await advance();v.render(frame,.44+i*.143)}
    const rows=Object.entries(times).map(([name,ms])=>{
      ms.sort((a,b)=>a-b)
      return {name,median:ms[ms.length>>1],min:ms[0],max:ms[ms.length-1]}
    })
    rows.sort((a,b)=>b.median-a.median)
    return {rows,error:gl.getError()}
  },{count:Number(count),preset,pose:pose.map(Number)})
  assert.deepEqual(errors,[])
  assert.equal(result.error,0)
  assert(result.rows.some(row=>row.name==='image'))
  console.log('Fixed-camera ms per pass at',viewport,preset,'in batches of',count)
  const round=x=>x.toFixed(3).padStart(7)
  console.log('Pass              Median     Min     Max')
  for(const {name,median,min,max} of result.rows){
    console.log(name.padEnd(16),round(median),round(min),round(max))
  }
}finally{await browser.close()}
