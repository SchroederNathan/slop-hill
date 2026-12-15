// Isolate just the world-space streaks in the ungraded target. The same
// indoor roof must work while the street through an open window stays wet.
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'

const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 for(const touch of [false,true]){
  const page=await browser.newPage({viewport:{width:914,height:516},isMobile:touch,hasTouch:touch})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1480))})
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.lab&&document.documentElement.dataset.ready)
  const results=await page.evaluate(()=>{
    const m=window.lab,v=m.view,r=v.r,mesh=v.scene.getObjectByName('Rain')
    m.freeze(true)
    v.options.rain=1
    v.options.temporal=false
    const {width:w,height:h}=v.image
    function get(layer){
      mesh.layers.set(layer)
      m.draw()
      const a=new Uint16Array(w*h*4)
      r.readRenderTargetPixels(v.image,0,0,w,h,a)
      return a
    }
    function sample(args){
      m.shot(...args,3.467)
      const a=get(0),b=get(5)
      let count=0
      for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])count++
      return count
    }
    const road=sample([-1.82,0,31.8,-.059,.116])
    const beyond=sample([15.91,.152,18.099,1.801,.019])
    const store=sample([18.25,.152,17.596,-.154,.017])
    v.options.rain=0
    const dry=sample([-1.82,0,31.8,-.059,.116])
    return {road,window:beyond,store,dry}
  })
  console.log(touch?'touch':'desktop',results)
  assert.deepEqual(errors,[])
  assert.equal(results.dry,0)
  assert.equal(results.store,0)
  assert(results.road>990&&results.road<82000)
  assert(results.window>9&&results.window<results.road)
  await page.close()
 }
}finally{await browser.close()}
